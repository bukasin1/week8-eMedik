import type { Prisma } from '@prisma/client';
import type {
  Appointment,
  ChatMessage,
  Conversation,
  HospitalProfile,
  HospitalSummary,
  MedicalReport,
  PatientListItem,
  PatientProfile,
  Prescription,
  SessionUser,
} from '@emedik/shared';

export const hospitalSummarySelect = { id: true, name: true, address: true } as const;
export const patientRefSelect = { id: true, name: true, referenceId: true } as const;
const relations = {
  patient: { select: patientRefSelect },
  hospital: { select: hospitalSummarySelect },
} as const;

export const appointmentInclude = relations;
export const reportInclude = relations;
export const prescriptionInclude = relations;

export const messageInclude = {
  sender: {
    select: {
      role: true,
      patient: { select: { name: true } },
      hospital: { select: { name: true } },
    },
  },
} as const;
export const conversationInclude = {
  ...relations,
  messages: { orderBy: { createdAt: 'desc' }, take: 1, include: messageInclude },
} as const;

export const userInclude = {
  hospital: true,
  patient: { include: { hospital: { select: hospitalSummarySelect } } },
} as const;

const iso = (d: Date) => d.toISOString();
const dateOnly = (d: Date) => d.toISOString().slice(0, 10);

export function toHospitalSummary(h: HospitalSummary): HospitalSummary {
  return { id: h.id, name: h.name, address: h.address };
}

export function toHospitalProfile(h: Prisma.HospitalGetPayload<object>): HospitalProfile {
  return {
    id: h.id,
    name: h.name,
    address: h.address,
    registrationNumber: h.registrationNumber,
    phone: h.phone,
  };
}

export function toPatientProfile(
  p: Prisma.PatientGetPayload<{ include: { hospital: { select: typeof hospitalSummarySelect } } }>,
): PatientProfile {
  return {
    id: p.id,
    referenceId: p.referenceId,
    name: p.name,
    gender: p.gender,
    dateOfBirth: dateOnly(p.dateOfBirth),
    phone: p.phone,
    hospital: toHospitalSummary(p.hospital),
  };
}

export function toSessionUser(
  u: Prisma.UserGetPayload<{ include: typeof userInclude }>,
): SessionUser {
  if (u.role === 'HOSPITAL' && u.hospital) {
    return { id: u.id, email: u.email, role: 'HOSPITAL', hospital: toHospitalProfile(u.hospital) };
  }
  if (u.role === 'PATIENT' && u.patient) {
    return { id: u.id, email: u.email, role: 'PATIENT', patient: toPatientProfile(u.patient) };
  }
  throw new Error(`User ${u.id} has no profile for role ${u.role}`);
}

export function toPatientListItem(
  p: Prisma.PatientGetPayload<{ include: { user: { select: { email: true } } } }>,
): PatientListItem {
  return {
    id: p.id,
    referenceId: p.referenceId,
    name: p.name,
    email: p.user.email,
    gender: p.gender,
    dateOfBirth: dateOnly(p.dateOfBirth),
    phone: p.phone,
  };
}

export function toAppointment(
  a: Prisma.AppointmentGetPayload<{ include: typeof appointmentInclude }>,
): Appointment {
  return {
    id: a.id,
    reason: a.reason,
    startsAt: iso(a.startsAt),
    endsAt: iso(a.endsAt),
    status: a.status,
    createdAt: iso(a.createdAt),
    patient: a.patient,
    hospital: toHospitalSummary(a.hospital),
  };
}

export function toMedicalReport(
  r: Prisma.MedicalReportGetPayload<{ include: typeof reportInclude }>,
): MedicalReport {
  return {
    id: r.id,
    weightKg: r.weightKg,
    heightCm: r.heightCm,
    bloodGroup: r.bloodGroup as MedicalReport['bloodGroup'],
    genotype: r.genotype as MedicalReport['genotype'],
    bloodPressure: r.bloodPressure,
    hivStatus: r.hivStatus,
    hepatitisStatus: r.hepatitisStatus,
    notes: r.notes,
    createdAt: iso(r.createdAt),
    patient: r.patient,
    hospital: toHospitalSummary(r.hospital),
  };
}

export function toPrescription(
  p: Prisma.PrescriptionGetPayload<{ include: typeof prescriptionInclude }>,
): Prescription {
  return {
    id: p.id,
    drug: p.drug,
    dosage: p.dosage,
    instructions: p.instructions,
    status: p.status,
    createdAt: iso(p.createdAt),
    patient: p.patient,
    hospital: toHospitalSummary(p.hospital),
  };
}

export function toChatMessage(
  m: Prisma.MessageGetPayload<{ include: typeof messageInclude }>,
): ChatMessage {
  return {
    id: m.id,
    conversationId: m.conversationId,
    senderRole: m.sender.role,
    senderName: m.sender.patient?.name ?? m.sender.hospital?.name ?? 'Unknown',
    body: m.body,
    createdAt: iso(m.createdAt),
  };
}

export function toConversation(
  c: Prisma.ConversationGetPayload<{ include: typeof conversationInclude }>,
): Conversation {
  const last = c.messages[0];
  return {
    id: c.id,
    patient: c.patient,
    hospital: toHospitalSummary(c.hospital),
    lastMessage: last ? toChatMessage(last) : null,
    updatedAt: iso(c.updatedAt),
  };
}
