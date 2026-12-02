create or replace function barcode_private.read_setup(customer_id text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('catalog', document - 'customers', 'revision', revision)
  from public.barcode_catalog
  where id = 1 and customer_id is null;
$$;
