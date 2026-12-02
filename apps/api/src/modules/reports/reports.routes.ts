import { Router } from 'express';
import { z } from 'zod';
import { createMedicalReportSchema } from '@emedik/shared';
import { prisma } from '../../lib/prisma';
import { auth, requireAuth, requireRole } from '../../middleware/auth';
import { body, query } from '../../middleware/validate';
import { assertPatientOfHospital } from '../../lib/access';
import { reportInclude, toMedicalReport } from '../../lib/serializers';

export const reportsRouter = Router();
reportsRouter.use(requireAuth);

const listQuery = z.object({ patientId: z.string().uuid().optional() });

reportsRouter.get('/', async (req, res) => {
  const ctx = auth(req);
  const q = query(req, listQuery);
  const reports = await prisma.medicalReport.findMany({
    where:
      ctx.role === 'PATIENT'
        ? { patientId: ctx.patientId }
        : { hospitalId: ctx.hospitalId, ...(q.patientId && { patientId: q.patientId }) },
    include: reportInclude,
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  res.json({ items: reports.map(toMedicalReport) });
});

reportsRouter.post('/', requireRole('HOSPITAL'), async (req, res) => {
  const hospitalId = auth(req).hospitalId!;
  const input = body(req, createMedicalReportSchema);
  await assertPatientOfHospital(input.patientId, hospitalId);
  const report = await prisma.medicalReport.create({
    data: { ...input, hospitalId },
    include: reportInclude,
  });
  res.status(201).json(toMedicalReport(report));
});
