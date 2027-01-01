import type { ShopContent } from '../config/content.js';

export interface AdminUserRecord {
  id: string;
  email: string;
  password: string;
  /** Legacy single-session field (kept for backward compatibility). */
  activeSessionId: string | null;
  /** All currently valid session IDs, so multiple tabs/devices can stay signed in. */
  activeSessions: string[];
  createdAt: Date;
}

export interface ShopProfileRecord {
  name: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  mapUrl: string;
  hours: string;
  licenceHolder: string;
  form20: string;
  form21: string;
  licenceValidTill: string;
  gst: string;
  udyam: string;
  fssai: string;
  fssaiValidTill: string;
  declaration: string;
  logo: string;
  updatedAt?: Date;
}

export interface PharmacistRecord {
  id: string;
  name: string;
  regNo: string;
  validTill: string;
  photoUrl: string;
  order: number;
}

export interface StockItemRecord {
  id: string;
  brand: string;
  salt: string;
  strength: string;
  form: string;
  pack: string;
  manufacturer: string;
  quantity: number;
  expiry: string;
  inStock: boolean;
}

export type StockItemInput = Omit<StockItemRecord, 'id'>;

export interface StockSnapshotRecord {
  id: string;
  version: number;
  publishedAt: Date;
  publishedBy: string;
  itemCount: number;
  isCurrent: boolean;
}

export interface PublishedItemRecord {
  brand: string;
  salt: string;
  strength: string;
  form: string;
  pack: string;
  manufacturer: string;
  inStock: boolean;
}

export interface PublicStockQuery {
  q: string;
  form: string;
  page: number;
  limit: number;
}

export interface PublicStockResult {
  items: PublishedItemRecord[];
  total: number;
  page: number;
  limit: number;
  forms: string[];
  updatedOn: string | null;
  version: number | null;
}

export interface UploadBlob {
  filename: string;
  mime: string;
  data: Buffer;
  createdAt: Date;
}

export interface Store {
  saveUploadBlob(filename: string, mime: string, data: Buffer): Promise<void>;
  getUploadBlob(filename: string): Promise<UploadBlob | null>;
  listUploads(): Promise<UploadBlob[]>;

  ensureSeeded(content: ShopContent): Promise<void>;
  findAdminByEmail(email: string): Promise<AdminUserRecord | null>;
  upsertAdmin(email: string, password: string): Promise<void>;
  addSession(email: string, sessionId: string): Promise<void>;
  removeSession(email: string, sessionId: string): Promise<void>;

  getProfile(): Promise<ShopProfileRecord>;
  updateProfile(data: ShopProfileRecord): Promise<ShopProfileRecord>;

  listPharmacists(): Promise<PharmacistRecord[]>;
  createPharmacist(data: Omit<PharmacistRecord, 'id'>): Promise<PharmacistRecord>;
  updatePharmacist(id: string, data: Partial<Omit<PharmacistRecord, 'id'>>): Promise<PharmacistRecord | null>;
  deletePharmacist(id: string): Promise<boolean>;

  listDraftStock(): Promise<StockItemRecord[]>;
  getDraftById(id: string): Promise<StockItemRecord | null>;
  createDraft(data: StockItemInput): Promise<StockItemRecord>;
  updateDraft(id: string, data: Partial<StockItemInput>): Promise<StockItemRecord | null>;
  deleteDraft(id: string): Promise<boolean>;
  deleteAllDrafts(): Promise<void>;
  bulkUpdateStatus(ids: string[], inStock: boolean): Promise<number>;
  upsertDraftMany(items: StockItemInput[]): Promise<{ upserted: number }>;

  publish(items: PublishedItemRecord[], publishedBy: string): Promise<StockSnapshotRecord>;
  getLatestSnapshot(): Promise<StockSnapshotRecord | null>;
  listSnapshots(): Promise<StockSnapshotRecord[]>;
  getPublishedStock(query: PublicStockQuery): Promise<PublicStockResult>;
  getPublishedAll(): Promise<PublishedItemRecord[]>;
}
