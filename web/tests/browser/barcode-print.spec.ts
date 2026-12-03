import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("guest roll workflow downloads actual-size PDF, SVG, and dot-sized ZPL", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/barcode-designer");
  await expect(page.getByRole("heading", { name: "Print barcode labels" })).toBeVisible();
  await expect(page.getByLabel("Barcode format")).toHaveValue("code128");
  await expect(page.locator("#printCount")).toContainText("10 labels");
  await page.getByText("Paper and template options").click();
  await page.getByLabel("Paper or roll preset").selectOption("60x40");
  await page.getByRole("button", { name: "Enter one barcode" }).click();
  await page.locator('[name="manualBarcode"]').fill("590123412345");
  await page.getByLabel("Barcode format").selectOption("ean13");
  await expect(page.locator("#labelPreview text")).toHaveText("5901234123457".split(""));
  await page.locator('[name="manualBarcode"]').fill("5901234123458");
  await expect(page.locator("#printStatus")).toHaveText("Incorrect EAN-13 check digit.");
  await page.getByLabel("Barcode format").selectOption("qrcode");
  await page.locator('[name="manualBarcode"]').fill("https://example.com/asset/000041");
  await expect(page.locator("#printCount")).toHaveText("1 label · 1 page");
  await page.getByRole("button", { name: "Generate PDF" }).click();
  await expect(page.locator("#pdfDownload")).toBeVisible();
  const pdfPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download PDF" }).click();
  const pdf = await readFile((await (await pdfPromise).path())!, "latin1");
  expect(pdf).toContain("/MediaBox [0 0 170.0787 113.3858]");
  expect(pdf).toContain("/PrintScaling /None");
  await page.getByText("Thermal printers & other exports").click();
  const svgPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download first label SVG" }).click();
  const svg = await readFile((await (await svgPromise).path())!, "utf8");
  expect(svg).toContain('viewBox="0 0 60 40"');
  const zplPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download ZPL" }).click();
  const zpl = await readFile((await (await zplPromise).path())!, "ascii");
  expect(zpl).toContain("^PW480\n^LL320");
  expect(zpl).toContain("^GFA,19200,19200,60,");
  expect(zpl).toContain("^PQ1\n^XZ");
  expect(zpl).not.toContain("example.com");
});

test("existing library bulk queue still prints selected IDs and rejects sheet-mode ZPL", async ({ page }) => {
  await page.goto("/barcode-designer");
  await page.getByRole("button", { name: "Print a list of IDs" }).click();
  await page.locator("#bulkText").fill("000041\n000042");
  await page.getByRole("button", { name: "Review pasted IDs" }).click();
  await page.getByRole("button", { name: /add .* queue/i }).click();
  await expect(page.locator("#printCount")).toContainText("2 labels");
  await expect(page.locator("#labelPreview")).toContainText("000041");
  await page.getByText("Thermal printers & other exports").click();
  await expect(page.getByRole("button", { name: "Download ZPL" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Generate PDF" })).toBeEnabled();
});

test("library roll shows the ZPL batch limit before export and keeps PDF available", async ({ page }) => {
  await page.route("**/api/barcode-catalog", route => route.fulfill({ json: {
    catalog: { fields: [], stocks: [], templates: [], bulk: { enabled: true, types: [{
      name: "Accession Number", template: "", stock: "50x25", prefix: "Accn No",
      format: "digits", length: 6, upload: true, paste: true, range: true, enabled: true,
    }] } },
  } }));
  await page.goto("/barcode-designer");
  await page.getByRole("button", { name: "Print a list of IDs" }).click();
  await page.locator("#bulkText").fill(Array.from({ length: 534 }, (_, i) =>
    String(i + 1).padStart(6, "0")).join("\n"));
  await page.getByRole("button", { name: "Review pasted IDs" }).click();
  await page.getByRole("button", { name: /add .* queue/i }).click();
  await expect(page.locator("#printCount")).toContainText("534 labels");
  await page.getByText("Thermal printers & other exports").click();
  await expect(page.locator("#zplHint")).toContainText(/534 of 1.?200/);
  await expect(page.getByRole("button", { name: "Download ZPL" })).toBeEnabled();
  await page.getByLabel("Printer resolution").selectOption("300");
  await expect(page.locator("#zplHint")).toContainText("534 of 533");
  await expect(page.locator("#zplHint")).toContainText("PDF at Actual Size (100%)");
  await expect(page.getByRole("button", { name: "Download ZPL" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Generate PDF" })).toBeEnabled();
});
