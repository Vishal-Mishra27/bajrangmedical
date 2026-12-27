import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Exact placeholder tokens from docs/CONTENT.md. Never invent real business details.
 * The owner replaces them in server/config/shop.json (gitignored) or via Admin > Settings.
 * A production build refuses to ship if any {{...}} token remains.
 */
export const PLACEHOLDER_CONTENT = {
  name: '{{SHOP_NAME}}',
  tagline: '{{TAGLINE}}',
  licenceHolder: '{{LICENCE_HOLDER}}',
  form20: '{{FORM20}}',
  form21: '{{FORM21}}',
  licenceValidTill: '{{LICENCE_VALID}}',
  gst: '{{GST}}',
  udyam: '{{UDYAM}}',
  fssai: '{{FSSAI}}',
  fssaiValidTill: '{{FSSAI_VALID}}',
  address: '{{ADDRESS}}',
  mapUrl: '{{MAP_URL}}',
  phone: '{{PHONE}}',
  whatsapp: '{{WHATSAPP}}',
  email: '{{EMAIL}}',
  hours: '{{HOURS}}',
  declaration: '{{DECLARATION}}',
  domain: '{{DOMAIN}}',
  logo: '{{LOGO}}',
  pharmacists: [
    { name: '{{PHARMACIST_1}}', regNo: '{{PHARMACIST_1_REG}}', validTill: '{{PHARMACIST_1_VALID}}', photoUrl: '' },
    { name: '{{PHARMACIST_2_OR_NONE}}', regNo: '', validTill: '', photoUrl: '' },
  ],
};

export type ShopContent = {
  name: string;
  tagline: string;
  licenceHolder: string;
  form20: string;
  form21: string;
  licenceValidTill: string;
  gst: string;
  udyam: string;
  fssai: string;
  fssaiValidTill: string;
  address: string;
  mapUrl: string;
  phone: string;
  whatsapp: string;
  email: string;
  hours: string;
  declaration: string;
  domain: string;
  logo: string;
  pharmacists: Array<{ name: string; regNo: string; validTill: string; photoUrl: string }>;
};

export function loadContent(root = process.cwd()): ShopContent {
  const file = resolve(root, 'config/shop.json');
  if (!existsSync(file)) return structuredClone(PLACEHOLDER_CONTENT) as ShopContent;
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as Partial<ShopContent>;
    return { ...(structuredClone(PLACEHOLDER_CONTENT) as ShopContent), ...parsed };
  } catch {
    throw new Error(`Invalid JSON in ${file}`);
  }
}
