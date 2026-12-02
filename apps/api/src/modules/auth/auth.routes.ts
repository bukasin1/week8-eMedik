import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { loginSchema, registerHospitalSchema, registerPatientSchema } from '@emedik/shared';
import { prisma } from '../../lib/prisma';
import { body } from '../../middleware/validate';
import { auth, requireAuth } from '../../middleware/auth';
import { badRequest, conflict, unauthorized } from '../../lib/errors';
import { SESSION_COOKIE, sessionCookieOptions, signToken } from '../../lib/auth-token';
import { generateReferenceId } from '../../lib/reference-id';
import { toSessionUser, userInclude } from '../../lib/serializers';
import type { Response } from 'express';
import { disconnectUser } from '../../lib/realtime';

const BCRYPT_ROUNDS = 12;
// Pre-computed hash so failed logins for unknown emails take as long as real ones.
const DUMMY_HASH = bcrypt.hashSync('timing-safe-placeholder', BCRYPT_ROUNDS);

export const authRouter = Router();

function startSession(
  res: Response,
  user: { id: string; role: 'PATIENT' | 'HOSPITAL'; tokenVersion: number },
) {
  res.cookie(
    SESSION_COOKIE,
    signToken({ sub: user.id, role: user.role, ver: user.tokenVersion }),
    sessionCookieOptions,
  );
}

function isUniqueViolation(err: unknown, field: string) {
  return (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === 'P2002' &&
    JSON.stringify(err.meta?.target ?? '').includes(field)
  );
}

authRouter.post('/register/hospital', async (req, res) => {
  const input = body(req, registerHospitalSchema);
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  try {
    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        role: 'HOSPITAL',
        hospital: {
          create: {
            name: input.name,
            registrationNumber: input.registrationNumber,
            address: input.address,
            phone: input.phone,
          },
        },
      },
      include: userInclude,
    });
    startSession(res, user);
    res.status(201).json({ user: toSessionUser(user) });
  } catch (err) {
    if (isUniqueViolation(err, 'email')) {
      throw conflict('An account with this email already exists', {
        email: ['An account with this email already exists'],
      });
    }
    if (isUniqueViolation(err, 'registrationNumber')) {
      throw conflict('This registration number is already in use', {
        registrationNumber: ['This registration number is already in use'],
      });
    }
    throw err;
  }
});

authRouter.post('/register/patient', async (req, res) => {
  const input = body(req, registerPatientSchema);
  const hospital = await prisma.hospital.findUnique({ where: { id: input.hospitalId } });
  if (!hospital) throw badRequest('Validation failed', { hospitalId: ['Select a hospital'] });
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const user = await prisma.user.create({
        data: {
          email: input.email,
          passwordHash,
          role: 'PATIENT',
          patient: {
            create: {
              name: input.name,
              phone: input.phone,
              gender: input.gender,
              dateOfBirth: input.dateOfBirth,
              hospitalId: hospital.id,
              referenceId: generateReferenceId(hospital.name),
            },
          },
        },
        include: userInclude,
      });
      startSession(res, user);
      res.status(201).json({ user: toSessionUser(user) });
      return;
    } catch (err) {
      if (isUniqueViolation(err, 'email')) {
        throw conflict('An account with this email already exists', {
          email: ['An account with this email already exists'],
        });
      }
      if (!isUniqueViolation(err, 'referenceId')) throw err;
    }
  }
  throw new Error('Could not allocate a unique patient reference id');
});

authRouter.post('/login', async (req, res) => {
  const input = body(req, loginSchema);
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    include: userInclude,
  });
  const valid = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) throw unauthorized('Invalid email or password');
  startSession(res, user);
  res.json({ user: toSessionUser(user) });
});

authRouter.post('/logout', (_req, res) => {
  res.clearCookie(SESSION_COOKIE, { ...sessionCookieOptions, maxAge: undefined });
  res.status(204).end();
});

authRouter.post('/logout-all', requireAuth, async (req, res) => {
  await prisma.user.update({
    where: { id: auth(req).userId },
    data: { tokenVersion: { increment: 1 } },
  });
  disconnectUser(auth(req).userId);
  res.clearCookie(SESSION_COOKIE, { ...sessionCookieOptions, maxAge: undefined });
  res.status(204).end();
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: auth(req).userId },
    include: userInclude,
  });
  res.json({ user: toSessionUser(user) });
});
