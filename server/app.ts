import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.ts';
import { getDatabaseStatus } from './config/db.ts';

import authRoutes from './routes/authRoutes.ts';
import userRoutes from './routes/userRoutes.ts';
import exerciseRoutes from './routes/exerciseRoutes.ts';
import workoutRoutes from './routes/workoutRoutes.ts';
import nutritionRoutes from './routes/nutritionRoutes.ts';
import recoveryRoutes from './routes/recoveryRoutes.ts';
import metricsRoutes from './routes/metricsRoutes.ts';
import analyticsRoutes from './routes/analyticsRoutes.ts';
import notificationRoutes from './routes/notificationRoutes.ts';
import aiCoachRoutes from './routes/aiCoachRoutes.ts';
import adminRoutes from './routes/adminRoutes.ts';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );

  const allowedOrigins = new Set(
    [env.appUrl, env.corsOrigin, 'http://localhost:3000', 'http://127.0.0.1:3000'].filter(Boolean)
  );

  app.use(
    cors((req, callback) => {
      const origin = req.header('origin');
      const host = req.header('x-forwarded-host') || req.header('host');
      const protocol = req.header('x-forwarded-proto')?.split(',')[0] || req.protocol;
      const requestOrigin = host ? `${protocol}://${host}` : '';
      callback(null, {
        origin: !origin || allowedOrigins.has(origin) || origin === requestOrigin,
        credentials: true,
      });
    })
  );

  app.use(express.json({ limit: '1mb' }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many authentication requests. Please wait a few minutes.' },
  });

  const aiLimiter = rateLimit({
    windowMs: 5 * 60 * 1000,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'AI Coach rate limit reached. Please pause briefly.' },
  });

  app.get('/api/health', (_req, res) => {
    const dbStatus = getDatabaseStatus();
    res.json({
      success: true,
      service: 'FitForge API',
      database: {
        configured: dbStatus.configured,
        connected: dbStatus.connected,
        error: dbStatus.connected ? null : 'Database connection is unavailable.',
        dbName: dbStatus.dbName,
      },
      aiCoachConfigured: Boolean(env.geminiApiKey),
    });
  });

  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/user', userRoutes);
  app.use('/api/exercises', exerciseRoutes);
  app.use('/api/workouts', workoutRoutes);
  app.use('/api/nutrition', nutritionRoutes);
  app.use('/api/recovery', recoveryRoutes);
  app.use('/api/metrics', metricsRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/ai-coach', aiLimiter, aiCoachRoutes);
  app.use('/api/admin', adminRoutes);

  return app;
}
