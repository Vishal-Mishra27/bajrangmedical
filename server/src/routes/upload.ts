import { randomUUID } from 'node:crypto';
import { Router, type Request } from 'express';
import multer from 'multer';
import { requireAdmin } from '../auth.js';
import type { Env } from '../config/env.js';
import { writeUploadFile } from '../config/uploads.js';
import type { Store } from '../store/types.js';

const MAX_PHOTO_BYTES = 1024 * 1024;

export function uploadRouter(env: Env): Router {
  const router = Router();
  router.use(requireAdmin);

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_PHOTO_BYTES, files: 1 },
    fileFilter: (_req, file, cb) => {
      if (file.mimetype !== 'image/jpeg' && file.mimetype !== 'image/png') {
        cb(new Error('ONLY_JPG_PNG'));
        return;
      }
      cb(null, true);
    },
  });

  /** Public absolute URL of the backend file, safe to paste anywhere. */
  function publicUrl(req: Request, filename: string): string {
    const host = req.get('host');
    const origin = host ? `${req.protocol}://${host}` : '';
    return `${origin}/uploads/${filename}`;
  }

  /** Store the image as a real file in the backend upload folder + durable DB mirror. */
  async function persist(file: Express.Multer.File, store: Store, req: Request): Promise<string> {
    const ext = file.mimetype === 'image/png' ? '.png' : '.jpg';
    const filename = `image-${randomUUID()}${ext}`;
    writeUploadFile(env, filename, file.buffer);
    await store.saveUploadBlob(filename, file.mimetype, file.buffer);
    return publicUrl(req, filename);
  }

  // Generic image upload (logo, banner, etc.). Returns a URL that can be saved in DB.
  router.post('/upload/image', upload.single('file'), async (req, res, next) => {
    try {
      if (!req.file) { res.status(400).json({ error: 'Upload a JPG or PNG image (max 1 MB)' }); return; }
      res.json({ url: await persist(req.file, req.store, req) });
    } catch (err) { next(err); }
  });

  router.post('/pharmacists/:id/photo', upload.single('photo'), async (req, res, next) => {
    try {
      if (!req.file) { res.status(400).json({ error: 'Upload a JPG or PNG photo (max 1 MB)' }); return; }
      const photoUrl = await persist(req.file, req.store, req);
      const updated = await req.store.updatePharmacist(req.params.id, { photoUrl });
      if (!updated) { res.status(404).json({ error: 'Pharmacist not found' }); return; }
      res.json(updated);
    } catch (err) { next(err); }
  });

  router.get('/uploads', async (req, res, next) => {
    try {
      const blobs = await req.store.listUploads();
      res.json({
        files: blobs.map((b) => ({
          url: publicUrl(req, b.filename),
          size: b.data.length,
          createdAt: b.createdAt,
        })),
      });
    } catch (err) { next(err); }
  });

  return router;
}
