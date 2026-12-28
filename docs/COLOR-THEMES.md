# Color Themes — Current (Locked) + Logo-Based Alternate

> **Default theme is unchanged.** Pine & Brass stays the default; the logo-based Saffron Espresso
> theme is available through the header/admin **Theme** toggle (saved in `localStorage`, or preview
> with `?theme=saffron`). Implemented with CSS variables in `client/src/index.css` and
> `client/src/theme.tsx`; see `docs/DESIGN.md` for the default token table.

## 1. Logo analysis (`logo 1.jpeg`, 564 × 481 px, pixel-sampled)

| Color family | Sampled hex | Role in logo |
|---|---|---|
| Ivory / warm white | `#FFFEF9`, `#FEFDF4`, `#FCF5ED` | Background and open lettering space |
| Chocolate / espresso brown | `#422B1D`, `#4F2C14`, `#3D261A`, `#321F13` | Main emblem / crest and lettering |
| Bright saffron / marigold yellow | `#F0811E`, `#F38E1F`, `#FB9F20`, `#FDB023` | High-energy yellow highlight accents |

- **Hue family:** warm chocolate brown + marigold yellow + ivory. There is **no teal or green** in the logo.
- **Character:** warm, heritage, trustworthy, pharmacy-traditional — chocolate brown anchors the composition,
  the logo's yellow gives a deliberate bright spark, ivory keeps it light and clean.
- **Contrast logic already inside the logo:** dark brown text/details on ivory; yellow used as an accent,
  never as body text. The alternate theme keeps that exact hierarchy.

## 2. Current website theme — LOCKED (unchanged)

Source: `client/tailwind.config.ts` / `docs/DESIGN.md`.

| Token | Hex | Use |
|---|---|---|
| `ink` | `#10241F` | text |
| `pine` | `#0E4F42` | header, hero, primary buttons |
| `mint` | `#DCEFE7` | soft surfaces |
| `paper` | `#F8FAF9` | page background |
| `brass` | `#B08D57` | thin accents, licence seal (not small text) |
| `danger` | `#B42318` | out of stock, errors |

## 3. Alternate theme — "Saffron Espresso" (logo-based)

Same 6 token names and the same layout/typography/radius rules; only the color values change.

| Token | Hex | Source in logo | Use | Contrast check |
|---|---|---|---|---|
| `ink` | `#2C1404` | Deepest espresso | All body & heading text | 16.5:1 on paper → AAA |
| `pine` | `#4D2B11` | Chocolate brown `#4F2C14` | Header, hero, primary buttons | 12.6:1 with white text → AAA |
| `mint` | `#FEF0D6` | Ivory + yellow tint | Soft surfaces, callouts | 14.3:1 with ink → AAA |
| `paper` | `#FDF9F0` | Warm ivory `#FFFEF9` | Page background | 16.5:1 with ink → AAA |
| `brass` | `#FBB023` | Logo marigold yellow `#FDB023` | Yellow accents, borders, icons, focus | 6.8:1 on chocolate `pine` → AA/AAA |
| `danger` | `#B42318` | Semantic, kept as-is | Out of stock, errors | 6.3:1 on paper → AA |

Supporting values:

| Name | Hex | Use |
|---|---|---|
| `card` | `#FFFFFF` | Cards, search results, dialogs |
| `border` | `#DFD2BD` | 1px hairlines (same role as `ink/10` today) |
| `muted` | `#6B513B` | Secondary labels — 7.0:1 on paper → AAA |
| `accent` | `#F0811E` | Logo saffron-orange: focus ring, badge tint with `#2C1404` text |
| `accent-soft` | `#FDEBC6` | Badge/information tint |

### Reusable CSS variable template (alternate theme only)

```css
:root[data-theme='saffron'] {
  --color-ink: 44 20 4;      /* #2C1404 */
  --color-pine: 77 43 17;    /* #4D2B11 chocolate */
  --color-mint: 254 240 214; /* #FEF0D6 */
  --color-paper: 253 249 240;/* #FDF9F0 */
  --color-brass: 251 176 35; /* #FBB023 logo yellow */
  --color-danger: 180 35 24;
  --color-focus: 240 129 30; /* #F0811E */
  --color-muted: 107 81 59;
  --color-callout: 253 235 198;
}
```
