# Sponono Essentials · Phase 4 implementation report

## Storefront audit follow-up against ca29171

**Keep demo mode enabled.** This local revision supersedes earlier image, tracking, navigation and test notes below. No hosted writes or deployment in this follow-up.

| Current Chromium captures | Home | Mango Atchar |
|---|---|---|
| 390 × 900 | [Mobile](phase-4/audit-390-home.jpg) | [Mobile](phase-4/audit-390-product.jpg) |
| 1440 × 900 | [Desktop](phase-4/audit-1440-home.jpg) | [Desktop](phase-4/audit-1440-product.jpg) |

### Findings and changes

- The earlier vest listing and its withdrawal were separate revisions. The local catalogue consistently returns four products. There is no proof of a CDN fault. Catalogue reads retain admin tag invalidation and now use 30 seconds client staleness, 60 seconds server revalidation and 300 seconds expiry. Confirm hosted refresh after the next approved edit.
- Storefront and saved carts exclude the disputed bundled tubs, boots and Mabele artwork. Removed the coarse hero and branded food and stationery artwork from display. Originals remain intact. Existing placeholders cover missing photos. Approved replacement gallery thumbnails load eagerly with flavour and weight labels where applicable. No new packaging or photography was generated.
- The public starter name is Boyne Roller Mills Mabele Fine. Search aliases include pap, mielie meal and sorghum. These are discovery terms only. Bulk unit prices use catalogue weights and prices. The slug, underlying records and order history are unchanged.
- Product links use document navigation to avoid announcing the previous heading during streamed navigation. Chromium showed the product document title and the correct tracking and home route announcements. Missing product metadata now identifies the 404. Verify with actual screen readers before launch.
- School stays in one coming-soon section until populated. Empty categories are omitted from shopping menus. Sharing sits directly after options. Storefront scroll space accounts for a detected fixed bottom badge without hiding it.
- Demo tracking no longer requests phone numbers. Live tracking can display the approved privacy notice. Courier messaging includes the configured WhatsApp contact when available. No sample contact details were added.

### Verification

Production build, lint, type checking and six logic tests passed. Local Playwright covered the eight requested widths, mobile purchase controls, checkout totals with an injected fixed iframe, categories, local search, prices, cart persistence, sharing and demo restrictions. Axe returned zero violations in the selected WCAG A/AA checks on home, atchar, boots, checkout and tracking at 390px. Withheld thumbnail labels were tested in logic tests. Real photo loading still needs a check with replacement assets.

Local anonymous REST and rolled-back SQL checks passed. Two lines requesting two pairs each against three seeded pairs were rejected. Order counts and inventory stayed unchanged. No price, payment, stock deduction, delivery calculation or lifecycle logic changed.

### Additional launch gates

- [ ] **Critical** — Decide how to handle competing pending orders before accepting payment. Supabase checks aggregate stock on placement and locks stock for deduction on confirmation or payment. Pending orders do not reserve it. Test simultaneous last-unit requests and payment resolution in staging before launch.
- [ ] **High** — Obtain verified seller identity, physical address, contact channels, returns terms and privacy information. Have a South African legal adviser review ECT Act disclosures and POPIA notices, including tracking and checkout. Approve and populate the register below.
- [ ] **High** — Confirm the exact manufacturer's Mabele name and grade, ingredients, allergens, storage and shelf life. Verify the 50 kg atchar seed price of R1,200 (R24/kg) against the live catalogue and owner price list. Obtain price-free stock photos by flavour, pack, boot colour and category, plus genuine hero and school photos. Verify remaining church wear artwork.
- [ ] **High** — Test the actual Netlify badge on real devices, including checkout and keyboard use. No hosting plan change has been established as necessary.
- [ ] **Medium** — Keep noindex and nofollow during demo. After launch approval verify removal on public catalogue pages, sitemap visibility and continued exclusion of private pages.

### Current Lighthouse 13.8.0 results

Single local production runs with placeholders. Accessibility scored 100 and CLS measured 0 throughout. Field INP was unavailable. Total blocking time is a separate lab metric.

| Preset | Page | Performance | LCP | Total blocking time |
|---|---|---:|---:|---:|
| Mobile | Home | 100 | 0.96 s | 59 ms |
| Mobile | Mango Atchar | 92 | 3.13 s | 157 ms |
| Desktop | Home | 100 | 0.25 s | 4 ms |
| Desktop | Mango Atchar | 100 | 0.25 s | 0 ms |

**Medium** — Mobile product LCP exceeded 2.5 seconds. Lighthouse identified the description paragraph. Profile streamed content rendering on a hosted preview and repeat after approved photography is loaded.

---

## Earlier Phase 4 record

**Decision — keep demo mode on.** The local production build passes. Commercial launch still needs the owner checks below. No deployment, hosted database write, real payment, message, stock adjustment or change of demo status took place.

## Baseline and visual evidence

Baseline commit `8aa3f69` matched the selected dev checkout. Reviewed AGENTS.md, README, Next.js guides, Netlify config, storefront components, Supabase migrations and seed, storage policies, admin settings and order actions. No Kiro steering files, specifications, historical audit reports, CI test workflow or existing test runner were present in this checkout. The supplied numbered files were absent from the workspace. The repository already contained store photographs under descriptive filenames.

Captured full pages in local Chromium at 390 × 900 and 1440 × 900 using the same isolated five-product seed. The original development build could only use fallback fonts because the Google Fonts request returned HTTP 403. After images use the production build and bundled brand fonts. Sticky controls appear at their initial viewport position in full-page screenshots.

| View | Before | After |
|---|---|---|
| Mobile home | [Before](phase-4/before-390-home.jpg) | [After](phase-4/after-390-home.jpg) |
| Mobile Mango Atchar | [Before](phase-4/before-390-product.jpg) | [After](phase-4/after-390-product.jpg) |
| Desktop home | [Before](phase-4/before-1440-home.jpg) | [After](phase-4/after-1440-home.jpg) |
| Desktop Mango Atchar | [Before](phase-4/before-1440-product.jpg) | [After](phase-4/after-1440-product.jpg) |

## Implementation and file guide

- `src/app/(store)/layout.tsx`, `page.tsx` and the store header, mobile navigation, demo banner, hero, category cards, category photos and catalogue keep the existing palette and components. Search links to the catalogue input. The store tagline remains editable. Empty school inventory gets a separate coming-soon section. The normal category returns automatically when active products exist.
- `src/lib/catalog.ts` and `storefront.ts` apply display aliases for Church & Religious Wear and Church Boots. Existing slugs, identifiers, SKUs and order snapshots remain intact. Search recognises original and expanded flavour names. Exact unverified starter descriptions receive neutral selection guidance. Owner edits are preserved. Card prices use in-stock variants when possible, with the active price range and an out-of-stock indication when all are unavailable.
- Store product card, detail, gallery and variant selector use the existing square, contained photo frames, stock checks and cart. Choosing a mapped thumbnail selects its corresponding options. The 20 kg photo retains the chosen flavour when possible. Weight labels show the applicable price. Bulk unit price divides the selected price by kilograms. Savings compare the same flavour against an equivalent count of in-stock 1 kg packs only when cheaper. Printed prices only gate the use of specific photographs.
- `product-share.tsx`, the product route and root layout use the selected database label and price, native sharing, an explicit WhatsApp link and a product canonical URL with Open Graph metadata. Configure NEXT_PUBLIC_SITE_URL to the public HTTPS origin. The supplied Netlify website is the fallback for absent, local or Netlify deploy-preview origins. Share URLs include a variant SKU. The product page uses partial prerendering to resolve that SKU against active variants and render the same option and matching preview. An unknown SKU shows a warning. A sold-out option remains unavailable. The canonical URL stays at product level. No checkout calls or reserved stock are involved.
- `cart-drawer.tsx`, `checkout/checkout-summary.tsx`, `bottom-overlay.ts` and the buy bar improve narrow layouts, safe-area spacing and clearance for an inset fixed iframe. The host badge is never modified. On phones the button moves above the measured footprint with the stepper beside or above it.
- `src/app/layout.tsx` now loads DM Sans and Lora Latin variable WOFF2 files via next/font/local. Source packages were @fontsource-variable/dm-sans and @fontsource-variable/lora 5.3.1. Both OFL licences are in `src/assets/fonts`. No new application dependencies, external font requests or lockfile changes.
- `src/lib/actions/admin-settings.ts`, the public settings projection and `supabase/migrations/20261211000000_checkout_configuration.sql` guard against incomplete or seed banking details. Live configuration requires a name and delivery area. EFT may be entirely absent. The new database trigger validates future writes and does not verify account ownership. Apply it via the normal migration process after review. It was applied only to local Supabase.
- `src/lib/approved-content.ts` and `customer-care.tsx` add server-side validation and shared customer information sections. The existing settings remain authoritative for business name, WhatsApp and free delivery area. The new fields are optional deployment configuration, without a new admin subsystem.

## Asset register and owner review

Visually inspected all 18 existing JPEGs. These are content matches to the owner's descriptions, **not verified filename provenance**. No numbered original was available to hash or compare. Original images remain intact. No replacement imagery was generated, sourced externally or uploaded. Product paths below are relative to `public/images/products`. Standard Supabase product-images URLs remain supported. Next Image serves responsive WebP where supported. The gallery removes duplicate URLs and retains a fallback when no image is suitable.

| Requested original | Existing asset and decision |
|---|---|
| 1797320744532.jpeg | Owner confirmed this photo replaces Religious Vests. Visually reviewed in chat. Sleeveless religious vest with a black scoop neckline and brown, black and white leopard print. Original JPEG unavailable in the workspace. Use the neutral fallback until the file is available. No fabric claim. |
| 1000798308.jpg | `src/assets/photos/categories/school-everyday-essentials.jpg` shows stationery. Coming soon only. |
| 1000798307.jpg | `src/assets/photos/hero-banner.jpg` shows a red dust coat, Mabele, Atchar and boots. |
| 1000798278.jpg | `mango-atchar/bulk-20kg.jpg` shows a generic 20 kg bag marked R600. |
| 1000798275.jpg | `mango-atchar/x-hot-garlic.jpg` — Extra Hot with Garlic |
| 1000798272.jpg | `mango-atchar/x-hot.jpg` — Extra Hot |
| 1000798269.jpg | `mango-atchar/plain.jpg` — Plain |
| 1000798266.jpg | `mango-atchar/mild-garlic.jpg` — Mild with Garlic |
| 1000798263.jpg | `mango-atchar/mild.jpg` — Mild |
| 1000798258.jpg | `mango-atchar/hot-garlic.jpg` — Hot with Garlic |
| Existing Hot | `mango-atchar/hot.jpg` — Hot without garlic. Confirm renewed approval. |
| Existing Mabele | `boyne-mabele-maize-meal/fine-{2kg,5kg,10kg,12-5kg}.jpg` show Mabele-Fine bags. Kept catalogue name Boyne Roller Mills Mabele Maize Meal. Confirm exact manufacturer wording and the different texture pictured in the mixed banner. |
| Existing clothing | `church-boots/boots.jpg` restricted to Black, pending colour confirmation. White uses a fallback. `religious-dust-coats/red.jpg` remains a product-level photo. Confirm applicability to both denominations. |
| Other category art | `src/assets/photos/categories/religious-regalia.jpg` shows coats. The original `food-groceries.jpg` includes R600 and is retained unused. The category now uses the price-free Mabele bag. |

**Price discrepancy.** Seven 1 kg tubs show R50, matching the isolated seed. The 20 kg bag matches R600. The previous mapping reused R50 tubs for 50 kg packs listed locally at R1,200. Those photos are now suppressed for 50 kg. Known printed photos are also suppressed if catalogue prices change. Request approved, price-free images for all sizes and flavours, particularly 50 kg. Check hero artwork separately and verify hosted prices with the owner before use. Local amounts do not establish commercial pricing.

### Vest listing temporarily hidden

The owner has paused the vest listing. The storefront excludes it from the catalogue and search, and old product links show the missing-page screen. Boots and dust coats remain visible. Admin records and order history are unchanged. The screenshots and description below document the earlier replacement. To restore it after approval, remove `vestSlug` from `hiddenProducts` in `src/lib/catalog.ts` and update the storefront test.

### Confirmed vest replacement

[Mobile listing](phase-4/after-390-vest.jpg) · [Desktop listing](phase-4/after-1440-vest.jpg)

The existing `/products/religious-vests` storefront entry previously displayed Leopard Print Religious Vest. The eight White and Green records remain unchanged in Supabase. Their prices, sizes and quantities are excluded from the replacement card, page and shared links. No replacement SKU, size, price or stock has been inferred. The product is unavailable pending confirmation.

Before opening checkout, reconcile old stock and saved carts, retire the legacy sale options in admin after owner approval, and enter confirmed replacement SKUs with `pattern` or `colour` set to `Leopard Print`. Upload the supplied original once as the existing product’s base image via admin. Verify the hosted listing and shared preview. Storefront filtering alone does not retire the legacy database records.

## Configuration and outstanding information

All seven sections are **draft pending owner approval**. No policy text, fabricated hours, contact details, measurements or product specifications have been published. Use the server-only STORE_CONTENT_JSON environment variable at build and runtime and rebuild after approved changes. The keys below are the entire optional register. Supply only reviewed public material. Omit blank fields. Each support block, product entry or individual section requires the boolean `approved` set to true. Missing, invalid or draft entries are hidden.

| Location | Required owner input |
|---|---|
| Admin settings | Trading name, support WhatsApp, free delivery area, verified banking information or all EFT fields empty |
| `support` | `telephone` in +27 format, `email`, `hours`, `collectionAddress`, `collectionInstructions`, `coverage`, `turnaround` |
| `sections.about`, `sections.contact` | Approved plain-text `body` for business background and contact instructions |
| `sections.delivery`, `sections.faq` | Approved `body` for collection, coverage, courier process, turnaround and questions |
| `sections.returns`, `sections.privacy`, `sections.terms` | Owner and legal review of each `body`, including returns and refunds, data handling and terms |
| `products.<slug>` | Verified `ingredients`, `allergens`, `storage`, `shelfLife`, optional `descriptionsBySku` map of SKU to text, and `sizeGuide` array of objects with `size` and `measurements` strings including units or footwear conversions |

Start with an unpublished register such as the following. Do not enter credentials or internal notes in public fields.

```json
{
  "support": { "approved": false },
  "sections": {
    "about": { "approved": false },
    "contact": { "approved": false },
    "delivery": { "approved": false },
    "faq": { "approved": false },
    "returns": { "approved": false },
    "privacy": { "approved": false },
    "terms": { "approved": false }
  },
  "products": { "mango-atchar": { "approved": false } }
}
```

## Regression evidence

| Check | Result |
|---|---|
| Production build, lint, type checking | Passed. Next.js 16.5.0 generated 25/25 static pages. |
| Node tests | 5/5 passed. Vest pattern matching, payment and delivery rules, mismatched photos, comparable bulk prices and approval filtering. |
| Playwright Chromium | Passed at 320, 360, 375, 390, 412, 768, 1024 and 1440 px. Checked home, navigation, product, populated cart, demo checkout and tracking with invalid-form focus. No document horizontal overflow detected. |
| Shopping flow | Direct category URL, filter reset, multi-word search, product link, all seven tub choices, 20 kg price and savings, unavailable 50 kg combination, four Mabele weights and photos, unavailable replacement vest with no legacy pricing or purchase controls, quantity and line totals, reload persistence, updates, removal, collection and courier quote passed. |
| Sharing | Checked WhatsApp encoding, native share payload, empty cart, reopening 20 kg Mild with Garlic, unavailable SKU handling and a sold-out 50 kg option. A local HTTP request with the WhatsApp user agent returned the selected bulk photo, title and URL. No real message sent. |
| Demo | No checkout form or sample bank instructions. Local anonymous place_order rejected cash and EFT, unconfigured WhatsApp, outside-area cash, missing delivery address, excessive and zero quantities. The separate anonymous HTTP test received the demo refusal through local Supabase REST with unchanged stock. A direct privileged order insert was also refused. Unknown tracking returned null and proof upload permission was denied. Order counts and every stock quantity were unchanged. Local demo flag remained true with zero orders. |
| Configuration | Temporary settings copy rejected seed banking and accepted omitted EFT. No switch on the real settings row. Admin testing was confined to local fixtures. |
| Netlify badge | Simulated a fixed 162 × 44 iframe with 12 px bottom inset on all five phone widths. The Add to cart button cleared its top. The earlier watcher ignored gaps over 2 px. It now detects gaps through 32 px. Confirm the real host implementation before launch. No plan change established. |
| Accessibility | Initial accessible-name mismatch on the logo link resolved. Final axe scans at 390 px found zero violations under WCAG 2 A/AA and 2.1 A/AA rules on home, Atchar, vests, checkout and tracking. Menu Escape and invalid-field focus exercised. Automated checks do not certify full accessibility. |

The existing calculations, variant records, delivery methods, payment eligibility, order lifecycle and inventory routines were retained. The new configuration checks intentionally reject invalid banking setup. Demo restrictions prevent positive end-to-end live checkout, payment, proof upload, valid-order tracking and stock lifecycle tests. No notification channel was contacted. No production database or sample-data import was used.

### Reproduce on an isolated seeded instance

Use Node 24, the locked npm dependencies and an isolated Supabase instance with the repository migrations and seed. Never run these SQL tests or the seed against production. Set the local Supabase URL and publishable key, leave demo on and use the supplied public site origin for the share assertions. Run the following from the repository root. Start the production server in a separate terminal with the same environment.

```sh
npm run lint
npm run typecheck
npm run build
npm start -- -p 3100
```

```sh
node --conditions=react-server --test tests/storefront-logic.mjs
# Export the isolated instance’s NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY first.
node tests/demo-api.mjs
docker exec -i supabase_db_local-db psql -U postgres -v ON_ERROR_STOP=1 < tests/phase-4.sql
qa=$(mktemp -d)
npm install --prefix "$qa" playwright@1.66.0 @axe-core/playwright@4.14.1 lighthouse@13.8.0
cp tests/storefront.mjs "$qa/"
export CHROME_PATH=/usr/bin/chromium
node "$qa/storefront.mjs"
```

### Performance and accessibility

Lighthouse 13.8.0 before the vest replacement on the local production server, default mobile and desktop presets. One final run per route and device profile. [Recorded lab measurements](phase-4/lighthouse.json) include response counts for WebP. Scores and timings vary with machine load. The earlier mobile runs measured 1.43 s and 1.81 s LCP before share links restored the selected variant.

| Route | Profile | Performance | Accessibility | LCP | CLS | Total blocking time |
|---|---|---:|---:|---:|---:|---:|
| Home | Mobile | 97 | 100 | 2.44 s | 0 | 75 ms |
| Mango Atchar | Mobile | 98 | 100 | 2.36 s | 0 | 47.5 ms |
| Home | Desktop | 100 | 100 | 0.70 s | 0 | 2 ms |
| Mango Atchar | Desktop | 100 | 100 | 0.57 s | 0.036 | 0 ms |

A separate 390 px touch simulation recorded a longest Event Timing duration of 64 ms across flavour, weight, quantity and cart actions. This is a short lab sample. Field INP and real customer percentiles are unknown. Retest on hosted mobile devices and monitor field data after approval.

## Unresolved issues

| Severity | Outstanding issue and action |
|---|---|
| Launch blocker | Owner commercial approval, hosted prices, stock, banking, fulfilment commitments and legal sign-off remain unverified. Keep demo on. |
| High | Obtain original photo files and confirm replacement vest sizes, prices, stock, boot colour, coat mappings, Mabele packaging and price-free Atchar assets. Resolve missing size information and verify food labels. |
| High | Review and apply the new migration to a separate staging project, validate checkout with authorised non-production test data and review rate limits for order lookup and placement. Existing order-number-plus-phone checks remain in place. |
| Medium | No connected Netlify deploy-preview workflow, CLI credentials or staging backend was available. No code was pushed. Recheck live badge clearance, keyboard behaviour, safe areas, screen reader use, share-sheet previews and field performance on a protected preview. |
| Medium | Approve support details, public sections and a process for updating deployment configuration. |

## Business owner launch checklist

- [ ] Confirm each product name, SKU, variant, selling price, stock count and availability.
- [ ] Approve photos, embedded prices or replacements, labels, ingredients, allergens, storage, shelf life and sizing.
- [ ] Verify support WhatsApp, telephone, email and operating hours.
- [ ] Verify the account and beneficiary independently or clear EFT entirely. Remove sample data from the trading database.
- [ ] Confirm local delivery boundary, courier quote process, turnaround, collection address and handover arrangements.
- [ ] Approve About, Contact, Delivery and Collection, FAQ, Returns and Refunds, Privacy and Terms.
- [ ] Confirm Supabase migrations, policies, private payment storage, authorised admins, backups, abuse controls, production origin and Netlify preview isolation.
- [ ] Validate a complete order, payment restrictions, proof handling, stock movements, cancellation, tracking privacy and notifications in authorised staging. Never test using production customer records.
- [ ] Check actual devices and Netlify branding. Record explicit owner approval to disable demo mode as a separate launch action.
