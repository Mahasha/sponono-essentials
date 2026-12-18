-- =============================================================================
-- Sponono Essentials: sample data
--
-- Safe to run more than once (rows are matched on slug / SKU).
-- The WhatsApp number and banking details below are deliberately fake so no
-- test order or payment can reach a real person. Replace them in
-- /admin/settings before going live.
-- =============================================================================

-- Store settings ---------------------------------------------------------------
insert into public.store_settings (id) values (1) on conflict (id) do nothing;

update public.store_settings
   set store_name                  = 'Sponono Essentials',
       tagline                     = 'Everyday essentials. Close to home.',
       -- Not configured: WhatsApp ordering and links stay hidden until the owner
       -- enters the business number in /admin/settings.
       whatsapp_number             = null,
       eft_bank_name               = 'Example Bank',
       eft_account_holder          = 'Sponono Essentials',
       eft_account_number          = '0000000000',   -- placeholder
       eft_branch_code             = '000000',       -- placeholder
       free_delivery_area          = 'Ermelo',
       default_low_stock_threshold = 5,
       order_number_prefix         = 'SE'
 where id = 1;

-- Categories -------------------------------------------------------------------
insert into public.categories (name, slug, description, display_order, is_active)
values
  ('Food & Groceries', 'food-groceries',
    'Pantry staples, home-style atchar and maize meal.', 1, true),
  ('Religious Regalia', 'religious-regalia',
    'Dust coats, vests, boots and accessories for church.', 2, true),
  ('School & Everyday Essentials', 'school-everyday-essentials',
    'Everyday items for home and school.', 3, true)
on conflict (slug) do nothing;

-- Products ---------------------------------------------------------------------
insert into public.products (category_id, name, slug, description, attribute_keys, is_active)
select c.id, p.name, p.slug, p.description, p.attribute_keys, true
  from (
    values
      ('food-groceries', 'Mango Atchar', 'mango-atchar',
        'Home-style mango atchar made in small batches with sunflower oil and our own spice blend. '
        || 'Choose your heat, from Plain to X Hot + Garlic, in household and bulk sizes.',
        array['weight', 'flavour']),
      ('food-groceries', 'Boyne Roller Mills Mabele Maize Meal', 'boyne-mabele-maize-meal',
        'Stone-ground mabele (sorghum) maize meal from Boyne Roller Mills. '
        || 'Perfect for soft porridge, ting and traditional pap.',
        array['weight']),
      ('religious-regalia', 'Religious Dust Coats', 'religious-dust-coats',
        'Durable, easy-care dust coats for church services and gatherings. Available per denomination and size.',
        array['denomination', 'size']),
      ('religious-regalia', 'Religious Vests', 'religious-vests',
        'Comfortable cotton-blend church vests with a neat finish.',
        array['colour', 'size']),
      ('religious-regalia', 'Boots', 'church-boots',
        'Polished leather-look church boots with a cushioned sole for long services.',
        array['colour', 'size'])
  ) as p(category_slug, name, slug, description, attribute_keys)
  join public.categories c on c.slug = p.category_slug
on conflict (slug) do nothing;

-- Mango Atchar: 3 weights x 7 flavours ------------------------------------------
insert into public.product_variants (product_id, sku, label, attributes, price_zar, stock_quantity, display_order)
select pr.id,
       'MA-' || w.code || '-' || f.code,
       w.weight || ' - ' || f.flavour,
       jsonb_build_object('weight', w.weight, 'flavour', f.flavour),
       w.price,
       case when w.code = '50KG' and f.code = 'XHOT-GARLIC' then 0 else w.stock end,
       w.position * 10 + f.position
  from public.products pr
 cross join (
    values ('1kg', '1KG', 50.00, 24, 1),
           ('20kg', '20KG', 600.00, 6, 2),
           ('50kg', '50KG', 1200.00, 3, 3)
  ) as w(weight, code, price, stock, position)
 cross join (
    values ('Plain', 'PLAIN', 1),
           ('Mild', 'MILD', 2),
           ('Mild + Garlic', 'MILD-GARLIC', 3),
           ('Hot', 'HOT', 4),
           ('Hot + Garlic', 'HOT-GARLIC', 5),
           ('X Hot', 'XHOT', 6),
           ('X Hot + Garlic', 'XHOT-GARLIC', 7)
  ) as f(flavour, code, position)
 where pr.slug = 'mango-atchar'
on conflict (sku) do nothing;

-- Boyne Roller Mills Mabele Maize Meal: 4 weights -------------------------------
insert into public.product_variants (product_id, sku, label, attributes, price_zar, stock_quantity, display_order)
select pr.id, 'BRM-MABELE-' || w.code, w.weight, jsonb_build_object('weight', w.weight), w.price, w.stock, w.position
  from public.products pr
 cross join (
    values ('2kg', '2KG', 38.00, 30, 1),
           ('5kg', '5KG', 85.00, 20, 2),
           ('10kg', '10KG', 155.00, 12, 3),
           ('12.5kg', '12-5KG', 189.00, 4, 4)
  ) as w(weight, code, price, stock, position)
 where pr.slug = 'boyne-mabele-maize-meal'
on conflict (sku) do nothing;

-- Religious Dust Coats: denomination x size --------------------------------------
insert into public.product_variants (product_id, sku, label, attributes, price_zar, stock_quantity, display_order)
select pr.id,
       'DC-' || d.code || '-' || s.size,
       d.denomination || ' - ' || s.size,
       jsonb_build_object('denomination', d.denomination, 'size', s.size),
       s.price,
       case when s.size = 'XXL' then 2 else 8 end,
       d.position * 10 + s.position
  from public.products pr
 cross join (values ('ZCC', 'ZCC', 1), ('Apostolic', 'APOSTOLIC', 2)) as d(denomination, code, position)
 cross join (
    values ('S', 350.00, 1), ('M', 350.00, 2), ('L', 350.00, 3), ('XL', 350.00, 4), ('XXL', 380.00, 5)
  ) as s(size, price, position)
 where pr.slug = 'religious-dust-coats'
on conflict (sku) do nothing;

-- Religious Vests: colour x size ---------------------------------------------------
insert into public.product_variants (product_id, sku, label, attributes, price_zar, stock_quantity, display_order)
select pr.id,
       'VEST-' || upper(c.colour) || '-' || s.size,
       c.colour || ' - ' || s.size,
       jsonb_build_object('colour', c.colour, 'size', s.size),
       150.00,
       case when c.colour = 'Green' and s.size = 'XL' then 0 else 10 end,
       c.position * 10 + s.position
  from public.products pr
 cross join (values ('White', 1), ('Green', 2)) as c(colour, position)
 cross join (values ('S', 1), ('M', 2), ('L', 3), ('XL', 4)) as s(size, position)
 where pr.slug = 'religious-vests'
on conflict (sku) do nothing;

-- Boots: colour x UK size -----------------------------------------------------------
insert into public.product_variants (product_id, sku, label, attributes, price_zar, stock_quantity, display_order)
select pr.id,
       'BOOT-' || upper(c.colour) || '-UK' || s.size,
       c.colour || ' - UK ' || s.size,
       jsonb_build_object('colour', c.colour, 'size', 'UK ' || s.size),
       450.00,
       case when s.size in ('5', '11') then 3 else 6 end,
       c.position * 10 + s.position
  from public.products pr
 cross join (values ('Black', 1), ('White', 2)) as c(colour, position)
 cross join (
    values ('5', 1), ('6', 2), ('7', 3), ('8', 4), ('9', 5), ('10', 6), ('11', 7)
  ) as s(size, position)
 where pr.slug = 'church-boots'
on conflict (sku) do nothing;

-- Opening stock movements, so the stock log explains every starting quantity -------
insert into public.stock_movements (variant_id, change_amount, previous_quantity, new_quantity, reason, note)
select v.id, v.stock_quantity, 0, v.stock_quantity, 'restock', 'Opening stock (seed data)'
  from public.product_variants v
 where v.stock_quantity > 0
   and not exists (select 1 from public.stock_movements m where m.variant_id = v.id);
-- Product photos (public/images/products), as in migration 20261210000000_product_photos.sql,
-- which runs before this seed on a new database --------------------------------------
update public.products p
   set base_image_url = photo.url
  from (values
    ('mango-atchar',            '/images/products/mango-atchar/plain.jpg'),
    ('boyne-mabele-maize-meal', '/images/products/boyne-mabele-maize-meal/fine-2kg.jpg'),
    ('religious-dust-coats',    '/images/products/religious-dust-coats/red.jpg'),
    ('church-boots',            '/images/products/church-boots/boots.jpg')
  ) as photo(slug, url)
 where p.slug = photo.slug
   and p.base_image_url is null;
update public.product_variants v
   set image_url = '/images/products/mango-atchar/'
       || case when v.attributes ->> 'weight' = '20kg' then 'bulk-20kg' else photo.file end
       || '.jpg'
  from public.products p,
       (values
         ('Plain', 'plain'), ('Mild', 'mild'), ('Hot', 'hot'), ('X Hot', 'x-hot'),
         ('Mild + Garlic', 'mild-garlic'), ('Hot + Garlic', 'hot-garlic'), ('X Hot + Garlic', 'x-hot-garlic')
       ) as photo(flavour, file)
 where p.id = v.product_id
   and p.slug = 'mango-atchar'
   and v.attributes ->> 'flavour' = photo.flavour
   and v.image_url is null;
update public.product_variants v
   set image_url = '/images/products/boyne-mabele-maize-meal/fine-' || photo.file || '.jpg'
  from public.products p,
       (values ('2kg', '2kg'), ('5kg', '5kg'), ('10kg', '10kg'), ('12.5kg', '12-5kg')) as photo(weight, file)
 where p.id = v.product_id
   and p.slug = 'boyne-mabele-maize-meal'
   and v.attributes ->> 'weight' = photo.weight
   and v.image_url is null;

-- Search aliases from 20261213000000_product_information. The migration fills
-- existing rows, but a fresh reset seeds products afterwards, so repeat it here
-- for parity. Only rows without owner-entered keywords are touched.
update public.products set search_keywords =
  case when name ilike '%maize meal%' then array['pap','mielie meal','maize'] else '{}'::text[] end ||
  case when name ilike '%mabele%' then array['sorghum','mabele'] else '{}'::text[] end ||
  case when name ilike '%atchar%' then array['achar','achaar','pickle'] else '{}'::text[] end
where search_keywords = '{}' and name ilike any(array['%maize meal%','%mabele%','%atchar%']);

-- 20261218000000_mabele_product_name.sql renames the starter mabele listing.
-- Repeat it after the keyword aliases above, which match on the starter name.
update public.products
   set name = 'Boyne Roller Mills Mabele Fine'
 where slug = 'boyne-mabele-maize-meal'
   and name = 'Boyne Roller Mills Mabele Maize Meal';
