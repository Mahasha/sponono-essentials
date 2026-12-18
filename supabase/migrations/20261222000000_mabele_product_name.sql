-- One name for the mabele listing everywhere.
--
-- The storefront showed "Boyne Roller Mills Mabele Fine" by rewriting the name
-- at render time (productName() in src/lib/storefront.ts), but checkout reads
-- the database name and place_order() snapshots it into order_items, so carts,
-- orders, WhatsApp hand-offs and admin all said "... Mabele Maize Meal".
-- Store the customer-facing name in the data and drop the render-time rewrite.
--
-- Production received this rename by hand on 2026-12-18, so there it is a no-op.
-- Only the starter name is changed, so an owner's own edit is kept. The slug,
-- search keywords and past order snapshots are left as they are.
update public.products
   set name = 'Boyne Roller Mills Mabele Fine'
 where slug = 'boyne-mabele-maize-meal'
   and name = 'Boyne Roller Mills Mabele Maize Meal';
