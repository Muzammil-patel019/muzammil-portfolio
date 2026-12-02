import { csvRows } from "@/public/barcode-designer/labels.js";
import { emptySetup, setupSchema, type BarcodeSetup } from "@/lib/barcode-catalog";
import { combinedSetup, personalSetupSchema } from "@/lib/barcode-workspace";

export const setupCsv = `type,id,name,width,height,stock,barcode_field,bottom_field,heading,subtitle,barcode_prefix,bottom_prefix,alignment,description
field,batch_code,Batch code,,,,,,,,,,,
roll,roll-55x30,55 × 30 mm roll,55,30,,,,,,,,,
template,warehouse-batch,Warehouse batch,,,roll-55x30,batch_code,mrp,WAREHOUSE,,Batch,MRP,left,Scan the batch number
`;

export function importSetupCsv(source: string, current: BarcodeSetup, managed: BarcodeSetup = emptySetup) {
  if (source.length > 80000) throw new Error("Use a catalog CSV smaller than 80 KB.");
  const [header, ...rows] = csvRows(source) as string[][];
  const headers = header?.map(value => value.toLowerCase().replace(/[\s-]+/g, "_")) ?? [];
  const allowed = new Set(setupCsv.split("\n")[0].split(","));
  if (!["type", "id", "name"].every(key => headers.includes(key))) {
    const recordHeaders = headers.map(key => key.replace(/_/g, ""));
    if (["accession", "accessionnumber", "accnno", "serial", "sku", "callno"].some(key => recordHeaders.includes(key))) {
      throw new Error("This file contains print records. Open the designer and choose Upload print CSV. Use the catalog example here to set up templates.");
    }
    throw new Error("A catalog setup CSV needs type, id, and name columns. Download the catalog example to get started.");
  }
  if (new Set(headers).size !== headers.length || headers.some(key => !allowed.has(key))) {
    throw new Error("The header has duplicate or unsupported columns.");
  }
  if (!rows.length || rows.length > 120) throw new Error("Include between 1 and 120 catalog rows.");

  const fields = new Map(current.fields.map(item => [item.key, item]));
  const stocks = new Map(current.stocks.map(item => [item.id, item]));
  const templates = new Map(current.templates.map(item => [item.id, item]));
  const seen = new Set<string>();
  const rowNumbers = new Map<string, number>();
  rows.forEach((row, index) => {
    const rowNumber = index + 2;
    if (row.length !== headers.length) throw new Error("CSV record " + rowNumber + " has the wrong number of columns.");
    const values = Object.fromEntries(headers.map((key, column) => [key, row[column]]));
    const { id, name } = values;
    const type = values.type.toLowerCase();
    const rowKey = type + ":" + id;
    if (seen.has(rowKey)) throw new Error("CSV record " + rowNumber + " repeats this type and ID.");
    seen.add(rowKey);

    if (type === "field") {
      fields.set(id, { key: id, name });
    } else if (type === "roll") {
      const prior = stocks.get(id);
      stocks.set(id, { id, name, width: Number(values.width ?? prior?.width), height: Number(values.height ?? prior?.height) });
    } else if (type === "template") {
      const prior = templates.get(id);
      const previous = prior?.fields;
      templates.set(id, {
        id, name, note: values.description ?? prior?.note ?? "",
        stock: values.stock ?? prior?.stock ?? "50x25",
        fields: {
          field: values.barcode_field ?? previous?.field ?? "serial",
          bottom: values.bottom_field ?? previous?.bottom ?? "",
          heading: values.heading ?? previous?.heading ?? "",
          subtitle: values.subtitle ?? previous?.subtitle ?? "",
          barcodePrefix: values.barcode_prefix ?? previous?.barcodePrefix ?? "",
          bottomPrefix: values.bottom_prefix ?? previous?.bottomPrefix ?? "",
          alignment: (values.alignment || previous?.alignment || "center") as "left" | "center",
        },
      });
    } else {
      throw new Error("CSV record " + rowNumber + " must use field, roll, or template as its type.");
    }
    rowNumbers.set(rowKey, rowNumber);
  });

  const merged = { fields: [...fields.values()], stocks: [...stocks.values()], templates: [...templates.values()] };
  const parsed = setupSchema.safeParse(combinedSetup(managed, merged));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const [collection, index] = issue.path;
    const group = collection === "fields" ? { type: "field", keys: [...fields.keys()] }
      : collection === "stocks" ? { type: "roll", keys: [...stocks.keys()] }
      : { type: "template", keys: [...templates.keys()] };
    const prefix = collection === "fields" || collection === "stocks" || collection === "templates"
      ? managed[collection].length : 0;
    const row = typeof index === "number" ? rowNumbers.get(group.type + ":" + group.keys[index - prefix]) : undefined;
    throw new Error((row ? "CSV record " + row + ": " : "Catalog: ") + issue.message);
  }
  return { setup: personalSetupSchema.parse(merged), rows: seen.size };
}
