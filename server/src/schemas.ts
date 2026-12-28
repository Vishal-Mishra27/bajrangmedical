import { z } from 'zod';

const text = (max: number) => z.string().trim().max(max);
const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) => v === '' || /^https?:\/\//i.test(v) || /^\/uploads\/[A-Za-z0-9._-]+$/.test(v),
    'Must be an http(s) URL or an uploaded /uploads/ image',
  )
  .optional()
  .default('');

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(200),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(8).max(200),
});

export const profileSchema = z.object({
  name: text(160).min(1),
  tagline: text(240).optional().default(''),
  phone: text(40).optional().default(''),
  whatsapp: text(40).optional().default(''),
  email: z
    .string()
    .trim()
    .max(160)
    .refine((v) => v === '' || z.string().email().safeParse(v).success, 'Invalid email')
    .optional()
    .default(''),
  address: text(600).optional().default(''),
  mapUrl: optionalUrl,
  hours: text(300).optional().default(''),
  licenceHolder: text(160).optional().default(''),
  form20: text(80).optional().default(''),
  form21: text(80).optional().default(''),
  licenceValidTill: text(40).optional().default(''),
  gst: text(60).optional().default(''),
  udyam: text(60).optional().default(''),
  fssai: text(60).optional().default(''),
  fssaiValidTill: text(40).optional().default(''),
  declaration: text(1500).optional().default(''),
  logo: optionalUrl,
});

export const pharmacistSchema = z.object({
  name: text(160).min(1),
  regNo: text(80).optional().default(''),
  validTill: text(40).optional().default(''),
  photoUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === '' || /^(\/uploads\/|https?:\/\/)/i.test(v), 'Invalid photo URL')
    .optional()
    .default(''),
  order: z.number().int().min(0).max(999).optional(),
});

export const stockItemSchema = z.object({
  brand: text(160).min(1),
  salt: text(300).optional().default(''),
  strength: text(80).min(1),
  form: text(80).min(1),
  pack: text(80).optional().default(''),
  manufacturer: text(160).optional().default(''),
  quantity: z.coerce.number().int().min(0).max(1_000_000).optional().default(0),
  expiry: z
    .string()
    .trim()
    .refine((v) => v === '' || /^\d{4}(-\d{2}){0,2}$/.test(v), 'Use YYYY, YYYY-MM or YYYY-MM-DD')
    .optional()
    .default(''),
  inStock: z.boolean().optional().default(true),
});

export const stockUpdateSchema = stockItemSchema.partial();

export const bulkStatusSchema = z.object({
  ids: z.array(z.string().min(1).max(64)).min(1).max(10_000),
  inStock: z.boolean(),
});

export const importConfirmSchema = z.object({
  mode: z.enum(['replace', 'merge']).default('merge'),
  items: z.array(stockItemSchema).min(1).max(10_000),
});

export const publicStockQuerySchema = z.object({
  q: z.string().trim().max(100).optional().default(''),
  form: z.string().trim().max(80).optional().default(''),
  page: z.coerce.number().int().min(1).max(100_000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(25),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type PharmacistInput = z.infer<typeof pharmacistSchema>;
export type StockItemSchemaInput = z.infer<typeof stockItemSchema>;
