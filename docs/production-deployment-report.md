# Sponono Essentials · Production deployment report

**Date:** 16 December 2026 (SAST)  
**Outcome:** Release deployed to production. Database migrated. **Demo mode remains enabled** and anonymous orders are refused.  
**Not completed in this session:** visual verification, screenshots and Lighthouse on the live site (see [Live website verification](#live-website-verification)).

## Summary

| Item | Status |
|---|---|
| Supabase project | `Sponono essentials` (`wvumlsxceencxngjltnw`, eu-central-1, Postgres 17, Free plan) |
| Migrations applied | `20261211000000`, `20261212000000`, `20261213000000`, `20261216000000` |
| Production branch | `dev` at merge commit `c500656` (PR #2, fast-forward base `f66dd5f`, no conflicts) |
| Netlify production deploy | `6b2290e698a5c565ad4def1b`, state `ready`, context `production`, published 13:24:21 UTC, commit `c500656` |
| Deploy preview (pre-merge build gate) | `6b228fd8ca0899a834e31478`, `ready`, commit `c2171d9` |
| Catalogue webhooks | Active on four tables, end-to-end 204, unauthorised 401 |
| Demo mode | `true`; anonymous `place_order` refused with the demo-store message; 0 orders |
| Indexing | `NEXT_PUBLIC_SITE_INDEXABLE=false` set explicitly; robots disallow confirmed by an external fetcher |

## Production database migration

### Pre-flight findings

- **Three** migrations were outstanding, not two. Production history ended at `20261210000000_product_photos`; `20261211000000_checkout_configuration` had also never been applied.
- **No schema drift.** None of the three migrations' columns, functions or triggers existed. The schema matched the recorded history exactly.
- **No platform backup exists.** The organisation is on the Supabase Free plan, which has no daily backups or point-in-time recovery. In their place:
  - A full logical snapshot of every `public` table was read before any write (3 categories, 5 products, 57 variants, 1 settings row, 55 stock movements, 0 orders, 1 admin). All rows were opening seed data.
  - MD5 fingerprints of the existing product, variant, category and settings columns were recorded for before/after comparison.
  - Every change was additive, so the [rollback SQL](#database-rollback) is the recovery path.

### Application method

Each repository migration file was executed verbatim inside its own transaction, together with an insert into `supabase_migrations.schema_migrations` using the **file's own version**. The MCP `apply_migration` tool was deliberately not used: it stamps the current time as the version, which would make `supabase db push` try to reapply the files later.

### Verification

| Check | Result |
|---|---|
| Migration history | 8 versions, matching `supabase/migrations/` one-to-one |
| `store_settings` new columns | `phone`, `email`, `physical_address`, `business_hours`, `delivery_days`, `delivery_options` (default labels) |
| `products` new columns | `search_keywords`, `ingredients`, `allergens`, `shelf_life` |
| Keywords: Boyne Roller Mills Mabele Maize Meal | `pap`, `mielie meal`, `maize`, `sorghum`, `mabele` |
| Keywords: Mango Atchar | `achar`, `achaar`, `pickle` |
| Keywords: boots, dust coats, vests | Empty, as intended |
| Food information | All null, pending owner approval |
| Variant fingerprint (SKU, label, price, stock, image, flags) | Unchanged |
| Category and settings fingerprints | Unchanged |
| Product fingerprint | Unchanged apart from `updated_at` on the two keyword rows, bumped by the existing `products_touch_updated_at` trigger |
| Total stock / stock movements / orders | 504 / 55 / 0 before and after |
| Anonymous read of new columns | Confirmed as `anon` |
| PostgREST schema cache | Reloaded by `notify pgrst` in each migration |
| RLS | No policy changed. Checkout validation trigger added; no grants widened |

## Code changes added in this session

Committed separately on `release/storefront-review`, then merged with PR #2.

| Commit | Change |
|---|---|
| `5290c44` | `supabase/seed.sql` repeats the keyword backfill. A fresh local reset seeds products *after* migrations, so search aliases were empty locally while populated in production. Touches only rows with no keywords. |
| `625a9e8` | `/api/revalidate` compares the bearer token in constant time (SHA-256 digests with `timingSafeEqual`). |
| `c2171d9` | `20261216000000_catalog_webhooks.sql`: statement-level `catalog_webhook` triggers on `categories`, `products`, `product_variants` and `store_settings` call `private.notify_catalog_change()`, which posts through `pg_net`. Endpoint and secret are read from Supabase Vault, so the migration contains no credentials and fresh environments never call production. |

The Codex commits `ad5f25c`, `97fb304`, `7f124df` and `ed1fca4` are preserved unchanged.

## Catalogue cache webhooks

- `CATALOG_WEBHOOK_SECRET`: generated (56 random characters), stored as a **secret** Netlify variable, production context, `functions` and `runtime` scopes only. Not exposed to the browser bundle.
- Vault entries `catalog_webhook_url` and `catalog_webhook_secret` created once (checked for duplicates first).
- One trigger per table. Statement-level, so a bulk edit sends one request, not one per row. These replace dashboard "Database Webhooks", which would have stored the bearer token in plain text in each trigger definition.
- The function lives in the non-exposed `private` schema; `anon` and `authenticated` have no access.

| Probe from production database to live endpoint | HTTP |
|---|---:|
| No Authorization header | 401 |
| Wrong bearer token | 401 |
| Correct bearer token | 204 |
| Trigger-fired, `categories` (zero-row update) | 204 |
| Trigger-fired, `product_variants` (zero-row update) | 204 |

**To rotate the secret:** update the Netlify variable, redeploy, then `select vault.update_secret((select id from vault.secrets where name = 'catalog_webhook_secret'), '<new value>');`.

## Stock validation

Tested on an isolated local Postgres with all migrations and the seed. Supabase roles, `auth` and `storage` were stubbed. Production was never used for order tests.

| Scenario | Result |
|---|---|
| `tests/phase-4.sql` (excess quantity, zero quantity, out-of-stock 50 kg X Hot + Garlic, duplicate lines 2+2 against 3 pairs, demo refusals, unknown tracking, settings trigger) | Passed, before and after the webhook migration |
| Two pending orders for the last unit, confirmed concurrently | One confirmed; the second blocked on the row lock, then failed with "Not enough stock … 0 available". Stock ended at 0, one deduction |
| Same order confirmed and marked paid concurrently | Single deduction; `stock_deducted` guarded by the order row lock |
| Production, as `anon`, in a rolled-back transaction | Refused: "This is a demo store, so orders can't be placed yet." 0 orders |

Order lifecycle and deduction rules were not changed.

## Regression testing

| Check | Result |
|---|---|
| `npm run lint` | Passed |
| `npm run typecheck` | Passed |
| `node --conditions=react-server --test tests/storefront-logic.mjs` | 8/8 passed |
| `tests/phase-4.sql` on isolated database | Passed |
| Production build | Passed on Netlify (deploy preview, then production). The sandbox could not reach Supabase, so the build ran on Netlify's own infrastructure |
| Netlify secret scan | 288 files, no matches |
| `tests/demo-api.mjs`, `tests/storefront.mjs` (Playwright, 8 viewports, axe, Lighthouse) | **Not run.** Both need a local Supabase REST endpoint. The Supabase CLI containers and the PostgREST binary could not be fetched in this session (container registries blocked; binary download blocked by the session's safety policy). The anonymous REST refusal was verified directly in SQL as `anon` instead |

## Live website verification

**Verified**

- Netlify reports deploy `6b2290e6…` live as the production deploy for `sponono-essentials.netlify.app`, built from `c500656` on `dev`.
- The live `/api/revalidate` endpoint behaves as specified (table above).
- An external fetcher received `robots_disallowed` from the new deploy, consistent with `robots.ts` returning `disallow: /` in demo mode. Layout metadata sets `noindex, nofollow` under the same rule.

**Not verified in this session.** The cloud browser became unavailable partway through, and the sandbox cannot reach `netlify.app`, so the following still needs a person (or a fresh session with a browser):

- [ ] Refreshed design: Fraunces headings, DM Sans body, cream background, deep brown structure
- [ ] Marigold cart and Add to cart buttons; indigo selected options
- [ ] Four product listings; **no** Leopard Print / Religious Vests listing (hidden in code via `hiddenProducts`; still active in the database)
- [ ] Search: "pap", "mielie meal", "sorghum", "achaar", "pickle" each return the expected product
- [ ] Per-kilogram unit pricing on Mabele and Atchar weights
- [ ] Contact and policy pages show "pending" states only, with no fabricated details
- [ ] Cart add, remove and reload persistence; WhatsApp share link; courier quote link with cart contents
- [ ] Demo banner visible; checkout disabled
- [ ] Mobile layouts at 320–412 px; any bottom badge does not cover totals or buttons
- [ ] Mobile and desktop screenshots
- [ ] Lighthouse mobile and desktop on home and Mango Atchar (PageSpeed Insights works without local tooling)

A cached copy of the home page taken at 11:05 UTC, before both of today's deploys, still showed the vest card. That copy does not reflect the current release.

## Performance

The previously measured mobile product LCP was 3.13 s. It was **not re-measured** in this session.

**Likely structural cause found.** The Next.js server function runs in **us-east-2 (Ohio)**, while Supabase is in **eu-central-1 (Frankfurt)** and customers are in South Africa. The product page streams its content inside `Suspense`, so an uncached render waits on transatlantic database round trips before the LCP text paints.

**Recommendation (Medium):** in Netlify, set the functions region to `eu-central-1` (Project configuration › Build & deploy › Functions › Region), redeploy, then measure. The team is already on the Pro plan, which offers region selection. No purchase was made.

No speculative front-end changes were made without measurements. Visual-refresh styling is untouched.

## Netlify badge

- The application code injects no badge. It only contains a defensive bottom-overlay watcher that keeps purchase controls clear of a fixed bottom iframe.
- The connector exposes no badge or snippet setting, and the live DOM could not be inspected.
- **Action:** check *Project configuration › Build & deploy › Post processing › Snippet injection* for any injected badge.
- The team is on `nf_team_pro`; no plan change is needed or was made.

## Accessibility

No new accessibility measurements were taken. The Phase 4 axe results (zero violations under WCAG 2.0/2.1 A/AA at 390 px) remain the latest evidence. Re-run them on the live site with the checklist above.

## Security advisor (Supabase)

All findings pre-date this release. None relate to the new objects.

| Level | Finding | Assessment |
|---|---|---|
| WARN | `SECURITY DEFINER` RPCs callable by `anon` and `authenticated` (`place_order`, `get_order_tracking`, `attach_proof_of_payment`, `can_upload_payment_proof`, `is_admin`) | Intentional storefront API. Each validates its inputs and admin RPCs check `is_admin()` internally |
| WARN | Leaked-password protection disabled | Owner decision for admin accounts |
| INFO | `order_number_counters` has RLS with no policies | Intentional: only reachable through definer functions |

## Outstanding owner decisions

All remain **pending owner approval**. No values were invented.

- WhatsApp and telephone numbers
- Business email and physical address
- Operating hours and delivery days
- Privacy policy and POPIA disclosures
- Returns and refunds policy; terms and conditions
- Product ingredients, allergens and shelf life
- Approved product photography (no disputed or AI-generated images restored)
- Manufacturer-approved Mabele naming
- Confirmation of the 50 kg atchar price of R1,200 (R24/kg). The production variants are currently R1,200
- **How to handle competing pending orders.** Pending orders do not reserve stock; the second confirmation of a last unit fails at confirmation time, not at checkout
- **Banking details.** Production `store_settings` still holds the seed EFT values (Example Bank, zero account). The new trigger correctly blocks switching demo mode off until these are replaced with verified details or cleared

## Remaining issues

| Severity | Issue | Action |
|---|---|---|
| Launch blocker | Commercial approval, legal pages, banking, real contact details and stock outstanding | Keep demo mode on |
| High | Live visual, functional and responsive verification plus screenshots not done in this session | Run the checklist above |
| High | Competing pending orders do not reserve stock | Business decision before accepting payments |
| Medium | Functions region (us-east-2) is far from the database (eu-central-1); mobile LCP unverified | Move region, redeploy, measure |
| Medium | No platform backups on the Supabase Free plan | Schedule `supabase db dump` off-site, or decide on a paid plan (not purchased) |
| Medium | Playwright, axe and Lighthouse suites not executed | Run against an isolated stack where the Supabase CLI is available |
| Low | Admin settings screen cannot edit the new contact and delivery fields; `authenticated` also has no column `UPDATE` grant on them | Owner edits via the Supabase table editor for now; add grants when an admin form is built |
| Low | Religious Vests is still `is_active` in the database; hidden only in code | Retire or replace in admin after owner approval |
| Low | `src/assets/fonts/lora-latin-wght-normal.woff2` is unused | Remove in a housekeeping change |

## Rollback

### Application (instant, no database change needed)

The previous application (`f66dd5f`) only reads columns that still exist, so it runs against the migrated schema.

1. Netlify › Deploys › open `6b227a86ee1c1b1ade4b8323` (commit `f66dd5f`) › **Publish deploy**.
2. To make it permanent: `git revert -m 1 c500656` on `dev` and push. Do not force-push.

The webhooks will then receive 404s from the old app. That is harmless, but you can drop the triggers (step 1 below) to silence them.

### Database rollback

Only roll back the database **after** rolling back the application, because the release code reads these columns. Dropping columns deletes any owner-entered values in them.

```sql
begin;
-- 20261216000000_catalog_webhooks
drop trigger if exists catalog_webhook on public.categories;
drop trigger if exists catalog_webhook on public.products;
drop trigger if exists catalog_webhook on public.product_variants;
drop trigger if exists catalog_webhook on public.store_settings;
drop function if exists private.notify_catalog_change();
delete from vault.secrets where name in ('catalog_webhook_url', 'catalog_webhook_secret');
-- 20261213000000_product_information
alter table public.products drop column search_keywords, drop column ingredients,
  drop column allergens, drop column shelf_life;
-- 20261212000000_public_details
alter table public.store_settings drop column phone, drop column email,
  drop column physical_address, drop column business_hours,
  drop column delivery_days, drop column delivery_options;
-- 20261211000000_checkout_configuration
drop trigger if exists validate_checkout_configuration on public.store_settings;
drop function if exists public.validate_checkout_configuration();
delete from supabase_migrations.schema_migrations
 where version in ('20261211000000', '20261212000000', '20261213000000', '20261216000000');
notify pgrst, 'reload schema';
commit;
```

## Demo mode confirmation

`store_settings.demo_mode` is `true` in production. An anonymous `place_order` call was refused with the demo-store message. Order count is 0 and total stock is 504, unchanged from before the release. No customer order, inventory deduction or notification was created in production.
