import { describe, expect, it } from 'vitest';
import { canTransitionAppointment } from './enums';
import { createAppointmentSchema, registerPatientSchema } from './schemas';

describe('canTransitionAppointment', () => {
  it.each([
    ['HOSPITAL', 'PENDING', 'CONFIRMED', true],
    ['HOSPITAL', 'PENDING', 'COMPLETED', false],
    ['HOSPITAL', 'CONFIRMED', 'COMPLETED', true],
    ['PATIENT', 'PENDING', 'CANCELLED', true],
    ['PATIENT', 'PENDING', 'CONFIRMED', false],
    ['PATIENT', 'COMPLETED', 'CANCELLED', false],
  ] as const)('%s: %s -> %s = %s', (role, from, to, expected) => {
    expect(canTransitionAppointment(role, from, to)).toBe(expected);
  });
});

describe('schemas', () => {
  it('normalises emails and requires strong-enough passwords', () => {
    const result = registerPatientSchema.safeParse({
      name: 'Ada',
      email: ' ADA@Example.com ',
      password: 'password',
      phone: '+234 800 000 0000',
      gender: 'FEMALE',
      dateOfBirth: '1990-01-01',
      hospitalId: '5f0c7c1e-8d1a-4c1a-9f7e-1d2c3b4a5e6f',
    });
    expect(result.success).toBe(false);
    expect(result.error?.flatten().fieldErrors.password).toEqual([
      'Password must contain a number',
    ]);
  });

  it('rejects appointments that end before they start', () => {
    const start = new Date(Date.now() + 3600_000);
    const result = createAppointmentSchema.safeParse({
      reason: 'x',
      startsAt: start,
      endsAt: new Date(start.getTime() - 1),
    });
    expect(result.success).toBe(false);
    expect(result.error?.flatten().fieldErrors.endsAt).toBeDefined();
  });
});
