-- Expire the storefront catalogue cache when catalogue rows change outside the
-- admin panel (SQL editor, dashboard, imports). Admin server actions already
-- call updateTag directly.
--
-- The endpoint and bearer secret live in Supabase Vault, never in this file:
--   select vault.create_secret('<https origin>/api/revalidate', 'catalog_webhook_url');
--   select vault.create_secret('<CATALOG_WEBHOOK_SECRET value>', 'catalog_webhook_secret');
-- Without both secrets (fresh local resets, previews) the trigger does nothing.
-- Statement-level triggers send one request per write statement, not per row.

create extension if not exists pg_net with schema extensions;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.notify_catalog_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url    text;
  v_secret text;
begin
  select decrypted_secret into v_url
    from vault.decrypted_secrets where name = 'catalog_webhook_url';
  select decrypted_secret into v_secret
    from vault.decrypted_secrets where name = 'catalog_webhook_secret';
  if v_url is null or v_secret is null then
    return null;
  end if;

  perform net.http_post(
    url := v_url,
    body := jsonb_build_object('table', tg_table_name, 'type', tg_op),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || v_secret
    ),
    timeout_milliseconds := 5000
  );
  return null;
end;
$$;

revoke all on function private.notify_catalog_change() from public, anon, authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['categories', 'products', 'product_variants', 'store_settings'] loop
    execute format('drop trigger if exists catalog_webhook on public.%I', t);
    execute format(
      'create trigger catalog_webhook after insert or update or delete on public.%I
         for each statement execute function private.notify_catalog_change()', t);
  end loop;
end $$;
