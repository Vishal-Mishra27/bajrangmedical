import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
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
    store: Store;
  }
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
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
  const crossOrigin = env.CROSS_ORIGIN_API === 'true';
  return {
    httpOnly,
    // Cross-site cookies require SameSite=None; Secure.
    secure: crossOrigin || env.NODE_ENV === 'production',
    sameSite: (crossOrigin ? 'none' : 'lax') as 'none' | 'lax',
    path: '/',
    maxAge,
  };
}

export function sessionMiddleware(env: Env) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.cookies?.[CSRF_COOKIE]) {
      const token = createCsrfToken(env.CSRF_SECRET);
      res.cookie(CSRF_COOKIE, token, cookieOptions(env, false));
      req.cookies[CSRF_COOKIE] = token;
    }
    const payload = verifySessionToken(req.cookies?.[SESSION_COOKIE], env.SESSION_SECRET);
    if (!payload) return next();
    const admin = await req.store.findAdminByEmail(payload.email);
    if (admin?.activeSessionId === payload.jti) {
      req.adminEmail = payload.email;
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

/** Double-submit CSRF cookie + header, plus Origin check for browser requests. */
export function requireCsrf(env: Env) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const cookie = req.cookies?.[CSRF_COOKIE];
    const header = req.header('x-csrf-token');
    if (!cookie || !header || cookie.length !== header.length ||
        !timingSafeEqual(Buffer.from(cookie), Buffer.from(header))) {
      res.status(403).json({ error: 'CSRF token missing or invalid' });
      return;
    }
    const origin = req.header('origin');
    if (origin && env.NODE_ENV === 'production') {
      try {
        const allowed = new URL(env.PUBLIC_SITE_URL).origin;
        if (new URL(origin).origin !== allowed) {
          res.status(403).json({ error: 'Origin not allowed' });
          return;
        }
      } catch {
        res.status(403).json({ error: 'Invalid Origin' });
        return;
      }
    }
    next();
  };
}
