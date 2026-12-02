import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { auth, requireAuth, requireRole } from '../../middleware/auth';
import { query } from '../../middleware/validate';
import { notFound } from '../../lib/errors';
import { toPatientListItem } from '../../lib/serializers';

export const patientsRouter = Router();
patientsRouter.use(requireAuth, requireRole('HOSPITAL'));

const listQuery = z.object({ search: z.string().trim().max(100).optional() });

patientsRouter.get('/', async (req, res) => {
  const { search } = query(req, listQuery);
  const patients = await prisma.patient.findMany({
    where: {
      hospitalId: auth(req).hospitalId,
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { referenceId: { contains: search, mode: 'insensitive' } },
          { user: { email: { contains: search, mode: 'insensitive' } } },
        ],
      }),
    },
    include: { user: { select: { email: true } } },
    orderBy: { name: 'asc' },
    take: 100,
  });
  res.json({ items: patients.map(toPatientListItem) });
});

patientsRouter.get('/:id', async (req, res) => {
  const id = z.string().uuid().safeParse(req.params.id);
  if (!id.success) throw notFound('Patient');
  const patient = await prisma.patient.findFirst({
    where: { id: id.data, hospitalId: auth(req).hospitalId },
    include: { user: { select: { email: true } } },
  });
  if (!patient) throw notFound('Patient');
  res.json(toPatientListItem(patient));
});
