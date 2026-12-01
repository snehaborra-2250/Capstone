import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { createApp } from './backend/app.js';
import { connectDB } from './backend/config/db.js';
import { sweepAllExpiredCodes } from './backend/utils/dataStore.js';

dotenv.config();

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  await connectDB();
  await sweepAllExpiredCodes().catch((err) =>
    console.error('[BarCodeX] Initial expiry sweep failed:', err)
  );

  // Optional periodic background expiry cleanup every 60 seconds
  setInterval(() => {
    sweepAllExpiredCodes().catch((err) =>
      console.error('[BarCodeX] Background expiry sweep failed:', err)
    );
  }, 60_000).unref();

  const app = createApp();
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.resolve(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[BarCodeX] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[BarCodeX] Fatal startup error:', err);
  process.exit(1);
});
