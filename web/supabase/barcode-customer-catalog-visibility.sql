drop policy if exists "Read published barcode catalog" on public.barcode_catalog;
create policy "Owner reads barcode catalog"
  on public.barcode_catalog for select to authenticated using ((select public.is_resume_admin()));
revoke select on public.barcode_catalog from anon;
