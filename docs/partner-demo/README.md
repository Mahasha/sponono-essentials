# Partner demo

The local Next.js production build uses an isolated Supabase catalogue with demo mode on. All quantities and prices shown in these screenshots are from that fixture. No hosted data or deployments changed.

## Walkthrough

1. Compare the old [mobile](390-home.jpg) and [desktop](1440-home.jpg) home with the shorter [mobile](ux-390-home.jpg) and [desktop](ux-1440-home.jpg) storefront. Navigation, delivery information and product cards take less space. Unconfigured contact and policy links stay hidden.
2. Pick a flavour on [a 1kg bucket](ux-390-atchar.jpg). Switch to [20kg](20kg.jpg) or [50kg](50kg.jpg). Both use Plain, hide the flavour choices and compare prices with the equivalent number of plain 1kg buckets. The sticky summary and share link follow the selected SKU. Reload to keep the choice.
3. See the [coat range](coats.jpg) and [boots](ux-390-boots.jpg). The old catalogue illustrates styles. It does not establish which colour goes with a denomination. Choose a size and add to cart, change delivery, then [review the order](ux-390-checkout.jpg). Ordering remains disabled.

## Release checks

Apply 20261217000000_plain_bulk_atchar.sql before rolling out the code to a hosted instance. It retires flavoured bulk SKUs without deleting order history, transferring stock or changing prices. Old links report unavailable options. Previously saved flavoured bulk lines are dropped on cart restore. Check the two Plain stock counts separately.

Replace AI-edited photos before commercial launch. The previous hero includes coarse meal and brown boots. The demo uses the existing multi-colour coat photo, pending individual image files and verified colour mapping. The old bulk bag reads Hot and cannot illustrate either plain bag. Obtain plain bag photos, price-free 1kg labels, matching boot colours, fine meal and current mixed-range and stationery photos. Confirm pricing, availability, support and policy approvals before opening orders. Hosted badge placement still needs checking on Netlify.

## Verification

Build, lint, type checking, nine logic tests and local SQL checks passed. Chromium checked widths 320, 360, 375, 390, 412, 768, 1024 and 1440. The cart check at 320 × 640 covers the delivery control and the three-pair stock limit. Automated axe checks cover home, atchar, boots, checkout and tracking. These do not replace manual assistive technology testing. The ux screenshots include those routes and the missing page at 390 and 1440.
