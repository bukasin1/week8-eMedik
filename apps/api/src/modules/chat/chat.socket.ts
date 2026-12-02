import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { config } from '../../config';
import { readCookie, SESSION_COOKIE } from '../../lib/auth-token';
import { conversationRoom, setIo, type IoServer } from '../../lib/realtime';
import { resolveAuth, type AuthContext } from '../../middleware/auth';
import { findAccessibleConversation } from './chat.service';

export function attachSocketServer(httpServer: HttpServer): IoServer {
  const io: IoServer = new Server(httpServer, {
    path: '/api/socket.io',
    cors: { origin: config.CORS_ORIGINS, credentials: true },
  });

  io.use(async (socket, next) => {
    const ctx = await resolveAuth(readCookie(socket.handshake.headers.cookie, SESSION_COOKIE));
    if (!ctx) return next(new Error('UNAUTHORIZED'));
    socket.data.auth = ctx;
    next();
  });

  io.on('connection', (socket) => {
    const ctx = socket.data.auth as AuthContext;
    socket.on('conversation:join', async (conversationId, ack) => {
      const conversation = await findAccessibleConversation(ctx, conversationId);
      if (conversation) await socket.join(conversationRoom(conversation.id));
      ack?.(Boolean(conversation));
    });
    socket.on('conversation:leave', (conversationId) => {
      void socket.leave(conversationRoom(conversationId));
    });
  });

  setIo(io);
  return io;
}
