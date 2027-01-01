import mongoose from 'mongoose';
import type { ShopContent } from '../config/content.js';
import { AdminUser, Pharmacist, PublishedItem, ShopProfile, StockItem, StockSnapshot, UploadBlob as UploadBlobModel } from '../models.js';
import type {
  AdminUserRecord,
  UploadBlob,
  PharmacistRecord,
  PublishedItemRecord,
  PublicStockQuery,
  PublicStockResult,
  ShopProfileRecord,
  StockItemInput,
  StockItemRecord,
  StockSnapshotRecord,
  Store,
} from './types.js';

function idOf(value: unknown): string {
  return String(value);
}

/** MongoDB .lean() returns BSON Binary for Buffer fields, not a Node Buffer. */
export function decodeUploadData(value: unknown): Buffer {
  if (Buffer.isBuffer(value)) return value;
  if (value instanceof Uint8Array) return Buffer.from(value);
  if (value && typeof value === 'object' && 'buffer' in value) {
    const inner = (value as { buffer: unknown }).buffer;
    if (inner instanceof Uint8Array) return Buffer.from(inner);
  }
  return Buffer.alloc(0);
}

function toUploadBlob(doc: Record<string, unknown>): UploadBlob {
  return {
    filename: String(doc.filename ?? ''),
    mime: String(doc.mime ?? 'application/octet-stream'),
    data: decodeUploadData(doc.data),
    createdAt: doc.createdAt instanceof Date ? doc.createdAt : new Date(),
  };
}

function toProfile(doc: Record<string, unknown>): ShopProfileRecord {
  const { name, tagline, phone, whatsapp, email, address, mapUrl, hours, licenceHolder, form20, form21,
    licenceValidTill, gst, udyam, fssai, fssaiValidTill, declaration, logo, updatedAt } = doc;
  return {
    name: String(name ?? ''),
    tagline: String(tagline ?? ''),
    phone: String(phone ?? ''),
    whatsapp: String(whatsapp ?? ''),
    email: String(email ?? ''),
    address: String(address ?? ''),
    mapUrl: String(mapUrl ?? ''),
    hours: String(hours ?? ''),
    licenceHolder: String(licenceHolder ?? ''),
    form20: String(form20 ?? ''),
    form21: String(form21 ?? ''),
    licenceValidTill: String(licenceValidTill ?? ''),
    gst: String(gst ?? ''),
    udyam: String(udyam ?? ''),
    fssai: String(fssai ?? ''),
    fssaiValidTill: String(fssaiValidTill ?? ''),
    declaration: String(declaration ?? ''),
    logo: String(logo ?? ''),
    updatedAt: updatedAt instanceof Date ? updatedAt : undefined,
  };
}

function toPharmacist(doc: Record<string, unknown>): PharmacistRecord {
  return {
    id: idOf(doc._id),
    name: String(doc.name ?? ''),
    regNo: String(doc.regNo ?? ''),
    validTill: String(doc.validTill ?? ''),
    photoUrl: String(doc.photoUrl ?? ''),
    order: Number(doc.order ?? 0),
  };
}

function toStockItem(doc: Record<string, unknown>): StockItemRecord {
  return {
    id: idOf(doc._id),
    brand: String(doc.brand ?? ''),
    salt: String(doc.salt ?? ''),
    strength: String(doc.strength ?? ''),
    form: String(doc.form ?? ''),
    pack: String(doc.pack ?? ''),
    manufacturer: String(doc.manufacturer ?? ''),
    quantity: Number(doc.quantity ?? 0),
    expiry: String(doc.expiry ?? ''),
    inStock: Boolean(doc.inStock),
  };
}

function toSnapshot(doc: Record<string, unknown>): StockSnapshotRecord {
  return {
    id: idOf(doc._id),
    version: Number(doc.version),
    publishedAt: doc.publishedAt instanceof Date ? doc.publishedAt : new Date(String(doc.publishedAt)),
    publishedBy: String(doc.publishedBy ?? ''),
    itemCount: Number(doc.itemCount ?? 0),
    isCurrent: Boolean(doc.isCurrent),
  };
}

function toPublished(doc: Record<string, unknown>): PublishedItemRecord {
  return {
    brand: String(doc.brand ?? ''),
    salt: String(doc.salt ?? ''),
    strength: String(doc.strength ?? ''),
    form: String(doc.form ?? ''),
    pack: String(doc.pack ?? ''),
    manufacturer: String(doc.manufacturer ?? ''),
    inStock: Boolean(doc.inStock),
  };
}

export class MongoStore implements Store {
  async saveUploadBlob(filename: string, mime: string, data: Buffer): Promise<void> {
    await UploadBlobModel.updateOne(
      { filename },
      { $set: { mime, data, size: data.length }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true },
    );
  }

  async getUploadBlob(filename: string): Promise<UploadBlob | null> {
    const doc = await UploadBlobModel.findOne({ filename }).lean();
    return doc ? toUploadBlob(doc as Record<string, unknown>) : null;
  }

  async listUploads(): Promise<UploadBlob[]> {
    const docs = await UploadBlobModel.find().lean();
    return docs.map((doc) => toUploadBlob(doc as Record<string, unknown>));
  }

  async ensureSeeded(content: ShopContent): Promise<void> {
    const profileCount = await ShopProfile.countDocuments();
    if (profileCount === 0) {
      const { pharmacists: _p, domain: _d, ...profile } = content;
      await ShopProfile.create(profile);
    }
    const pharmacistCount = await Pharmacist.countDocuments();
    if (pharmacistCount === 0 && content.pharmacists.length > 0) {
      await Pharmacist.insertMany(
        content.pharmacists.map((p, index) => ({ ...p, order: index })),
      );
    }
  }

  async findAdminByEmail(email: string): Promise<AdminUserRecord | null> {
    const doc = await AdminUser.findOne({ email: email.toLowerCase() }).lean();
    if (!doc) return null;
    const raw = doc as Record<string, unknown>;
    return {
      id: idOf(raw._id),
      email: String(raw.email ?? ''),
      password: String(raw.password || raw.passwordHash || ''),
      activeSessionId: (raw.activeSessionId as string | null) ?? null,
      activeSessions: Array.isArray(raw.activeSessions) ? raw.activeSessions.map(String) : [],
      createdAt: raw.createdAt instanceof Date ? raw.createdAt : new Date(),
    };
  }

  async upsertAdmin(email: string, password: string): Promise<void> {
    await AdminUser.updateOne(
      { email: email.toLowerCase() },
      {
        $set: { password, activeSessionId: null, activeSessions: [] },
        $unset: { passwordHash: '' },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true },
    );
  }

  async addSession(email: string, sessionId: string): Promise<void> {
    const doc = await AdminUser.findOne({ email: email.toLowerCase() }).lean();
    const legacy = typeof doc?.activeSessionId === 'string' && doc.activeSessionId ? [doc.activeSessionId] : [];
    const sessions = [
      ...new Set([...(Array.isArray(doc?.activeSessions) ? doc.activeSessions.map(String) : []), ...legacy]),
    ].filter((id) => id !== sessionId);
    await AdminUser.updateOne(
      { email: email.toLowerCase() },
      { $set: { activeSessionId: sessionId, activeSessions: [...sessions, sessionId].slice(-10) } },
    );
  }

  async removeSession(email: string, sessionId: string): Promise<void> {
    const doc = await AdminUser.findOne({ email: email.toLowerCase() }).lean();
    if (!doc) return;
    const remaining = (Array.isArray(doc.activeSessions) ? doc.activeSessions.map(String) : [])
      .filter((id) => id !== sessionId);
    await AdminUser.updateOne(
      { email: email.toLowerCase() },
      { $set: { activeSessions: remaining, activeSessionId: remaining.at(-1) ?? null } },
    );
  }

  async getProfile(): Promise<ShopProfileRecord> {
    const doc = await ShopProfile.findOne().lean();
    return toProfile(doc ?? {});
  }

  async updateProfile(data: ShopProfileRecord): Promise<ShopProfileRecord> {
    const { updatedAt: _updatedAt, ...fields } = data;
    const doc = await ShopProfile.findOneAndUpdate({}, { $set: fields }, { new: true, upsert: true, lean: true });
    return toProfile(doc as Record<string, unknown>);
  }

  async listPharmacists(): Promise<PharmacistRecord[]> {
    const docs = await Pharmacist.find().sort({ order: 1, createdAt: 1 }).lean();
    return docs.map((d) => toPharmacist(d as Record<string, unknown>));
  }

  async createPharmacist(data: Omit<PharmacistRecord, 'id'>): Promise<PharmacistRecord> {
    const count = await Pharmacist.countDocuments();
    const doc = await Pharmacist.create({ ...data, order: data.order || count });
    return toPharmacist(doc.toObject());
  }

  async updatePharmacist(id: string, data: Partial<Omit<PharmacistRecord, 'id'>>): Promise<PharmacistRecord | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = await Pharmacist.findByIdAndUpdate(id, { $set: data }, { new: true, lean: true });
    return doc ? toPharmacist(doc as Record<string, unknown>) : null;
  }

  async deletePharmacist(id: string): Promise<boolean> {
    if (!mongoose.isValidObjectId(id)) return false;
    const res = await Pharmacist.findByIdAndDelete(id);
    return res !== null;
  }

  async listDraftStock(): Promise<StockItemRecord[]> {
    const docs = await StockItem.find().sort({ brand: 1 }).lean();
    return docs.map((d) => toStockItem(d as Record<string, unknown>));
  }

  async getDraftById(id: string): Promise<StockItemRecord | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = await StockItem.findById(id).lean();
    return doc ? toStockItem(doc as Record<string, unknown>) : null;
  }

  async createDraft(data: StockItemInput): Promise<StockItemRecord> {
    const doc = await StockItem.create(data);
    return toStockItem(doc.toObject());
  }

  async updateDraft(id: string, data: Partial<StockItemInput>): Promise<StockItemRecord | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = await StockItem.findByIdAndUpdate(id, { $set: data }, { new: true, lean: true });
    return doc ? toStockItem(doc as Record<string, unknown>) : null;
  }

  async deleteDraft(id: string): Promise<boolean> {
    if (!mongoose.isValidObjectId(id)) return false;
    const res = await StockItem.findByIdAndDelete(id);
    return res !== null;
  }

  async deleteAllDrafts(): Promise<void> {
    await StockItem.deleteMany({});
  }

  async bulkUpdateStatus(ids: string[], inStock: boolean): Promise<number> {
    const valid = ids.filter((id) => mongoose.isValidObjectId(id));
    const res = await StockItem.updateMany({ _id: { $in: valid } }, { $set: { inStock } });
    return res.modifiedCount;
  }

  async upsertDraftMany(items: StockItemInput[]): Promise<{ upserted: number }> {
    const ops = items.map((item) => ({
      updateOne: {
        filter: { brand: item.brand, strength: item.strength, form: item.form, pack: item.pack },
        update: { $set: item },
        upsert: true,
      },
    }));
    if (ops.length) await StockItem.bulkWrite(ops, { ordered: false });
    return { upserted: items.length };
  }

  async publish(items: PublishedItemRecord[], publishedBy: string): Promise<StockSnapshotRecord> {
    const session = await mongoose.startSession();
    try {
      let result: StockSnapshotRecord | null = null;
      await session.withTransaction(async () => {
        const last = await StockSnapshot.findOne().sort({ version: -1 }).session(session);
        const version = (last?.version ?? 0) + 1;
        const [created] = await StockSnapshot.create(
          [{ version, publishedAt: new Date(), publishedBy, itemCount: items.length, isCurrent: false }],
          { session },
        );
        if (items.length) {
          await PublishedItem.insertMany(
            items.map((i) => ({ ...i, snapshotId: created._id })),
            { session },
          );
        }
        await StockSnapshot.updateMany({ _id: { $ne: created._id } }, { $set: { isCurrent: false } }).session(session);
        await StockSnapshot.updateOne({ _id: created._id }, { $set: { isCurrent: true } }).session(session);
        result = toSnapshot(created.toObject());
      });
      if (!result) throw new Error('Publish transaction did not produce a snapshot');
      return result;
    } finally {
      await session.endSession();
    }
  }

  async getLatestSnapshot(): Promise<StockSnapshotRecord | null> {
    const doc = await StockSnapshot.findOne().sort({ version: -1 }).lean();
    return doc ? toSnapshot(doc as Record<string, unknown>) : null;
  }

  async listSnapshots(): Promise<StockSnapshotRecord[]> {
    const docs = await StockSnapshot.find().sort({ version: -1 }).lean();
    return docs.map((d) => toSnapshot(d as Record<string, unknown>));
  }

  async getPublishedStock(query: PublicStockQuery): Promise<PublicStockResult> {
    const snapshot = await StockSnapshot.findOne({ isCurrent: true }).lean();
    if (!snapshot) {
      return { items: [], total: 0, page: query.page, limit: query.limit, forms: [], updatedOn: null, version: null };
    }
    const all = await PublishedItem.find({ snapshotId: snapshot._id }).lean();
    const forms = [...new Set(all.map((i) => i.form))].sort((a, b) => a.localeCompare(b));
    const needle = query.q.toLowerCase();
    const filtered = all
      .filter((i) =>
        (!needle || i.brand.toLowerCase().includes(needle) ||
          i.salt.toLowerCase().includes(needle) || i.manufacturer.toLowerCase().includes(needle)) &&
        (!query.form || i.form === query.form),
      )
      .sort((a, b) => a.brand.localeCompare(b.brand));
    const start = (query.page - 1) * query.limit;
    return {
      items: filtered.slice(start, start + query.limit).map((d) => toPublished(d as Record<string, unknown>)),
      total: filtered.length,
      page: query.page,
      limit: query.limit,
      forms,
      updatedOn: snapshot.publishedAt.toISOString(),
      version: snapshot.version,
    };
  }

  async getPublishedAll(): Promise<PublishedItemRecord[]> {
    const snapshot = await StockSnapshot.findOne({ isCurrent: true }).lean();
    if (!snapshot) return [];
    const docs = await PublishedItem.find({ snapshotId: snapshot._id }).sort({ brand: 1 }).lean();
    return docs.map((d) => toPublished(d as Record<string, unknown>));
  }
}
