create table public.barcode_customer_accounts (
  customer_id text primary key check (customer_id ~ '^[a-z][a-z0-9-]{0,29}$'),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  email text not null,
  enabled boolean not null default true,
  allow_customization boolean not null default false,
  personal_setup jsonb not null default '{"fields":[],"stocks":[],"templates":[]}'::jsonb
    check (jsonb_typeof(personal_setup) = 'object' and octet_length(personal_setup::text) <= 24000),
  personal_revision integer not null default 0 check (personal_revision >= 0)
);

alter table public.barcode_customer_accounts enable row level security;
revoke all on public.barcode_customer_accounts from public, anon, authenticated;
grant select on public.barcode_customer_accounts to authenticated;
grant select, insert, update on public.barcode_customer_accounts to service_role;
create policy "Owner reads customer accounts" on public.barcode_customer_accounts
  for select to authenticated using ((select public.is_resume_admin()));

create function barcode_private.read_workspace() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'catalog', profile -> 'setup',
    'customer', jsonb_build_object('name', profile -> 'name', 'defaultTemplate', profile -> 'defaultTemplate'),
    'allowCustomization', account.allow_customization,
    'personal', case when account.allow_customization then account.personal_setup else null end,
    'revision', account.personal_revision
  )
  from public.barcode_customer_accounts account
  join public.barcode_catalog catalog on catalog.id = 1
  cross join lateral jsonb_array_elements(coalesce(catalog.document -> 'customers', '[]'::jsonb)) as item(profile)
  where account.user_id = (select auth.uid())
    and account.enabled
    and profile ->> 'id' = account.customer_id
  limit 1;
$$;

create function barcode_private.save_personal(proposed jsonb, expected_revision integer) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if proposed is null or jsonb_typeof(proposed) <> 'object' or octet_length(proposed::text) > 24000 then
    return false;
  end if;
  update public.barcode_customer_accounts as account
  set personal_setup = proposed, personal_revision = personal_revision + 1
  where account.user_id = (select auth.uid()) and account.enabled and account.allow_customization
    and account.personal_revision = expected_revision
    and exists (
      select 1 from public.barcode_catalog catalog
      cross join lateral jsonb_array_elements(coalesce(catalog.document -> 'customers', '[]'::jsonb)) as item(profile)
      where catalog.id = 1 and profile ->> 'id' = account.customer_id
    );
  return found;
end;
$$;

create function public.read_my_barcode_workspace() returns jsonb
language sql stable security invoker set search_path = ''
as $$ select barcode_private.read_workspace() $$;
create function public.save_my_barcode_options(proposed jsonb, expected_revision integer) returns boolean
language sql security invoker set search_path = ''
as $$ select barcode_private.save_personal(proposed, expected_revision) $$;

revoke all on function barcode_private.read_workspace() from public, anon, authenticated;
revoke all on function barcode_private.save_personal(jsonb, integer) from public, anon, authenticated;
revoke all on function public.read_my_barcode_workspace() from public, anon, authenticated;
revoke all on function public.save_my_barcode_options(jsonb, integer) from public, anon, authenticated;
grant execute on function barcode_private.read_workspace(), barcode_private.save_personal(jsonb, integer),
  public.read_my_barcode_workspace(), public.save_my_barcode_options(jsonb, integer) to authenticated;

create function barcode_private.account_user(email_address text) returns uuid
language sql stable security definer set search_path = ''
as $$
  select id from auth.users as account
  where lower(account.email) = lower(email_address) and account.email_confirmed_at is not null
    and not exists (select 1 from public.resume_admins owner where owner.user_id = account.id)
  limit 1;
$$;
grant usage on schema barcode_private to service_role;
revoke all on function barcode_private.account_user(text) from public, anon, authenticated;
grant execute on function barcode_private.account_user(text) to service_role;
create function public.barcode_account_user(email_address text) returns uuid
language sql stable security invoker set search_path = ''
as $$ select barcode_private.account_user(email_address) $$;
revoke all on function public.barcode_account_user(text) from public, anon, authenticated;
grant execute on function public.barcode_account_user(text) to service_role;

create function barcode_private.keep_assigned_profiles() returns trigger
language plpgsql security invoker set search_path = ''
as $$
begin
  if exists (
    select 1 from public.barcode_customer_accounts account
    where not exists (
      select 1 from jsonb_array_elements(coalesce(new.document -> 'customers', '[]'::jsonb)) as item(profile)
      where profile ->> 'id' = account.customer_id
    )
  ) then
    raise exception using errcode = '23514', message = 'Customer profiles with assigned accounts must keep their ID.';
  end if;
  return new;
end;
$$;
create trigger barcode_keep_assigned_profiles before update of document on public.barcode_catalog
for each row execute function barcode_private.keep_assigned_profiles();

create function barcode_private.require_published_profile() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare configuration jsonb;
begin
  select document into configuration from public.barcode_catalog where id = 1 for share;
  if not exists (
    select 1 from jsonb_array_elements(coalesce(configuration -> 'customers', '[]'::jsonb)) as item(profile)
    where profile ->> 'id' = new.customer_id
  ) then
    raise exception using errcode = '23514', message = 'Publish the customer profile before assigning an account.';
  end if;
  return new;
end;
$$;
create trigger barcode_require_published_profile before insert on public.barcode_customer_accounts
for each row execute function barcode_private.require_published_profile();
grant select on public.barcode_catalog to service_role;
revoke all on function barcode_private.require_published_profile() from public, anon, authenticated;
