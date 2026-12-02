import request from 'supertest';
import { createApp } from '../src/app';

export const app = createApp();

let counter = 0;
const unique = () => `${Date.now()}${counter++}`;

export async function registerHospital(overrides: Record<string, unknown> = {}) {
  const agent = request.agent(app);
  const id = unique();
  const res = await agent
    .post('/api/auth/register/hospital')
    .send({
      name: `Test Hospital ${id}`,
      registrationNumber: `REG-${id}`,
      email: `hospital${id}@example.com`,
      password: 'Password123',
      address: '1 Test Road',
      phone: '+234 800 000 0000',
      ...overrides,
    })
    .expect(201);
  return { agent, user: res.body.user, hospitalId: res.body.user.hospital.id as string };
}

export async function registerPatient(hospitalId: string, overrides: Record<string, unknown> = {}) {
  const agent = request.agent(app);
  const id = unique();
  const res = await agent
    .post('/api/auth/register/patient')
    .send({
      name: `Patient ${id}`,
      email: `patient${id}@example.com`,
      password: 'Password123',
      phone: '+234 800 000 0001',
      gender: 'FEMALE',
      dateOfBirth: '1990-01-01',
      hospitalId,
      ...overrides,
    })
    .expect(201);
  return { agent, user: res.body.user, patientId: res.body.user.patient.id as string };
}

const SLOT_MS = 15 * 60_000;
/** A time h hours from the next 15-minute slot (appointments must start on a slot). */
export const inHours = (h: number) =>
  new Date(Math.ceil(Date.now() / SLOT_MS) * SLOT_MS + h * 3600_000).toISOString();
