import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import QRCode from 'qrcode';
import rateLimit from 'express-rate-limit';
import { ZodError } from 'zod';
import {
  CSRF_COOKIE,
  cookieOptions,
  createCsrfToken,
  createSessionToken,
  requireAdmin,
  requireCsrf,
  sessionMiddleware,
  verifyPassword,
} from './auth.js';
import type { Env } from './config/env.js';
import { ensureUploadDir, hasValidUploadFile, SAFE_UPLOAD_NAME } from './config/uploads.js';
import { adminStockRouter, publicStockRouter } from './routes/stock.js';
import { uploadRouter } from './routes/upload.js';
import { changePasswordSchema, loginSchema, pharmacistSchema, profileSchema } from './schemas.js';
import type { Store } from './store/types.js';

export function createApp(env: Env, store: Store) {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({
    contentSecurityPolicy: false,
    // Any separately hosted client must be able to show /api/qr and /uploads photos.
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }));
  // CORS open to all origins (website + Admin can be hosted anywhere).
  // Admin mutations remain protected by authentication + double-submit CSRF token.
  app.use((req, res, next) => {
    const origin = req.header('origin');
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader(
        'Access-Control-Allow-Headers',
        req.header('access-control-request-headers') || 'Content-Type, X-CSRF-Token',
      );
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    }
    if (req.method === 'OPTIONS') { res.sendStatus(204); return; }
    next();
  });
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use((req, _res, next) => {
    req.store = store;
    next();
  });
  // Serve physical files from the backend upload folder, restoring from the DB mirror if a deploy wiped the disk.
  app.get('/uploads/:filename', async (req, res, next) => {
    const filename = req.params.filename;
    if (!SAFE_UPLOAD_NAME.test(filename)) { res.status(404).end(); return; }
    try {
      const path = resolve(ensureUploadDir(env), filename);
      if (!hasValidUploadFile(path)) {
        const blob = await req.store.getUploadBlob(filename);
        if (!blob || blob.data.length === 0) { res.status(404).end(); return; }
        writeFileSync(path, blob.data);
      }
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.sendFile(path);
    } catch (err) { next(err); }
  });

  app.use('/api', sessionMiddleware(env));
  // Unauthenticated admin requests return 401 before CSRF checks.
  app.use('/api/admin', (req, res, next) => {
    if (!req.adminEmail) { res.status(401).json({ error: 'Authentication required' }); return; }
    next();
  });
  app.use('/api', requireCsrf(env));

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many login attempts. Try again later.' },
  });

  // A separately hosted client cannot read this origin's cookie, so it gets the CSRF token here (CORS limits who can read it).
  app.get('/api/health', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ status: 'ok', csrfToken: req.cookies[CSRF_COOKIE] });
  });
  app.get('/api/dev-status', (_req, res) => res.json({
    devPreview: env.NODE_ENV !== 'production',
    memoryStore: env.USE_MEMORY_DB === 'true',
  }));

  app.get('/api/qr', async (req, res, next) => {
    try {
      const configured = env.PUBLIC_SITE_URL;
      let target = configured;
      const site = typeof req.query.site === 'string' ? req.query.site.trim() : '';
      if (site) {
        let parsed: URL | null = null;
        try { parsed = new URL(site); } catch { /* ignore invalid target */ }
        const configuredUrl = new URL(configured);
        const isLocalhost = /^(localhost|127\.0\.0\.1)$/i.test(configuredUrl.hostname);
        if (
          parsed &&
          (parsed.protocol === 'https:' || isLocalhost) &&
          !parsed.search &&
          !parsed.hash &&
          (isLocalhost || parsed.host === configuredUrl.host)
        ) {
          target = parsed.origin;
        }
      }
      const svg = await QRCode.toString(target, {
        type: 'svg',
        errorCorrectionLevel: 'M',
        margin: 1,
        color: { dark: '#10241F', light: '#FFFFFF' },
      });
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      // Avoid browsers serving a stale cached QR with a localhost URL.
      res.setHeader('Cache-Control', 'no-store');
      res.send(svg);
    } catch (err) { next(err); }
  });

  /** Make stored /uploads/... references absolute, so copying the URL anywhere shows the image. */
  function publicAssetUrl(req: Request, value: string): string {
    if (!value.startsWith('/uploads/')) return value;
    const host = req.get('host');
    return host ? `${req.protocol}://${host}${value}` : value;
  }

  function publicProfile(req: Request, profile: Awaited<ReturnType<Store['getProfile']>>) {
    return { ...profile, logo: publicAssetUrl(req, profile.logo) };
  }

  function publicPharmacist(req: Request, pharmacist: Awaited<ReturnType<Store['listPharmacists']>>[number]) {
    return { ...pharmacist, photoUrl: publicAssetUrl(req, pharmacist.photoUrl) };
  }

  app.use('/api', publicStockRouter(store));

  // Public profile & pharmacists
  app.get('/api/profile', async (req, res, next) => {
    try {
      res.json(publicProfile(req, await store.getProfile()));
    } catch (err) { next(err); }
  });

  app.get('/api/pharmacists', async (req, res, next) => {
    try {
      res.json((await store.listPharmacists()).map((p) => publicPharmacist(req, p)));
    } catch (err) { next(err); }
  });

  // Authentication
  app.post('/api/auth/login', loginLimiter, async (req, res, next) => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      const admin = await store.findAdminByEmail(email);
      if (!admin || !(await verifyPassword(password, admin.password))) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }
      const jti = createCsrfToken(env.SESSION_SECRET);
      await store.addSession(email, jti);
      const token = createSessionToken(email, jti, env.SESSION_SECRET);
      res.cookie('pharmacy_session', token, cookieOptions(env, true));
      res.json({ ok: true, email, token });
    } catch (err) { next(err); }
  });

  app.post('/api/auth/logout', async (req, res, next) => {
    try {
      if (req.adminEmail && req.adminSessionId) await store.removeSession(req.adminEmail, req.adminSessionId);
      res.clearCookie('pharmacy_session', cookieOptions(env, true, 0));
      res.json({ ok: true });
    } catch (err) { next(err); }
  });

  app.get('/api/auth/me', (req, res) => {
    res.json({ authenticated: Boolean(req.adminEmail), email: req.adminEmail ?? null });
  });

  app.post('/api/admin/password', requireAdmin, async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
      const admin = await store.findAdminByEmail(req.adminEmail!);
      if (!admin || !(await verifyPassword(currentPassword, admin.password))) {
        res.status(400).json({ error: 'Current password is incorrect' });
        return;
      }
      await store.upsertAdmin(req.adminEmail!, newPassword);
      const jti = createCsrfToken(env.SESSION_SECRET);
      await store.addSession(req.adminEmail!, jti);
      const token = createSessionToken(req.adminEmail!, jti, env.SESSION_SECRET);
      res.cookie('pharmacy_session', token, cookieOptions(env, true));
      res.json({ ok: true, token });
    } catch (err) { next(err); }
  });

  // Admin profile & pharmacists
  app.put('/api/admin/profile', requireAdmin, async (req, res, next) => {
    try {
      const data = profileSchema.parse(req.body);
      res.json(publicProfile(req, await store.updateProfile(data)));
    } catch (err) { next(err); }
  });

  app.get('/api/admin/pharmacists', requireAdmin, async (req, res, next) => {
    try {
      res.json((await store.listPharmacists()).map((p) => publicPharmacist(req, p)));
    } catch (err) { next(err); }
  });

  app.post('/api/admin/pharmacists', requireAdmin, async (req, res, next) => {
    try {
      const data = pharmacistSchema.parse(req.body);
      const existing = await store.listPharmacists();
      const created = await store.createPharmacist({ ...data, order: data.order ?? existing.length });
      res.status(201).json(publicPharmacist(req, created));
    } catch (err) { next(err); }
  });

  app.patch('/api/admin/pharmacists/:id', requireAdmin, async (req, res, next) => {
    try {
      const data = pharmacistSchema.partial().parse(req.body);
      const updated = await store.updatePharmacist(req.params.id, data);
      if (!updated) { res.status(404).json({ error: 'Pharmacist not found' }); return; }
      res.json(publicPharmacist(req, updated));
    } catch (err) { next(err); }
  });

  app.delete('/api/admin/pharmacists/:id', requireAdmin, async (req, res, next) => {
    try {
      const ok = await store.deletePharmacist(req.params.id);
      if (!ok) { res.status(404).json({ error: 'Pharmacist not found' }); return; }
      res.status(204).end();
    } catch (err) { next(err); }
  });

  app.use('/api/admin', adminStockRouter(store));
  app.use('/api/admin', uploadRouter(env));

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'File too large' : err.message });
      return;
    }
    if (err instanceof Error && err.message === 'ONLY_JPG_PNG') {
      res.status(400).json({ error: 'Only JPG and PNG photos are accepted' });
      return;
    }
    if (err instanceof ZodError) {
      res.status(400).json({ error: 'Validation failed', issues: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) });
      return;
    }
    if (err instanceof Error && err.message === 'DUPLICATE_STOCK_ITEM') {
      res.status(409).json({ error: 'This item already exists (brand + strength + form + pack)' });
      return;
    }
    if (typeof err === 'object' && err !== null && 'code' in err && err.code === 11000) {
      res.status(409).json({ error: 'Duplicate record' });
      return;
    }
    console.error('API error:', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
