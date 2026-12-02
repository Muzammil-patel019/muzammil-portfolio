create schema if not exists barcode_private;
revoke all on schema barcode_private from public, anon, authenticated;
grant usage on schema barcode_private to anon, authenticated;

create or replace function barcode_private.read_setup(customer_id text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select case when customer_id is null then
    jsonb_build_object('catalog', document - 'customers', 'revision', revision)
  else (
    select jsonb_build_object(
      'catalog', profile -> 'setup',
      'customer', jsonb_build_object('name', profile -> 'name', 'defaultTemplate', profile -> 'defaultTemplate'),
      'revision', revision
    )
    from jsonb_array_elements(coalesce(document -> 'customers', '[]'::jsonb)) as item(profile)
    where profile ->> 'id' = customer_id
    limit 1
  ) end
  from public.barcode_catalog
  where id = 1;
$$;
revoke all on function barcode_private.read_setup(text) from public, anon, authenticated;
grant execute on function barcode_private.read_setup(text) to anon, authenticated;

create or replace function public.read_barcode_setup(customer_id text default null)
returns jsonb
language sql stable security invoker set search_path = ''
as $$ select barcode_private.read_setup(customer_id) $$;
revoke all on function public.read_barcode_setup(text) from public, anon, authenticated;
grant execute on function public.read_barcode_setup(text) to anon, authenticated;
