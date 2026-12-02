import type {
  AppointmentStatus,
  BloodGroup,
  Gender,
  Genotype,
  PrescriptionStatus,
  Role,
  TestResult,
} from './enums';

/** Dates are ISO-8601 strings once serialised over HTTP. */
type ISODate = string;

export interface HospitalSummary {
  id: string;
  name: string;
  address: string;
}

export interface HospitalProfile extends HospitalSummary {
  registrationNumber: string;
  phone: string;
}

export interface PatientProfile {
  id: string;
  referenceId: string;
  name: string;
  gender: Gender;
  dateOfBirth: ISODate;
  phone: string;
  hospital: HospitalSummary;
}

export type SessionUser =
  | { id: string; email: string; role: 'PATIENT'; patient: PatientProfile }
  | { id: string; email: string; role: 'HOSPITAL'; hospital: HospitalProfile };

export interface PatientListItem {
  id: string;
  referenceId: string;
  name: string;
  email: string;
  gender: Gender;
  dateOfBirth: ISODate;
  phone: string;
}

export interface Appointment {
  id: string;
  reason: string;
  startsAt: ISODate;
  endsAt: ISODate;
  status: AppointmentStatus;
  createdAt: ISODate;
  patient: { id: string; name: string; referenceId: string };
  hospital: HospitalSummary;
}

export interface MedicalReport {
  id: string;
  weightKg: number;
  heightCm: number;
  bloodGroup: BloodGroup;
  genotype: Genotype;
  bloodPressure: string;
  hivStatus: TestResult;
  hepatitisStatus: TestResult;
  notes: string | null;
  createdAt: ISODate;
  patient: { id: string; name: string; referenceId: string };
  hospital: HospitalSummary;
}

export interface Prescription {
  id: string;
  drug: string;
  dosage: string;
  instructions: string | null;
  status: PrescriptionStatus;
  createdAt: ISODate;
  patient: { id: string; name: string; referenceId: string };
  hospital: HospitalSummary;
}

export interface Conversation {
  id: string;
  patient: { id: string; name: string; referenceId: string };
  hospital: HospitalSummary;
  lastMessage: ChatMessage | null;
  updatedAt: ISODate;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderRole: Role;
  senderName: string;
  body: string;
  createdAt: ISODate;
}

export interface HospitalStats {
  patients: number;
  pendingAppointments: number;
  todaysAppointments: number;
  activePrescriptions: number;
}

export interface Paginated<T> {
  items: T[];
  nextCursor: string | null;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

/** Socket.IO event contracts shared by client and server. */
export interface ServerToClientEvents {
  'message:new': (message: ChatMessage) => void;
}
export interface ClientToServerEvents {
  'conversation:join': (conversationId: string, ack: (ok: boolean) => void) => void;
  'conversation:leave': (conversationId: string) => void;
}
