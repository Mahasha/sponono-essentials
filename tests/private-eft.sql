begin;
do $$
declare client text; field text;
begin
  foreach client in array array['anon','authenticated'] loop
    foreach field in array array['eft_account_number','eft_account_holder','eft_branch_code','eft_bank_name'] loop
      if has_column_privilege(client,'public.store_settings',field,'SELECT,UPDATE') then
        raise exception 'Unsafe access for % on %',client,field;
      end if;
    end loop;
  end loop;
end $$;
set local role anon;
select whatsapp_number, eft_enabled from public.store_settings where id=1;
rollback;
