import type { ShopContent } from '../config/content.js';
import type {
  UploadBlob,
  AdminUserRecord,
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

function matchesQuery(item: PublishedItemRecord, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  return (
    item.brand.toLowerCase().includes(needle) ||
    item.salt.toLowerCase().includes(needle) ||
    item.manufacturer.toLowerCase().includes(needle)
  );
}

function draftKey(item: Pick<StockItemInput, 'brand' | 'strength' | 'form' | 'pack'>): string {
  return [item.brand, item.strength, item.form, item.pack].map((v) => v.trim().toLowerCase()).join('|');
}

/** Development / test-only store. Production always uses MongoDB (see mongo.ts). */
export class MemoryStore implements Store {
  private seq = 1;
  private admins = new Map<string, AdminUserRecord>();
  private profile: ShopProfileRecord | null = null;
  private pharmacists: PharmacistRecord[] = [];
  private drafts = new Map<string, StockItemRecord>();
  private snapshots: StockSnapshotRecord[] = [];
  private published = new Map<string, PublishedItemRecord[]>();
  private uploads = new Map<string, UploadBlob>();

  private nextId(): string {
    return `m_${this.seq++}`;
  }

  async saveUploadBlob(filename: string, mime: string, data: Buffer): Promise<void> {
    this.uploads.set(filename, { filename, mime, data: Buffer.from(data), createdAt: new Date() });
  }

  async getUploadBlob(filename: string): Promise<UploadBlob | null> {
    return this.uploads.get(filename) ?? null;
  }

  async listUploads(): Promise<UploadBlob[]> {
    return [...this.uploads.values()];
  }

  async ensureSeeded(content: ShopContent): Promise<void> {
    if (!this.profile) {
      const { pharmacists: _p, domain: _d, fssaiValidTill, ...profile } = content;
      this.profile = { ...profile, fssaiValidTill };
    }
    if (this.pharmacists.length === 0) {
      this.pharmacists = content.pharmacists.map((p, index) => ({
        id: this.nextId(),
        name: p.name,
        regNo: p.regNo,
        validTill: p.validTill,
        photoUrl: p.photoUrl,
        order: index,
      }));
    }
  }

  async findAdminByEmail(email: string): Promise<AdminUserRecord | null> {
    return this.admins.get(email.toLowerCase()) ?? null;
  }

  async upsertAdmin(email: string, password: string): Promise<void> {
    const key = email.toLowerCase();
    const existing = this.admins.get(key);
    this.admins.set(key, existing
      ? { ...existing, password, activeSessionId: null, activeSessions: [] }
      : { id: this.nextId(), email: key, password, activeSessionId: null, activeSessions: [], createdAt: new Date() });
  }

  async addSession(email: string, sessionId: string): Promise<void> {
    const admin = this.admins.get(email.toLowerCase());
    if (!admin) return;
    admin.activeSessionId = sessionId;
    admin.activeSessions = [...admin.activeSessions.filter((id) => id !== sessionId), sessionId].slice(-10);
  }

  async removeSession(email: string, sessionId: string): Promise<void> {
    const admin = this.admins.get(email.toLowerCase());
    if (!admin) return;
    admin.activeSessions = admin.activeSessions.filter((id) => id !== sessionId);
    if (admin.activeSessionId === sessionId) admin.activeSessionId = admin.activeSessions.at(-1) ?? null;
  }

  async getProfile(): Promise<ShopProfileRecord> {
    if (!this.profile) throw new Error('Profile not seeded');
    return { ...this.profile };
  }

  async updateProfile(data: ShopProfileRecord): Promise<ShopProfileRecord> {
    this.profile = { ...data, updatedAt: new Date() };
    return { ...this.profile };
  }

  async listPharmacists(): Promise<PharmacistRecord[]> {
    return [...this.pharmacists].sort((a, b) => a.order - b.order).map((p) => ({ ...p }));
  }

  async createPharmacist(data: Omit<PharmacistRecord, 'id'>): Promise<PharmacistRecord> {
    const created: PharmacistRecord = { ...data, id: this.nextId() };
    this.pharmacists.push(created);
    return { ...created };
  }

  async updatePharmacist(id: string, data: Partial<Omit<PharmacistRecord, 'id'>>): Promise<PharmacistRecord | null> {
    const found = this.pharmacists.find((p) => p.id === id);
    if (!found) return null;
    Object.assign(found, data);
    return { ...found };
  }

  async deletePharmacist(id: string): Promise<boolean> {
    const before = this.pharmacists.length;
    this.pharmacists = this.pharmacists.filter((p) => p.id !== id);
    return this.pharmacists.length < before;
  }

  async listDraftStock(): Promise<StockItemRecord[]> {
    return [...this.drafts.values()].map((d) => ({ ...d })).sort((a, b) => a.brand.localeCompare(b.brand));
  }

  async getDraftById(id: string): Promise<StockItemRecord | null> {
    const found = this.drafts.get(id);
    return found ? { ...found } : null;
  }

  async createDraft(data: StockItemInput): Promise<StockItemRecord> {
    for (const existing of this.drafts.values()) {
      if (draftKey(existing) === draftKey(data)) {
        throw new Error('DUPLICATE_STOCK_ITEM');
      }
    }
    const created: StockItemRecord = { ...data, id: this.nextId() };
    this.drafts.set(created.id, created);
    return { ...created };
  }

  async updateDraft(id: string, data: Partial<StockItemInput>): Promise<StockItemRecord | null> {
    const found = this.drafts.get(id);
    if (!found) return null;
    const updated: StockItemRecord = { ...found, ...data };
    for (const [otherId, existing] of this.drafts) {
      if (otherId !== id && draftKey(existing) === draftKey(updated)) {
        throw new Error('DUPLICATE_STOCK_ITEM');
      }
    }
    this.drafts.set(id, updated);
    return { ...updated };
  }

  async deleteDraft(id: string): Promise<boolean> {
    return this.drafts.delete(id);
  }

  async deleteAllDrafts(): Promise<void> {
    this.drafts.clear();
  }

  async bulkUpdateStatus(ids: string[], inStock: boolean): Promise<number> {
    const idSet = new Set(ids);
    let count = 0;
    for (const [id, item] of this.drafts) {
      if (idSet.has(id)) {
        this.drafts.set(id, { ...item, inStock });
        count++;
      }
    }
    return count;
  }

  async upsertDraftMany(items: StockItemInput[]): Promise<{ upserted: number }> {
    const byKey = new Map<string, StockItemRecord>();
    for (const item of this.drafts.values()) byKey.set(draftKey(item), item);
    for (const input of items) {
      const key = draftKey(input);
      const existing = byKey.get(key);
      if (existing) {
        this.drafts.set(existing.id, { ...existing, ...input });
      } else {
        const created: StockItemRecord = { ...input, id: this.nextId() };
        this.drafts.set(created.id, created);
        byKey.set(key, created);
      }
    }
    return { upserted: items.length };
  }

  async publish(items: PublishedItemRecord[], publishedBy: string): Promise<StockSnapshotRecord> {
    const version = (this.snapshots[0]?.version ?? 0) + 1;
    const snapshot: StockSnapshotRecord = {
      id: this.nextId(),
      version,
      publishedAt: new Date(),
      publishedBy,
      itemCount: items.length,
      isCurrent: true,
    };
    this.snapshots = this.snapshots.map((s) => ({ ...s, isCurrent: false }));
    this.snapshots.unshift(snapshot);
    this.published.set(snapshot.id, items.map((i) => ({ ...i })));
    return { ...snapshot };
  }

  async getLatestSnapshot(): Promise<StockSnapshotRecord | null> {
    return this.snapshots[0] ? { ...this.snapshots[0] } : null;
  }

  async listSnapshots(): Promise<StockSnapshotRecord[]> {
    return this.snapshots.map((s) => ({ ...s }));
  }

  async getPublishedStock(query: PublicStockQuery): Promise<PublicStockResult> {
    const snapshot = this.snapshots.find((s) => s.isCurrent) ?? null;
    const all = snapshot ? (this.published.get(snapshot.id) ?? []) : [];
    const forms = [...new Set(all.map((i) => i.form))].sort((a, b) => a.localeCompare(b));
    const filtered = all
      .filter((i) => matchesQuery(i, query.q) && (!query.form || i.form === query.form))
      .sort((a, b) => a.brand.localeCompare(b.brand));
    const start = (query.page - 1) * query.limit;
    return {
      items: filtered.slice(start, start + query.limit).map((i) => ({ ...i })),
      total: filtered.length,
      page: query.page,
      limit: query.limit,
      forms,
      updatedOn: snapshot ? snapshot.publishedAt.toISOString() : null,
      version: snapshot?.version ?? null,
    };
  }

  async getPublishedAll(): Promise<PublishedItemRecord[]> {
    const snapshot = this.snapshots.find((s) => s.isCurrent);
    return snapshot ? (this.published.get(snapshot.id) ?? []).map((i) => ({ ...i })) : [];
  }
}
