-- Dust coats are sold by colour and size, not by denomination.
-- Keep the ZCC and Apostolic rows (inactive) for order history; their stock is not transferred.
-- New rows copy the existing per-size prices and stock levels: S–XL R350 x 8, XXL R380 x 2.
do $$
declare
  v_product uuid;
  v_colour text;
  v_size text;
  v_colour_index int := 0;
  v_size_index int;
  v_id uuid;
  v_stock int;
begin
  select id into v_product from public.products where slug = 'religious-dust-coats';
  if v_product is null then
    return;
  end if;

  update public.product_variants
     set is_active = false
   where product_id = v_product and attributes ? 'denomination' and is_active;

  update public.products
     set attribute_keys = array['colour', 'size'],
         base_image_url = null,
         description = 'Durable, easy-care dust coats for church services and gatherings. Available in khaki, green, blue, white and red, sizes S to XXL.'
   where id = v_product;

  foreach v_colour in array array['Khaki', 'Green', 'Blue', 'White', 'Red'] loop
    v_colour_index := v_colour_index + 1;
    v_size_index := 0;
    foreach v_size in array array['S', 'M', 'L', 'XL', 'XXL'] loop
      v_size_index := v_size_index + 1;
      v_stock := case when v_size = 'XXL' then 2 else 8 end;
      insert into public.product_variants
        (product_id, sku, label, attributes, price_zar, stock_quantity, image_url, display_order, is_active)
      values
        (v_product,
         'DC-' || upper(v_colour) || '-' || v_size,
         v_colour || ' - ' || v_size,
         jsonb_build_object('colour', v_colour, 'size', v_size),
         case when v_size = 'XXL' then 380 else 350 end,
         v_stock,
         '/images/products/religious-dust-coats/coat-' || lower(v_colour) || '.jpg',
         100 + v_colour_index * 10 + v_size_index,
         true)
      on conflict (sku) do nothing
      returning id into v_id;

      if v_id is not null then
        insert into public.stock_movements (variant_id, change_amount, previous_quantity, new_quantity, reason, note)
        values (v_id, v_stock, 0, v_stock, 'restock', 'Opening stock (dust coat colour range)');
      end if;
      v_id := null;
    end loop;
  end loop;
end $$;
