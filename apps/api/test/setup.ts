import { afterAll, beforeEach } from 'vitest';
import { prisma } from '../src/lib/prisma';

process.env.NODE_ENV = 'test';

beforeEach(async () => {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "Message", "Conversation", "Prescription", "MedicalReport", "Appointment", "Patient", "Hospital", "User" CASCADE',
  );
});

afterAll(async () => {
  await prisma.$disconnect();
});
