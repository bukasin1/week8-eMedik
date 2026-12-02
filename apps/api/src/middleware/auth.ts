import type { NextFunction, Request, Response } from 'express';
import type { Role } from '@emedik/shared';
import { prisma } from '../lib/prisma';
import { SESSION_COOKIE, verifyToken } from '../lib/auth-token';
import { forbidden, unauthorized } from '../lib/errors';

export interface AuthContext {
  userId: string;
  role: Role;
  /** Hospital id for HOSPITAL users. */
  hospitalId?: string;
  /** Patient id and their hospital id for PATIENT users. */
  patientId?: string;
  patientHospitalId?: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

export async function resolveAuth(token: string | undefined): Promise<AuthContext | null> {
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload) return null;
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      role: true,
      tokenVersion: true,
      hospital: { select: { id: true } },
      patient: { select: { id: true, hospitalId: true } },
    },
  });
  if (!user || user.tokenVersion !== payload.ver) return null;
  return {
    userId: user.id,
    role: user.role,
    hospitalId: user.hospital?.id,
    patientId: user.patient?.id,
    patientHospitalId: user.patient?.hospitalId,
  };
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const auth = await resolveAuth(req.cookies?.[SESSION_COOKIE]);
  if (!auth) throw unauthorized();
  req.auth = auth;
  next();
}

export function requireRole(role: Role) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (req.auth?.role !== role) throw forbidden();
    next();
  };
}

/** Narrows req.auth for handlers mounted behind requireAuth. */
export function auth(req: Request): AuthContext {
  if (!req.auth) throw unauthorized();
  return req.auth;
}
