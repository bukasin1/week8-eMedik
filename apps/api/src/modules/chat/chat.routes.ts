import { Router } from 'express';
import { z } from 'zod';
import { sendMessageSchema, startConversationSchema } from '@emedik/shared';
import type { ChatMessage, Paginated } from '@emedik/shared';
import { prisma } from '../../lib/prisma';
import { auth, requireAuth } from '../../middleware/auth';
import { body, query } from '../../middleware/validate';
import { badRequest, notFound } from '../../lib/errors';
import { assertPatientOfHospital } from '../../lib/access';
import { broadcastMessage } from '../../lib/realtime';
import {
  conversationInclude,
  messageInclude,
  toChatMessage,
  toConversation,
} from '../../lib/serializers';
import { findAccessibleConversation } from './chat.service';

export const chatRouter = Router();
chatRouter.use(requireAuth);

chatRouter.get('/', async (req, res) => {
  const ctx = auth(req);
  const conversations = await prisma.conversation.findMany({
    where: ctx.role === 'PATIENT' ? { patientId: ctx.patientId } : { hospitalId: ctx.hospitalId },
    include: conversationInclude,
    orderBy: { updatedAt: 'desc' },
  });
  res.json({ items: conversations.map(toConversation) });
});

chatRouter.post('/', async (req, res) => {
  const ctx = auth(req);
  const input = body(req, startConversationSchema);
  let patientId: string;
  let hospitalId: string;
  if (ctx.role === 'PATIENT') {
    patientId = ctx.patientId!;
    hospitalId = ctx.patientHospitalId!;
  } else {
    if (!input.patientId) throw badRequest('Validation failed', { patientId: ['Required'] });
    await assertPatientOfHospital(input.patientId, ctx.hospitalId!);
    patientId = input.patientId;
    hospitalId = ctx.hospitalId!;
  }
  const conversation = await prisma.conversation.upsert({
    where: { patientId_hospitalId: { patientId, hospitalId } },
    create: { patientId, hospitalId },
    update: {},
    include: conversationInclude,
  });
  res.status(201).json(toConversation(conversation));
});

const PAGE_SIZE = 30;
const messagesQuery = z.object({
  before: z.string().datetime().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(PAGE_SIZE),
});

chatRouter.get('/:id/messages', async (req, res) => {
  const conversation = await findAccessibleConversation(auth(req), req.params.id);
  if (!conversation) throw notFound('Conversation');
  const q = query(req, messagesQuery);
  const rows = await prisma.message.findMany({
    where: {
      conversationId: conversation.id,
      ...(q.before && { createdAt: { lt: new Date(q.before) } }),
    },
    include: messageInclude,
    orderBy: { createdAt: 'desc' },
    take: q.limit + 1,
  });
  const hasMore = rows.length > q.limit;
  const page = rows.slice(0, q.limit);
  const result: Paginated<ChatMessage> = {
    items: page.reverse().map(toChatMessage),
    nextCursor: hasMore ? (page[0]?.createdAt.toISOString() ?? null) : null,
  };
  res.json(result);
});

chatRouter.post('/:id/messages', async (req, res) => {
  const ctx = auth(req);
  const conversation = await findAccessibleConversation(ctx, req.params.id);
  if (!conversation) throw notFound('Conversation');
  const input = body(req, sendMessageSchema);
  const [message] = await prisma.$transaction([
    prisma.message.create({
      data: { conversationId: conversation.id, senderId: ctx.userId, body: input.body },
      include: messageInclude,
    }),
    prisma.conversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date() },
    }),
  ]);
  const dto = toChatMessage(message);
  broadcastMessage(dto);
  res.status(201).json(dto);
});
