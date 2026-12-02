import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { config } from '../../config';
import { readCookie, SESSION_COOKIE } from '../../lib/auth-token';
import { conversationRoom, setIo, userRoom, type IoServer } from '../../lib/realtime';
import { resolveAuth, type AuthContext } from '../../middleware/auth';
import { findAccessibleConversation } from './chat.service';

export function attachSocketServer(httpServer: HttpServer): IoServer {
  const io: IoServer = new Server(httpServer, {
    path: '/api/socket.io',
    cors: { origin: config.CORS_ORIGINS, credentials: true },
  });

  const authenticate = (cookieHeader: string | undefined) =>
    resolveAuth(readCookie(cookieHeader, SESSION_COOKIE)).catch(() => null);

  io.use(async (socket, next) => {
    const ctx = await authenticate(socket.handshake.headers.cookie);
    if (!ctx) return next(new Error('UNAUTHORIZED'));
    socket.data.auth = ctx;
    next();
  });

  io.on('connection', (socket) => {
    const ctx = socket.data.auth as AuthContext;
    void socket.join(userRoom(ctx.userId));
    socket.on('conversation:join', async (conversationId, ack) => {
      try {
        // Re-check the session so expired or revoked tokens cannot join new rooms.
        const current = await authenticate(socket.handshake.headers.cookie);
        if (!current || current.userId !== ctx.userId) {
          ack?.(false);
          socket.disconnect(true);
          return;
        }
        const conversation = await findAccessibleConversation(ctx, conversationId);
        if (conversation) await socket.join(conversationRoom(conversation.id));
        ack?.(Boolean(conversation));
      } catch {
        ack?.(false);
      }
    });
    socket.on('conversation:leave', (conversationId) => {
      void socket.leave(conversationRoom(conversationId));
    });
  });

  setIo(io);
  return io;
}
