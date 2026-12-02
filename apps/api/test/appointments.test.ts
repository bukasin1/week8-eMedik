import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, inHours, registerHospital, registerPatient } from './helpers';

describe('appointments', () => {
  it('lets a patient book and the hospital confirm then complete', async () => {
    const hospital = await registerHospital();
    const patient = await registerPatient(hospital.hospitalId);

    const created = await patient.agent
      .post('/api/appointments')
      .send({ reason: 'Check-up', startsAt: inHours(24), endsAt: inHours(25) })
      .expect(201);
    expect(created.body).toMatchObject({ status: 'PENDING', reason: 'Check-up' });

    const list = await hospital.agent.get('/api/appointments?when=upcoming').expect(200);
    expect(list.body.items).toHaveLength(1);

    const id = created.body.id;
    await hospital.agent
      .patch(`/api/appointments/${id}/status`)
      .send({ status: 'CONFIRMED' })
      .expect(200);
    const done = await hospital.agent
      .patch(`/api/appointments/${id}/status`)
      .send({ status: 'COMPLETED' })
      .expect(200);
    expect(done.body.status).toBe('COMPLETED');
  });

  it('enforces role-specific status transitions', async () => {
    const hospital = await registerHospital();
    const patient = await registerPatient(hospital.hospitalId);
    const { body } = await patient.agent
      .post('/api/appointments')
      .send({ reason: 'Check-up', startsAt: inHours(24), endsAt: inHours(25) })
      .expect(201);

    await patient.agent
      .patch(`/api/appointments/${body.id}/status`)
      .send({ status: 'CONFIRMED' })
      .expect(400);
    await patient.agent
      .patch(`/api/appointments/${body.id}/status`)
      .send({ status: 'CANCELLED' })
      .expect(200);
    await hospital.agent
      .patch(`/api/appointments/${body.id}/status`)
      .send({ status: 'CONFIRMED' })
      .expect(400);
  });

  it('rejects past, inverted and overlapping bookings', async () => {
    const hospital = await registerHospital();
    const patient = await registerPatient(hospital.hospitalId);
    await patient.agent
      .post('/api/appointments')
      .send({ reason: 'x', startsAt: inHours(-2), endsAt: inHours(-1) })
      .expect(400);
    await patient.agent
      .post('/api/appointments')
      .send({ reason: 'x', startsAt: inHours(5), endsAt: inHours(4) })
      .expect(400);
    await patient.agent
      .post('/api/appointments')
      .send({ reason: 'x', startsAt: inHours(10), endsAt: inHours(11) })
      .expect(201);
    const overlap = await patient.agent
      .post('/api/appointments')
      .send({ reason: 'y', startsAt: inHours(10.5), endsAt: inHours(12) })
      .expect(400);
    expect(overlap.body.error.details.startsAt).toBeDefined();

    const offGrid = new Date(new Date(inHours(30)).getTime() + 7 * 60_000).toISOString();
    const offGridRes = await patient.agent
      .post('/api/appointments')
      .send({ reason: 'z', startsAt: offGrid, endsAt: inHours(31) })
      .expect(400);
    expect(offGridRes.body.error.details.startsAt).toEqual([
      'Choose a time on a 15-minute slot (e.g. 10:00 or 10:15)',
    ]);
  });

  it('isolates appointments between hospitals and patients', async () => {
    const h1 = await registerHospital();
    const h2 = await registerHospital();
    const p1 = await registerPatient(h1.hospitalId);
    const p2 = await registerPatient(h1.hospitalId);
    const { body } = await p1.agent
      .post('/api/appointments')
      .send({ reason: 'Private', startsAt: inHours(24), endsAt: inHours(25) })
      .expect(201);

    expect((await h2.agent.get('/api/appointments').expect(200)).body.items).toHaveLength(0);
    expect((await p2.agent.get('/api/appointments').expect(200)).body.items).toHaveLength(0);
    await h2.agent
      .patch(`/api/appointments/${body.id}/status`)
      .send({ status: 'CONFIRMED' })
      .expect(404);
    await p2.agent
      .patch(`/api/appointments/${body.id}/status`)
      .send({ status: 'CANCELLED' })
      .expect(404);
  });

  it('only patients can book', async () => {
    const hospital = await registerHospital();
    await hospital.agent
      .post('/api/appointments')
      .send({ reason: 'x', startsAt: inHours(24), endsAt: inHours(25) })
      .expect(403);
    await request(app).get('/api/appointments').expect(401);
  });
});
