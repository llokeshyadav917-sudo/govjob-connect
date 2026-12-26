import { randomUUID } from 'node:crypto';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { createAdminJobsRouter } from './modules/admin/admin.routes.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createJobsRouter } from './modules/jobs/jobs.routes.js';
import { createSavedJobsRouter } from './modules/saved-jobs/saved-jobs.routes.js';
import { createAlertPreferencesRouter } from './modules/users/alert-preferences.routes.js';
import { isDatabaseReady } from './shared/database.js';
import { AppError, errorHandler, notFoundHandler } from './shared/errors.js';

export function createApp() {
  const app = express();
  const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim());

  app.disable('x-powered-by');
  app.use((req, res, next) => {
    req.id = randomUUID();
    res.setHeader('X-Request-Id', req.id);
    next();
  });
  app.use(helmet());
  app.use(cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new AppError(403, 'ORIGIN_NOT_ALLOWED', 'Origin is not allowed.'));
    }
  }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/v1/health/live', (_req, res) => {
    res.json({ data: { status: 'ok' } });
  });

  app.get('/api/v1/health/ready', (_req, res) => {
    const ready = isDatabaseReady();
    res.status(ready ? 200 : 503).json({
      data: { status: ready ? 'ready' : 'not_ready' }
    });
  });

  app.use('/api/v1/jobs', createJobsRouter());
  app.use('/api/v1/auth', createAuthRouter());
  app.use('/api/v1/users/me/saved-jobs', createSavedJobsRouter());
  app.use('/api/v1/users/me/alert-preferences', createAlertPreferencesRouter());
  app.use('/api/v1/admin', createAdminJobsRouter());
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
