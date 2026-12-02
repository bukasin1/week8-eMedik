import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { pinoHttp } from 'pino-http';
import { config, secureCookies } from './config';
import { logger } from './lib/logger';
import { prisma } from './lib/prisma';
import { errorHandler, notFoundHandler } from './middleware/error-handler';
import { authRouter } from './modules/auth/auth.routes';
import { hospitalsRouter } from './modules/hospitals/hospitals.routes';
import { patientsRouter } from './modules/patients/patients.routes';
import { appointmentsRouter } from './modules/appointments/appointments.routes';
import { reportsRouter } from './modules/reports/reports.routes';
import { prescriptionsRouter } from './modules/prescriptions/prescriptions.routes';
import { chatRouter } from './modules/chat/chat.routes';

export function createApp() {
  const app = express();
  app.set('trust proxy', config.TRUST_PROXY);
  app.use(
    helmet({
      contentSecurityPolicy: { directives: { upgradeInsecureRequests: secureCookies ? [] : null } },
      strictTransportSecurity: secureCookies,
    }),
  );
  app.use(cors({ origin: config.CORS_ORIGINS, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use(pinoHttp({ logger }));

  const api = express.Router();
  api.get('/health', async (_req, res) => {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok' });
  });
  api.use(
    '/auth',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: config.NODE_ENV === 'production' ? 50 : 10_000,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
    }),
    authRouter,
  );
  api.use('/hospitals', hospitalsRouter);
  api.use('/patients', patientsRouter);
  api.use('/appointments', appointmentsRouter);
  api.use('/reports', reportsRouter);
  api.use('/prescriptions', prescriptionsRouter);
  api.use('/conversations', chatRouter);
  api.use(notFoundHandler);
  app.use('/api', api);

  if (config.WEB_DIST_DIR && fs.existsSync(config.WEB_DIST_DIR)) {
    const dist = path.resolve(config.WEB_DIST_DIR);
    app.use(express.static(dist, { maxAge: '1h', index: false }));
    app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
