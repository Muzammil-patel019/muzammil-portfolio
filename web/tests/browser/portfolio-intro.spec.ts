import { expect, test } from "@playwright/test";

for (const width of [390, 1440]) {
  test(`portfolio intro is part of the hero and does not load media at ${width}px`, async ({ page, request }) => {
    await page.setViewportSize({ width, height: 900 });
    const fetched: string[] = [];
    page.on("request", req => {
      if (new URL(req.url()).pathname === "/media/portfolio-intro.mp4") fetched.push(req.url());
    });
    await page.goto("/");
    const intro = page.getByRole("region", { name: "Muzammil Patel" });
    await expect(intro.getByRole("heading", { name: "Muzammil Patel", level: 1 })).toBeInViewport();
    await expect(intro.getByText("Test Automation Engineer", { exact: true })).toBeVisible();
    await expect(intro.getByRole("link", { name: "Read my resume" })).toBeVisible();
    await expect(intro.getByRole("link", { name: "Watch intro · 10s" })).toHaveAttribute("href", "/media/portfolio-intro.mp4");
    await expect(page.locator("details#portfolio-intro, video, #barcode-motion")).toHaveCount(0);
    expect(fetched).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const media = await request.get("/media/portfolio-intro.mp4", { headers: { Range: "bytes=0-31" } });
    expect([200, 206]).toContain(media.status());
    expect(media.headers()["content-type"]).toContain("video/mp4");
  });
}

test("the signature underline remains static when reduced motion is set", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("#portfolio-intro-title path")).toHaveCSS("animation-name", "none");
});
