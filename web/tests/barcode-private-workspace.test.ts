import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { bulkSchema, catalogSchema, emptySetup, MAX_BARCODE_CATALOG_BYTES, setupSchema } from "../lib/barcode-catalog";
import { importSetupCsv } from "../lib/barcode-catalog-csv";
import { personalSetupSchema, workspaceFromData } from "../lib/barcode-workspace";

import { defaultBulk } from "../public/barcode-designer/bulk.js";

const managedBulk = bulkSchema.parse({
  enabled: true,
  types: [{ ...defaultBulk.types[0], name: "Private member IDs", length: 6, paste: false }],
});

test("personal options can use managed fields without replacing them", () => {
  const managed = { ...emptySetup, bulk: managedBulk, fields: [{ key: "batch_code", name: "Managed batch" }] };
  const { setup } = importSetupCsv(
    "type,id,name,stock,barcode_field\ntemplate,my-label,My label,50x25,batch_code", emptySetup, managed,
  );
  const result = workspaceFromData({
    catalog: managed, customer: { name: "First customer", defaultTemplate: "" },
    personal: setup, allowCustomization: true, revision: 0,
  });
  assert.ok(setupSchema.safeParse(result.catalog).success);
  assert.deepEqual(result.catalog.bulk, managedBulk);
  assert.equal(personalSetupSchema.safeParse({ ...emptySetup, bulk: managedBulk }).success, false);
  assert.equal(result.catalog.templates[0].fields.field, "batch_code");
  assert.throws(() => importSetupCsv("type,id,name\nfield,batch_code,Replace it", setup, managed), /reserved/);
  const disabled = workspaceFromData({
    catalog: managed, customer: { name: "First customer", defaultTemplate: "" },
    personal: null, allowCustomization: false, revision: 0,
  });
  assert.deepEqual(disabled.catalog, managed);
});

test("account mapping isolates customers, protects assigned IDs and enforces personal editing permission", async () => {
  const db = new PGlite();
  const owner = "10000000-0000-4000-8000-000000000001";
  const one = "10000000-0000-4000-8000-000000000002";
  const two = "10000000-0000-4000-8000-000000000003";
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth;
      create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
      insert into auth.users values
        ('${owner}','owner@sample.test',now()), ('${one}','one@sample.test',now()), ('${two}','two@sample.test',now());
      create function auth.uid() returns uuid language sql stable as
        $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
      grant usage on schema auth to anon, authenticated, service_role;
      create table public.resume_admins(user_id uuid primary key);
      insert into public.resume_admins values ('${owner}');
      create function public.is_resume_admin() returns boolean language sql stable security definer set search_path=''
        as $$ select exists(select from public.resume_admins where user_id=auth.uid()) $$;
    `);
    for (const name of ["barcode-catalog","barcode-customer-setups","barcode-customer-catalog-visibility",
      "barcode-customer-accounts","barcode-private-customer-links"]) {
      await db.exec(await readFile(new URL("../supabase/" + name + ".sql", import.meta.url), "utf8"));
    }
    const customers = [
      { id: "one", name: "First", defaultTemplate: "library", setup: { ...emptySetup, bulk: managedBulk } },
      { id: "two", name: "Second", defaultTemplate: "retail", setup: emptySetup },
    ];
    const additional = Array.from({ length: 98 }, (_, index) => ({
      id: "customer-" + (index + 3),
      name: "Customer " + (index + 3),
      defaultTemplate: "custom-library-1",
      setup: { ...emptySetup, templates: Array.from({ length: 8 }, (_, i) => ({
        id: "custom-library-" + (i + 1),
        name: "Library label " + (i + 1),
        note: "Library accession and call number",
        stock: "a4",
        fields: {
          heading: "LIBRARY " + (index + 3), subtitle: "", field: "accession", barcodePrefix: "",
          bottom: "call", bottomPrefix: "Call No", alignment: "left" as const,
        },
      })) },
    }));
    const catalog = catalogSchema.parse({ ...emptySetup, customers: [...customers, ...additional] });
    const bytes = Buffer.byteLength(JSON.stringify(catalog));
    assert.ok(bytes > 60_000 && bytes < MAX_BARCODE_CATALOG_BYTES);
    await assert.rejects(db.query("update public.barcode_catalog set document=$1", [catalog]), /barcode_catalog_document_check/);
    await db.exec(await readFile(new URL("../supabase/barcode-catalog-capacity.sql", import.meta.url), "utf8"));
    await db.query("update public.barcode_catalog set document=$1", [catalog]);

    const users = additional.map((customer, index) => ({
      ...customer,
      userId: "10000000-0000-4000-8000-" + String(index + 4).padStart(12, "0"),
      email: customer.id + "@sample.test",
    }));
    for (const user of users) {
      await db.query("insert into auth.users values ($1,$2,now())", [user.userId, user.email]);
    }
    const queryResult = async (sql: string, params: unknown[] = []) =>
      (await db.query<{ result: any }>(sql, params)).rows[0]?.result;
    await db.exec("set role service_role");
    assert.equal(await queryResult("select public.barcode_account_user('owner@sample.test') as result"), null);
    assert.equal(await queryResult("select public.barcode_account_user('ONE@sample.test') as result"), one);
    await db.query("insert into public.barcode_customer_accounts(customer_id,user_id,email,allow_customization) values ('one',$1,'one@sample.test',true),('two',$2,'two@sample.test',false)", [one,two]);
    for (const user of users) {
      await db.query("insert into public.barcode_customer_accounts(customer_id,user_id,email) values ($1,$2,$3)", [user.id, user.userId, user.email]);
    }
    await db.exec("reset role; set role anon");
    assert.equal(await queryResult("select public.read_barcode_setup('one') as result"), null);
    assert.deepEqual((await queryResult("select public.read_barcode_setup(null) as result")).catalog, emptySetup);
    await assert.rejects(db.query("select public.read_my_barcode_workspace()"), /permission denied/);
    await db.exec("set role authenticated");
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [one]);
    const assigned = await queryResult("select public.read_my_barcode_workspace() as result");
    assert.equal(assigned.customer.name, "First");
    assert.deepEqual(workspaceFromData(assigned).catalog.bulk, managedBulk);
    assert.equal(await queryResult("select public.save_my_barcode_options($1,0) as result",[emptySetup]), true);
    assert.equal(await queryResult("select public.save_my_barcode_options($1,0) as result",[emptySetup]), false);
    assert.equal((await db.query("select * from public.barcode_customer_accounts")).rows.length, 0);
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [two]);
    const other = await queryResult("select public.read_my_barcode_workspace() as result");
    assert.equal(other.customer.name, "Second");
    assert.equal(other.catalog.bulk, undefined);
    assert.equal(await queryResult("select public.save_my_barcode_options($1,0) as result",[emptySetup]), false);
    for (const user of users) {
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [user.userId]);
      const result = await queryResult("select public.read_my_barcode_workspace() as result");
      assert.equal(result.customer.name, user.name);
      assert.deepEqual(result.catalog, user.setup);
    }
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [owner]);
    await assert.rejects(db.query("update public.barcode_catalog set document=$1", [{ ...emptySetup, customers: [customers[1]] }]), /keep their ID/);
    await db.exec("reset role; set role service_role; update public.barcode_customer_accounts set enabled=false where customer_id='one'; set role authenticated");
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [one]);
    assert.equal(await queryResult("select public.read_my_barcode_workspace() as result"), null);
    assert.equal(await queryResult("select public.save_my_barcode_options($1,1) as result",[emptySetup]), false);
  } finally {
    await db.close();
  }
});
