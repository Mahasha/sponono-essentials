# Sponono Essentials · Partner demo production deployment report

**Date:** 16 December 2026 (SAST). All times below are UTC.
**Outcome:** Deployed and verified on production. **Demo mode remains enabled.** No orders, stock movements or business records were changed apart from the intended Atchar catalogue updates.

## Summary

| Item | Result |
|---|---|
| Final application commit on `dev` | `7ba8528` (contains `76c4969`, `97b33e5`, `b38955d`, `29d9668`, `6bfa420`) |
| Netlify production deploy | `6b22ea754e81f8e68be1b565`, state `ready`, context `production`, branch `dev` |
| Published | 2026-12-16 19:46:27 UTC (build 27 s, secret scan 313 files, 0 matches) |
| Production URL | https://sponono-essentials.netlify.app/ |
| Supabase project | `Sponono essentials` (`wvumlsxceencxngjltnw`, eu-central-1, Postgres 17) |
| Migrations applied today | `20261217000000`, `20261218000000`, `20261219000000` (new, see below) |
| Demo mode | `true`. Anonymous `place_order` refused: "This is a demo store, so orders can't be placed yet." |
| Indexing | `robots.txt` returns `Disallow: /` |

The documentation commit that adds this report triggers one further production build. It contains no application changes.

## GitHub

All four Codex commits were present on `dev` with `29d9668` at the tip. No newer commits existed. Two commits were added in this session:

| Commit | Change |
|---|---|
| `6bfa420` | `20261219000000_plain_bulk_atchar_storage_photos.sql` (see discrepancy below) |
| `7ba8528` | Contact page and footer format the WhatsApp number as `+27 71 729 0106`, matching Customer care |

## Production database

### Pre-flight

- Project confirmed by reference `wvumlsxceencxngjltnw`, status `ACTIVE_HEALTHY`.
- Migration history ended at `20261216000000`, as expected. **No drift:** `eft_enabled` and `eft_requires_whatsapp` did not exist; all 14 flavoured bulk variants were still active.
- Live Netlify deploy was already `29d9668`, whose `getStoreSettings` handles both schemas. Migrating could not break the running site.
- **Rollback record** (Free plan has no platform backups): before-state of every bulk Atchar variant (`sku`, `is_active`, `image_url`) captured, plus MD5 fingerprints and counts of all business tables. EFT values were fingerprinted, never read in clear.

### Discrepancy found and fixed

`20261217000000` clears bulk photos only where `image_url` equals the seed's **relative** paths (`/images/products/mango-atchar/...`). Production stores them as **Supabase Storage URLs**, so that statement matched nothing, and `MA-20KG-PLAIN` would have kept the bag labelled **Hot**, and `MA-50KG-PLAIN` a 1kg tub.

The reviewed migration was applied unchanged. A separate follow-up, `20261219000000`, clears only those two Plain bulk `image_url` values by filename suffix. Storage files, prices and stock are untouched. The previous values are in the rollback record.

**Prices:** no discrepancies. All 1kg variants R50, 20kg R600, 50kg R1,200. No price was changed.

### Application method

Each file was executed verbatim in one transaction together with an insert into `supabase_migrations.schema_migrations` using the file's own version, as in the previous release. `apply_migration` was not used because it stamps the current time.

### Verification

| Check | Before | After |
|---|---:|---:|
| Migration history | 8 | 11, matching `supabase/migrations/` one-to-one |
| Variants (rows) | 57 | 57 (none deleted) |
| Active variants | 57 | 45 (12 flavoured bulk variants deactivated) |
| Total stock | 504 | 504 |
| Variant id/SKU/price/stock fingerprint | `c9d53265…` | `c9d53265…` (identical) |
| Products / categories fingerprints | `63a76f7a…` / `da2aae3f…` | identical |
| Non-banking settings fingerprint | `2ac59ad3…` | identical |
| Private EFT values fingerprint | `619ccefc…` | identical (preserved) |
| Stock movements / orders / admins | 55 / 0 / 1 | 55 / 0 / 1 |
| `whatsapp_number` | null | `27717290106` |
| `eft_enabled` | n/a | `false` (demo mode) |

Active Mango Atchar: seven 1kg flavours, `MA-20KG-PLAIN` (6 in stock, no photo), `MA-50KG-PLAIN` (3 in stock, no photo). Deactivated flavoured bulk rows keep their stock, prices and photos for history.

Religious wear: Church Boots (14 active variants) and Religious Dust Coats (10) unchanged and live. Religious Vests still hidden in code (404 on the storefront); database row untouched.

Catalogue cache: the statement-level webhooks fired on each migration and returned HTTP 204 four times. The live site reflected the changes immediately, before the new build.

Supabase security advisor: unchanged from the previous report. No new findings.

## Banking information security

| Surface | Method | Result |
|---|---|---|
| Column privileges | `has_column_privilege` for `anon` and `authenticated` on all four `eft_*` columns, SELECT and UPDATE (`tests/private-eft.sql`) | None |
| Anonymous SQL | `set role anon; select eft_account_number …` | `permission denied` |
| Authenticated SQL | `set role authenticated; select * …` | `permission denied` |
| Public REST, targeted | `GET /rest/v1/store_settings?select=eft_bank_name,eft_account_number` with the publishable key | `42501 permission denied` |
| Public REST, wildcard | `select=*` | `42501 permission denied` |
| Public REST, safe columns | `select=whatsapp_number,eft_enabled,demo_mode` | `27717290106`, `false`, `true` |
| Definer RPCs (`place_order`, `get_order_tracking`, `attach_proof_of_payment`, `can_upload_payment_proof`) | Source review | Never return banking fields |
| `variant_stock_overview` | `security_invoker` view | Uses only `id` and `default_low_stock_threshold` |
| HTML source and RSC payloads | Code audit | The app has **no** service-role key and no query selects an `eft_*` column; its only database role cannot read them. Nothing that renders can contain them |
| Admin settings form | Code audit | Selects and updates no banking columns |
| Customer pages | Live | Contact and checkout show "For security, please request banking details on WhatsApp" linking to `wa.me/27717290106` |

**Consequence for the owner:** banking details can now only be changed from the Supabase dashboard (service role), not from the website admin. This is intended.

## Netlify

- Project `sponono-essentials` (`12de3eb1-…`), team Pro, production branch `dev`.
- Builds today: `6b22e883…` (`29d9668`), `6b22e9c3…` (`6bfa420`), `6b22ea75…` (`7ba8528`). All `ready`, no build errors.
- Environment variables: the connector offers no read operation for them. Verified by behaviour instead: Supabase reads work, catalogue webhook secret matches (204), `NEXT_PUBLIC_DEMO_WHATSAPP` comes from `netlify.toml`, indexing disabled.

## Live storefront verification

### Mango Atchar

| Step | Result |
|---|---|
| 1kg Mild with Garlic | Photo gallery, seven flavours, R50 |
| Switch to 20kg | Plain only, R600, R30/kg, "Save R400", flavour selector gone, "Photo coming soon" panel, no Hot bag |
| Switch to 50kg | Plain only, R1,200, R24/kg, "Only 3 left" |
| Back to 1kg | All seven flavours return |
| Direct `?variant=MA-20KG-PLAIN` / `MA-50KG-PLAIN` | Render correctly on first load and on refresh |
| Retired link `?variant=MA-20KG-HOT` | Falls back to 1kg with "The shared option is unavailable" notice. No blank page |
| WhatsApp share links | Carry the selected variant, price and URL |
| Quantity cap | 50kg stops at 3; button then reads "All available stock is in your cart" |
| Cart | Both bulk packs added (R4,200), persisted across reloads |

**Blank display:** not reproduced on the live site in any sequence above, including refresh and retired SKUs.

### Other checks

| Area | Result |
|---|---|
| Homepage | Branding, hero, combined Food & Groceries photo (Mabele Fine and Plain Atchar), Church & Religious Wear photo, four compact product cards, School & Everyday Essentials coming soon |
| WhatsApp number | `+27 71 729 0106` / `wa.me/27717290106` on header, Customer care, Contact, footer, checkout and banking links |
| Demo checkout | Order summary only, no form, "Please do not send payment" |
| Order tracking | "This is a demo store, so there are no orders to track yet." |
| Missing pages | Branded 404 for unknown products and the hidden vest listing |
| Real WhatsApp messages | None sent |

### Automated tests

| Test | Result |
|---|---|
| `npm run lint`, `npm run typecheck` | Passed |
| `tests/storefront-logic.mjs` | 9/9 passed |
| `tests/private-eft.sql` | Passed on production in a rolled-back transaction |
| `place_order` as `anon` | Refused by demo mode (rolled back) |
| `tests/phase-4.sql`, `tests/storefront.mjs`, `tests/demo-api.mjs` | **Not run.** They need a fixture database or local Supabase REST; production is not a valid target and this sandbox cannot reach `netlify.app` |

### Screenshots

In `docs/partner-demo/production/`: `desktop-1440-home.png`, `desktop-1440-atchar-50kg.jpg`, `desktop-1440-contact.jpg`, `mobile-500-home.jpg`, `mobile-500-contact.jpg`, `mobile-500-retired-sku-fallback.jpg`, `mobile-600-atchar-1kg.jpg`, `mobile-600-atchar-20kg.jpg`, `mobile-600-atchar-50kg.jpg`, `mobile-600-cart-bulk.jpg`, `mobile-600-demo-checkout.jpg`.

## Commercial safeguards

| Safeguard | Status |
|---|---|
| Demo mode enabled | Yes (`demo_mode = true`) |
| Real orders blocked | Yes, database trigger refuses inserts |
| Stock reserved or deducted by demo checkout | No. Cart is client-side; stock unchanged at 504 |
| Payment requested | No |
| Banking details private | Yes (table above) |
| Customer notifications | None triggered |
| Search indexing | Disabled |
| Illustrative photographs | Labelled "AI-edited catalogue example" and demo-only |

## Outstanding issues

| Severity | Issue | Action |
|---|---|---|
| Launch blocker | Real banking details, stock, legal pages and commercial approval outstanding | Keep demo mode on |
| Medium | Responsive widths 320, 360, 390 and 412 px not tested: the cloud browser's minimum width is 500 px. 500, 600 and 1440 px verified | Check on a phone or run `tests/storefront.mjs` against an isolated stack |
| Medium | Playwright, axe and Lighthouse suites still not run | Run where a local Supabase stack is available |
| Medium | "Powered by Netlify" badge visible bottom-right on every page. It did not cover purchase controls at 500–1440 px | Disable in Netlify › Project configuration › Build & deploy › Post processing |
| Medium | Functions in us-east-2, database in eu-central-1 (carried over) | Move functions region and re-measure LCP |
| Low | Browser tab title keeps the first-loaded variant after switching options client-side | Update `document.title` on selection |
| Low | Future `store_settings` columns are not readable by the storefront until added to the column grant | Add a grant line in any migration that adds a public setting |
| Low | Bulk packs show a text panel until photographs of Plain bulk stock are approved | Upload through admin when available |

## Rollback

**Application:** in Netlify › Deploys, publish `6b22e883606202f9c5dd5504` (`29d9668`). It runs against the migrated schema.

**Database** (only if instructed; restores demo-era exposure of the seed values):

```sql
begin;
-- 20261219000000 / 20261217000000: reactivate flavoured bulk rows and restore photos
update public.product_variants set is_active = true
 where sku ~ '^MA-(20|50)KG-' and sku not like '%-PLAIN';
update public.product_variants set image_url =
  'https://wvumlsxceencxngjltnw.supabase.co/storage/v1/object/public/product-images/products/mango-atchar/bulk-20kg.jpg'
 where sku = 'MA-20KG-PLAIN';
update public.product_variants set image_url =
  'https://wvumlsxceencxngjltnw.supabase.co/storage/v1/object/public/product-images/products/mango-atchar/plain.jpg'
 where sku = 'MA-50KG-PLAIN';
-- 20261218000000: not recommended. Reverting would re-expose banking columns.
delete from supabase_migrations.schema_migrations where version in ('20261217000000','20261219000000');
commit;
```
