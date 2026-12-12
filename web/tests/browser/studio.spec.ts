import { test, expect } from "@playwright/test";
import { resumeFilename } from "../../lib/resume-filename";
import { readFile } from "node:fs/promises";
test("public pages and studio fit desktop and mobile", async ({ page }) => {
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const path of [
      "/",
      "/projects",
      "/resume",
      "/blog",
      "/links",
      "/login",
      "/admin?demo=1",
    ]) {
      await page.goto(path);
      await expect(page.locator("h1").first()).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `${path} at ${width}px`,
      ).toBe(true);
    }
  }
});
test("anonymous clients cannot access private API operations", async ({
  request,
}) => {
  for (const [method, path] of [
    ["GET", "/api/versions"],
    ["POST", "/api/versions"],
    ["POST", "/api/publish"],
    ["POST", "/api/pdf"],
  ]) {
    expect((await request.fetch(path, { method, data: {} })).status()).toBe(
      401,
    );
  }
});
test("tailored copies preserve the master and export the edited content", async ({
  page,
}) => {
  page.on("dialog", (dialog) => dialog.accept());
  await page.goto("/admin?demo=1");
  await page
    .getByRole("button", { name: "Save privately", exact: true })
    .click();
  await expect(page.getByRole("status").first()).toContainText(
    "Saved in this demo session",
  );
  await page.locator("#version-name").fill("Java application");
  await page.locator("#kind").selectOption("tailored");
  await page.locator("#ct-tools").fill("Java, Selenium");
  await page.locator("#resume-layout").selectOption("compact");
  await page.getByRole("button", { name: "Save as new version" }).click();
  await page
    .getByRole("button", { name: "Master profile master", exact: true })
    .click();
  await expect(page.locator("#ct-tools")).toHaveValue(
    "Python, TestComplete, BDD, Gherkin",
  );
  await expect(page.locator("#resume-layout")).toHaveValue("comfortable");
  await page
    .getByRole("button", { name: "Java application tailored", exact: true })
    .click();
  await expect(page.locator("#ct-tools")).toHaveValue("Java, Selenium");
  await expect(page.locator("#resume-layout")).toHaveValue("compact");
  await page.locator("#jd").fill("Java Selenium Playwright Docker SQL");
  await expect(page.locator("body")).toContainText("Playwright, Docker");
  const json = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export JSON backup" }).click();
  const file = await (await json).path();
  expect(JSON.parse(await readFile(file!, "utf8")).projects[2].tools).toEqual([
    "Java",
    "Selenium",
  ]);
  const pdf = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF", exact: true }).click();
  const generatedPDF = await pdf;
  expect(generatedPDF.suggestedFilename()).toBe(resumeFilename());
  const output = await generatedPDF.path();
  expect((await readFile(output!)).subarray(0, 4).toString()).toBe("%PDF");
  await expect(
    page.getByRole("button", { name: "Publish to portfolio" }),
  ).toBeDisabled();
  await page.goto("/resume");
  await expect(page.locator("main")).toContainText("Python · TestComplete");
});

test("mobile navigation supports Escape, outside clicks, and current-page state", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/projects");
  await expect(page.locator('#main-nav a[href="/projects"]')).toHaveAttribute(
    "aria-current",
    "page",
  );
  const toggle = page.getByRole("button", { name: "Menu", exact: true });
  await toggle.click();
  await page.getByRole("link", { name: "Resume", exact: true }).focus();
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();
  await toggle.click();
  // Click below the open dropdown, where the page is actually exposed.
  await page.mouse.click(375, 820);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await page.goto("/missing-page");
  await expect(
    page.getByRole("heading", { name: "This page wandered off." }),
  ).toBeVisible();
});

test("sticky editor actions save edits and remain reachable while scrolling", async ({
  page,
}) => {
  await page.goto("/admin?demo=1");
  await page.locator("#name").fill("Muzammil Patel");
  const bar = page.getByLabel("Resume actions");
  await bar.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page.getByRole("status").first()).toContainText(
    "Saved in this demo session",
  );
  await expect(
    bar.getByRole("button", { name: "Save changes", exact: true }),
  ).toBeDisabled();
  await page.locator("#education").scrollIntoViewIfNeeded();
  await expect(
    bar.getByRole("button", { name: "Export PDF", exact: true }),
  ).toBeInViewport();
});

test("cream portfolio restores the headline and interactive work showcase", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Good software. Bad day for bugs." }),
  ).toBeVisible();
  await expect(page.locator(".experience-grid article")).toHaveCount(3);
  await expect(
    page.getByRole("button", { name: "Download PDF", exact: true }),
  ).toBeVisible();
  const picker = page.locator(".showcase-picker");
  await expect(picker.locator('[aria-pressed="true"]')).toHaveText("IGT Azurion");
  await page.getByRole("button", { name: "Next project" }).click();
  await expect(picker.locator('[aria-pressed="true"]')).toHaveText("Elevar");
  await picker.getByRole("button", { name: "CT-Incisive" }).click();
  await expect(page.locator(".showcase-detail h2")).toHaveText("CT-Incisive");
  await page.getByRole("link", { name: "Explore this project" }).click();
  await expect(page).toHaveURL(/\/projects#project-ct$/);
  const names = page.locator(".project-info h2");
  await page.getByRole("button", { name: "Desktop", exact: true }).click();
  await expect(names).toHaveText(["IGT Azurion", "CT-Incisive"]);
  await page.getByRole("button", { name: "Web", exact: true }).click();
  await expect(names).toHaveText(["Elevar"]);
  await page.getByRole("button", { name: "All work" }).click();
  await expect(names).toHaveCount(3);
});

test("featured work and resume actions stay distinct in both themes", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/");
  const background = (selector: string) =>
    page.locator(selector).first().evaluate((node) => getComputedStyle(node).backgroundColor);

  for (const theme of ["light", "dark"]) {
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    expect(await background(".hero-actions a.button")).not.toBe(await background(".hero-actions .secondary"));
    expect(await background('.showcase-picker [aria-pressed="true"]')).not.toBe(
      await background('.showcase-picker [aria-pressed="false"]'),
    );
    for (const width of [320, 390, 768, 921, 1440]) {
      await page.setViewportSize({ width, height: 880 });
      const labels = await page.locator(".showcase-process span").evaluateAll((nodes) =>
        nodes.map((node) => node.getBoundingClientRect().toJSON()),
      );
      expect(labels).toHaveLength(3);
      expect(labels[0].right).toBeLessThanOrEqual(labels[1].left + 1);
      expect(labels[1].right).toBeLessThanOrEqual(labels[2].left + 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    if (theme === "light") await page.getByRole("button", { name: "Toggle dark mode" }).click();
  }
});

test("homepage PDF download returns a resume and restores the action", async ({ page }) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Download PDF", exact: true });
  const file = page.waitForEvent("download");
  await button.click();
  const download = await file;
  expect(download.suggestedFilename()).toBe(resumeFilename());
  expect((await readFile((await download.path())!)).subarray(0, 5).toString()).toBe("%PDF-");
  await expect(button).toBeEnabled();
  await expect(page.locator(".download-status")).toContainText("PDF ready");
});
