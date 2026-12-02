import { z } from 'zod';
import { BLOOD_GROUPS, GENDERS, GENOTYPES, APPOINTMENT_STATUSES, TEST_RESULTS } from './enums';

const email = z.string().trim().toLowerCase().email('Enter a valid email address');
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/[0-9]/, 'Password must contain a number')
  // bcrypt ignores bytes beyond 72, so limit the UTF-8 length as well as characters.
  .refine((v) => new TextEncoder().encode(v).length <= 72, 'Password is too long');
const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9 ()-]{7,20}$/, 'Enter a valid phone number');
const requiredText = (label: string, max = 120) =>
  z.string().trim().min(1, `${label} is required`).max(max, `${label} is too long`);

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerHospitalSchema = z.object({
  name: requiredText('Hospital name'),
  registrationNumber: requiredText('Registration number', 40),
  email,
  password,
  address: requiredText('Address', 200),
  phone,
});
export type RegisterHospitalInput = z.infer<typeof registerHospitalSchema>;

export const registerPatientSchema = z.object({
  name: requiredText('Full name'),
  email,
  password,
  phone,
  gender: z.enum(GENDERS),
  dateOfBirth: z.coerce
    .date({ errorMap: () => ({ message: 'Enter a valid date of birth' }) })
    .refine((d) => d < new Date(), 'Date of birth must be in the past'),
  hospitalId: z.string().uuid('Select a hospital'),
});
export type RegisterPatientInput = z.infer<typeof registerPatientSchema>;

/** Appointments start on 15-minute boundaries (every real UTC offset is a multiple of 15 min). */
export const SLOT_MS = 15 * 60_000;

export const createAppointmentSchema = z
  .object({
    reason: requiredText('Reason', 500),
    startsAt: z.coerce.date({ errorMap: () => ({ message: 'Enter a valid start time' }) }),
    endsAt: z.coerce.date({ errorMap: () => ({ message: 'Enter a valid end time' }) }),
  })
  .refine((v) => v.endsAt > v.startsAt, {
    message: 'End time must be after start time',
    path: ['endsAt'],
  })
  .refine((v) => v.startsAt > new Date(), {
    message: 'Appointment must be in the future',
    path: ['startsAt'],
  })
  .refine((v) => v.startsAt.getTime() % SLOT_MS === 0, {
    message: 'Choose a time on a 15-minute slot (e.g. 10:00 or 10:15)',
    path: ['startsAt'],
  });
export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;

export const updateAppointmentStatusSchema = z.object({
  status: z.enum(APPOINTMENT_STATUSES),
});
export type UpdateAppointmentStatusInput = z.infer<typeof updateAppointmentStatusSchema>;

export const createMedicalReportSchema = z.object({
  patientId: z.string().uuid(),
  weightKg: z.coerce.number().positive('Weight must be positive').max(500),
  heightCm: z.coerce.number().positive('Height must be positive').max(300),
  bloodGroup: z.enum(BLOOD_GROUPS),
  genotype: z.enum(GENOTYPES),
  bloodPressure: z
    .string()
    .trim()
    .regex(/^\d{2,3}\/\d{2,3}$/, 'Use systolic/diastolic, e.g. 120/80'),
  hivStatus: z.enum(TEST_RESULTS),
  hepatitisStatus: z.enum(TEST_RESULTS),
  notes: z.string().trim().max(2000).optional(),
});
export type CreateMedicalReportInput = z.infer<typeof createMedicalReportSchema>;

export const createPrescriptionSchema = z.object({
  patientId: z.string().uuid(),
  drug: requiredText('Drug'),
  dosage: requiredText('Dosage'),
  instructions: z.string().trim().max(1000).optional(),
});
export type CreatePrescriptionInput = z.infer<typeof createPrescriptionSchema>;

export const sendMessageSchema = z.object({
  body: requiredText('Message', 2000),
});
export type SendMessageInput = z.infer<typeof sendMessageSchema>;

export const startConversationSchema = z.object({
  patientId: z.string().uuid().optional(),
});
export type StartConversationInput = z.infer<typeof startConversationSchema>;
