import { createServer } from 'node:http';
import { config } from './config';
import { createApp } from './app';
import { logger } from './lib/logger';
import { prisma } from './lib/prisma';
import { attachSocketServer } from './modules/chat/chat.socket';

const httpServer = createServer(createApp());
const io = attachSocketServer(httpServer);

httpServer.listen(config.PORT, () => {
  logger.info(`eMedik API listening on http://localhost:${config.PORT}`);
});

async function shutdown(signal: string) {
  logger.info(`${signal} received, shutting down`);
  await io.close();
  httpServer.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
