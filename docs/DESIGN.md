# Design – Premium UI
## Direction
Calm, precise, high-end healthcare. Premium comes from spacing, typography and finish, not decoration.
Signature element: a large medicine search in the home hero with live results and the last stock update date.

## Tokens (tailwind.config)
| Token | Value | Use |
|---|---|---|
| ink | #10241F | text |
| pine | #0E4F42 | header, hero, primary buttons |
| mint | #DCEFE7 | soft surfaces |
| paper | #F8FAF9 | page background |
| brass | #B08D57 | thin accents, licence seal (not small text) |
| danger | #B42318 | out of stock, errors |

## Theme switcher (opt-in alternate)
The default theme above (Pine & Brass) is unchanged. A header/admin toggle switches to the
logo-based **Saffron Espresso** theme (`docs/COLOR-THEMES.md`) and saves the choice in
`localStorage['pharmacy-theme']`. `?theme=pine` or `?theme=saffron` overrides for preview links.

| Token | Default (Pine & Brass) | Saffron Espresso |
|---|---|---|
| `ink` | `#10241F` | `#2C1404` |
| `pine` | `#0E4F42` | `#4D2B11` |
| `mint` | `#DCEFE7` | `#FEF0D6` |
| `paper` | `#F8FAF9` | `#FDF9F0` |
| `brass` | `#B08D57` | `#FBB023` |
| `danger` | `#B42318` | `#B42318` |

Tokens are driven by CSS variables in `client/src/index.css` so opacity utilities
(`text-ink/70`, `bg-mint/60`) and shadows adapt automatically.

## Typography
- Headings: Sora 600; body: Manrope 400/500; Hindi: Noto Sans Devanagari
- Scale: 14, 16, 18, 24, 32, 48 (hero 32 on mobile)
- Tabular numbers for licence and registration numbers

## Layout
- max-w-6xl, 8px spacing grid, section padding 56px mobile / 96px desktop
- Radius: inputs 10px, cards 16px; 1px borders; shadow only on floating items (search results, dialogs, sticky bar)

Home order: hero (name, search, Call, WhatsApp) → licence summary strip → pharmacists → visit us (hours, map) → footer

## Key screens
- Disclosure: certificate-like sheet with clear label/value rows, pharmacist photos, print style
- Stock: sticky search and filters; desktop table with sticky header; mobile cards; status dot plus text
- Admin: sidebar on desktop, bottom nav on mobile; stats (items, out of stock, last published); 3-step import (Upload, Check, Publish)

## Motion
150–200ms on user actions only (menu, results, dialog, toast). Respect prefers-reduced-motion.

## Responsive
- <640px: one column, menu drawer, stock cards, sticky Call/WhatsApp bar with safe-area padding
- 640–1023px: two columns, compact table
- ≥1024px: full nav and table
- Tap targets ≥ 44px; no horizontal page scroll at 360px

## Quality bar
- Real shop photos and logo only; no generic stock images or fake ratings/testimonials
- Skeleton loaders; designed empty and error states ("No medicine found. Call us to check.")
- Consistent icons (lucide-react), visible focus rings, WCAG AA contrast
