import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createApp } from './server/app.ts';
import { env } from './server/config/env.ts';
import { connectDatabase, getDatabaseStatus } from './server/config/db.ts';
import { ensureEnvAdminIfConfigured, seedCatalogIfNeeded } from './server/utils/seedData.ts';
import { startReminderScheduler } from './server/jobs/reminderScheduler.ts';

async function startServer() {
  const app = createApp();

  // Connect MongoDB Atlas & seed catalogs if configured
  const connected = await connectDatabase();
  if (connected) {
    await seedCatalogIfNeeded();
    await ensureEnvAdminIfConfigured();
    startReminderScheduler();
    console.log('[FitForge] Connected to MongoDB Atlas (db: fitforge) and initialized scheduler.');
  } else {
    console.warn('[FitForge] Started without active MongoDB Atlas connection. Configure MONGODB_URI in .env or Secrets.');
  }

  // Mount Vite in dev or serve built SPA in production
  const isProd = env.nodeEnv === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist/index.html'));
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(env.port, '0.0.0.0', () => {
    console.log(`[FitForge] Server listening on http://0.0.0.0:${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('[FitForge] Fatal startup error:', err);
  process.exit(1);
});
