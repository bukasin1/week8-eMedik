import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, registerHospital, registerPatient } from './helpers';

describe('auth', () => {
  it('registers a hospital, sets an httpOnly session cookie and returns the profile', async () => {
    const res = await request(app)
      .post('/api/auth/register/hospital')
      .send({
        name: 'Lagos General Hospital',
        registrationNumber: 'LGH-1',
        email: 'Admin@LGH.example.com',
        password: 'Password123',
        address: '12 Broad Street',
        phone: '+234 801 234 5678',
      })
      .expect(201);

    expect(res.body.user).toMatchObject({
      email: 'admin@lgh.example.com',
      role: 'HOSPITAL',
      hospital: { name: 'Lagos General Hospital', registrationNumber: 'LGH-1' },
    });
    expect(res.body.user.passwordHash).toBeUndefined();
    const cookie = res.headers['set-cookie']?.[0] ?? '';
    expect(cookie).toMatch(/^emedik_session=/);
    expect(cookie).toMatch(/HttpOnly/);
  });

  it('registers a patient with a hospital-derived reference id', async () => {
    const { hospitalId } = await registerHospital({ name: 'Lagos General Hospital' });
    const { user } = await registerPatient(hospitalId);
    expect(user.role).toBe('PATIENT');
    expect(user.patient.referenceId).toMatch(/^LGH-\d{6}$/);
    expect(user.patient.hospital.id).toBe(hospitalId);
  });

  it('rejects invalid input with field-level errors', async () => {
    const res = await request(app)
      .post('/api/auth/register/hospital')
      .send({ email: 'not-an-email', password: 'short' })
      .expect(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
    expect(res.body.error.details).toHaveProperty('email');
    expect(res.body.error.details).toHaveProperty('password');
    expect(res.body.error.details).toHaveProperty('name');
  });

  it('rejects duplicate emails with 409', async () => {
    await registerHospital({ email: 'dup@example.com' });
    const res = await request(app)
      .post('/api/auth/register/hospital')
      .send({
        name: 'Other',
        registrationNumber: 'OTHER-1',
        email: 'dup@example.com',
        password: 'Password123',
        address: 'x',
        phone: '+234 800 000 0000',
      })
      .expect(409);
    expect(res.body.error.details.email).toBeDefined();
  });

  it('logs in, returns the session user from /me and logs out', async () => {
    await registerHospital({ email: 'login@example.com' });
    const agent = request.agent(app);
    await agent
      .post('/api/auth/login')
      .send({ email: 'login@example.com', password: 'wrong-pass1' })
      .expect(401);
    await agent
      .post('/api/auth/login')
      .send({ email: 'login@example.com', password: 'Password123' })
      .expect(200);
    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body.user.email).toBe('login@example.com');
    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
  });

  it('invalidates every session on logout-all', async () => {
    const { agent } = await registerHospital({ email: 'all@example.com' });
    const other = request.agent(app);
    await other
      .post('/api/auth/login')
      .send({ email: 'all@example.com', password: 'Password123' })
      .expect(200);
    await agent.post('/api/auth/logout-all').expect(204);
    await other.get('/api/auth/me').expect(401);
  });

  it('lists hospitals publicly for the patient sign-up form', async () => {
    await registerHospital({ name: 'Alpha Clinic' });
    const res = await request(app).get('/api/hospitals').expect(200);
    expect(res.body.items).toEqual([expect.objectContaining({ name: 'Alpha Clinic' })]);
    expect(res.body.items[0]).not.toHaveProperty('registrationNumber');
  });
});
