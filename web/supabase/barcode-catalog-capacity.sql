-- Leave room for the JSONB representation of a validated 1.5 MB catalog.
alter table public.barcode_catalog
  drop constraint barcode_catalog_document_check,
  add constraint barcode_catalog_document_check
  check (jsonb_typeof(document) = 'object' and octet_length(document::text) <= 2000000);
