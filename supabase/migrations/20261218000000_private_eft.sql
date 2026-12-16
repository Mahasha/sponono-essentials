-- Only eligibility may leave the database. Keep existing EFT configuration private.
alter table public.store_settings add column eft_enabled boolean generated always as (
  not demo_mode and whatsapp_number is not null
  and lower(btrim(coalesce(eft_bank_name,''))) not in ('','example bank')
  and btrim(coalesce(eft_account_holder,'')) <> ''
  and coalesce(eft_account_number,'') ~ '[1-9]'
  and coalesce(eft_branch_code,'') ~ '[1-9]'
) stored;

revoke select on public.store_settings from public, anon, authenticated;
revoke update (eft_bank_name, eft_account_holder, eft_account_number, eft_branch_code)
  on public.store_settings from public, anon, authenticated;
grant select (id, phone, email, physical_address, business_hours, delivery_days,
  delivery_options, default_low_stock_threshold, demo_mode, eft_enabled,
  free_delivery_area, store_name, tagline, whatsapp_number, updated_at)
  on public.store_settings to anon, authenticated;
grant select (order_number_prefix) on public.store_settings to authenticated;

update public.store_settings set whatsapp_number = '27717290106' where id = 1;
alter table public.store_settings add constraint eft_requires_whatsapp
  check (demo_mode or eft_bank_name is null or whatsapp_number is not null);
notify pgrst, 'reload schema';
