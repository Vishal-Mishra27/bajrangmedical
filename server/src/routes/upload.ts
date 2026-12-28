import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { requireAdmin } from '../auth.js';
import type { Env } from '../config/env.js';

const MAX_PHOTO_BYTES = 1024 * 1024;

export function uploadRouter(env: Env): Router {
  const router = Router();
  router.use(requireAdmin);
  const dir = resolve(process.cwd(), env.UPLOAD_DIR);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, dir),
    filename: (_req, file, cb) => {
      const ext = file.mimetype === 'image/png' ? '.png' : '.jpg';
      cb(null, `image-${randomUUID()}${ext}`);
    },
  });
  const fileFilter: multer.Options['fileFilter'] = (_req, file, cb) => {
    if (file.mimetype !== 'image/jpeg' && file.mimetype !== 'image/png') {
      cb(new Error('ONLY_JPG_PNG'));
      return;
    }
    cb(null, true);
  };
  const upload = multer({ storage, limits: { fileSize: MAX_PHOTO_BYTES, files: 1 }, fileFilter });

  // Generic image upload (logo, etc.). Returns a URL that can be saved in profile fields.
  router.post('/upload/image', upload.single('file'), async (req, res) => {
    if (!req.file) { res.status(400).json({ error: 'Upload a JPG or PNG image (max 1 MB)' }); return; }
    res.json({ url: `/uploads/${req.file.filename}` });
  });

  router.post('/pharmacists/:id/photo', upload.single('photo'), async (req, res, next) => {
    try {
      if (!req.file) { res.status(400).json({ error: 'Upload a JPG or PNG photo (max 1 MB)' }); return; }
      const photoUrl = `/uploads/${req.file.filename}`;
      const updated = await req.store.updatePharmacist(req.params.id, { photoUrl });
      if (!updated) { res.status(404).json({ error: 'Pharmacist not found' }); return; }
      res.json(updated);
    } catch (err) { next(err); }
  });

  return router;
}
