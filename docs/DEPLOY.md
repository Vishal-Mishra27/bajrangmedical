# Deployment & Launch Checklist

## 1. Prerequisites
- Node.js 20+ and npm
- MongoDB replica set (MongoDB Atlas or self-hosted `rs0`) — publish uses transactions
- A domain with HTTPS (Nginx + Let's Encrypt, or a managed reverse proxy)
- `mongodb-database-tools` (`mongodump`) installed on the host for daily backups
- Original licence, pharmacist registration and business documents at hand

## 2. Fill real business details (never invent values)
1. Copy the keys in `docs/CONTENT.md` into `server/config/shop.json` (gitignored) using the exact values on the
   original documents, or enter them in **Admin → Shop settings** after first login.
2. `npm run build:production` **fails** if any `{{PLACEHOLDER}}` remains in `server/config/shop.json` or built assets.
3. Upload real pharmacist photos in **Admin → Shop settings** (JPG/PNG, max 1 MB).

## 3. Environment
Copy `.env.example` to `.env` (gitignored) and set:

| Key | Production value |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | `4000` (internal only) |
| `MONGODB_URI` | Your replica-set URI (Atlas recommended) |
| `SESSION_SECRET`, `CSRF_SECRET` | Separate long random strings (production refuses `dev-only-*` defaults) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Owner's email and a strong unique password |
| `PUBLIC_SITE_URL` | `https://your-domain.example` (encoded into `/api/qr` and the counter poster) |
| `UPLOAD_DIR` | A persistent path such as `/var/lib/pharmacy/uploads` |
| `BACKUP_DIR`, `BACKUP_RETAIN_DAYS` | Off-project backup path (e.g. `/var/backups/pharmacy`) and retention days (default 30) |

## 4. Build, seed, start
```bash
npm ci
npm run lint
npm run typecheck
npm run test
npm run build:production
npm run seed:admin      # creates/updates the admin user from .env
npm start               # Express serves API + built client on PORT
```

Run under PM2 (or another process manager):
```bash
pm2 start npm --name pharmacy -- start
pm2 save && pm2 startup
```

## 5. Nginx reverse proxy + HTTPS
```nginx
server {
    listen 80;
    server_name your-domain.example;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.example;
    ssl_certificate     /etc/letsencrypt/live/your-domain.example/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.example/privkey.pem;

    client_max_body_size 6m;

    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }
}
```
Enable the certificate with `certbot --nginx -d your-domain.example`. Cookies use `Secure` and `HttpOnly` in production.

## 6. Daily backup
```bash
# crontab -e  (daily at 02:30)
30 2 * * * cd /srv/pharmacy && npm run backup >> /var/log/pharmacy-backup.log 2>&1
```
`npm run backup` writes a dated folder containing a gzipped `mongodump` archive, uploaded pharmacist photos and
`shop.json`, then removes backups older than `BACKUP_RETAIN_DAYS`. Test with `npm run backup -- --dry-run`.
Store backups off-server or sync them to remote storage.

## 7. Launch verification
- [ ] `npm run build:production` passes with no `{{...}}` placeholders.
- [ ] `/disclosure` shows every mandatory field with real, verified values; `/stock` shows "Updated on" and PDF download.
- [ ] Search works on a basic Android phone; 360 / 768 / 1024 / 1440 px have no horizontal overflow.
- [ ] Lighthouse mobile performance ≥ 90 and accessibility ≥ 90 on `/`, `/stock` and `/disclosure`.
- [ ] **QR opens the live site**: scan the QR in **Admin → QR counter poster** (or `/api/qr`) with a phone camera and
      confirm it resolves to `https://your-domain.example`. Print the A4 poster and place it at the counter.
- [ ] Publish at least one real weekly stock snapshot; confirm exact quantities are never visible publicly.
- [ ] Confirm the disclosure requirements against the original UPFSDA circular / Drug Inspector before launch.
