import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.ts';
import { getDatabaseStatus } from '../config/db.ts';
import { User, type IUser } from '../models/User.ts';

export const SESSION_COOKIE_NAME = 'fitforge_session';

export interface AuthPayload {
  userId: string;
  role: 'user' | 'admin';
}

export interface AuthenticatedRequest extends Request {
  user?: IUser;
  auth?: AuthPayload;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    if (key) result[key] = val;
  }
  return result;
}

export function signAuthToken(user: IUser): string {
  return jwt.sign(
    {
      userId: user._id.toString(),
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: '7d' }
  );
}

export function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    partitioned: isHttps,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearSessionCookie(req: Request, res: Response): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    partitioned: isHttps,
    path: '/',
  });
}

export function requireDbConnection(_req: Request, res: Response, next: NextFunction) {
  const status = getDatabaseStatus();
  if (!status.connected) {
    return res.status(503).json({
      success: false,
      code: 'DB_UNAVAILABLE',
      message: status.configured
        ? 'Database connection is unavailable. Verify your MONGODB_URI and Atlas network access.'
        : 'MONGODB_URI is not configured. Add your MongoDB Atlas connection string in .env or Secrets.',
    });
  }
  return next();
}

export async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const dbStatus = getDatabaseStatus();
  if (!dbStatus.connected) {
    return res.status(503).json({
      success: false,
      code: 'DB_UNAVAILABLE',
      message: 'Database connection is required for authentication.',
    });
  }

  let token: string | undefined;
  let usedCookie = false;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else {
    const cookies = parseCookies(req.headers.cookie);
    if (cookies[SESSION_COOKIE_NAME]) {
      token = cookies[SESSION_COOKIE_NAME];
      usedCookie = true;
    }
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please sign in.',
    });
  }

  // CSRF check when authenticating state-changing methods via cookie without Bearer header
  if (usedCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())) {
    const hasCustomHeader = req.headers['x-requested-with'] === 'XMLHttpRequest';
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString();
    const originMatches =
      typeof origin === 'string' && host && (origin.includes(host) || (env.appUrl && origin.startsWith(env.appUrl)));
    if (!hasCustomHeader && !originMatches) {
      return res.status(403).json({
        success: false,
        message: 'Cross-site state-changing request rejected.',
      });
    }
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as AuthPayload;
    const user = await User.findById(decoded.userId).select('-passwordHash -resetTokenHash');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Session invalid. Account not found.' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({
        success: false,
        message: 'This account has been suspended. Contact an administrator.',
      });
    }
    req.user = user;
    req.auth = { userId: user._id.toString(), role: user.role };
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Session expired or invalid. Please sign in again.',
    });
  }
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Administrator privileges required.',
    });
  }
  return next();
}
