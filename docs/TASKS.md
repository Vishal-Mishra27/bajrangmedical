# Build Plan
## Phase 1 – Setup
- [x] Monorepo, TypeScript, Tailwind, lint, .env.example
- Check: `npm run dev` runs client and server
## Phase 2 – Backend
- [x] Models, auth, seed:admin, profile and pharmacist APIs
- Check: admin routes return 401 without login
## Phase 3 – Stock
- [x] CRUD, import with preview, publish, snapshots, public search, PDF
- Check: draft edits are not public before Publish; bad rows are reported; public JSON has no quantity
## Phase 4 – Public pages
- [x] Home, disclosure, stock, acts, awareness, legal, 404
- Check: every disclosure field from PRD is visible
## Phase 5 – Admin UI
- [x] Login, stock manager, import, history, settings, QR poster
- Check: a full weekly update works on a phone
## Phase 6 – Quality and launch
- [ ] Tests, Lighthouse, 360/768/1024/1440 check, backup, deploy
- Check: no `{{` placeholders in the build; QR opens the live site
  - Verified locally: lint, typecheck, 19 tests, production build, Lighthouse mobile 94–99 performance / 100 accessibility,
    360/768/1024/1440 px clean on all public and admin pages, 5,000-item search under 100 ms, backup dry-run,
    production placeholder gate, and `/api/qr` encoding `PUBLIC_SITE_URL`.
  - Pending owner input: real business details in `server/config/shop.json`, strong `.env` secrets, domain + HTTPS hosting,
    then `npm run build:production`, `npm run seed:admin`, deploy per `docs/DEPLOY.md`, and scan the QR on the live site.
