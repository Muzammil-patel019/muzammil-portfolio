import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("tools are discoverable and favorites survive reload", async ({ page }) => {
  await page.goto("/tools");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Everyday tools");
  await expect(page.getByRole("link", { name: "Open Barcode Designer" })).toHaveAttribute("href", "https://muzammilpatel.com/barcode-designer");
  await page.getByLabel("Search tools").fill("json");
  await expect(page.locator("#cards article")).toHaveCount(2);
  await page.getByRole("button", { name: "Save JSON Formatter" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Saved" }).click();
  await expect(page.locator("#cards article")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "JSON Formatter" })).toBeVisible();
  await page.getByRole("button", { name: "Save JSON Formatter" }).click();
  await expect(page.getByText("No tools found.")).toBeVisible();
});

test("CSV routes locally, preserves leading zeros, and reports invalid rows", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tools");
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.getByLabel("Choose a file", { exact: true }).setInputFiles({
    name: "labels.csv", mimeType: "text/csv",
    buffer: Buffer.from('\uFEFFaccession,callno\r\n000044,"624, BHA"\r\n000048,"005.1 ""DEV"""\r\n'),
  });
  await expect(page.locator("#tool-title")).toHaveText("CSV Inspector");
  await page.getByRole("button", { name: "Inspect CSV" }).click();
  const capture = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download result" }).click();
  expect(JSON.parse(await readFile((await (await capture).path())!, "utf8"))).toEqual([
    { accession: "000044", callno: "624, BHA" },
    { accession: "000048", callno: '005.1 "DEV"' },
  ]);
  await page.getByLabel("Input", { exact: true }).fill("accession,callno\n000044");
  await page.getByRole("button", { name: "Inspect CSV" }).click();
  await expect(page.locator("#result-status")).toContainText("expected 2");
  await expect(page.getByRole("button", { name: "Download result" })).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  expect(requests.filter((url) => !url.startsWith("blob:"))).toEqual([]);
});

test("JSON validates and preserves values greater than 2^53", async ({ page }) => {
  await page.goto("/tools");
  await page.keyboard.press("/");
  await expect(page.getByLabel("Search tools")).toBeFocused();
  await page.getByRole("button", { name: "Open JSON Formatter" }).click();
  await page.getByLabel("Input", { exact: true }).fill('{"id":9007199254740993,"text":"a\\\"b","nested":[{},[]]}');
  await page.getByRole("button", { name: "Format JSON" }).click();
  await expect(page.locator("#result")).toContainText("9007199254740993");
  await page.getByRole("button", { name: "Minify" }).click();
  await expect(page.locator("#result")).toHaveText('{"id":9007199254740993,"text":"a\\\"b","nested":[{},[]]}');
  await page.getByLabel("Input", { exact: true }).fill('{"id":}');
  await page.getByRole("button", { name: "Format JSON" }).click();
  await expect(page.locator("#result-status")).toContainText("isn’t valid JSON");
});

test("PNG converts to downloadable WebP and text counter counts words and lines", async ({ page }) => {
  await page.goto("/tools");
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 10;
    const g = c.getContext("2d")!;
    g.fillStyle = "purple";
    g.fillRect(0, 0, 10, 10);
    return c.toDataURL("image/png").split(",")[1];
  });
  await page.getByLabel("Choose a file", { exact: true }).setInputFiles({ name: "sample.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") });
  await page.getByRole("button", { name: "Convert image" }).click();
  await expect(page.locator("#result-status")).toContainText("10 × 10 px");
  const capture = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download result" }).click();
  const download = await capture;
  expect(download.suggestedFilename()).toBe("sample-converted.webp");
  const bytes = await readFile((await download.path())!);
  expect(bytes.subarray(8, 12).toString()).toBe("WEBP");
  await page.getByRole("button", { name: "Close tool" }).click();
  await page.getByLabel("Choose a file", { exact: true }).setInputFiles({ name: "sample.txt", mimeType: "text/plain", buffer: Buffer.from("Hello, world!\nTry local tools.") });
  await page.getByRole("button", { name: "Count text" }).click();
  await expect(page.locator("#result")).toContainText("Words: 5");
  await expect(page.locator("#result")).toContainText("Lines: 2");
});

test("drop routes a file and rejects unsupported formats without losing the current tool", async ({ page }) => {
  await page.goto("/tools");
  const drop = page.locator("#drop");
  const json = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(['{"source":"drop"}'], "demo.json", { type: "application/json" }));
    return transfer;
  });
  await drop.dispatchEvent("drop", { dataTransfer: json });
  await expect(page.locator("#tool-title")).toHaveText("JSON Formatter");
  await expect(page.locator("#source")).toHaveValue('{"source":"drop"}');
  const pdf = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(["sample"], "demo.pdf", { type: "application/pdf" }));
    return transfer;
  });
  await drop.dispatchEvent("drop", { dataTransfer: pdf });
  await expect(page.locator("#status")).toContainText("not supported");
  await expect(page.locator("#source")).toHaveValue('{"source":"drop"}');
});
