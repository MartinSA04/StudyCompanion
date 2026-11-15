import { test, expect } from "@playwright/test";

/**
 * Behaviour of the past-paper task marks on the Eksamen page (ExamList): the
 * legend, the hover label, and the line a tap or click opens inside the row.
 * The demo course marks V2025 with both kinds and V2024 with the guide's mark.
 *
 * Assertions use boundingBox / computed style, never a screenshot: a capture
 * drops the coarse-pointer state mid-test (see touch-targets.spec.ts).
 */

test.describe("pointer with hover", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("legend lists both kinds; lines start closed; a click toggles one", async ({
    page,
  }) => {
    await page.goto("/eksamen");
    await expect(page.locator(".exam-legend-item")).toHaveCount(2);

    const mark = page.locator("button.exam-mark-guide").first();
    const line = page.locator(`#${await mark.getAttribute("aria-controls")}`);
    await expect(line).toBeHidden();
    await expect(mark).toHaveAttribute("aria-expanded", "false");

    await mark.click();
    await expect(line).toBeVisible();
    await expect(mark).toHaveAttribute("aria-expanded", "true");
    await mark.click();
    await expect(line).toBeHidden();
    await expect(mark).toHaveAttribute("aria-expanded", "false");
  });

  test("hovering a mark shows its meaning in a label", async ({ page }) => {
    await page.goto("/eksamen");
    const mark = page.locator("button.exam-mark-lecturer").first();
    const tip = mark.locator(".exam-mark-tip");
    await expect(tip).toHaveCSS("opacity", "0");
    await mark.hover();
    await expect(tip).toHaveCSS("opacity", "1");
    // The label never pushes the page sideways.
    const [scrollW, innerW] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.clientWidth,
    ]);
    expect(scrollW).toBeLessThanOrEqual(innerW);
  });
});

test.describe("touch pointer", () => {
  test.use({
    viewport: { width: 393, height: 852 },
    hasTouch: true,
    isMobile: true,
  });

  test("a tap opens the meaning inside the row, never a floating label", async ({
    page,
  }) => {
    await page.goto("/eksamen");
    const mark = page.locator("button.exam-mark-guide").first();
    const line = page.locator(`#${await mark.getAttribute("aria-controls")}`);

    // 44px touch floor, measured before anything could drop the coarse state.
    const box = (await mark.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44 - 0.5);

    await mark.tap();
    await expect(line).toBeVisible();
    await expect(mark.locator(".exam-mark-tip")).toHaveCSS("opacity", "0");
    await mark.tap();
    await expect(line).toBeHidden();

    const [scrollW, innerW] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.clientWidth,
    ]);
    expect(scrollW).toBeLessThanOrEqual(innerW);
  });
});
