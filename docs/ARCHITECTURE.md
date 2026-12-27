# Architecture
## Overview
Vite React SPA + Express REST API + MongoDB. In production Express serves the built client (one deployment).

## Data models
- AdminUser: email, passwordHash, createdAt
- ShopProfile (single): name, tagline, phone, whatsapp, email, address, mapUrl, hours, licenceHolder, form20, form21, licenceValidTill, gst, udyam, fssai, fssaiValidTill, declaration
- Pharmacist: name, regNo, validTill, photoUrl, order
- StockItem (draft): brand, salt, strength, form, pack, manufacturer, quantity, expiry, inStock
- StockSnapshot: version, publishedAt, publishedBy, itemCount, isCurrent
- PublishedItem: snapshotId, brand, salt, strength, form, pack, manufacturer, inStock

Indexes: PublishedItem {snapshotId, brand}, {snapshotId, salt}; unique StockItem {brand, strength, form, pack}.

## API (`/api`)
| Method | Path | Auth |
|---|---|---|
| GET | /profile, /pharmacists | public |
| GET | /stock?q=&form=&page=&limit= | public |
| GET | /stock/meta, /stock/pdf | public |
| POST | /auth/login, /auth/logout | rate limited |
| GET/POST/PATCH/DELETE | /admin/stock | admin |
| POST | /admin/stock/import (preview), /admin/stock/import/confirm | admin |
| POST | /admin/stock/publish | admin |
| GET | /admin/snapshots | admin |
| PUT | /admin/profile; CRUD /admin/pharmacists | admin |

## Rules
- Publish: create snapshot and items first, then switch isCurrent in a transaction.
- Expired items are always published as out of stock or excluded.
- Public API never returns quantity or expiry.
- Import: .xlsx/.csv, max 5 MB, 10,000 rows; required: brand, strength, form; escape formula-like cells.
- Photo upload: JPG/PNG, max 1 MB, stored in object storage or a persistent volume.

## Security
bcrypt, httpOnly + Secure + SameSite cookie session (with CSRF double-submit) plus signed Bearer session token for Admin across unrelated domains (Vercel → Render, no third-party cookies needed), helmet, rate limiting, Zod validation, escape regex in search.

## Environment (.env.example)
PORT, MONGODB_URI (replica set, needed for transactions), SESSION_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD, PUBLIC_SITE_URL, UPLOAD_DIR,
VITE_API_URL (single backend API URL shared by website and Admin; Vite envDir = root), CROSS_ORIGIN_API (Secure SameSite=None cookies when VITE_API_URL uses a separate origin; CORS is open to all origins, protected by CSRF for Admin mutations)

## Deployment
Node host (VPS with PM2 + Nginx, or a managed service), MongoDB Atlas, domain with SSL. Set per-page title and meta tags.
