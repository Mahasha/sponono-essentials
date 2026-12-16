# Sponono Essentials storefront review

Local production builds against isolated, seeded Supabase. Start revision `f66dd5f`. Demo mode stayed on. No hosted writes, deployment or changes to price, stock deduction, payment rules or order states.

## Rollout

Apply `20261212000000_public_details.sql` and `20261213000000_product_information.sql` in order **before deploying this build**. The catalogue reads new columns. Both migrations were applied locally only.

1. **Launch safeguards** (`ad5f25c`). Extended the existing singleton settings row. Footer, contact and courier sections use public details. The courier link encodes quantities, product names and variant labels in a WhatsApp draft. It does not send a message or create an order. The four new pages are linked in the footer. Tracking links to privacy. The demo hides the phone form. Policy templates name the missing material internally and display a pending notice until approved.
2. **Navigation and cache** (`97fb304`). School appears in menus with a link to the coming-soon section while empty. It stays out of filters. Gallery labels use all attributes common to pictured SKUs. Thumbnails were already eager, sharing was adjacent to the variant controls and the sticky bar was already in flow. Both missing URLs and missing products use the page-not-found title. Kept the existing document navigation for product links and Next title announcements for client routes.
3. **Product data** (`7f124df`). Seeded product search arrays from existing listing names. The mixed Mabele Maize Meal listing receives both requested search groups. These aliases make no ingredient claims. Weight radios show the matching variant price and unit cost including fractional kg and grams. Database food details appear only when filled, with the existing approved register as a fallback. No renaming or price edits.
4. **Visual refresh**. Cream background, deep brown structure, indigo selection rings and links, marigold buying controls with dark borders. The cart count uses the same buying colours. Green and amber remain stock indicators. Supporting text is darker. Product frames already use a square white surface and contain-fit. The previous revision removed the disputed hero photo, so the desktop hero reserves a 320–384px high panel for the basket emblem until an approved photo exists. The trust line reads the area and optional days.

## Operations and owner checklist

- **Critical** — Verify the store_settings row with id 1. Populate only approved public values for store_name, whatsapp_number (27 prefix, digits only), phone (+27), email, physical_address, business_hours, free_delivery_area, delivery_days and delivery_options. The latter maps each existing delivery method to its public title and supports the literal token `{area}`. The checkout enum, fees and method eligibility remain authoritative. Empty contact fields and days are hidden. Verify the prefilled courier draft on a real device before accepting orders.
- **Critical** — Complete the contact instructions and obtain South African legal review for POPIA phone processing, purpose, retention, rights and contact, returns windows, costs, refunds, seller details, delivery, disputes and terms. Use the existing server-only `STORE_CONTENT_JSON` register, with `sections.contact`, `sections.returns`, `sections.privacy`, `sections.terms` each containing a plain-text `body` and `approved: true` only after sign-off. Redeploy after environment changes.
- **Critical** — Supabase `place_order` already aggregates duplicate IDs, checks live stock under shared locks and rejects excess before inserting. Deduction occurs on confirmation or payment. Pending orders can compete for the same last unit. Decide how to handle that case and test simultaneous payments in staging before launch.
- **High** — In Netlify, keep `NEXT_PUBLIC_SITE_INDEXABLE` false until launch. Once approved for live ordering set it to `true` and rebuild. Demo mode still overrides it. Check robots.txt, sitemap.xml, public metadata and private route exclusions. Unapproved templates remain noindex.
- **High** — No badge injector exists in this project. The existing observer only measures fixed overlays. No badge removal, hiding or repositioning added. Disable the hosted Powered by Netlify branding for this project if the account permits it. If mandatory, request a plan with badge removal from Netlify. Dashboard permissions and exact control name could not be confirmed from this environment (HTTP 403). Recheck actual checkout line totals and mobile purchase controls after hosting changes.
- **High** — Confirm the manufacturer's exact Mabele name, grade and category copy. The database says Mabele Maize Meal while the existing storefront says Mabele Fine. Confirm the 50 kg atchar price of R1,200 (R24/kg). Fill products.ingredients, allergens and shelf_life only with verified information. Confirm storage instructions separately.
- **High** — Supply real, consistently lit stock photos on plain light backgrounds. Replace the watermarked and R50-labelled atchar, brown boots with matching Black and White variants, coarse hero bag with the correct grade and generated Boyne, Pritt and Croxley packaging. Check every pack size and flavour. Original files are untouched. Vests remain withdrawn.
- **Medium** — Approve the heading font and desktop hero. **Fraunces** is the applied choice for its distinctive curved serifs. **Bitter** offers firmer slab serifs and **Vollkorn** is more restrained. Compare Lora in P3 with Fraunces in P4. DM Sans stays for body copy. Change the local face bound to `--font-heading` in src/app/layout.tsx. Fraunces Latin variable WOFF2 and OFL licence are bundled without adding a package dependency.

## Cache and deployment history

Next 16.5 Cache Components uses tagged Supabase reads with 30-second client stale time, 60-second revalidation and 300-second catalogue expiry. Admin mutations call updateTag. Commit `3b4c0cd` showed the vest and `ca29171` withdrew it and changed the category copy. These releases explain both states. Without request logs there is no way to attribute the specific loads to a rollout, data edit or old CDN response.

For external edits set a strong server-only `CATALOG_WEBHOOK_SECRET` in Netlify. Configure Supabase Database Webhooks for INSERT, UPDATE and DELETE on categories, products, product_variants and store_settings. POST to the deployed `/api/revalidate` with `Authorization: Bearer <secret>`. It expires both server tags immediately. Never expose the secret to the browser. An open tab must navigate or reload for new content. Verify one approved change on staging. The hosted webhook is not installed here.

## Screenshots

Each column is a full-page Chromium capture at 900px viewport height. Checkout uses a cart with one product. Each phase's after state is the next phase's identical before state. The 404 uses /missing-page.

| Route | Width | Before P1 | After P1 / before P2 | After P2 / before P3 | After P3 / before P4 | After P4 |
|---|---:|---|---|---|---|---|
| / | 390 | [P0](review/p0-390-home.jpg) | [P1](review/p1-390-home.jpg) | [P2](review/p2-390-home.jpg) | [P3](review/p3-390-home.jpg) | [P4](review/p4-390-home.jpg) |
| / | 1440 | [P0](review/p0-1440-home.jpg) | [P1](review/p1-1440-home.jpg) | [P2](review/p2-1440-home.jpg) | [P3](review/p3-1440-home.jpg) | [P4](review/p4-1440-home.jpg) |
| /products/church-boots | 390 | [P0](review/p0-390-boots.jpg) | [P1](review/p1-390-boots.jpg) | [P2](review/p2-390-boots.jpg) | [P3](review/p3-390-boots.jpg) | [P4](review/p4-390-boots.jpg) |
| /products/church-boots | 1440 | [P0](review/p0-1440-boots.jpg) | [P1](review/p1-1440-boots.jpg) | [P2](review/p2-1440-boots.jpg) | [P3](review/p3-1440-boots.jpg) | [P4](review/p4-1440-boots.jpg) |
| /products/mango-atchar | 390 | [P0](review/p0-390-atchar.jpg) | [P1](review/p1-390-atchar.jpg) | [P2](review/p2-390-atchar.jpg) | [P3](review/p3-390-atchar.jpg) | [P4](review/p4-390-atchar.jpg) |
| /products/mango-atchar | 1440 | [P0](review/p0-1440-atchar.jpg) | [P1](review/p1-1440-atchar.jpg) | [P2](review/p2-1440-atchar.jpg) | [P3](review/p3-1440-atchar.jpg) | [P4](review/p4-1440-atchar.jpg) |
| /checkout | 390 | [P0](review/p0-390-checkout.jpg) | [P1](review/p1-390-checkout.jpg) | [P2](review/p2-390-checkout.jpg) | [P3](review/p3-390-checkout.jpg) | [P4](review/p4-390-checkout.jpg) |
| /checkout | 1440 | [P0](review/p0-1440-checkout.jpg) | [P1](review/p1-1440-checkout.jpg) | [P2](review/p2-1440-checkout.jpg) | [P3](review/p3-1440-checkout.jpg) | [P4](review/p4-1440-checkout.jpg) |
| /track | 390 | [P0](review/p0-390-track.jpg) | [P1](review/p1-390-track.jpg) | [P2](review/p2-390-track.jpg) | [P3](review/p3-390-track.jpg) | [P4](review/p4-390-track.jpg) |
| /track | 1440 | [P0](review/p0-1440-track.jpg) | [P1](review/p1-1440-track.jpg) | [P2](review/p2-1440-track.jpg) | [P3](review/p3-1440-track.jpg) | [P4](review/p4-1440-track.jpg) |
| /missing-page | 390 | [P0](review/p0-390-404.jpg) | [P1](review/p1-390-404.jpg) | [P2](review/p2-390-404.jpg) | [P3](review/p3-390-404.jpg) | [P4](review/p4-390-404.jpg) |
| /missing-page | 1440 | [P0](review/p0-1440-404.jpg) | [P1](review/p1-1440-404.jpg) | [P2](review/p2-1440-404.jpg) | [P3](review/p3-1440-404.jpg) | [P4](review/p4-1440-404.jpg) |

## Verification

- Production builds passed at each phase. Final ESLint and TypeScript checks passed. All eight Node logic tests passed including gallery labels and kg conversions.
- Playwright passed at 320, 360, 375, 390, 412, 768, 1024 and 1440px. Tested navigation, missing pages, aliases, category links, weight prices, stock states, variant sharing, cart persistence and removal, demo checkout, tracking and simulated bottom iframe clearance. The tracking and home client route announcer text matched the document titles. Product navigation loads a fresh document. No real screen reader or live Netlify test.
- Axe found zero violations under the selected WCAG A/AA and 2.1 A/AA rules on home, boots, atchar, demo checkout and tracking at 390px. This does not certify all interactions.
- Rolled-back isolated SQL tests passed, including zero stock, duplicate lines requesting four pairs against three, invalid quantity and payment restrictions. Anonymous local REST demo order rejected with stock unchanged. Unauthenticated invalidation returned 401. Demo robots disallowed crawling and the sitemap contained no URLs.

## WCAG contrast

Sampled visible DOM text and composited ancestor backgrounds in Chromium at both capture widths on the six routes, Mabele, contact and all three policies, plus the cart and courier choice. Additional semantic colours and borders checked directly. Relative luminance ratios use linearised sRGB. Thresholds are 4.5 for all text (including large text here) and 3 for UI boundaries. The dark outline defines the marigold control edge. Decorative artwork, disabled states, hosted overlays and unconfigured live flows are outside this sample.

| Foreground | Background | Ratio | Use |
|---|---|---:|---|
| #22407A | #FFF8EE | 9.56:1 | Rendered text |
| #22407A | #FFFFFF | 10.08:1 | Rendered text |
| #286C43 | #EDF3EF | 5.63:1 | Rendered text |
| #33251F | #EEF2FA | 13.13:1 | Rendered text |
| #33251F | #F5EDE1 | 12.69:1 | Rendered text |
| #33251F | #FFF8EE | 13.97:1 | Rendered text |
| #33251F | #FFFFFF | 14.74:1 | Rendered text |
| #3A1608 | #E8A317 | 7.46:1 | Rendered text |
| #503903 | #FEF0D7 | 9.68:1 | Rendered text |
| #503903 | #FFF9EE | 10.39:1 | Rendered text |
| #503903 | #FFFFFF | 10.89:1 | Rendered text |
| #5E2410 | #F5ECE0 | 10.35:1 | Rendered text |
| #5E2410 | #FAF1E6 | 10.82:1 | Rendered text |
| #5E2410 | #FFF8EE | 11.47:1 | Rendered text |
| #5E2410 | #FFFFFF | 12.10:1 | Rendered text |
| #60534B | #EEF2FA | 6.60:1 | Rendered text |
| #60534B | #F5ECE0 | 6.33:1 | Rendered text |
| #60534B | #FFF8EE | 7.02:1 | Rendered text |
| #60534B | #FFFFFF | 7.40:1 | Rendered text |
| #8D490A | #F9F2ED | 6.13:1 | Rendered text |
| #F5B82E | #5E2410 | 6.79:1 | Rendered text |
| #F9CD79 | #5E2410 | 8.09:1 | Rendered text |
| #FCE9E3 | #5E2410 | 10.31:1 | Rendered text |
| #FFF8EE | #5E2410 | 11.47:1 | Rendered text |
| #FFFFFF | #22407A | 10.08:1 | Rendered text |
| #FFFFFF | #33251F | 14.74:1 | Rendered text |
| #B42318 | #FCEEEC | 5.82:1 | Additional text state |
| #B42318 | #FFFFFF | 6.57:1 | Additional text state |
| #16663C | #FFF8EE | 6.64:1 | Additional text state |
| #FFFFFF | #16663C | 7.00:1 | Additional text state |
| #22407A | #F5ECE0 | 8.62:1 | Additional text state |
| #33251F | #F5ECE0 | 12.60:1 | Additional text state |
| #33251F | #E8DDD0 | 11.01:1 | Additional text state |
| #827367 | #FFFFFF | 4.57:1 | Control edge or focus |
| #827367 | #FFF8EE | 4.33:1 | Control edge or focus |
| #827367 | #F5ECE0 | 3.91:1 | Control edge or focus |
| #3A1608 | #FFF8EE | 15.34:1 | Control edge or focus |
| #3A1608 | #FFFFFF | 16.18:1 | Control edge or focus |
| #22407A | #FFF8EE | 9.56:1 | Control edge or focus |
| #22407A | #FFFFFF | 10.08:1 | Control edge or focus |
| #22407A | #EEF2FA | 8.99:1 | Control edge or focus |
| #FFF8EE | #5E2410 | 11.47:1 | Control edge or focus |
