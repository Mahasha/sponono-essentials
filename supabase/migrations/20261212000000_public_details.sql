alter table public.store_settings
  add column phone text check (phone ~ '^\+27[1-9][0-9]{8}$'),
  add column email text check (email ~ '^[^ @]+@[^ @]+[.][^ @]+$'),
  add column physical_address text,
  add column business_hours text,
  add column delivery_days text,
  add column delivery_options jsonb not null default '{
    "free_local_delivery":"Free Delivery around {area}",
    "collection":"Local Collection",
    "outside_area_quote":"Outside {area} — Courier quote"
  }' check (jsonb_typeof(delivery_options) = 'object');
notify pgrst, 'reload schema';
