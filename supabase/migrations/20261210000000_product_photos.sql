-- The shop's own product photos, deployed with the site (public/images/products).
-- Replaces the earlier photos and placeholders. The admin can still replace any of
-- them by uploading a photo. supabase/seed.sql sets the same photos for new stores.
--
-- Not covered yet: Religious Vests (no photo), and photos for options the shop
-- doesn't sell separately (mabele by texture, dust coats by colour).

update public.products p
   set base_image_url = photo.url
  from (values
    ('mango-atchar',            '/images/products/mango-atchar/plain.jpg'),
    ('boyne-mabele-maize-meal', '/images/products/boyne-mabele-maize-meal/fine-2kg.jpg'),
    ('religious-dust-coats',    '/images/products/religious-dust-coats/red.jpg'),
    ('church-boots',            '/images/products/church-boots/boots.jpg')
  ) as photo(slug, url)
 where p.slug = photo.slug;

-- Mango atchar: each flavour's tub (1kg and 50kg) and the bulk bag for 20kg.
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
   and v.attributes ->> 'flavour' = photo.flavour;

-- Mabele: the bag for each weight.
update public.product_variants v
   set image_url = '/images/products/boyne-mabele-maize-meal/fine-' || photo.file || '.jpg'
  from public.products p,
       (values ('2kg', '2kg'), ('5kg', '5kg'), ('10kg', '10kg'), ('12.5kg', '12-5kg')) as photo(weight, file)
 where p.id = v.product_id
   and p.slug = 'boyne-mabele-maize-meal'
   and v.attributes ->> 'weight' = photo.weight;
