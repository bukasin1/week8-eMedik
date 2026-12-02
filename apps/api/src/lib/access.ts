import { prisma } from './prisma';
import { notFound } from './errors';

/** Ensures a patient is registered with the given hospital; 404s otherwise to avoid leaking ids. */
export async function assertPatientOfHospital(patientId: string, hospitalId: string) {
  const patient = await prisma.patient.findFirst({
    where: { id: patientId, hospitalId },
    select: { id: true },
  });
  if (!patient) throw notFound('Patient');
}
