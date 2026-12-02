import { z } from "zod";
import { CSV_FIELDS } from "@/public/barcode-designer/labels.js";
import { labelTemplates } from "@/public/barcode-designer/templates.js";

const label = z.string().trim().min(1).max(60);
const ascii = (limit: number) => z.string().trim().max(limit).regex(/^[\x20-\x7e]*$/, "Use printable English characters.");
const id = z.string().regex(/^[a-z][a-z0-9-]{0,29}$/, "Use a lowercase ID with letters, numbers or hyphens.");
const key = z.string().regex(/^[a-z][a-z0-9_]{0,29}$/, "Use a lowercase CSV key, with underscores as needed.");
const normalize = (value: string) => value.replace(/_/g, "");
export const stockNames = {
  a4: "A4 · 48 labels", "avery-l7160": "Avery L7160 · 21 labels",
  "40x20": "Roll · 40 × 20 mm", "50x25": "Roll · 50 × 25 mm", "60x40": "Roll · 60 × 40 mm",
};
export const barcodeNames = {
  serial: "Serial number", accession: "Accession number", location: "Location",
  sku: "SKU / product code", rate: "Rate", mrp: "MRP", margin: "Margin",
};
export const bottomNames = { ...barcodeNames, product: "Product name", call: "Call number" };
const rollSize = z.number().finite().min(20).max(1000);

const bulkTypeSchema = z.object({
  name: label, template: z.string().max(30), stock: z.string().max(30), prefix: ascii(25),
  format: z.enum(["digits", "alphanumeric", "text"]), length: z.number().int().min(1).max(80).nullable(),
  upload: z.boolean(), paste: z.boolean(), range: z.boolean(), enabled: z.boolean(),
}).strict();
export const bulkSchema = z.object({ enabled: z.boolean(), types: z.array(bulkTypeSchema).max(20) }).strict();
export type BulkOptions = z.infer<typeof bulkSchema>;
export type BulkType = z.infer<typeof bulkTypeSchema>;

export const setupSchema = z.object({
  bulk: bulkSchema.optional(),
  fields: z.array(z.object({ key, name: label }).strict()).max(40),
  stocks: z.array(z.object({ id, name: label, width: rollSize, height: rollSize }).strict()).max(40),
  templates: z.array(z.object({
    id, name: label, note: z.string().trim().max(160), stock: z.string().min(1).max(30),
    fields: z.object({
      heading: ascii(100), subtitle: ascii(100), field: key, barcodePrefix: ascii(25),
      bottom: z.union([key, z.literal("")]), bottomPrefix: ascii(25),
      alignment: z.enum(["center", "left"]),
    }).strict(),
  }).strict()).max(40),
}).strict().superRefine((data, ctx) => {
  const aliases = new Set(Object.values(CSV_FIELDS).flat());
  const barcode = new Set(Object.keys(barcodeNames));
  const bottom = new Set(Object.keys(bottomNames));
  const stocks = new Set(Object.keys(stockNames));
  const templates = new Set(labelTemplates.keys());
  const issue = (message: string, path: (string | number)[]) =>
    ctx.addIssue({ code: "custom", message, path });

  data.fields.forEach(({ key }, index) => {
    const cleaned = normalize(key);
    if (aliases.has(cleaned) || Object.hasOwn(Object.prototype, key)) {
      issue("CSV field is duplicated or already reserved.", ["fields", index, "key"]);
    }
    aliases.add(cleaned);
    barcode.add(key);
    bottom.add(key);
  });
  data.stocks.forEach(({ id }, index) => {
    if (stocks.has(id)) issue("Roll ID is already in use.", ["stocks", index, "id"]);
    stocks.add(id);
  });
  data.templates.forEach(({ id, stock, fields }, index) => {
    if (templates.has(id)) issue("Template ID is already in use.", ["templates", index, "id"]);
    if (!stocks.has(stock)) issue("Choose an available paper or roll preset.", ["templates", index, "stock"]);
    if (!barcode.has(fields.field)) issue("Choose an available barcode field.", ["templates", index, "fields", "field"]);
    if (fields.bottom && !bottom.has(fields.bottom)) {
      issue("Choose an available bottom field.", ["templates", index, "fields", "bottom"]);
    }
    templates.add(id);
  });
  const bulkNames = new Set<string>();
  data.bulk?.types.forEach((type, index) => {
    const path = ["bulk", "types", index];
    const name = type.name.toLowerCase();
    if (bulkNames.has(name)) issue("Use a different name for each bulk ID type.", [...path, "name"]);
    bulkNames.add(name);
    if (type.template && !templates.has(type.template)) issue("Choose an available template.", [...path, "template"]);
    if (type.stock && !stocks.has(type.stock)) issue("Choose an available paper or roll preset.", [...path, "stock"]);
    if (type.enabled && !type.upload && !type.paste && !type.range) issue("Enable at least one input method.", [...path, "upload"]);
  });
});

export const customerSchema = z.object({
  id, name: label, defaultTemplate: z.string().max(30), setup: setupSchema,
}).strict().superRefine((profile, ctx) => {
  if (profile.defaultTemplate && !labelTemplates.has(profile.defaultTemplate) &&
      !profile.setup.templates.some(template => template.id === profile.defaultTemplate)) {
    ctx.addIssue({ code: "custom", message: "Choose a template available to this customer.", path: ["defaultTemplate"] });
  }
});

export const MAX_BARCODE_CUSTOMERS = 200;
export const MAX_BARCODE_CATALOG_BYTES = 1_500_000;

export const catalogSchema = z.object({
  ...setupSchema.shape,
  customers: z.array(customerSchema).max(MAX_BARCODE_CUSTOMERS).default([]),
}).strict().superRefine((catalog, ctx) => {
  const publicSetup = setupSchema.safeParse({ fields: catalog.fields, stocks: catalog.stocks, templates: catalog.templates, bulk: catalog.bulk });
  if (!publicSetup.success) publicSetup.error.issues.forEach(issue =>
    ctx.addIssue({ code: "custom", message: issue.message, path: issue.path }));
  const ids = new Set<string>();
  catalog.customers.forEach((profile, index) => {
    if (ids.has(profile.id)) ctx.addIssue({ code: "custom", message: "Customer link ID is already in use.", path: ["customers", index, "id"] });
    ids.add(profile.id);
  });
});

export type BarcodeSetup = z.infer<typeof setupSchema>;
export type BarcodeCatalog = z.infer<typeof catalogSchema>;
export type CustomerSetup = z.infer<typeof customerSchema>;
export const emptySetup: BarcodeSetup = { fields: [], stocks: [], templates: [] };
export const emptyCatalog: BarcodeCatalog = { ...emptySetup, customers: [] };
export const builtInTemplateNames = Array.from(labelTemplates, ([id, template]) => [id, template.name] as [string, string]);
