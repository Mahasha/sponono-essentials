# Sponono Essentials: storefront & stock repository

A mobile-first online shop and inventory system for **Sponono Essentials** (Ermelo, South Africa): groceries such as Mango Atchar and Boyne Roller Mills Mabele Maize Meal, religious regalia (dust coats, vests, boots) and future product lines.

Everything the shop shows comes from the database: store name, tagline, categories, products, variant attributes, prices, stock, WhatsApp number, banking details and the free-delivery area. The owner changes them in `/admin` without touching code.

## Features

**Customers (no account needed)**

- Hero banner with the store name, tagline and a "Free Delivery around Ermelo" badge
- Category filter pills, live search, product cards with "From R 50.00" and the number of options
- Product pages with selectors generated from each variant's `attributes` JSONB (e.g. Weight + Flavour, Denomination + Size), live price and `In Stock` / `Only X left` / `Out of Stock` badges
- Slide-out cart that persists in the browser, with line totals, remove/undo and the delivery choice (carried into checkout)
- Checkout with Free Delivery (Ermelo), Local Collection, or Outside Ermelo (courier quote via WhatsApp)
- Three ways to pay:
  - **Order via WhatsApp**: saves the order, clears the cart and opens `wa.me` with an itemised summary
  - **Manual EFT**: banking details with copy buttons, then a proof-of-payment upload (image or PDF) with a progress bar
  - **Cash on Delivery / Collection**: confirmation page with the order number and next steps
- Order tracking at `/track` with the order number and phone number

**Owner (`/admin`, Supabase Auth email/password)**

- Dashboard: pending orders, low-stock variants, today's orders, payments to review, low-stock alerts
- Products & variants: categories, products, photo uploads to Supabase Storage, and a variant builder with custom attributes, a combination generator, per-variant price, SKU, low-stock level, photo and opening stock
- Stock repository (`/admin/stock`): searchable inventory, an **Adjust stock** modal (Restock +, Damaged −, Manual adjustment) that needs a note, and a full stock movement log
- Orders pipeline (`/admin/orders`): status filters, customer details, items, proof of payment, one-tap status changes
- Automatic stock: confirming an order (or marking it paid for the first time) deducts stock and logs `order_confirmed`; cancelling a confirmed order restores it and logs `order_cancelled`
- Store settings (`/admin/settings`): store name, tagline, WhatsApp number, EFT details, free-delivery area, default low-stock threshold, order number prefix

## Tech stack

- Next.js 16.5 (App Router, Cache Components, Turbopack), React 19.3, TypeScript, Tailwind CSS 4
- Supabase: Postgres with Row Level Security, Auth (admins), Storage (`product-images`, `payment-proofs`)
- `@supabase/ssr` 0.12 and `@supabase/supabase-js` 2.120, `zod` 4, `lucide-react`
- Node.js 22 or newer

## Getting started

### 1. Create the Supabase project and database

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run, in order:
   1. `supabase/migrations/20261206000000_schema.sql` (tables, functions, triggers, RLS, storage buckets and policies)
   2. `supabase/migrations/20261208000000_stock_movement_timestamps.sql` (stock history timestamps)
   3. `supabase/seed.sql` (store settings, the three categories and sample products/variants)

   Or with the Supabase CLI:

   ```bash
   npx supabase login
   npx supabase init            # only if supabase/config.toml doesn't exist yet
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push         # applies supabase/migrations
   # then run supabase/seed.sql in the SQL Editor
   ```

### 2. Create the admin login

1. **Authentication → Sign In / Providers**: turn off *Allow new users to sign up*. Admins are created by hand.
2. **Authentication → Users → Add user**: create the owner with email and password (tick *Auto Confirm User*).
3. Allow that user into `/admin` by running this in the SQL Editor:

   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'owner@example.com';
   ```

Being signed in is not enough on its own: only users listed in `admin_users` can use the admin area, the admin RPCs and the admin storage policies.

### 3. Configure and run the app

```bash
cp .env.example .env.local   # then fill in the values below
npm install
npm run dev                  # http://localhost:3000
```

| Variable | Required | Where to find it |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Project URL, e.g. `https://abcd.supabase.co` (dashboard **Connect** or **Project Settings → Data API**) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Publishable key `sb_publishable_…` (**Project Settings → API Keys**). The legacy anon key also works, here or as `NEXT_PUBLIC_SUPABASE_ANON_KEY`. |
| `NEXT_PUBLIC_SITE_URL` | No | Your public URL, used for absolute links in social previews |

Both Supabase values are public by design; RLS protects the data. The app never needs the `service_role`/secret key, so don't add it.

### 4. Make it yours

Sign in at `/admin/login`, then in **Settings**:

- **WhatsApp number**: the seed leaves it empty, so WhatsApp ordering, the WhatsApp checkout option and all WhatsApp links stay hidden until you enter the business number (for example `082 123 4567`).
- **Banking details**: replace the seeded placeholders (`Example Bank`, account `0000000000`). They are deliberately fake so test orders can't reach a real account.
- **Tagline**: the seed uses the brand tagline "Everyday essentials. Close to home."

Add product photos from **Products**.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build (needs the Supabase variables, see below) |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types and run `tsc --noEmit` |

## Deploying

The shop is set up for **Netlify**: `netlify.toml` holds the build settings, and Netlify adds its Next.js adapter automatically. Vercel or any Node.js host also works. Wherever you deploy, set the same environment variables for **both build and runtime**. With Cache Components the home page and product pages are prerendered from Supabase during `next build`, so the build must be able to reach your project. Admin pages, checkout results and tracking always run at request time.

Storefront data is cached (`'use cache'`, tags `catalog` and `store-settings`). Every change made in `/admin` calls `updateTag()`, so the shop updates immediately. Edits made directly in the Supabase dashboard bypass that and appear once the cache revalidates: about a minute for products and stock, up to an hour for store settings.

## How it works

### Project structure

```
supabase/
  migrations/
    20261206000000_schema.sql                    schema, RLS, functions, triggers, storage
    20261208000000_stock_movement_timestamps.sql stock history timestamps
  seed.sql                                       sample store data
src/
  proxy.ts                 refreshes the Supabase session, guards /admin
  app/(store)/             storefront: /, /products/[slug], /checkout, /order/[orderNumber], /track
  app/admin/login/         admin sign-in
  app/admin/(panel)/       dashboard, orders, stock, products, categories, settings
  components/store|admin|ui
  lib/
    catalog.ts             cached public queries
    actions/               Server Actions (storefront and admin)
    admin/auth.ts          admin check used by every admin page and action
    supabase/              browser, server and public clients, database types
    cart/                  guest cart (localStorage) and order hand-off
```

### Database

Tables from the brief: `store_settings` (single row), `categories`, `products`, `product_variants`, `stock_movements`, `orders`, `order_items`. A few additions support them:

| Addition | Why |
| --- | --- |
| `admin_users` | Allow-list of Supabase Auth users who may use `/admin` |
| `products.attribute_keys` | Display order of the selectors (JSONB doesn't keep key order) |
| `product_variants.display_order` | Order of variants and option values |
| `orders.stock_deducted` | Makes stock deduction/restoration happen exactly once |
| `orders.pop_upload_token` | Secret folder for that order's proof of payment |
| `store_settings.order_number_prefix` | Order numbers like `SE-2026-0001` stay data-driven |
| `stock_movements.created_by` | Which admin made a stock change |
| `order_number_counters` | Per-year order sequence |
| `variant_stock_overview` view, `admin_dashboard_stats()` | Stock table, low-stock flags and KPIs |

Database functions do the work that must be trustworthy:

- `place_order()` validates the customer details, merges duplicate cart lines, locks the variants, re-prices every line from the database, checks stock and writes the order and its items in one transaction.
- `get_order_tracking()` returns an order only when the order number and phone number match.
- `attach_proof_of_payment()` links an uploaded file to the order and sets `payment_status = 'pop_uploaded'`.
- `adjust_stock()` is the admin stock modal. `save_product_variants()` saves the variant builder atomically and books opening stock as a `restock` movement.
- The `handle_order_stock` trigger deducts stock when an order is confirmed (or first marked paid) and restores it when a confirmed order is cancelled. If stock is short, confirmation is refused with a message such as "Not enough stock for MA-50KG-HOT: 1 available, 3 needed." Restock first, then confirm.

Stock only changes through these functions, and each change writes a `stock_movements` row. Column privileges stop API clients, admins included, from editing `stock_quantity` directly, so the movement log always explains the current level. Variants and products with order or stock history can't be deleted; deactivate them instead.

Phone numbers are stored in E.164 (`+27821234567`). Customers can type `082 123 4567`, `+27 82 123 4567` and similar. The store WhatsApp number is stored as `27821234567` for `wa.me` links.

### Security notes

- RLS is enabled on every table. Customers can only read active catalogue data and store settings; orders are reachable only through the RPCs above.
- `/admin` is guarded three times: `src/proxy.ts` redirects signed-out visitors, every admin page and Server Action re-checks `is_admin()`, and RLS enforces it in the database.
- `payment-proofs` is a private bucket. Customers can only upload into their order's secret folder (images or PDF, max 10 MB). Admins view proofs through 10-minute signed links. `product-images` is public (max 5 MB).
- The public endpoints (placing orders, tracking, proof uploads) have **no rate limiting or CAPTCHA**. If spam becomes a problem, add bot protection in front of the site, e.g. Vercel Firewall or Cloudflare Turnstile.
- Tracking needs the order number and the phone used at checkout. Order numbers are sequential, so treat the phone number as the secret part.

### Regenerating database types

`src/lib/supabase/database.types.ts` matches the schema. After changing the schema:

```bash
npx supabase gen types typescript --project-id <your-project-ref> --schema public > src/lib/supabase/database.types.ts
```

Keep the `Constants` export at the end of the file (the CLI generates it too).

### Local Supabase (optional)

```bash
npx supabase init       # only if supabase/config.toml doesn't exist yet
npx supabase start      # needs Docker
npx supabase db reset   # applies the migrations and supabase/seed.sql
```

Use `http://127.0.0.1:54321` and the publishable/anon key printed by `supabase start` in `.env.local`. Create the admin user in the local Studio (`http://127.0.0.1:54323`) and insert it into `admin_users` as above.
