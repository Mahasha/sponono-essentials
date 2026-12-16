alter table public.products
  add column search_keywords text[] not null default '{}',
  add column ingredients text,
  add column allergens text,
  add column shelf_life text;

-- Discovery aliases only. The existing Mabele listing matches both search groups.
update public.products set search_keywords =
  case when name ilike '%maize meal%' then array['pap','mielie meal','maize'] else '{}'::text[] end ||
  case when name ilike '%mabele%' then array['sorghum','mabele'] else '{}'::text[] end ||
  case when name ilike '%atchar%' then array['achar','achaar','pickle'] else '{}'::text[] end
where name ilike any(array['%maize meal%','%mabele%','%atchar%']);
notify pgrst, 'reload schema';
