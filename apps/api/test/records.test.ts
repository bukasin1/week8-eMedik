import { describe, expect, it } from 'vitest';
import { registerHospital, registerPatient } from './helpers';

const report = (patientId: string) => ({
  patientId,
  weightKg: 70,
  heightCm: 175,
  bloodGroup: 'O+',
  genotype: 'AA',
  bloodPressure: '120/80',
  hivStatus: 'NEGATIVE',
  hepatitisStatus: 'NEGATIVE',
  notes: 'Healthy',
});

describe('medical records', () => {
  it('lets a hospital file reports and prescriptions that the patient can read', async () => {
    const hospital = await registerHospital();
    const patient = await registerPatient(hospital.hospitalId);

    await hospital.agent.post('/api/reports').send(report(patient.patientId)).expect(201);
    const rx = await hospital.agent
      .post('/api/prescriptions')
      .send({ patientId: patient.patientId, drug: 'Paracetamol', dosage: '500mg twice daily' })
      .expect(201);

    const reports = await patient.agent.get('/api/reports').expect(200);
    expect(reports.body.items).toEqual([
      expect.objectContaining({ bloodGroup: 'O+', bloodPressure: '120/80' }),
    ]);
    const prescriptions = await patient.agent.get('/api/prescriptions?status=ACTIVE').expect(200);
    expect(prescriptions.body.items).toHaveLength(1);

    await hospital.agent
      .patch(`/api/prescriptions/${rx.body.id}/status`)
      .send({ status: 'COMPLETED' })
      .expect(200);
    const active = await patient.agent.get('/api/prescriptions?status=ACTIVE').expect(200);
    expect(active.body.items).toHaveLength(0);
  });

  it('prevents hospitals from touching patients registered elsewhere', async () => {
    const h1 = await registerHospital();
    const h2 = await registerHospital();
    const patient = await registerPatient(h1.hospitalId);

    await h2.agent.post('/api/reports').send(report(patient.patientId)).expect(404);
    await h2.agent
      .post('/api/prescriptions')
      .send({ patientId: patient.patientId, drug: 'x', dosage: 'y' })
      .expect(404);
    await h2.agent.get(`/api/patients/${patient.patientId}`).expect(404);
  });

  it('prevents patients from writing records', async () => {
    const hospital = await registerHospital();
    const patient = await registerPatient(hospital.hospitalId);
    await patient.agent.post('/api/reports').send(report(patient.patientId)).expect(403);
    await patient.agent.get('/api/patients').expect(403);
  });

  it('validates blood pressure format', async () => {
    const hospital = await registerHospital();
    const patient = await registerPatient(hospital.hospitalId);
    const res = await hospital.agent
      .post('/api/reports')
      .send({ ...report(patient.patientId), bloodPressure: 'high' })
      .expect(400);
    expect(res.body.error.details.bloodPressure).toBeDefined();
  });

  it('searches patients and reports dashboard stats', async () => {
    const hospital = await registerHospital();
    await registerPatient(hospital.hospitalId, { name: 'Ada Lovelace' });
    await registerPatient(hospital.hospitalId, { name: 'Grace Hopper' });

    const res = await hospital.agent.get('/api/patients?search=ada').expect(200);
    expect(res.body.items.map((p: { name: string }) => p.name)).toEqual(['Ada Lovelace']);

    const stats = await hospital.agent.get('/api/hospitals/me/stats').expect(200);
    expect(stats.body).toEqual({
      patients: 2,
      pendingAppointments: 0,
      todaysAppointments: 0,
      activePrescriptions: 0,
    });
  });
});
