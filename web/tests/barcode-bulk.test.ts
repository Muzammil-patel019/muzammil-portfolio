import assert from "node:assert/strict";
import test from "node:test";
import { bulkRange, defaultBulk, readBulkIds } from "../public/barcode-designer/bulk.js";
import { bulkSchema, catalogSchema, emptyCatalog, setupSchema } from "../lib/barcode-catalog";

test("bulk input keeps leading zeros, reports bad lines and deduplicates exact IDs", () => {
  const type = { ...defaultBulk.types[0], length: 6 };
  const result = readBulkIds("\uFEFF000044\r\n000048\r\n000048\r\n\r\nabc\r\n0048", type, new Map([["000044", true]]));
  assert.deepEqual(result, { ids: ["000048"], duplicates: 2, invalid: [5, 6], invalidCount: 2 });
  assert.equal(bulkRange("0098", "0101"), "0098\n0099\n0100\n0101");
  assert.throws(() => bulkRange("0", "5000"), /up to 5,000/);
  assert.throws(() => readBulkIds(bulkRange("1", "5000"), defaultBulk.types[0], new Map([["9999", true]])), /smaller batch/);
});

test("managed bulk settings accept assigned options and reject stale template references", () => {
  const bulk = bulkSchema.parse(defaultBulk);
  assert.deepEqual(catalogSchema.parse({ ...emptyCatalog, bulk }).bulk, bulk);
  const { customers: _, ...setup } = emptyCatalog;
  assert.equal(setupSchema.safeParse({ ...setup, bulk: { ...bulk, types: [{ ...bulk.types[0], template: "missing" }] } }).success, false);
  assert.equal(setupSchema.safeParse({ ...setup, bulk: { ...bulk, types: [{ ...bulk.types[0], stock: "missing" }] } }).success, false);
});
