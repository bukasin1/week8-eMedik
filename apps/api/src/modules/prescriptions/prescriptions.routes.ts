import { Router } from 'express';
import { z } from 'zod';
import { createPrescriptionSchema, PRESCRIPTION_STATUSES } from '@emedik/shared';
import { prisma } from '../../lib/prisma';
import { auth, requireAuth, requireRole } from '../../middleware/auth';
import { body, query } from '../../middleware/validate';
import { assertPatientOfHospital } from '../../lib/access';
import { notFound } from '../../lib/errors';
import { prescriptionInclude, toPrescription } from '../../lib/serializers';

export const prescriptionsRouter = Router();
prescriptionsRouter.use(requireAuth);

const listQuery = z.object({
  patientId: z.string().uuid().optional(),
  status: z.enum(PRESCRIPTION_STATUSES).optional(),
});

prescriptionsRouter.get('/', async (req, res) => {
  const ctx = auth(req);
  const q = query(req, listQuery);
  const prescriptions = await prisma.prescription.findMany({
    where: {
      ...(ctx.role === 'PATIENT'
        ? { patientId: ctx.patientId }
        : { hospitalId: ctx.hospitalId, ...(q.patientId && { patientId: q.patientId }) }),
      ...(q.status && { status: q.status }),
    },
    include: prescriptionInclude,
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  res.json({ items: prescriptions.map(toPrescription) });
});

prescriptionsRouter.post('/', requireRole('HOSPITAL'), async (req, res) => {
  const hospitalId = auth(req).hospitalId!;
  const input = body(req, createPrescriptionSchema);
  await assertPatientOfHospital(input.patientId, hospitalId);
  const prescription = await prisma.prescription.create({
    data: { ...input, hospitalId },
    include: prescriptionInclude,
  });
  res.status(201).json(toPrescription(prescription));
});

const statusBody = z.object({ status: z.enum(PRESCRIPTION_STATUSES) });

prescriptionsRouter.patch('/:id/status', requireRole('HOSPITAL'), async (req, res) => {
  const { status } = body(req, statusBody);
  const id = z.string().uuid().safeParse(req.params.id);
  if (!id.success) throw notFound('Prescription');
  const existing = await prisma.prescription.findFirst({
    where: { id: id.data, hospitalId: auth(req).hospitalId },
    select: { id: true },
  });
  if (!existing) throw notFound('Prescription');
  const updated = await prisma.prescription.update({
    where: { id: existing.id },
    data: { status },
    include: prescriptionInclude,
  });
  res.json(toPrescription(updated));
});
