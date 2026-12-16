-- 20261217000000 matched only the seed's relative /images paths. Production
-- stores the same photos as Supabase Storage URLs, so the 20kg Plain variant
-- still pointed at the old bag labelled Hot, and 50kg Plain at a 1kg tub.
-- Clear only those two references. Storage files, prices and stock are untouched.
update public.product_variants v
set image_url = null
from public.products p
where p.id = v.product_id and p.slug = 'mango-atchar'
  and v.attributes->>'weight' in ('20kg', '50kg')
  and v.attributes->>'flavour' = 'Plain'
  and v.image_url ~ '/products/mango-atchar/(bulk-20kg|plain)\.jpg$';
