import assert from "node:assert/strict";
import test from "node:test";
import { buildJob, layoutOf, makePdf, pageLabels } from "../public/barcode-designer/labels.js";
import { alternativeSymbol, loadSymbologies, symbols } from "../public/barcode-designer/symbols.js";
import { dotsPerMillimetre, planZpl, zplBatchHint, zplFields, zplGraphic } from "../public/barcode-designer/printer.js";

const roll = {
  format: "custom", paperWidth: 76.2, paperHeight: 50.8,
  width: 76.2, height: 50.8, left: 0, right: 0, top: 0,
  gapX: 0, gapY: 0, limit: 1, font: 8, field: "serial", bottom: "",
  heading: "", subtitle: "", alignment: "center", mode: "manual", repeat: 1,
  startSlot: 1, from: "000041", to: "000043", manualBarcode: "000041",
  manualBottom: "", barcodePrefix: "", bottomPrefix: "",
};
const examples: Record<string, [string, string]> = {
  code128: ["000041", "000041"],
  code39: ["ASSET-123", "ASSET-123"],
  ean13: ["590123412345", "5901234123457"],
  ean8: ["9638507", "96385074"],
  upca: ["03600029145", "036000291452"],
  itf14: ["1001234500001", "10012345000017"],
  "gs1-128": ["(01)09506000134352", "(01)09506000134352"],
  qrcode: ["https://example.com/label/000041?key=value", "https://example.com/label/000041?key=value"],
  datamatrix: ["STORE-000041", "STORE-000041"],
  gs1datamatrix: ["(01)09506000134352(17)271231", "(01)09506000134352(17)271231"],
  pdf417: ["LABEL-000041", "LABEL-000041"],
};

test("routed symbologies encode and fit vector PDF roll labels", async () => {
  await loadSymbologies();
  assert.deepEqual(Object.keys(symbols).sort(), Object.keys(examples).sort());
  for (const [symbology, [manualBarcode, want]] of Object.entries(examples)) {
    const settings = { ...roll, symbology, manualBarcode, ...(symbology === "gs1-128" ? { width: 101.6, paperWidth: 101.6 } : {}) };
    const layout = layoutOf(settings);
    const job = buildJob(settings, layout, null);
    const [label] = job.labels;
    assert.equal(label.value, want);
    assert.ok(label.bars.length > 10, symbology);
    assert.ok(label.bars.every(b => b.x >= 1 && b.y >= 1 &&
      b.x + b.width <= layout.width - 1 && b.y + b.height <= layout.height - 1), symbology);
    assert.match(await makePdf(layout, job).text(), /\/PrintScaling \/None/);
  }
});

test("retail digit checks and small-label errors never silently alter input", async () => {
  await loadSymbologies();
  assert.throws(() => alternativeSymbol("ean13", "5901234123458"), /check digit/);
  assert.throws(() => alternativeSymbol("upca", "3600029145"), /11 or 12/);
  assert.throws(() => alternativeSymbol("code39", "lowercase"), /uppercase/);
  const settings = { ...roll, symbology: "ean13", manualBarcode: "5901234123457",
    paperWidth: 26, width: 26 };
  assert.throws(() => buildJob(settings, layoutOf(settings), null), /readable size/);
  assert.throws(() => layoutOf({ ...roll, paperWidth: Number.NaN }), /valid sheet dimensions/);
});

test("existing accession ranges preserve leading zeros and first-page offsets", () => {
  const settings = { ...roll, mode: "range", symbology: "code128", format: "A4",
    width: 63.5, height: 38.1, limit: 21, gapX: 2.54, top: 15.49, left: 7.48,
    right: 6.9, startSlot: 21 };
  const layout = layoutOf(settings);
  const job = buildJob(settings, layout, null);
  assert.equal(job.pageCount, 2);
  assert.deepEqual(job.labels.map(l => l.value), ["000041", "000042", "000043"]);
  assert.equal(pageLabels(layout, job, 0).skip, 20);
  assert.equal(pageLabels(layout, job, 0).labels.length, 1);
  assert.equal(pageLabels(layout, job, 1).labels.length, 2);
});

test("thermal output snaps bar modules to whole printer dots and packs the rows", () => {
  for (const dpi of [203, 300, 600]) {
    const dots = dotsPerMillimetre(dpi)!;
    const settings = { ...roll, printerDotsPerMm: dots };
    const [label] = buildJob(settings, layoutOf(settings), null).labels;
    assert.ok(Math.abs(label.moduleWidth * dots - Math.round(label.moduleWidth * dots)) < 1e-8);
  }
  const rgba = new Uint8ClampedArray(9 * 4).fill(255);
  for (const x of [0, 2, 8]) rgba[x * 4] = 0;
  assert.equal(zplGraphic(rgba, 9, 1), "^GFA,2,2,2,A080");
});

test("large thermal labels split into the printer's maximum graphic field size", () => {
  const width = 1219, height = 1829;
  const rgba = new Uint8ClampedArray(width * height * 4).fill(255);
  const fields = zplFields(rgba, width, height).split("\n");
  assert.ok(fields.length > 1);
  let rows = 0;
  for (const field of fields) {
    const parts = field.match(/^\^FO0,(\d+)\^GFA,(\d+),(\d+),(\d+),([A-F0-9]+)\^FS$/);
    assert.ok(parts);
    const [, y, size, graphicSize, bytesPerRow, hex] = parts;
    assert.equal(Number(y), rows);
    assert.ok(Number(size) <= 99_999);
    assert.equal(size, graphicSize);
    assert.equal(hex.length, Number(size) * 2);
    rows += Number(size) / Number(bytesPerRow);
  }
  assert.equal(rows, height);
});

test("thermal preflight reports the per-file limit and counts copies as one record", () => {
  const settings = { ...roll, paperWidth: 50, paperHeight: 25, width: 50, height: 25,
    mode: "range", from: "000001", to: "000534", repeat: 2 };
  const layout = layoutOf(settings);
  const job = buildJob(settings, layout, null);
  assert.equal(job.labels.length, 1068);
  assert.equal(job.labels[94].value, "000048");
  assert.equal(planZpl(layout, job, 203).maxGroups, 1200);
  const plan = planZpl(layout, job, 300);
  assert.equal(plan.groups, 534);
  assert.equal(plan.maxGroups, 533);
  assert.match(zplBatchHint(plan), /534 of 533.*Actual Size/);
  const largeRoll = { ...layout, paperWidth: 101.6, paperHeight: 152.4 };
  assert.equal(planZpl(largeRoll, job, 203).maxGroups, 96);
  assert.equal(planZpl(largeRoll, job, 300).maxGroups, 42);
  assert.throws(() => planZpl(largeRoll, job, 600), /too large.*Actual Size/);
});
