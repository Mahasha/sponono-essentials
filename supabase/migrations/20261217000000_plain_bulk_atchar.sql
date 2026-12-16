-- Keep historical IDs, prices and inventory. place_order only accepts active variants.
update public.product_variants v
set is_active = false
from public.products p
where p.id = v.product_id and p.slug = 'mango-atchar'
  and v.attributes->>'weight' in ('20kg', '50kg')
  and v.attributes->>'flavour' is distinct from 'Plain'
  and v.is_active;

-- Neither the old Hot bag nor a 1kg tub represents plain bulk stock.
update public.product_variants v
set image_url = null
from public.products p
where p.id = v.product_id and p.slug = 'mango-atchar'
  and v.attributes->>'weight' in ('20kg', '50kg')
  and v.attributes->>'flavour' = 'Plain'
  and v.image_url in ('/images/products/mango-atchar/bulk-20kg.jpg', '/images/products/mango-atchar/plain.jpg');
