export const ROLES = ['PATIENT', 'HOSPITAL'] as const;
export type Role = (typeof ROLES)[number];

export const GENDERS = ['FEMALE', 'MALE', 'OTHER'] as const;
export type Gender = (typeof GENDERS)[number];

export const APPOINTMENT_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'DECLINED',
  'CANCELLED',
  'COMPLETED',
] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const PRESCRIPTION_STATUSES = ['ACTIVE', 'COMPLETED'] as const;
export type PrescriptionStatus = (typeof PRESCRIPTION_STATUSES)[number];

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const GENOTYPES = ['AA', 'AS', 'AC', 'SS', 'SC'] as const;
export type Genotype = (typeof GENOTYPES)[number];

export const TEST_RESULTS = ['NEGATIVE', 'POSITIVE', 'UNKNOWN'] as const;
export type TestResult = (typeof TEST_RESULTS)[number];

/** Which status transitions each role may perform on an appointment. */
export const APPOINTMENT_TRANSITIONS: Record<
  Role,
  Partial<Record<AppointmentStatus, AppointmentStatus[]>>
> = {
  PATIENT: {
    PENDING: ['CANCELLED'],
    CONFIRMED: ['CANCELLED'],
  },
  HOSPITAL: {
    PENDING: ['CONFIRMED', 'DECLINED'],
    CONFIRMED: ['COMPLETED', 'CANCELLED'],
  },
};

export function canTransitionAppointment(
  role: Role,
  from: AppointmentStatus,
  to: AppointmentStatus,
): boolean {
  return APPOINTMENT_TRANSITIONS[role][from]?.includes(to) ?? false;
}
