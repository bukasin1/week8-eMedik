import { Router } from 'express';
import type { HospitalStats } from '@emedik/shared';
import { prisma } from '../../lib/prisma';
import { auth, requireAuth, requireRole } from '../../middleware/auth';
import { hospitalSummarySelect } from '../../lib/serializers';

export const hospitalsRouter = Router();

hospitalsRouter.get('/', async (_req, res) => {
  const hospitals = await prisma.hospital.findMany({
    select: hospitalSummarySelect,
    orderBy: { name: 'asc' },
  });
  res.json({ items: hospitals });
});

hospitalsRouter.get('/me/stats', requireAuth, requireRole('HOSPITAL'), async (req, res) => {
  const hospitalId = auth(req).hospitalId!;
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

  const [patients, pendingAppointments, todaysAppointments, activePrescriptions] =
    await prisma.$transaction([
      prisma.patient.count({ where: { hospitalId } }),
      prisma.appointment.count({ where: { hospitalId, status: 'PENDING' } }),
      prisma.appointment.count({
        where: {
          hospitalId,
          status: { in: ['PENDING', 'CONFIRMED'] },
          startsAt: { gte: startOfDay, lt: endOfDay },
        },
      }),
      prisma.prescription.count({ where: { hospitalId, status: 'ACTIVE' } }),
    ]);

  const stats: HospitalStats = {
    patients,
    pendingAppointments,
    todaysAppointments,
    activePrescriptions,
  };
  res.json(stats);
});
