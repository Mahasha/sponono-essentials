-- Demo mode: the shop can be browsed and carts built, but nothing can be bought.
-- While store_settings.demo_mode is true, no order can be created (by
-- place_order or anything else) and no proof of payment can be uploaded or
-- attached. The app reads the same flag (src/lib/demo-mode.ts) to close
-- checkout and hide payment details. Switch it off in Admin -> Settings when
-- the store is ready to trade.
--
-- Existing stores start in demo mode, like new ones.

alter table public.store_settings
  add column if not exists demo_mode boolean not null default true;

comment on column public.store_settings.demo_mode is
  'Demo store: browsing and carts only; orders and proof-of-payment uploads are refused. Switch off when trading.';

-- Admins change it from the settings page (the update policy already limits rows to admins).
grant update (demo_mode) on public.store_settings to authenticated;

create or replace function public.store_in_demo_mode()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select s.demo_mode from public.store_settings s where s.id = 1), true);
$$;

revoke all on function public.store_in_demo_mode() from public, anon, authenticated;

-- Orders: refused at the table, so place_order and any other path are covered.
create or replace function public.refuse_orders_in_demo_mode()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.store_in_demo_mode() then
    raise exception using
      errcode = 'P0001',
      message = 'This is a demo store, so orders can''t be placed yet.';
  end if;
  return new;
end;
$$;

revoke all on function public.refuse_orders_in_demo_mode() from public, anon, authenticated;

drop trigger if exists orders_refuse_in_demo_mode on public.orders;
create trigger orders_refuse_in_demo_mode
  before insert on public.orders
  for each row execute function public.refuse_orders_in_demo_mode();

-- Proof of payment, step 1: the storage upload policy asks this function.
create or replace function public.can_upload_payment_proof(p_token text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_token is null
     or p_token !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;

  if public.store_in_demo_mode() then
    return false;
  end if;

  return exists (
    select 1
      from public.orders o
     where o.pop_upload_token = p_token::uuid
       and o.payment_method = 'manual_eft'
       and o.payment_status <> 'paid'
       and o.order_status <> 'cancelled'
  );
end;
$$;

-- Proof of payment, step 2: attach_proof_of_payment links the file to the order.
create or replace function public.refuse_proofs_in_demo_mode()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.store_in_demo_mode() then
    raise exception using
      errcode = 'P0001',
      message = 'This is a demo store, so payments and proofs of payment can''t be accepted yet.';
  end if;
  return new;
end;
$$;

revoke all on function public.refuse_proofs_in_demo_mode() from public, anon, authenticated;

drop trigger if exists orders_refuse_proofs_in_demo_mode on public.orders;
create trigger orders_refuse_proofs_in_demo_mode
  before update of proof_of_payment_url on public.orders
  for each row
  when (new.proof_of_payment_url is distinct from old.proof_of_payment_url and new.proof_of_payment_url is not null)
  execute function public.refuse_proofs_in_demo_mode();
