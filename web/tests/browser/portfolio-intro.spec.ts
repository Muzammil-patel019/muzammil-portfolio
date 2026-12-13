import { expect, test } from "@playwright/test";

for (const width of [390, 1440]) {
  test(`portfolio intro loads on demand and plays at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const media = page.waitForResponse((r) => new URL(r.url()).pathname === "/media/portfolio-intro.mp4");
    const fetched: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname === "/media/portfolio-intro.mp4") fetched.push(request.url());
    });
    await page.goto("/");
    await expect(page.locator("#portfolio-intro video")).toHaveCount(0);
    expect(fetched).toEqual([]);
    const summary = page.locator("#portfolio-intro summary");
    await summary.focus();
    await summary.press("Enter");
    const video = page.locator("#portfolio-intro video");
    await expect(video).toBeVisible();
    expect(await video.evaluate((el: HTMLVideoElement) => el.paused && !el.autoplay && el.playsInline)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await video.evaluate((el: HTMLVideoElement) => { void el.play().catch(() => {}); });
    const response = await media;
    expect([200, 206]).toContain(response.status());
    expect(response.headers()["content-type"]).toContain("video/mp4");
    await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(0);
    expect(await video.evaluate((el: HTMLVideoElement) => el.duration)).toBeCloseTo(10, 1);
    await summary.press("Enter");
    await expect(video).toHaveCount(0);
  });
}
