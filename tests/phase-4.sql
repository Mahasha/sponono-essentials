-- Seeded, isolated Supabase only. Never run against a hosted project.
begin;
do $$
begin
  if not public.store_in_demo_mode() then raise exception 'Expected demo mode'; end if;
end $$;
do $$
begin
  if (select count(*) from public.product_variants where sku in ('MA-20KG-PLAIN','MA-50KG-PLAIN') and is_active) <> 2
     or exists (select 1 from public.product_variants v join public.products p on p.id=v.product_id
       where p.slug='mango-atchar' and v.is_active and v.attributes->>'weight' in ('20kg','50kg')
         and v.attributes->>'flavour' is distinct from 'Plain') then raise exception 'Invalid bulk variants'; end if;
end $$;
create temporary table baseline as select (select count(*) from public.orders) orders,
  (select jsonb_object_agg(id, stock_quantity) from public.product_variants) stock;
set local role anon;
do $$
declare
  line jsonb;
  attempt record;
begin
  select jsonb_build_array(jsonb_build_object('variant_id',id,'quantity',1)) into strict line
    from public.product_variants where sku='MA-1KG-PLAIN';
  for attempt in select * from (values
    ('collection','cash_on_delivery',null,1,'demo store'),
    ('collection','manual_eft',null,1,'demo store'),
    ('collection','whatsapp',null,1,'not available'),
    ('outside_area_quote','cash_on_delivery','Test address',1,'only available'),
    ('free_local_delivery','cash_on_delivery',null,1,'delivery address'),
    ('collection','cash_on_delivery',null,999,'Only '),
    ('collection','cash_on_delivery',null,0,'quantity between')
  ) as cases(delivery,payment,address,qty,expected)
  loop
    begin
      perform public.place_order('Local Test','0821234567',attempt.delivery::public.delivery_method,
        attempt.address,attempt.payment::public.payment_method,null,
        jsonb_set(line,'{0,quantity}',to_jsonb(attempt.qty)));
      raise exception 'Unexpected order success';
    exception when raise_exception then
      if position(attempt.expected in sqlerrm)=0 then raise; end if;
    end;
  end loop;
  -- Duplicate lines must be checked together against the three seeded pairs.
  select jsonb_build_array(jsonb_build_object('variant_id',id,'quantity',2)) into strict line
    from public.product_variants where sku='BOOT-BLACK-UK5';
  begin
    perform public.place_order('Local Test','0821234567','collection',null,'cash_on_delivery',null,line || line);
    raise exception 'Expected combined stock rejection';
  exception when raise_exception then
    if position('Only ' in sqlerrm)=0 then raise; end if;
  end;
  select jsonb_build_array(jsonb_build_object('variant_id',id,'quantity',1)) into strict line
    from public.product_variants where sku='VEST-GREEN-XL';
  begin
    perform public.place_order('Local Test','0821234567','collection',null,'cash_on_delivery',null,line);
    raise exception 'Unexpected order success';
  exception when raise_exception then
    if position('is out of stock' in sqlerrm)=0 then raise; end if;
  end;
  if public.get_order_tracking('UNKNOWN','0821234567') is not null or
    public.can_upload_payment_proof('invalid') then raise exception 'Unexpected access'; end if;
end $$;
reset role;
-- Exercise the settings trigger on a temporary copy only. Never open checkout.
create temporary table settings_fixture as select * from public.store_settings;
create trigger fixture_check before update on settings_fixture
for each row execute function public.validate_checkout_configuration();
do $$
begin
  begin
    update settings_fixture set demo_mode=false;
    raise exception 'Seed bank passed verification';
  exception when raise_exception then
    if sqlerrm not like 'Verify all EFT%' then raise; end if;
  end;
  update settings_fixture set demo_mode=false, eft_bank_name=null,
    eft_account_holder=null, eft_account_number=null, eft_branch_code=null;
  begin
    insert into public.orders default values;
    raise exception 'Direct insert accepted';
  exception when raise_exception then
    if sqlerrm not like '%demo store%' then raise; end if;
  end;
end $$;
do $$
begin
  if exists(select from baseline where orders <> (select count(*) from public.orders)
    or stock <> (select jsonb_object_agg(id, stock_quantity) from public.product_variants))
    then raise exception 'Order or stock changed'; end if;
end $$;
rollback;
