import { Router } from 'express';
import multer from 'multer';
import { requireAdmin } from '../auth.js';
import { bulkStatusSchema, importConfirmSchema, publicStockQuerySchema, stockItemSchema, stockUpdateSchema } from '../schemas.js';
import { escapeFormulaCell, generateStockPdf, parseStockFile, toPublishedItem } from '../stock.js';
import type { Store } from '../store/types.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

const TEMPLATE_HEADERS = ['brand', 'salt', 'strength', 'form', 'pack', 'manufacturer', 'quantity', 'expiry', 'inStock'];

export function publicStockRouter(store: Store): Router {
  const router = Router();

  router.get('/stock', async (req, res, next) => {
    try {
      const query = publicStockQuerySchema.parse(req.query);
      res.json(await store.getPublishedStock(query));
    } catch (err) { next(err); }
  });

  router.get('/stock/meta', async (_req, res, next) => {
    try {
      const [snapshot, result, profile] = await Promise.all([
        store.getLatestSnapshot(),
        store.getPublishedStock({ q: '', form: '', page: 1, limit: 1 }),
        store.getProfile(),
      ]);
      const days = snapshot ? Math.floor((Date.now() - snapshot.publishedAt.getTime()) / 86_400_000) : null;
      res.json({
        updatedOn: snapshot?.publishedAt.toISOString() ?? null,
        version: snapshot?.version ?? null,
        publishedBy: snapshot?.publishedBy ?? null,
        itemCount: snapshot?.itemCount ?? 0,
        forms: result.forms,
        daysSincePublish: days,
        publishReminder: days === null || days >= 7,
        updateDay: 'Sunday',
        shopName: profile.name,
      });
    } catch (err) { next(err); }
  });

  router.get('/stock/pdf', async (_req, res, next) => {
    try {
      const [snapshot, items, profile] = await Promise.all([
        store.getLatestSnapshot(),
        store.getPublishedAll(),
        store.getProfile(),
      ]);
      const pdf = await generateStockPdf(items, snapshot?.publishedAt.toISOString() ?? null, profile.name);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="medicine-stock.pdf"');
      res.send(pdf);
    } catch (err) { next(err); }
  });

  return router;
}

export function adminStockRouter(store: Store): Router {
  const router = Router();
  router.use(requireAdmin);

  router.get('/stock', async (_req, res, next) => {
    try {
      res.json(await store.listDraftStock());
    } catch (err) { next(err); }
  });

  router.post('/stock', async (req, res, next) => {
    try {
      const data = stockItemSchema.parse(req.body);
      const created = await store.createDraft(data);
      res.status(201).json(created);
    } catch (err) { next(err); }
  });

  router.patch('/stock/:id', async (req, res, next) => {
    try {
      const data = stockUpdateSchema.parse(req.body);
      const updated = await store.updateDraft(req.params.id, data);
      if (!updated) { res.status(404).json({ error: 'Stock item not found' }); return; }
      res.json(updated);
    } catch (err) { next(err); }
  });

  router.delete('/stock/:id', async (req, res, next) => {
    try {
      const ok = await store.deleteDraft(req.params.id);
      if (!ok) { res.status(404).json({ error: 'Stock item not found' }); return; }
      res.status(204).end();
    } catch (err) { next(err); }
  });

  router.post('/stock/bulk-status', async (req, res, next) => {
    try {
      const { ids, inStock } = bulkStatusSchema.parse(req.body);
      const updated = await store.bulkUpdateStatus(ids, inStock);
      res.json({ updated });
    } catch (err) { next(err); }
  });

  router.get('/stock/import/template', (_req, res) => {
    const csv = TEMPLATE_HEADERS.join(',') + '\n' + TEMPLATE_HEADERS.map(() => '').join(',') + '\n';
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="stock-import-template.csv"');
    res.send('\ufeff' + csv);
  });

  router.post('/stock/import', upload.single('file'), (req, res, next) => {
    try {
      if (!req.file) { res.status(400).json({ error: 'Upload an .xlsx or .csv file (max 5 MB)' }); return; }
      const preview = parseStockFile(req.file.buffer, req.file.originalname);
      res.json(preview);
    } catch (err) {
      if (err instanceof Error && err.message === 'UNSUPPORTED_FILE') {
        res.status(400).json({ error: 'Only .xlsx and .csv files are supported' });
        return;
      }
      if (err instanceof Error && err.message === 'FILE_TOO_LARGE') {
        res.status(413).json({ error: 'File exceeds 5 MB limit' });
        return;
      }
      if (err instanceof Error && err.message === 'EMPTY_FILE') {
        res.status(400).json({ error: 'File has no data rows' });
        return;
      }
      next(err);
    }
  });

  router.post('/stock/import/confirm', async (req, res, next) => {
    try {
      // Escape formula-like values defensively even when the client sends JSON rows.
      const { mode, items } = importConfirmSchema.parse(req.body);
      const safeItems = items.map((item) => ({
        ...item,
        brand: escapeFormulaCell(item.brand),
        salt: escapeFormulaCell(item.salt),
        strength: escapeFormulaCell(item.strength),
        form: escapeFormulaCell(item.form),
        pack: escapeFormulaCell(item.pack),
        manufacturer: escapeFormulaCell(item.manufacturer),
      }));
      if (mode === 'replace') await store.deleteAllDrafts();
      const result = await store.upsertDraftMany(safeItems);
      res.json({ ok: true, mode, ...result });
    } catch (err) { next(err); }
  });

  router.post('/stock/publish', async (req, res, next) => {
    try {
      const drafts = await store.listDraftStock();
      const items = drafts.map(toPublishedItem);
      const snapshot = await store.publish(items, req.adminEmail ?? 'admin');
      res.json(snapshot);
    } catch (err) { next(err); }
  });

  router.get('/snapshots', async (_req, res, next) => {
    try {
      res.json(await store.listSnapshots());
    } catch (err) { next(err); }
  });

  return router;
}
