import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';

const adminUserSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Stored as plain text per owner request (no hash).
    password: { type: String, default: '' },
    passwordHash: { type: String, default: '' },
    activeSessionId: { type: String, default: null },
    activeSessions: { type: [String], default: [] },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false },
);

// Mirror of backend upload-folder files so they survive Render deploys/restarts.
const uploadBlobSchema = new Schema(
  {
    filename: { type: String, required: true, unique: true },
    mime: { type: String, required: true },
    data: { type: Buffer, required: true },
    size: { type: Number, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false },
);

export const UploadBlob = mongoose.model('UploadBlob', uploadBlobSchema);

const shopProfileSchema = new Schema(
  {
    name: { type: String, required: true },
    tagline: { type: String, default: '' },
    phone: { type: String, default: '' },
    whatsapp: { type: String, default: '' },
    email: { type: String, default: '' },
    address: { type: String, default: '' },
    mapUrl: { type: String, default: '' },
    hours: { type: String, default: '' },
    licenceHolder: { type: String, default: '' },
    form20: { type: String, default: '' },
    form21: { type: String, default: '' },
    licenceValidTill: { type: String, default: '' },
    gst: { type: String, default: '' },
    udyam: { type: String, default: '' },
    fssai: { type: String, default: '' },
    fssaiValidTill: { type: String, default: '' },
    declaration: { type: String, default: '' },
    logo: { type: String, default: '' },
  },
  { timestamps: true },
);

const pharmacistSchema = new Schema(
  {
    name: { type: String, required: true },
    regNo: { type: String, default: '' },
    validTill: { type: String, default: '' },
    photoUrl: { type: String, default: '' },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

const stockItemSchema = new Schema(
  {
    brand: { type: String, required: true, trim: true },
    salt: { type: String, default: '', trim: true },
    strength: { type: String, required: true, trim: true },
    form: { type: String, required: true, trim: true },
    pack: { type: String, default: '', trim: true },
    manufacturer: { type: String, default: '', trim: true },
    quantity: { type: Number, default: 0, min: 0 },
    expiry: { type: String, default: '' },
    inStock: { type: Boolean, default: true },
  },
  { timestamps: true },
);
stockItemSchema.index({ brand: 1, strength: 1, form: 1, pack: 1 }, { unique: true });

const stockSnapshotSchema = new Schema(
  {
    version: { type: Number, required: true, unique: true },
    publishedAt: { type: Date, required: true, default: Date.now },
    publishedBy: { type: String, required: true },
    itemCount: { type: Number, required: true, default: 0 },
    isCurrent: { type: Boolean, required: true, default: false },
  },
  { timestamps: false },
);

const publishedItemSchema = new Schema(
  {
    snapshotId: { type: Schema.Types.ObjectId, ref: 'StockSnapshot', required: true },
    brand: { type: String, required: true },
    salt: { type: String, default: '' },
    strength: { type: String, required: true },
    form: { type: String, required: true },
    pack: { type: String, default: '' },
    manufacturer: { type: String, default: '' },
    inStock: { type: Boolean, required: true },
  },
  { timestamps: false },
);
publishedItemSchema.index({ snapshotId: 1, brand: 1 });
publishedItemSchema.index({ snapshotId: 1, salt: 1 });

export type AdminUserDoc = InferSchemaType<typeof adminUserSchema>;
export type ShopProfileDoc = InferSchemaType<typeof shopProfileSchema>;
export type PharmacistDoc = InferSchemaType<typeof pharmacistSchema>;
export type StockItemDoc = InferSchemaType<typeof stockItemSchema>;
export type StockSnapshotDoc = InferSchemaType<typeof stockSnapshotSchema>;
export type PublishedItemDoc = InferSchemaType<typeof publishedItemSchema>;

export const AdminUser: Model<AdminUserDoc> =
  (mongoose.models.AdminUser as Model<AdminUserDoc>) ?? mongoose.model('AdminUser', adminUserSchema);
export const ShopProfile: Model<ShopProfileDoc> =
  (mongoose.models.ShopProfile as Model<ShopProfileDoc>) ?? mongoose.model('ShopProfile', shopProfileSchema);
export const Pharmacist: Model<PharmacistDoc> =
  (mongoose.models.Pharmacist as Model<PharmacistDoc>) ?? mongoose.model('Pharmacist', pharmacistSchema);
export const StockItem: Model<StockItemDoc> =
  (mongoose.models.StockItem as Model<StockItemDoc>) ?? mongoose.model('StockItem', stockItemSchema);
export const StockSnapshot: Model<StockSnapshotDoc> =
  (mongoose.models.StockSnapshot as Model<StockSnapshotDoc>) ?? mongoose.model('StockSnapshot', stockSnapshotSchema);
export const PublishedItem: Model<PublishedItemDoc> =
  (mongoose.models.PublishedItem as Model<PublishedItemDoc>) ?? mongoose.model('PublishedItem', publishedItemSchema);
