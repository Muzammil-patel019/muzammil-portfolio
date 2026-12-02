import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { catalogSchema, emptyCatalog, emptySetup } from "../lib/barcode-catalog";
import { importSetupCsv, setupCsv } from "../lib/barcode-catalog-csv";

test("catalog CSV imports a setup and merges matching IDs", () => {
  const { setup, rows } = importSetupCsv(setupCsv, emptySetup);
  assert.equal(rows, 3);
  assert.equal(setup.templates[0].fields.field, "batch_code");
  const revised = importSetupCsv("Type,ID,Name\nfield,batch_code,New batch name", setup).setup;
  assert.equal(revised.fields[0].name, "New batch name");
  assert.equal(revised.stocks[0].width, 55);
  assert.throws(() => importSetupCsv("type,id,name\nfield,sku,Duplicate", emptySetup), /reserved/);
  assert.throws(() => importSetupCsv("type,id,name,barcode_field\ntemplate,missing,Missing,unknown", emptySetup), /CSV record 2/);
});

test("customer setup reads stay scoped and owner permission guards the underlying catalog", async () => {
  const oldCatalog = { fields: [], stocks: [], templates: [] };
  assert.deepEqual(catalogSchema.parse(oldCatalog), emptyCatalog);
  const { setup } = importSetupCsv(setupCsv, emptySetup);
  const catalog = catalogSchema.parse({
    ...oldCatalog,
    customers: [
      { id: "shop-one", name: "Shop One", defaultTemplate: "warehouse-batch", setup },
      { id: "shop-two", name: "Shop Two", defaultTemplate: "library", setup: emptySetup },
    ],
  });
  assert.throws(
    () => catalogSchema.parse({ ...catalog, customers: [catalog.customers[0], catalog.customers[0]] }),
    /already in use/,
  );
  const db = new PGlite();
  try {
    await db.exec("create role anon; create role authenticated; create function public.is_resume_admin() returns boolean language sql stable as $$ select current_setting('app.owner',true)='yes' $$;");
    for (const name of ["barcode-catalog", "barcode-customer-setups", "barcode-customer-catalog-visibility"]) {
      await db.exec(await readFile(new URL("../supabase/" + name + ".sql", import.meta.url), "utf8"));
    }
    await db.query("update public.barcode_catalog set document=$1 where id=1", [catalog]);
    const read = async (id: string | null) => {
      const result = await db.query<{ setup: unknown }>("select public.read_barcode_setup($1) as setup", [id]);
      return result.rows[0].setup;
    };
    await db.exec("set role anon");
    assert.deepEqual(await read(null), { catalog: oldCatalog, revision: 0 });
    assert.deepEqual(await read("shop-one"), {
      customer: { name: "Shop One", defaultTemplate: "warehouse-batch" }, catalog: setup, revision: 0,
    });
    assert.deepEqual(await read("shop-two"), {
      customer: { name: "Shop Two", defaultTemplate: "library" }, catalog: emptySetup, revision: 0,
    });
    assert.equal(await read("unknown"), null);
    await assert.rejects(db.query("select * from public.barcode_catalog"), /permission denied/);
    await db.exec("set role authenticated");
    assert.equal((await db.query("select * from public.barcode_catalog")).rows.length, 0);
    await db.exec("set app.owner='yes'");
    assert.equal((await db.query("select * from public.barcode_catalog")).rows.length, 1);
    assert.equal((await db.query("update public.barcode_catalog set revision=1 where revision=0 returning revision")).rows.length, 1);
  } finally {
    await db.close();
  }
});
