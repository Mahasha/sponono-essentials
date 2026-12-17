-- WhatsApp alert to the store owner for every new order, sent through CallMeBot
-- (https://www.callmebot.com/blog/free-api-whatsapp-messages/).
--
-- Configuration lives in Supabase Vault, never in this file:
--   select vault.create_secret('<CallMeBot API key>', 'order_alert_callmebot_apikey');
--   -- Optional: send alerts to another number than store_settings.whatsapp_number
--   select vault.create_secret('+27...', 'order_alert_phone');
-- Without the API key (fresh local resets, previews) alerts are logged as not_configured.
--
-- The alert is queued by a deferred constraint trigger, so it runs at commit time
-- (after place_order has inserted the order items) and pg_net only sends it if the
-- transaction commits. Any failure is caught and logged: an alert can never block
-- or roll back an order.

create table if not exists private.order_alerts (
  order_id   uuid primary key references public.orders (id) on delete cascade,
  request_id bigint,
  status     text not null check (status in ('queued', 'not_configured', 'failed')),
  detail     text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
revoke all on private.order_alerts from public, anon, authenticated;

create or replace function private.order_alert_text(p_order_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_order  public.orders;
  v_items  text;
  v_extra  int;
  v_origin text;
  v_money  constant text := 'FM999,999,990.00';
begin
  select * into v_order from public.orders where id = p_order_id;
  if not found then
    return null;
  end if;

  select string_agg(format('• %s × %s (%s) — R%s', i.quantity, i.product_name_snapshot,
                           i.variant_label_snapshot, to_char(i.unit_price_zar * i.quantity, v_money)),
                    E'\n' order by i.product_name_snapshot, i.variant_label_snapshot)
    into v_items
    from (select * from public.order_items where order_id = p_order_id
           order by product_name_snapshot, variant_label_snapshot limit 15) i;
  select greatest(count(*) - 15, 0) into v_extra from public.order_items where order_id = p_order_id;

  select regexp_replace(decrypted_secret, '/api/revalidate/?$', '') into v_origin
    from vault.decrypted_secrets where name = 'catalog_webhook_url';

  return concat_ws(E'\n',
    format('*New order %s* — R%s', v_order.order_number, to_char(v_order.total_zar, v_money)),
    format('Customer: %s, %s', v_order.customer_name, v_order.customer_phone),
    'Delivery: ' || case v_order.delivery_method::text
      when 'free_local_delivery' then 'Local delivery'
      when 'collection' then 'Collection'
      when 'outside_area_quote' then 'Courier quote'
      else v_order.delivery_method::text end
      || coalesce(' — ' || nullif(btrim(v_order.delivery_address), ''), ''),
    'Payment: ' || case v_order.payment_method::text
      when 'whatsapp' then 'Arrange on WhatsApp'
      when 'manual_eft' then 'EFT'
      when 'cash_on_delivery' then 'Cash on delivery / collection'
      else v_order.payment_method::text end,
    '',
    coalesce(v_items, '(no items)'),
    case when v_extra > 0 then format('…and %s more', v_extra) end,
    case when nullif(btrim(v_order.notes), '') is not null then E'\nNotes: ' || btrim(v_order.notes) end,
    case when v_origin is not null then E'\n' || v_origin || '/admin/orders/' || v_order.id end
  );
end;
$$;

-- Sends (or re-sends) the alert for one order. Usable by hand from the SQL editor:
--   select private.send_order_alert(id) from public.orders where order_number = 'SP-...';
create or replace function private.send_order_alert(p_order_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_apikey  text;
  v_phone   text;
  v_text    text;
  v_request bigint;
  v_status  text;
  v_detail  text;
begin
  begin
    select decrypted_secret into v_apikey
      from vault.decrypted_secrets where name = 'order_alert_callmebot_apikey';
    select decrypted_secret into v_phone
      from vault.decrypted_secrets where name = 'order_alert_phone';
    if v_phone is null then
      select '+' || whatsapp_number into v_phone from public.store_settings where id = 1;
    end if;

    if v_apikey is null or v_phone is null then
      v_status := 'not_configured';
      v_detail := 'Missing CallMeBot API key or WhatsApp number';
    else
      v_text := private.order_alert_text(p_order_id);
      select net.http_get(
               url := 'https://api.callmebot.com/whatsapp.php',
               params := jsonb_build_object('phone', v_phone, 'text', v_text, 'apikey', v_apikey),
               timeout_milliseconds := 10000)
        into v_request;
      v_status := 'queued';
    end if;
  exception when others then
    v_status := 'failed';
    v_detail := left(sqlerrm, 500);
  end;

  insert into private.order_alerts as a (order_id, request_id, status, detail)
  values (p_order_id, v_request, v_status, v_detail)
  on conflict (order_id) do update
    set request_id = excluded.request_id, status = excluded.status,
        detail = excluded.detail, updated_at = now();
  return v_status;
exception when others then
  raise warning 'order alert for % not recorded: %', p_order_id, sqlerrm;
  return 'failed';
end;
$$;

create or replace function private.order_alert_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.send_order_alert(new.id);
  return null;
exception when others then
  raise warning 'order alert for % skipped: %', new.id, sqlerrm;
  return null;
end;
$$;

-- Delivery log: pg_net keeps responses for about six hours.
create or replace view private.order_alert_log as
select o.order_number, a.status, a.detail, a.created_at, a.updated_at,
       r.status_code, r.timed_out, left(coalesce(r.error_msg, r.content), 300) as response
  from private.order_alerts a
  join public.orders o on o.id = a.order_id
  left join net._http_response r on r.id = a.request_id
 order by a.created_at desc;

revoke all on function private.order_alert_text(uuid) from public, anon, authenticated;
revoke all on function private.send_order_alert(uuid) from public, anon, authenticated;
revoke all on function private.order_alert_trigger() from public, anon, authenticated;
revoke all on private.order_alert_log from public, anon, authenticated;

do $$
begin
  if not exists (select 1 from pg_trigger
                  where tgrelid = 'public.orders'::regclass and tgname = 'order_whatsapp_alert') then
    create constraint trigger order_whatsapp_alert
      after insert on public.orders
      deferrable initially deferred
      for each row execute function private.order_alert_trigger();
  end if;
end $$;
