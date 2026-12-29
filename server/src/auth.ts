import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { Env } from './config/env.js';
import type { Store } from './store/types.js';

export const SESSION_COOKIE = 'pharmacy_session';
export const CSRF_COOKIE = 'pharmacy_csrf';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface SessionPayload {
  email: string;
  jti: string;
  exp: number;
}

declare module 'express-serve-static-core' {
  interface Request {
    adminEmail?: string;
    adminSessionId?: string;
    store: Store;
  }
}

// Admin password is stored as plain text in DB per owner request.
// Backward compat: accept existing bcrypt hashes so deployed admins are not locked out.
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  if (typeof password !== 'string' || typeof stored !== 'string') return false;
  if (stored.startsWith('$2a$') || stored.startsWith('$2b$') || stored.startsWith('$2y$')) {
    const { default: bcrypt } = await import('bcryptjs');
    return bcrypt.compare(password, stored);
  }
  const a = Buffer.from(password);
  const b = Buffer.from(stored);
  return a.length === b.length && timingSafeEqual(a, b);
}

function sign(data: string, secret: string): string {
  return createHmac('sha256', secret).update(data).digest('base64url');
}

export function createSessionToken(email: string, jti: string, secret: string): string {
  const payload: SessionPayload = { email: email.toLowerCase(), jti, exp: Date.now() + SESSION_TTL_MS };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${encoded}.${sign(encoded, secret)}`;
}

export function verifySessionToken(token: string | undefined, secret: string): SessionPayload | null {
  if (!token) return null;
  const [encoded, signature] = token.split('.');
  if (!encoded || !signature) return null;
  const expected = sign(encoded, secret);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload.email || !payload.jti || typeof payload.exp !== 'number' || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function createCsrfToken(secret: string): string {
  return sign(randomBytes(24).toString('hex'), secret);
}

export function cookieOptions(env: Env, httpOnly: boolean, maxAge = SESSION_TTL_MS) {
  // Cross-origin clients require SameSite=None; Secure (production is HTTPS).
  const crossOrigin = env.CROSS_ORIGIN_API === 'true' || env.NODE_ENV === 'production';
  return {
    httpOnly,
    secure: crossOrigin,
    sameSite: (crossOrigin ? 'none' : 'lax') as 'none' | 'lax',
    path: '/',
    maxAge,
  };
}

/** Bearer tokens work across unrelated domains where third-party cookies are blocked. */
export function bearerToken(req: Request): string | undefined {
  const match = req.header('authorization')?.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || undefined;
}

export function sessionMiddleware(env: Env) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.cookies?.[CSRF_COOKIE]) {
      const token = createCsrfToken(env.CSRF_SECRET);
      res.cookie(CSRF_COOKIE, token, cookieOptions(env, false));
      req.cookies[CSRF_COOKIE] = token;
    }
    const payload = verifySessionToken(bearerToken(req) ?? req.cookies?.[SESSION_COOKIE], env.SESSION_SECRET);
    if (!payload) return next();
    const admin = await req.store.findAdminByEmail(payload.email);
    const valid = admin && (
      admin.activeSessions.includes(payload.jti) || admin.activeSessionId === payload.jti
    );
    if (valid) {
      req.adminEmail = payload.email;
      req.adminSessionId = payload.jti;
    }
    next();
  };
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.adminEmail) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  next();
}

/**
 * Double-submit CSRF cookie + header for cookie-based sessions.
 * Bearer tokens are not attached automatically by browsers, so they need no CSRF token;
 * login also needs none because it authenticates with email + password and creates a new session.
 */
export function requireCsrf(_env: Env) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    if (bearerToken(req) || (req.method === 'POST' && req.path === '/auth/login')) return next();
    const cookie = req.cookies?.[CSRF_COOKIE];
    const header = req.header('x-csrf-token');
    if (!cookie || !header || cookie.length !== header.length ||
        !timingSafeEqual(Buffer.from(cookie), Buffer.from(header))) {
      res.status(403).json({ error: 'CSRF token missing or invalid' });
      return;
    }
    next();
  };
}
