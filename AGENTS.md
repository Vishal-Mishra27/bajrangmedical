# Agent Instructions
## Read first
docs/PRD.md, docs/ARCHITECTURE.md, docs/DESIGN.md, docs/TASKS.md, docs/CONTENT.md

## Stack (do not change without asking)
React 18 + Vite + TypeScript + Tailwind CSS 3, React Router; Node 20 + Express + TypeScript; MongoDB + Mongoose; Zod.

## Layout
/client (React), /server (Express), /docs

## Commands (create these in root package.json)
`npm run dev`, `npm run build`, `npm run lint`, `npm run test`, `npm run seed:admin`

## Rules
- Work phase by phase from TASKS.md; tick items only after verifying them.
- Never invent licence numbers, pharmacist data, GST, address or medicine data. Use `{{PLACEHOLDER}}` from CONTENT.md, and clearly marked dummy stock in development only.
- Production build must fail if any `{{...}}` placeholder remains.
- Do not copy logo, text or design assets from vrspharmacy.in; it is a structural reference only.
- No cart, payment or online ordering of medicines.
- Secrets only in `.env`; commit `.env.example`.
- Validate every input on the server; client validation is extra.
- Mobile first; check 360, 768, 1024, 1440 px.
- UI must follow docs/DESIGN.md tokens exactly; after each UI page, screenshot at 360 and 1440 px and fix issues before moving on.
- Ask before adding paid services or new major dependencies.

## Definition of done
Lint, type check, tests and build pass; acceptance checks in TASKS.md verified; no console errors.
