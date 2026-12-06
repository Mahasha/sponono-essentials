-- =============================================================================
-- Sponono Essentials: schema, row level security, business functions and
-- storage buckets.
--
-- Apply with the Supabase CLI (`npx supabase db push`) or paste the whole file
-- into the Supabase SQL Editor and run it once. Then run supabase/seed.sql.
--
-- Design notes
-- * Everything the storefront shows (branding, categories, products, prices,
--   banking details, delivery area) lives in these tables.
-- * Customers never write to tables directly. Orders are created through the
--   `place_order` RPC, which re-prices every line from the database.
-- * Stock only changes through SECURITY DEFINER functions that also write to
--   `stock_movements`, so the audit log is always complete. Column privileges
--   stop API clients (even admins) from editing `stock_quantity` directly.
-- * Admins are Supabase Auth users listed in `admin_users`.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Enumerated types
-- -----------------------------------------------------------------------------
do $$
begin
  create type public.delivery_method as enum ('free_local_delivery', 'collection', 'outside_area_quote');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.payment_method as enum ('whatsapp', 'manual_eft', 'cash_on_delivery');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.payment_status as enum ('unpaid', 'pop_uploaded', 'paid');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.order_status as enum ('pending', 'confirmed', 'ready_or_out_for_delivery', 'completed', 'cancelled');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.stock_movement_reason as enum ('restock', 'order_confirmed', 'order_cancelled', 'damaged', 'manual_adjustment');
exception when duplicate_object then null;
end $$;


-- -----------------------------------------------------------------------------
-- 2. Tables
-- -----------------------------------------------------------------------------

-- Supabase Auth users who may use /admin. Add rows from the SQL Editor:
--   insert into public.admin_users (user_id)
--   select id from auth.users where email = 'owner@example.com';
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Singleton row (id is always 1).
create table if not exists public.store_settings (
  id                          smallint primary key default 1 check (id = 1),
  store_name                  text not null default 'Sponono Essentials'
                                check (char_length(btrim(store_name)) between 1 and 80),
  tagline                     text check (tagline is null or char_length(tagline) <= 200),
  -- International format without "+", e.g. 27821234567. NULL disables WhatsApp checkout.
  whatsapp_number             text check (whatsapp_number is null or whatsapp_number ~ '^27[0-9]{9}$'),
  -- EFT checkout is offered only when all four banking fields are filled in.
  eft_bank_name               text check (eft_bank_name is null or char_length(eft_bank_name) <= 80),
  eft_account_holder          text check (eft_account_holder is null or char_length(eft_account_holder) <= 120),
  eft_account_number          text check (eft_account_number is null or eft_account_number ~ '^[0-9 ]{4,24}$'),
  eft_branch_code             text check (eft_branch_code is null or eft_branch_code ~ '^[0-9 ]{3,12}$'),
  free_delivery_area          text not null default 'Ermelo'
                                check (char_length(btrim(free_delivery_area)) between 1 and 80),
  default_low_stock_threshold integer not null default 5 check (default_low_stock_threshold between 0 and 100000),
  -- Prefix for human-readable order numbers, e.g. SE-2026-0001.
  order_number_prefix         text not null default 'SE' check (order_number_prefix ~ '^[A-Z]{1,6}$'),
  updated_at                  timestamptz not null default now()
);

insert into public.store_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.categories (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(btrim(name)) between 1 and 80),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description   text check (description is null or char_length(description) <= 500),
  display_order integer not null default 0,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now()
);

create table if not exists public.products (
  id             uuid primary key default gen_random_uuid(),
  category_id    uuid not null references public.categories (id) on delete restrict,
  name           text not null check (char_length(btrim(name)) between 1 and 120),
  slug           text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description    text check (description is null or char_length(description) <= 4000),
  base_image_url text,
  -- Order in which variant attribute selectors are shown (JSONB keys are unordered),
  -- e.g. {weight,flavour} or {denomination,size}.
  attribute_keys text[] not null default '{}',
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists products_category_id_idx on public.products (category_id);

create table if not exists public.product_variants (
  id                  uuid primary key default gen_random_uuid(),
  product_id          uuid not null references public.products (id) on delete cascade,
  sku                 text not null unique
                        check (sku ~ '^[A-Z0-9][A-Z0-9._-]*$' and char_length(sku) <= 64),
  label               text not null check (char_length(btrim(label)) between 1 and 120),
  -- e.g. {"weight": "1kg", "flavour": "X Hot + Garlic"} or {"size": "L", "denomination": "ZCC"}
  attributes          jsonb not null default '{}'::jsonb check (jsonb_typeof(attributes) = 'object'),
  price_zar           numeric(10, 2) not null check (price_zar >= 0),
  stock_quantity      integer not null default 0 check (stock_quantity >= 0),
  -- NULL means "use store_settings.default_low_stock_threshold".
  low_stock_threshold integer check (low_stock_threshold is null or low_stock_threshold between 0 and 100000),
  image_url           text,
  display_order       integer not null default 0,
  is_active           boolean not null default true,
  created_at          timestamptz not null default now()
);

create index if not exists product_variants_product_id_idx on public.product_variants (product_id, display_order);

create table if not exists public.orders (
  id                   uuid primary key default gen_random_uuid(),
  order_number         text not null unique,
  customer_name        text not null check (char_length(btrim(customer_name)) between 2 and 120),
  -- E.164, e.g. +27821234567
  customer_phone       text not null check (customer_phone ~ '^\+27[0-9]{9}$'),
  delivery_method      public.delivery_method not null,
  delivery_address     text check (delivery_address is null or char_length(delivery_address) <= 500),
  payment_method       public.payment_method not null,
  payment_status       public.payment_status not null default 'unpaid',
  order_status         public.order_status not null default 'pending',
  -- Object path inside the private `payment-proofs` bucket (admins view it via a signed URL).
  proof_of_payment_url text,
  total_zar            numeric(12, 2) not null check (total_zar >= 0),
  notes                text check (notes is null or char_length(notes) <= 1000),
  -- True while this order's quantities are deducted from stock (see handle_order_stock).
  stock_deducted       boolean not null default false,
  -- Secret folder name customers upload their proof of payment into.
  pop_upload_token     uuid not null default gen_random_uuid(),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint orders_delivery_address_required check (
    delivery_method = 'collection'
    or (delivery_address is not null and char_length(btrim(delivery_address)) >= 5)
  )
);

create unique index if not exists orders_pop_upload_token_key on public.orders (pop_upload_token);
create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_order_status_idx on public.orders (order_status, created_at desc);
create index if not exists orders_customer_phone_idx on public.orders (customer_phone);

create table if not exists public.order_items (
  id                     uuid primary key default gen_random_uuid(),
  order_id               uuid not null references public.orders (id) on delete cascade,
  -- RESTRICT keeps order history intact: deactivate variants instead of deleting them.
  variant_id             uuid not null references public.product_variants (id) on delete restrict,
  product_name_snapshot  text not null,
  variant_label_snapshot text not null,
  unit_price_zar         numeric(10, 2) not null check (unit_price_zar >= 0),
  quantity               integer not null check (quantity between 1 and 999),
  constraint order_items_order_variant_key unique (order_id, variant_id)
);

create index if not exists order_items_variant_id_idx on public.order_items (variant_id);

-- Audit log for the stock repository. Rows are only written by
-- apply_stock_change(); nobody can update or delete them through the API.
create table if not exists public.stock_movements (
  id                 uuid primary key default gen_random_uuid(),
  variant_id         uuid not null references public.product_variants (id) on delete restrict,
  change_amount      integer not null check (change_amount <> 0),
  previous_quantity  integer not null check (previous_quantity >= 0),
  new_quantity       integer not null check (new_quantity >= 0),
  reason             public.stock_movement_reason not null,
  reference_order_id uuid references public.orders (id) on delete set null,
  note               text check (note is null or char_length(note) <= 500),
  created_by         uuid references auth.users (id) on delete set null,
  created_at         timestamptz not null default now(),
  constraint stock_movements_quantity_math check (new_quantity = previous_quantity + change_amount)
);

create index if not exists stock_movements_variant_id_idx on public.stock_movements (variant_id, created_at desc);
create index if not exists stock_movements_created_at_idx on public.stock_movements (created_at desc);
create index if not exists stock_movements_reference_order_id_idx on public.stock_movements (reference_order_id);
create index if not exists stock_movements_created_by_idx on public.stock_movements (created_by);

-- Per-year sequence for order numbers. Only next_order_number() touches it.
create table if not exists public.order_number_counters (
  year       integer primary key,
  last_value integer not null default 0
);


-- -----------------------------------------------------------------------------
-- 3. Helper functions
-- -----------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users au where au.user_id = (select auth.uid())
  );
$$;

-- Normalises SA phone numbers to E.164 (+27XXXXXXXXX); NULL when invalid.
-- Accepts 082 123 4567, 0821234567, 27821234567, +27 82 123 4567, 0027821234567.
create or replace function public.normalize_sa_phone(p_phone text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_digits text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
begin
  if v_digits ~ '^0027[1-9][0-9]{8}$' then
    return '+' || substr(v_digits, 3);
  elsif v_digits ~ '^270[1-9][0-9]{8}$' then
    return '+27' || substr(v_digits, 4);
  elsif v_digits ~ '^27[1-9][0-9]{8}$' then
    return '+' || v_digits;
  elsif v_digits ~ '^0[1-9][0-9]{8}$' then
    return '+27' || substr(v_digits, 2);
  end if;
  return null;
end;
$$;

create or replace function public.next_order_number()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_year   integer := extract(year from (now() at time zone 'Africa/Johannesburg'))::integer;
  v_seq    integer;
  v_prefix text;
begin
  insert into public.order_number_counters as c (year, last_value)
  values (v_year, 1)
  on conflict (year) do update set last_value = c.last_value + 1
  returning c.last_value into v_seq;

  select s.order_number_prefix into v_prefix from public.store_settings s where s.id = 1;

  return coalesce(nullif(btrim(v_prefix), ''), 'SE')
    || '-' || v_year::text
    || '-' || lpad(v_seq::text, greatest(4, char_length(v_seq::text)), '0');
end;
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;


-- -----------------------------------------------------------------------------
-- 4. Stock repository functions
-- -----------------------------------------------------------------------------

-- Internal: the only code path that changes product_variants.stock_quantity.
-- Locks the variant row, applies the change and writes the audit row.
create or replace function public.apply_stock_change(
  p_variant_id uuid,
  p_change     integer,
  p_reason     public.stock_movement_reason,
  p_order_id   uuid,
  p_note       text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_previous integer;
  v_new      integer;
  v_sku      text;
begin
  if p_change is null or p_change = 0 then
    raise exception using errcode = 'P0001', message = 'Stock change must not be zero.';
  end if;

  select v.stock_quantity, v.sku
    into v_previous, v_sku
    from public.product_variants v
   where v.id = p_variant_id
     for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'Product variant not found.';
  end if;

  v_new := v_previous + p_change;

  if v_new < 0 then
    raise exception using
      errcode = 'P0001',
      message = format('Not enough stock for %s: %s available, %s needed.', v_sku, v_previous, -p_change);
  end if;

  update public.product_variants set stock_quantity = v_new where id = p_variant_id;

  insert into public.stock_movements
    (variant_id, change_amount, previous_quantity, new_quantity, reason, reference_order_id, note, created_by)
  values
    (p_variant_id, p_change, v_previous, v_new, p_reason, p_order_id, p_note, (select auth.uid()));

  return v_new;
end;
$$;

-- Admin RPC behind the "Adjust stock" modal.
--   restock           -> p_quantity units are added
--   damaged           -> p_quantity units are written off
--   manual_adjustment -> p_quantity is the counted stock level (stock-take)
create or replace function public.adjust_stock(
  p_variant_id uuid,
  p_reason     public.stock_movement_reason,
  p_quantity   integer,
  p_note       text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_note    text := btrim(coalesce(p_note, ''));
  v_current integer;
  v_change  integer;
  v_new     integer;
begin
  if not public.is_admin() then
    raise exception using errcode = '42501', message = 'Only store administrators can adjust stock.';
  end if;

  if p_reason is null or p_reason not in ('restock', 'damaged', 'manual_adjustment') then
    raise exception using errcode = 'P0001', message = 'Choose Restock, Damaged or Manual adjustment.';
  end if;

  if char_length(v_note) < 3 then
    raise exception using errcode = 'P0001', message = 'Please add a short reason or note for this adjustment.';
  end if;

  if char_length(v_note) > 500 then
    raise exception using errcode = 'P0001', message = 'The note is too long (maximum 500 characters).';
  end if;

  if p_quantity is null or p_quantity < 0 or p_quantity > 100000 then
    raise exception using errcode = 'P0001', message = 'Enter a quantity between 0 and 100000.';
  end if;

  select v.stock_quantity into v_current
    from public.product_variants v
   where v.id = p_variant_id
     for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'Product variant not found.';
  end if;

  if p_reason = 'restock' then
    if p_quantity < 1 then
      raise exception using errcode = 'P0001', message = 'Restock quantity must be at least 1.';
    end if;
    v_change := p_quantity;
  elsif p_reason = 'damaged' then
    if p_quantity < 1 then
      raise exception using errcode = 'P0001', message = 'Damaged quantity must be at least 1.';
    end if;
    if p_quantity > v_current then
      raise exception using
        errcode = 'P0001',
        message = format('You can write off at most %s units (current stock).', v_current);
    end if;
    v_change := -p_quantity;
  else
    v_change := p_quantity - v_current;
    if v_change = 0 then
      raise exception using
        errcode = 'P0001',
        message = format('Stock is already %s. No adjustment needed.', v_current);
    end if;
  end if;

  v_new := public.apply_stock_change(p_variant_id, v_change, p_reason, null, v_note);

  return jsonb_build_object(
    'variant_id', p_variant_id,
    'previous_quantity', v_current,
    'new_quantity', v_new,
    'change_amount', v_change
  );
end;
$$;

-- Admin RPC used by the variant builder. Saves the attribute order and all
-- variant rows of one product in a single transaction. New rows can carry an
-- `opening_stock`, which is booked as a 'restock' movement.
create or replace function public.save_product_variants(
  p_product_id          uuid,
  p_attribute_keys      text[],
  p_variants            jsonb,
  p_deleted_variant_ids uuid[] default '{}'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_elem     jsonb;
  v_id       uuid;
  v_opening  integer;
  v_position integer := 0;
  v_inserted integer := 0;
  v_updated  integer := 0;
  v_deleted  integer := 0;
begin
  if not public.is_admin() then
    raise exception using errcode = '42501', message = 'Only store administrators can manage variants.';
  end if;

  if not exists (select 1 from public.products p where p.id = p_product_id) then
    raise exception using errcode = 'P0001', message = 'Product not found.';
  end if;

  if p_variants is null or jsonb_typeof(p_variants) <> 'array' then
    raise exception using errcode = 'P0001', message = 'Invalid variants payload.';
  end if;

  update public.products
     set attribute_keys = coalesce(p_attribute_keys, '{}')
   where id = p_product_id;

  -- Deletes run first so a removed variant's SKU can be reused in the same save.
  if p_deleted_variant_ids is not null and cardinality(p_deleted_variant_ids) > 0 then
    begin
      delete from public.product_variants
       where product_id = p_product_id
         and id = any (p_deleted_variant_ids);
      get diagnostics v_deleted = row_count;
    exception when foreign_key_violation then
      raise exception using
        errcode = 'P0001',
        message = 'Some variants have order or stock history and cannot be deleted. Deactivate them instead.';
    end;
  end if;

  for v_elem in select value from jsonb_array_elements(p_variants)
  loop
    v_position := v_position + 1;
    v_opening := coalesce(nullif(v_elem ->> 'opening_stock', '')::integer, 0);

    begin
      if nullif(v_elem ->> 'id', '') is not null then
        update public.product_variants set
          sku                 = upper(btrim(v_elem ->> 'sku')),
          label               = btrim(v_elem ->> 'label'),
          attributes          = coalesce(v_elem -> 'attributes', '{}'::jsonb),
          price_zar           = (v_elem ->> 'price_zar')::numeric,
          low_stock_threshold = nullif(v_elem ->> 'low_stock_threshold', '')::integer,
          image_url           = nullif(btrim(coalesce(v_elem ->> 'image_url', '')), ''),
          is_active           = coalesce((v_elem ->> 'is_active')::boolean, true),
          display_order       = v_position
        where id = (v_elem ->> 'id')::uuid
          and product_id = p_product_id;

        if not found then
          raise exception using
            errcode = 'P0001',
            message = 'A variant you edited no longer exists. Refresh the page and try again.';
        end if;
        v_updated := v_updated + 1;
      else
        insert into public.product_variants
          (product_id, sku, label, attributes, price_zar, low_stock_threshold, image_url, is_active, display_order)
        values (
          p_product_id,
          upper(btrim(v_elem ->> 'sku')),
          btrim(v_elem ->> 'label'),
          coalesce(v_elem -> 'attributes', '{}'::jsonb),
          (v_elem ->> 'price_zar')::numeric,
          nullif(v_elem ->> 'low_stock_threshold', '')::integer,
          nullif(btrim(coalesce(v_elem ->> 'image_url', '')), ''),
          coalesce((v_elem ->> 'is_active')::boolean, true),
          v_position
        )
        returning id into v_id;

        v_inserted := v_inserted + 1;

        if v_opening > 0 then
          perform public.apply_stock_change(v_id, v_opening, 'restock', null, 'Opening stock');
        end if;
      end if;
    exception
      when unique_violation then
        raise exception using
          errcode = 'P0001',
          message = format('SKU %s is already used by another variant.', upper(btrim(v_elem ->> 'sku')));
      when check_violation or not_null_violation then
        raise exception using
          errcode = 'P0001',
          message = format(
            'Variant "%s" has invalid values. Check the SKU (A-Z, 0-9, dashes), label and price.',
            coalesce(nullif(btrim(v_elem ->> 'label'), ''), 'row ' || v_position)
          );
    end;
  end loop;

  return jsonb_build_object('inserted', v_inserted, 'updated', v_updated, 'deleted', v_deleted);
end;
$$;

-- Automatic stock deduction/restoration for orders.
-- * An order "commits" stock once it is confirmed (or further along), or once
--   it is marked as paid, provided it is not cancelled.
-- * stock_deducted makes this idempotent: stock is deducted once and restored
--   once (when a committed order is cancelled).
create or replace function public.handle_order_stock()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item   record;
  v_commit boolean;
begin
  -- Clients can never flip this flag themselves.
  new.stock_deducted := old.stock_deducted;

  v_commit := new.order_status <> 'cancelled'
    and (
      new.order_status in ('confirmed', 'ready_or_out_for_delivery', 'completed')
      or new.payment_status = 'paid'
    );

  if v_commit and not old.stock_deducted then
    for v_item in
      select oi.variant_id, oi.quantity
        from public.order_items oi
       where oi.order_id = new.id
       order by oi.variant_id
    loop
      perform public.apply_stock_change(
        v_item.variant_id, -v_item.quantity, 'order_confirmed', new.id,
        'Order ' || new.order_number || ' confirmed'
      );
    end loop;
    new.stock_deducted := true;
  elsif new.order_status = 'cancelled' and old.stock_deducted then
    for v_item in
      select oi.variant_id, oi.quantity
        from public.order_items oi
       where oi.order_id = new.id
       order by oi.variant_id
    loop
      perform public.apply_stock_change(
        v_item.variant_id, v_item.quantity, 'order_cancelled', new.id,
        'Order ' || new.order_number || ' cancelled'
      );
    end loop;
    new.stock_deducted := false;
  end if;

  new.updated_at := now();
  return new;
end;
$$;


-- -----------------------------------------------------------------------------
-- 5. Customer-facing order functions (callable with the public anon key)
-- -----------------------------------------------------------------------------

-- Creates an order from a cart: [{ "variant_id": "...", "quantity": 2 }, ...].
-- Prices and availability come from the database, never from the client.
create or replace function public.place_order(
  p_customer_name    text,
  p_customer_phone   text,
  p_delivery_method  public.delivery_method,
  p_delivery_address text,
  p_payment_method   public.payment_method,
  p_notes            text,
  p_items            jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name            text := regexp_replace(btrim(coalesce(p_customer_name, '')), '\s+', ' ', 'g');
  v_phone           text := public.normalize_sa_phone(p_customer_phone);
  v_address         text := nullif(btrim(coalesce(p_delivery_address, '')), '');
  v_notes           text := nullif(btrim(coalesce(p_notes, '')), '');
  v_settings        public.store_settings%rowtype;
  v_elem            jsonb;
  v_line            record;
  v_requested_count integer;
  v_found_count     integer := 0;
  v_total           numeric(12, 2) := 0;
  v_order_id        uuid;
  v_order_number    text;
  v_token           uuid;
  v_items           jsonb;
begin
  -- Customer and delivery details ------------------------------------------------
  if char_length(v_name) < 2 or char_length(v_name) > 120 then
    raise exception using errcode = 'P0001', message = 'Please enter your name (2 to 120 characters).';
  end if;

  if v_phone is null then
    raise exception using
      errcode = 'P0001',
      message = 'Please enter a valid South African phone number, e.g. 082 123 4567.';
  end if;

  if p_delivery_method is null then
    raise exception using errcode = 'P0001', message = 'Please choose a delivery option.';
  end if;

  if p_payment_method is null then
    raise exception using errcode = 'P0001', message = 'Please choose a payment option.';
  end if;

  if p_delivery_method = 'collection' then
    v_address := null;
  elsif v_address is null or char_length(v_address) < 5 then
    raise exception using errcode = 'P0001', message = 'Please enter your delivery address.';
  end if;

  if char_length(coalesce(v_address, '')) > 500 then
    raise exception using errcode = 'P0001', message = 'The delivery address is too long.';
  end if;

  if char_length(coalesce(v_notes, '')) > 1000 then
    raise exception using errcode = 'P0001', message = 'Order notes are too long (maximum 1000 characters).';
  end if;

  if p_payment_method = 'cash_on_delivery' and p_delivery_method = 'outside_area_quote' then
    raise exception using
      errcode = 'P0001',
      message = 'Cash on delivery is only available for local delivery and collection.';
  end if;

  -- Payment option availability ----------------------------------------------------
  select * into v_settings from public.store_settings s where s.id = 1;

  if p_payment_method = 'whatsapp' and v_settings.whatsapp_number is null then
    raise exception using
      errcode = 'P0001',
      message = 'Ordering via WhatsApp is not available right now. Please choose another option.';
  end if;

  if p_payment_method = 'manual_eft' and (
    v_settings.eft_bank_name is null or v_settings.eft_account_holder is null
    or v_settings.eft_account_number is null or v_settings.eft_branch_code is null
  ) then
    raise exception using
      errcode = 'P0001',
      message = 'EFT payments are not available right now. Please choose another option.';
  end if;

  -- Cart lines --------------------------------------------------------------------
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception using errcode = 'P0001', message = 'Your cart is empty.';
  end if;

  if jsonb_array_length(p_items) > 50 then
    raise exception using errcode = 'P0001', message = 'An order can contain at most 50 different items.';
  end if;

  for v_elem in select value from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(v_elem) <> 'object'
       or coalesce(v_elem ->> 'variant_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or coalesce(v_elem ->> 'quantity', '') !~ '^[0-9]{1,4}$'
    then
      raise exception using
        errcode = 'P0001',
        message = 'Your cart contains an invalid item. Please refresh the page and try again.';
    end if;
  end loop;

  select count(distinct (e ->> 'variant_id')::uuid)
    into v_requested_count
    from jsonb_array_elements(p_items) e;

  -- Lock the variants so price and stock cannot change while the order is written.
  perform 1
     from public.product_variants v
    where v.id in (select (e ->> 'variant_id')::uuid from jsonb_array_elements(p_items) e)
    order by v.id
      for share;

  for v_line in
    select r.variant_id, r.quantity, v.label, v.price_zar, v.stock_quantity, p.name as product_name
      from (
        select (e ->> 'variant_id')::uuid as variant_id,
               sum((e ->> 'quantity')::integer)::integer as quantity
          from jsonb_array_elements(p_items) e
         group by 1
      ) r
      join public.product_variants v on v.id = r.variant_id and v.is_active
      join public.products p on p.id = v.product_id and p.is_active
      join public.categories c on c.id = p.category_id and c.is_active
  loop
    v_found_count := v_found_count + 1;

    if v_line.quantity < 1 or v_line.quantity > 999 then
      raise exception using
        errcode = 'P0001',
        message = format('Choose a quantity between 1 and 999 for %s (%s).', v_line.product_name, v_line.label);
    end if;

    if v_line.stock_quantity < v_line.quantity then
      if v_line.stock_quantity = 0 then
        raise exception using
          errcode = 'P0001',
          message = format('%s (%s) is out of stock. Please remove it from your cart.', v_line.product_name, v_line.label);
      end if;
      raise exception using
        errcode = 'P0001',
        message = format('Only %s left of %s (%s). Please reduce the quantity.', v_line.stock_quantity, v_line.product_name, v_line.label);
    end if;

    v_total := v_total + (v_line.price_zar * v_line.quantity);
  end loop;

  if v_found_count <> v_requested_count then
    raise exception using
      errcode = 'P0001',
      message = 'One or more items in your cart are no longer available. Please review your cart.';
  end if;

  -- Write the order ---------------------------------------------------------------
  v_order_number := public.next_order_number();

  insert into public.orders
    (order_number, customer_name, customer_phone, delivery_method, delivery_address, payment_method, notes, total_zar)
  values
    (v_order_number, v_name, v_phone, p_delivery_method, v_address, p_payment_method, v_notes, v_total)
  returning id, pop_upload_token into v_order_id, v_token;

  insert into public.order_items
    (order_id, variant_id, product_name_snapshot, variant_label_snapshot, unit_price_zar, quantity)
  select v_order_id, v.id, p.name, v.label, v.price_zar, r.quantity
    from (
      select (e ->> 'variant_id')::uuid as variant_id,
             sum((e ->> 'quantity')::integer)::integer as quantity
        from jsonb_array_elements(p_items) e
       group by 1
    ) r
    join public.product_variants v on v.id = r.variant_id
    join public.products p on p.id = v.product_id;

  select coalesce(
           jsonb_agg(
             jsonb_build_object(
               'product_name', oi.product_name_snapshot,
               'variant_label', oi.variant_label_snapshot,
               'unit_price_zar', oi.unit_price_zar,
               'quantity', oi.quantity,
               'line_total_zar', oi.unit_price_zar * oi.quantity
             )
             order by oi.product_name_snapshot, oi.variant_label_snapshot
           ),
           '[]'::jsonb
         )
    into v_items
    from public.order_items oi
   where oi.order_id = v_order_id;

  return jsonb_build_object(
    'id', v_order_id,
    'order_number', v_order_number,
    'customer_name', v_name,
    'customer_phone', v_phone,
    'delivery_method', p_delivery_method,
    'delivery_address', v_address,
    'payment_method', p_payment_method,
    'payment_status', 'unpaid',
    'order_status', 'pending',
    'total_zar', v_total,
    'notes', v_notes,
    'pop_upload_token', case when p_payment_method = 'manual_eft' then v_token end,
    'items', v_items
  );
end;
$$;

-- Order tracking: requires both the order number and the phone used at checkout.
create or replace function public.get_order_tracking(
  p_order_number   text,
  p_customer_phone text
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_items jsonb;
begin
  select * into v_order
    from public.orders o
   where o.order_number = upper(btrim(coalesce(p_order_number, '')))
     and o.customer_phone = public.normalize_sa_phone(p_customer_phone);

  if not found then
    return null;
  end if;

  select coalesce(
           jsonb_agg(
             jsonb_build_object(
               'product_name', oi.product_name_snapshot,
               'variant_label', oi.variant_label_snapshot,
               'unit_price_zar', oi.unit_price_zar,
               'quantity', oi.quantity,
               'line_total_zar', oi.unit_price_zar * oi.quantity
             )
             order by oi.product_name_snapshot, oi.variant_label_snapshot
           ),
           '[]'::jsonb
         )
    into v_items
    from public.order_items oi
   where oi.order_id = v_order.id;

  return jsonb_build_object(
    'order_number', v_order.order_number,
    'customer_name', v_order.customer_name,
    'customer_phone', v_order.customer_phone,
    'delivery_method', v_order.delivery_method,
    'delivery_address', v_order.delivery_address,
    'payment_method', v_order.payment_method,
    'payment_status', v_order.payment_status,
    'order_status', v_order.order_status,
    'total_zar', v_order.total_zar,
    'notes', v_order.notes,
    'created_at', v_order.created_at,
    'updated_at', v_order.updated_at,
    'has_proof_of_payment', v_order.proof_of_payment_url is not null,
    'pop_upload_token', case
      when v_order.payment_method = 'manual_eft'
       and v_order.payment_status <> 'paid'
       and v_order.order_status <> 'cancelled'
      then v_order.pop_upload_token
    end,
    'items', v_items
  );
end;
$$;

-- Used by the storage policy: may an upload go into the folder named p_token?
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

-- Links an uploaded proof of payment to its order and flags it for review.
create or replace function public.attach_proof_of_payment(
  p_order_number   text,
  p_customer_phone text,
  p_file_path      text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order  public.orders%rowtype;
  v_path   text := btrim(coalesce(p_file_path, ''));
  v_exists boolean := true;
begin
  select * into v_order
    from public.orders o
   where o.order_number = upper(btrim(coalesce(p_order_number, '')))
     and o.customer_phone = public.normalize_sa_phone(p_customer_phone)
     for update;

  if not found then
    raise exception using
      errcode = 'P0001',
      message = 'We could not find an order with that order number and phone number.';
  end if;

  if v_order.payment_method <> 'manual_eft' then
    raise exception using errcode = 'P0001', message = 'Proof of payment is only needed for EFT orders.';
  end if;

  if v_order.order_status = 'cancelled' then
    raise exception using errcode = 'P0001', message = 'This order has been cancelled.';
  end if;

  if v_order.payment_status = 'paid' then
    raise exception using errcode = 'P0001', message = 'This order is already marked as paid.';
  end if;

  if v_path = ''
     or position((v_order.pop_upload_token::text || '/') in v_path) <> 1
     or v_path like '%..%' then
    raise exception using errcode = 'P0001', message = 'Invalid proof of payment file reference.';
  end if;

  begin
    select exists (
      select 1 from storage.objects so
       where so.bucket_id = 'payment-proofs' and so.name = v_path
    ) into v_exists;
  exception when insufficient_privilege or undefined_table then
    -- Storage metadata not readable here: the upload policy already restricts
    -- this folder to the order's secret token.
    v_exists := true;
  end;

  if not v_exists then
    raise exception using
      errcode = 'P0001',
      message = 'We could not find your uploaded file. Please try uploading it again.';
  end if;

  update public.orders
     set proof_of_payment_url = v_path,
         payment_status = 'pop_uploaded'
   where id = v_order.id;

  return jsonb_build_object('order_number', v_order.order_number, 'payment_status', 'pop_uploaded');
end;
$$;


-- -----------------------------------------------------------------------------
-- 6. Triggers
-- -----------------------------------------------------------------------------

drop trigger if exists orders_handle_stock on public.orders;
create trigger orders_handle_stock
  before update on public.orders
  for each row execute function public.handle_order_stock();

drop trigger if exists products_touch_updated_at on public.products;
create trigger products_touch_updated_at
  before update on public.products
  for each row execute function public.touch_updated_at();

drop trigger if exists store_settings_touch_updated_at on public.store_settings;
create trigger store_settings_touch_updated_at
  before update on public.store_settings
  for each row execute function public.touch_updated_at();


-- -----------------------------------------------------------------------------
-- 7. Admin reporting
-- -----------------------------------------------------------------------------

-- One row per variant with its effective low-stock threshold and status.
-- security_invoker keeps the caller's RLS in force.
create or replace view public.variant_stock_overview
with (security_invoker = true)
as
select
  v.id                as variant_id,
  v.product_id,
  p.name              as product_name,
  p.slug              as product_slug,
  p.is_active         as product_is_active,
  p.category_id,
  c.name              as category_name,
  v.sku,
  v.label,
  v.attributes,
  v.price_zar,
  v.stock_quantity,
  v.low_stock_threshold,
  coalesce(v.low_stock_threshold, s.default_low_stock_threshold, 5) as effective_low_stock_threshold,
  v.stock_quantity <= coalesce(v.low_stock_threshold, s.default_low_stock_threshold, 5) as is_low_stock,
  case
    when v.stock_quantity = 0 then 'out_of_stock'
    when v.stock_quantity <= coalesce(v.low_stock_threshold, s.default_low_stock_threshold, 5) then 'low_stock'
    else 'in_stock'
  end                 as stock_status,
  v.image_url,
  v.display_order,
  v.is_active,
  v.created_at
from public.product_variants v
join public.products p on p.id = v.product_id
join public.categories c on c.id = p.category_id
left join public.store_settings s on s.id = 1;

-- KPI numbers for the dashboard ("today" is measured in South African time).
create or replace function public.admin_dashboard_stats()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with bounds as (
    select (date_trunc('day', now() at time zone 'Africa/Johannesburg') at time zone 'Africa/Johannesburg') as day_start
  )
  select jsonb_build_object(
    'pending_orders',
      (select count(*) from public.orders o where o.order_status = 'pending'),
    'awaiting_payment_review',
      (select count(*) from public.orders o
        where o.payment_status = 'pop_uploaded' and o.order_status <> 'cancelled'),
    'todays_orders',
      (select count(*) from public.orders o, bounds b where o.created_at >= b.day_start),
    'todays_order_value',
      (select coalesce(sum(o.total_zar), 0) from public.orders o, bounds b
        where o.created_at >= b.day_start and o.order_status <> 'cancelled'),
    'low_stock_variants',
      (select count(*) from public.variant_stock_overview vs
        where vs.is_active and vs.product_is_active and vs.is_low_stock),
    'out_of_stock_variants',
      (select count(*) from public.variant_stock_overview vs
        where vs.is_active and vs.product_is_active and vs.stock_quantity = 0)
  );
$$;


-- -----------------------------------------------------------------------------
-- 8. Privileges
--    Supabase grants everything to anon/authenticated by default; tighten it so
--    RLS policies are not the only line of defence.
-- -----------------------------------------------------------------------------

revoke all on table
  public.admin_users,
  public.store_settings,
  public.categories,
  public.products,
  public.product_variants,
  public.orders,
  public.order_items,
  public.stock_movements,
  public.order_number_counters,
  public.variant_stock_overview
from anon, authenticated;

grant select on public.admin_users to authenticated;

grant select on public.store_settings to anon, authenticated;
grant update (
  store_name, tagline, whatsapp_number,
  eft_bank_name, eft_account_holder, eft_account_number, eft_branch_code,
  free_delivery_area, default_low_stock_threshold, order_number_prefix
) on public.store_settings to authenticated;

grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;

grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

-- stock_quantity is deliberately excluded: stock changes go through
-- adjust_stock / save_product_variants / the order trigger.
grant select on public.product_variants to anon, authenticated;
grant insert (product_id, sku, label, attributes, price_zar, low_stock_threshold, image_url, display_order, is_active)
  on public.product_variants to authenticated;
grant update (sku, label, attributes, price_zar, low_stock_threshold, image_url, display_order, is_active)
  on public.product_variants to authenticated;
grant delete on public.product_variants to authenticated;

grant select on public.orders to authenticated;
grant update (order_status, payment_status) on public.orders to authenticated;

grant select on public.order_items to authenticated;
grant select on public.stock_movements to authenticated;
grant select on public.variant_stock_overview to authenticated;

-- Functions: lock everything down, then open the public API surface.
revoke all on function public.is_admin() from public, anon, authenticated;
revoke all on function public.normalize_sa_phone(text) from public, anon, authenticated;
revoke all on function public.next_order_number() from public, anon, authenticated;
revoke all on function public.touch_updated_at() from public, anon, authenticated;
revoke all on function public.apply_stock_change(uuid, integer, public.stock_movement_reason, uuid, text) from public, anon, authenticated;
revoke all on function public.handle_order_stock() from public, anon, authenticated;
revoke all on function public.adjust_stock(uuid, public.stock_movement_reason, integer, text) from public, anon, authenticated;
revoke all on function public.save_product_variants(uuid, text[], jsonb, uuid[]) from public, anon, authenticated;
revoke all on function public.place_order(text, text, public.delivery_method, text, public.payment_method, text, jsonb) from public, anon, authenticated;
revoke all on function public.get_order_tracking(text, text) from public, anon, authenticated;
revoke all on function public.can_upload_payment_proof(text) from public, anon, authenticated;
revoke all on function public.attach_proof_of_payment(text, text, text) from public, anon, authenticated;
revoke all on function public.admin_dashboard_stats() from public, anon, authenticated;

grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.place_order(text, text, public.delivery_method, text, public.payment_method, text, jsonb) to anon, authenticated;
grant execute on function public.get_order_tracking(text, text) to anon, authenticated;
grant execute on function public.can_upload_payment_proof(text) to anon, authenticated;
grant execute on function public.attach_proof_of_payment(text, text, text) to anon, authenticated;
grant execute on function public.adjust_stock(uuid, public.stock_movement_reason, integer, text) to authenticated;
grant execute on function public.save_product_variants(uuid, text[], jsonb, uuid[]) to authenticated;
grant execute on function public.admin_dashboard_stats() to authenticated;


-- -----------------------------------------------------------------------------
-- 9. Row level security
-- -----------------------------------------------------------------------------

alter table public.admin_users           enable row level security;
alter table public.store_settings        enable row level security;
alter table public.categories            enable row level security;
alter table public.products              enable row level security;
alter table public.product_variants      enable row level security;
alter table public.orders                enable row level security;
alter table public.order_items           enable row level security;
alter table public.stock_movements       enable row level security;
alter table public.order_number_counters enable row level security; -- no policies: functions only

-- admin_users
drop policy if exists "Admins can read their own admin record" on public.admin_users;
create policy "Admins can read their own admin record"
  on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()));

-- store_settings
drop policy if exists "Store settings are public" on public.store_settings;
create policy "Store settings are public"
  on public.store_settings for select to anon, authenticated
  using (true);

drop policy if exists "Admins can update store settings" on public.store_settings;
create policy "Admins can update store settings"
  on public.store_settings for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- categories
drop policy if exists "Active categories are public" on public.categories;
create policy "Active categories are public"
  on public.categories for select to anon, authenticated
  using (is_active or (select public.is_admin()));

drop policy if exists "Admins can create categories" on public.categories;
create policy "Admins can create categories"
  on public.categories for insert to authenticated
  with check ((select public.is_admin()));

drop policy if exists "Admins can update categories" on public.categories;
create policy "Admins can update categories"
  on public.categories for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins can delete categories" on public.categories;
create policy "Admins can delete categories"
  on public.categories for delete to authenticated
  using ((select public.is_admin()));

-- products
drop policy if exists "Active products are public" on public.products;
create policy "Active products are public"
  on public.products for select to anon, authenticated
  using (is_active or (select public.is_admin()));

drop policy if exists "Admins can create products" on public.products;
create policy "Admins can create products"
  on public.products for insert to authenticated
  with check ((select public.is_admin()));

drop policy if exists "Admins can update products" on public.products;
create policy "Admins can update products"
  on public.products for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products"
  on public.products for delete to authenticated
  using ((select public.is_admin()));

-- product_variants
drop policy if exists "Active variants are public" on public.product_variants;
create policy "Active variants are public"
  on public.product_variants for select to anon, authenticated
  using (is_active or (select public.is_admin()));

drop policy if exists "Admins can create variants" on public.product_variants;
create policy "Admins can create variants"
  on public.product_variants for insert to authenticated
  with check ((select public.is_admin()));

drop policy if exists "Admins can update variants" on public.product_variants;
create policy "Admins can update variants"
  on public.product_variants for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admins can delete variants" on public.product_variants;
create policy "Admins can delete variants"
  on public.product_variants for delete to authenticated
  using ((select public.is_admin()));

-- orders (customers use place_order / get_order_tracking instead)
drop policy if exists "Admins can read orders" on public.orders;
create policy "Admins can read orders"
  on public.orders for select to authenticated
  using ((select public.is_admin()));

drop policy if exists "Admins can update orders" on public.orders;
create policy "Admins can update orders"
  on public.orders for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- order_items
drop policy if exists "Admins can read order items" on public.order_items;
create policy "Admins can read order items"
  on public.order_items for select to authenticated
  using ((select public.is_admin()));

-- stock_movements (insert-only via functions, read by admins)
drop policy if exists "Admins can read stock movements" on public.stock_movements;
create policy "Admins can read stock movements"
  on public.stock_movements for select to authenticated
  using ((select public.is_admin()));


-- -----------------------------------------------------------------------------
-- 10. Storage buckets and policies
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']),
  ('payment-proofs', 'payment-proofs', false, 10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- product-images: public read through the CDN URL (public bucket); admins manage files.
drop policy if exists "Admins can read product images" on storage.objects;
create policy "Admins can read product images"
  on storage.objects for select to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));

drop policy if exists "Admins can upload product images" on storage.objects;
create policy "Admins can upload product images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and (select public.is_admin()));

drop policy if exists "Admins can update product images" on storage.objects;
create policy "Admins can update product images"
  on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()))
  with check (bucket_id = 'product-images' and (select public.is_admin()));

drop policy if exists "Admins can delete product images" on storage.objects;
create policy "Admins can delete product images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));

-- payment-proofs: private. Customers may only add files to the folder named
-- after their order's secret pop_upload_token; only admins can read them.
drop policy if exists "Customers can upload proof of payment" on storage.objects;
create policy "Customers can upload proof of payment"
  on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'payment-proofs'
    and public.can_upload_payment_proof((storage.foldername(name))[1])
  );

drop policy if exists "Admins can read proof of payment" on storage.objects;
create policy "Admins can read proof of payment"
  on storage.objects for select to authenticated
  using (bucket_id = 'payment-proofs' and (select public.is_admin()));

drop policy if exists "Admins can delete proof of payment" on storage.objects;
create policy "Admins can delete proof of payment"
  on storage.objects for delete to authenticated
  using (bucket_id = 'payment-proofs' and (select public.is_admin()));
