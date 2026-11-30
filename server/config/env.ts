import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const runtimeFallbackJwtSecret = crypto.randomBytes(32).toString('hex');
const configuredJwtSecret = (process.env.JWT_SECRET || '').trim();

if ((process.env.NODE_ENV === 'production' || process.env.CONTEXT === 'production') && !configuredJwtSecret) {
  throw new Error('JWT_SECRET must be configured in production.');
}

export const env = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret: configuredJwtSecret || runtimeFallbackJwtSecret,
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  appUrl: (process.env.APP_URL || 'http://localhost:3000').trim(),
  corsOrigin: (process.env.CORS_ORIGIN || '').trim(),
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  adminPassword: (process.env.ADMIN_PASSWORD || '').trim(),
  adminName: (process.env.ADMIN_NAME || 'FitForge Admin').trim(),
};
