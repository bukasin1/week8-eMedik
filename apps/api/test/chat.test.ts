import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { io as ioClient, type Socket } from 'socket.io-client';
import type { ChatMessage } from '@emedik/shared';
import { app, registerHospital, registerPatient } from './helpers';
import { attachSocketServer } from '../src/modules/chat/chat.socket';
import { setIo, type IoServer } from '../src/lib/realtime';

describe('chat', () => {
  it('creates one conversation per patient/hospital pair and paginates messages', async () => {
    const hospital = await registerHospital();
    const patient = await registerPatient(hospital.hospitalId);

    const c1 = await patient.agent.post('/api/conversations').send({}).expect(201);
    const c2 = await hospital.agent
      .post('/api/conversations')
      .send({ patientId: patient.patientId })
      .expect(201);
    expect(c2.body.id).toBe(c1.body.id);

    for (let i = 0; i < 5; i++) {
      await patient.agent
        .post(`/api/conversations/${c1.body.id}/messages`)
        .send({ body: `msg ${i}` })
        .expect(201);
    }
    const page1 = await hospital.agent
      .get(`/api/conversations/${c1.body.id}/messages?limit=3`)
      .expect(200);
    expect(page1.body.items.map((m: ChatMessage) => m.body)).toEqual(['msg 2', 'msg 3', 'msg 4']);
    expect(page1.body.nextCursor).toBeTruthy();
    const page2 = await hospital.agent
      .get(`/api/conversations/${c1.body.id}/messages?limit=3&before=${page1.body.nextCursor}`)
      .expect(200);
    expect(page2.body.items.map((m: ChatMessage) => m.body)).toEqual(['msg 0', 'msg 1']);
    expect(page2.body.nextCursor).toBeNull();

    const list = await hospital.agent.get('/api/conversations').expect(200);
    expect(list.body.items[0].lastMessage.body).toBe('msg 4');
  });

  it('blocks access to other conversations', async () => {
    const hospital = await registerHospital();
    const patient = await registerPatient(hospital.hospitalId);
    const intruder = await registerPatient(hospital.hospitalId);
    const { body } = await patient.agent.post('/api/conversations').send({}).expect(201);
    await intruder.agent.get(`/api/conversations/${body.id}/messages`).expect(404);
    await intruder.agent
      .post(`/api/conversations/${body.id}/messages`)
      .send({ body: 'hi' })
      .expect(404);
  });

  describe('realtime', () => {
    let server: Server;
    let io: IoServer;
    let url: string;
    const sockets: Socket[] = [];

    beforeEach(async () => {
      server = createServer(app);
      io = attachSocketServer(server);
      await new Promise<void>((resolve) => server.listen(0, resolve));
      url = `http://localhost:${(server.address() as AddressInfo).port}`;
    });

    afterEach(async () => {
      sockets.forEach((s) => s.disconnect());
      setIo(null);
      await io.close();
    });

    const connect = (cookie?: string) => {
      const socket = ioClient(url, {
        path: '/api/socket.io',
        transports: ['websocket'],
        extraHeaders: cookie ? { cookie } : {},
      });
      sockets.push(socket);
      return socket;
    };

    it('pushes new messages to participants who joined the room', async () => {
      const hospital = await registerHospital();
      const patient = await registerPatient(hospital.hospitalId);
      const { body: conversation } = await patient.agent
        .post('/api/conversations')
        .send({})
        .expect(201);

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: hospital.user.email, password: 'Password123' })
        .expect(200);
      const cookie = String(loginRes.headers['set-cookie']?.[0]).split(';')[0];

      const socket = connect(cookie);
      const joined = await new Promise<boolean>((resolve) =>
        socket.emit('conversation:join', conversation.id, resolve),
      );
      expect(joined).toBe(true);

      const received = new Promise<ChatMessage>((resolve) => socket.on('message:new', resolve));
      await patient.agent
        .post(`/api/conversations/${conversation.id}/messages`)
        .send({ body: 'Hello doctor' })
        .expect(201);
      expect(await received).toMatchObject({ body: 'Hello doctor', senderRole: 'PATIENT' });
    });

    it('rejects unauthenticated sockets', async () => {
      const socket = connect();
      const err = await new Promise<Error>((resolve) => socket.on('connect_error', resolve));
      expect(err.message).toBe('UNAUTHORIZED');
    });
  });
});
