# Color Themes – Current (Locked) + Logo-Based Alternate

> **Default theme is unchanged.** Pine & Brass stays the default; the logo-based Saffron Espresso
> theme is available through the header/admin **Theme** toggle (saved in `localStorage`, or preview
> with `?theme=saffron`). Implemented with CSS variables in `client/src/index.css` and
> `client/src/theme.tsx`; see `docs/DESIGN.md` for the default token table.

## 1. Logo analysis (301 × 235 px PNG, pixel-sampled)

| Color family | Share | Sampled hex | Role in logo |
|---|---:|---|---|
| Ivory / warm white | 35.9% | `#FEFEF4`, `#FFFFF4` | Background and open lettering space |
| Deep espresso brown | 26.3% | `#2C1404`, `#41220C`, `#4D2B11` | Main emblem / crest and lettering |
| Neutral metallic grey | 22.4% | `#707070`, `#92928D` | Crest shading / outline (supporting neutral, not a brand hue) |
| Warm amber / ochre | 6.6% | `#A76E20`, `#AF6E0D` | Mid-tone of the gold detail |
| Bright saffron / marigold | 5.9% | `#F18E0F`, `#FAA10F`, `#E2AD23` | Small high-energy highlight accents |

- **Hue family:** 20°–50° only (warm brown → amber → marigold). There is **no teal or green** in the logo.
- **Character:** warm, heritage, trustworthy, pharmacy-traditional — dark espresso anchors the composition,
  saffron gives a small, deliberate spark, ivory keeps it light and clean.
- **Contrast logic already inside the logo:** dark brown text/details on ivory; saffron used as a small accent,
  never as body text. The alternate theme keeps that exact hierarchy.

## 2. Current website theme — LOCKED (unchanged)

Source: `client/tailwind.config.ts` / `docs/DESIGN.md`.

| Token | Hex | use |
|---|---|---|
| `ink` | `#10241F` | text |
| `pine` | `#0E4F42` | header, hero, primary buttons |
| `mint` | `#DCEFE7` | soft surfaces |
| `paper` | `#F8FAF9` | page background |
| `brass` | `#B08D57` | thin accents, licence seal (not small text) |
| `danger` | `#B42318` | out of stock, errors |

## 3. Alternate theme – "Saffron Espresso" (logo-based)

Same 6 token names and the same layout/typography/radius rules; only the color values change.

| Token | Hex | Source in logo | Use | Contrast check |
|---|---|---|---|---|
| `ink` | `#2C1404` | Deepest espresso (3.7% of image) | All body & heading text | 16.5:1 on paper ✅ AAA |
| `pine` | `#4D2B11` | Emblem chestnut | Header, hero, primary buttons | 12.6:1 with white text ✅ AAA |
| `mint` | `#F7ECD8` | Ivory + saffron tint | Soft surfaces, callouts | 14.8:1 with ink ✅ AAA |
| `paper` | `#FDF9F0` | Warm ivory `#FEFEF4` | Page background | 16.5:1 with ink ✅ AAA |
| `brass` | `#B96A0B` | Logo amber `#AF6E0D` lifted for legibility | Thin accents, licence seal (not small text) | 3.9:1 on paper ✅ UI/graphics |
| `danger` | `#B42318` | Semantic, kept as-is | Out of stock, errors | 6.3:1 on paper ✅ AA |

Supporting template values:

| Name | Hex | Use |
|---|---|---|
| `card` | `#FFFFFF` | Cards, search results, dialogs |
| `border` | `#DFD2BD` | 1px hairlines (same role as `ink/10` today) |
| `muted` | `#6B513B` | Secondary labels (`text-ink/70` replacement) — 7.0:1 on paper ✅ AAA |
| `accent` | `#F18E0F` | Logo marigold: highlight bar, badge fill with `#2C1404` text (7.1:1 ✅ AAA) |
| `accent-soft` | `#FCE8C6` | Badge/information tint |
| `stone` | `#707070` | Logo's metallic neutral, optional subtle borders/captions only |

### Reusable CSS variable template (alternate theme only)

```css
:root {
  --ink: #2C1404;
  --pine: #4D2B11;
  --mint: #F7ECD8;
  --paper: #FDF9F0;
  --brass: #B96A0B;
  --danger: #B42318;
  --card: #FFFFFF;
  --border: #DFD2BD;
  --muted: #6B513B;
  --accent: #F18E0F;
  --accent-soft: #FCE8C6;
  --stone: #707070;
}
```

Visual side-by-side sheet: `C:\Users\visha\AppData\Local\Temp\opencode\color-template.html`.
