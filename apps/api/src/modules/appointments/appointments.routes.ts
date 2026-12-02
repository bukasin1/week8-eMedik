import { Router } from 'express';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import {
  APPOINTMENT_STATUSES,
  canTransitionAppointment,
  createAppointmentSchema,
  updateAppointmentStatusSchema,
} from '@emedik/shared';
import { prisma } from '../../lib/prisma';
import { auth, requireAuth, requireRole } from '../../middleware/auth';
import { body, query } from '../../middleware/validate';
import { badRequest, conflict, notFound } from '../../lib/errors';
import { appointmentInclude, toAppointment } from '../../lib/serializers';

export const appointmentsRouter = Router();
appointmentsRouter.use(requireAuth);

const listQuery = z.object({
  status: z.enum(APPOINTMENT_STATUSES).optional(),
  when: z.enum(['upcoming', 'past']).optional(),
  patientId: z.string().uuid().optional(),
});

appointmentsRouter.get('/', async (req, res) => {
  const ctx = auth(req);
  const q = query(req, listQuery);
  const now = new Date();
  const where: Prisma.AppointmentWhereInput = {
    ...(ctx.role === 'PATIENT'
      ? { patientId: ctx.patientId }
      : { hospitalId: ctx.hospitalId, ...(q.patientId && { patientId: q.patientId }) }),
    ...(q.status && { status: q.status }),
    ...(q.when === 'upcoming' && { endsAt: { gte: now } }),
    ...(q.when === 'past' && { endsAt: { lt: now } }),
  };
  const appointments = await prisma.appointment.findMany({
    where,
    include: appointmentInclude,
    orderBy: { startsAt: q.when === 'past' ? 'desc' : 'asc' },
    take: 200,
  });
  res.json({ items: appointments.map(toAppointment) });
});

appointmentsRouter.post('/', requireRole('PATIENT'), async (req, res) => {
  const ctx = auth(req);
  const input = body(req, createAppointmentSchema);
  const overlapping = await prisma.appointment.findFirst({
    where: {
      patientId: ctx.patientId,
      status: { in: ['PENDING', 'CONFIRMED'] },
      startsAt: { lt: input.endsAt },
      endsAt: { gt: input.startsAt },
    },
    select: { id: true },
  });
  if (overlapping) {
    throw badRequest('You already have an appointment at this time', {
      startsAt: ['Overlaps with an existing appointment'],
    });
  }
  const appointment = await prisma.appointment.create({
    data: {
      reason: input.reason,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      patientId: ctx.patientId!,
      hospitalId: ctx.patientHospitalId!,
    },
    include: appointmentInclude,
  });
  res.status(201).json(toAppointment(appointment));
});

appointmentsRouter.patch('/:id/status', async (req, res) => {
  const ctx = auth(req);
  const { status } = body(req, updateAppointmentStatusSchema);
  const id = z.string().uuid().safeParse(req.params.id);
  if (!id.success) throw notFound('Appointment');
  const existing = await prisma.appointment.findFirst({
    where: {
      id: id.data,
      ...(ctx.role === 'PATIENT' ? { patientId: ctx.patientId } : { hospitalId: ctx.hospitalId }),
    },
  });
  if (!existing) throw notFound('Appointment');
  if (!canTransitionAppointment(ctx.role, existing.status, status)) {
    throw badRequest(`Cannot change appointment from ${existing.status} to ${status}`);
  }
  // Conditional on the status we validated, so a concurrent change is not overwritten.
  const { count } = await prisma.appointment.updateMany({
    where: { id: existing.id, status: existing.status },
    data: { status },
  });
  if (count === 0) throw conflict('This appointment was just updated. Refresh and try again.');
  const updated = await prisma.appointment.findUniqueOrThrow({
    where: { id: existing.id },
    include: appointmentInclude,
  });
  res.json(toAppointment(updated));
});
