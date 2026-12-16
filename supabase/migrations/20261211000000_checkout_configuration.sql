-- In demo mode the owner can still save incomplete setup. Live stores may
-- omit EFT entirely, but may never present the seed account or a partial EFT.
create or replace function public.validate_checkout_configuration()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.demo_mode then return new; end if;
  if nullif(btrim(new.store_name), '') is null or nullif(btrim(new.free_delivery_area), '') is null then
    raise exception 'Enter the business name and delivery area before opening checkout.';
  end if;
  if num_nonnulls(new.eft_bank_name, new.eft_account_holder, new.eft_account_number, new.eft_branch_code) > 0 and (
    lower(btrim(coalesce(new.eft_bank_name, ''))) in ('', 'example bank') or
    btrim(coalesce(new.eft_account_holder, '')) = '' or
    coalesce(new.eft_account_number, '') !~ '[1-9]' or coalesce(new.eft_branch_code, '') !~ '[1-9]'
  ) then
    raise exception 'Verify all EFT details or clear all four fields before opening checkout.';
  end if;
  return new;
end;
$$;
revoke all on function public.validate_checkout_configuration() from public, anon, authenticated;
drop trigger if exists validate_checkout_configuration on public.store_settings;
create trigger validate_checkout_configuration before insert or update on public.store_settings
for each row execute function public.validate_checkout_configuration();
