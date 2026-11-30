import mongoose from 'mongoose';
import { env } from './env.ts';

let isConnected = false;
let lastError: string | null = null;

export async function connectDatabase(): Promise<boolean> {
  if (!env.mongoUri) {
    isConnected = false;
    lastError = 'MONGODB_URI is not configured in environment variables.';
    return false;
  }

  if (mongoose.connection.readyState === 1) {
    isConnected = true;
    lastError = null;
    return true;
  }

  try {
    await mongoose.connect(env.mongoUri, {
      dbName: 'fitforge',
      serverSelectionTimeoutMS: 8000,
    });
    isConnected = true;
    lastError = null;
    return true;
  } catch (err) {
    isConnected = false;
    lastError = err instanceof Error ? err.message : 'Failed to connect to MongoDB Atlas.';
    console.error('[FitForge DB] Connection failed:', lastError);
    return false;
  }
}

export function getDatabaseStatus() {
  const ready = mongoose.connection.readyState === 1;
  return {
    configured: Boolean(env.mongoUri),
    connected: ready && isConnected,
    error: ready ? null : lastError,
    dbName: 'fitforge',
  };
}
