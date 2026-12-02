import type { Server } from 'socket.io';
import type { ChatMessage, ClientToServerEvents, ServerToClientEvents } from '@emedik/shared';

export type IoServer = Server<ClientToServerEvents, ServerToClientEvents>;

let io: IoServer | null = null;

export function setIo(server: IoServer | null) {
  io = server;
}

export const conversationRoom = (id: string) => `conversation:${id}`;

export function broadcastMessage(message: ChatMessage) {
  io?.to(conversationRoom(message.conversationId)).emit('message:new', message);
}
