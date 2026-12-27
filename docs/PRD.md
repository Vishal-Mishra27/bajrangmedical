# PRD – Retail Pharmacy Website with Weekly Stock Updates
Version 1.0 · 26 Dec 2026

## 1. Problem
A retail pharmacy in Uttar Pradesh needs a public website showing its licence, pharmacists and weekly stock, in line with the UPFSDA direction reported as circular FSDA/OC/2026-27/3208 (reported effective 1 Nov 2026).
**Verify:** these requirements come from the reference site and published reports, not the original circular. Confirm with the circular or Drug Inspector before launch.

## 2. Goals
- Publish mandatory disclosure details clearly.
- Let non-technical staff update stock in under 10 minutes a week.
- Let customers search whether a medicine is available.
- Work well on phone, tablet and desktop.

## 3. Users
- Customer: searches stock, calls, finds the shop.
- Admin (owner/pharmacist): updates stock and details.
- Inspector: checks disclosure and last update date.

## 4. Scope – Phase 1 (launch)
### Public
| Page | Content |
|---|---|
| Home `/` | Name, tagline, phone/WhatsApp, hours, map, stock search shortcut |
| Disclosure `/disclosure` | Form 20 & 21 numbers and validity; licence holder; pharmacists (photo, name, UPPC reg. no., validity); premises address; GST, Udyam, FSSAI (if applicable); declaration |
| Stock `/stock` | Search by brand or salt, filter by form, pagination, "Updated on" date, PDF download |
| Acts & Rules `/acts-rules` | Official links |
| Public Awareness `/awareness` | Safe medicine use notes |
| Legal | Privacy policy, terms |

Footer: links to UPFSDA, CDSCO, PCI, UPPC, NPPA, state drug portal; QR code of the site.

Stock columns: Brand, Salt/Composition, Strength, Form, Pack, Manufacturer, Availability (In stock / Out of stock). Exact quantity is admin-only.

### Admin `/admin`
- Email + password login.
- Stock: add, edit, delete, bulk status change.
- Excel/CSV import: template download, preview, row-level errors, confirm.
- Draft then **Publish**: public sees only the published version.
- History of published versions with date and user.
- Reminder banner if last publish is older than 7 days (default update day: Sunday).
- Edit shop details and pharmacists.
- Download counter QR poster (print-ready).

## 5. Phase 2 (after launch)
- Hindi/English switch.
- Prescription upload (image/PDF, max 5 MB) with consent, private storage, admin inbox, auto-delete.
- WhatsApp enquiry on a medicine.
- Billing software export mapping.

## 6. Out of scope
Online sale, payments, delivery tracking, customer accounts, price list (reported as needed for hospital pharmacies only; confirm if that applies).

## 7. Non-functional
- Lighthouse mobile ≥ 90 performance and accessibility.
- WCAG AA contrast, keyboard usable.
- HTTPS, daily database backup.
- Stock search under 1 s for 5,000 items.

## 8. Success measures
Stock published every week; disclosure complete; search works on a basic Android phone.

## 9. Open questions
1. Business name and details (CONTENT.md)?
2. Retail only, or hospital pharmacy too?
3. Which billing software, if any?
4. Domain and hosting preference?
