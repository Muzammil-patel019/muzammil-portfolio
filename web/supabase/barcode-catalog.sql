create table if not exists public.barcode_catalog (
  id integer primary key check (id = 1),
  revision integer not null default 0 check (revision >= 0),
  document jsonb not null default '{"fields":[],"stocks":[],"templates":[]}'::jsonb
    check (jsonb_typeof(document) = 'object' and octet_length(document::text) <= 60000)
);

insert into public.barcode_catalog (id) values (1) on conflict (id) do nothing;

alter table public.barcode_catalog enable row level security;
revoke all on public.barcode_catalog from public, anon, authenticated;
grant select on public.barcode_catalog to anon, authenticated;
grant update (document, revision) on public.barcode_catalog to authenticated;

create policy "Read published barcode catalog"
  on public.barcode_catalog for select to anon, authenticated using (true);
create policy "Owner publishes barcode catalog"
  on public.barcode_catalog for update to authenticated
  using ((select public.is_resume_admin()))
  with check ((select public.is_resume_admin()));
