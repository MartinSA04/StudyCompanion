import { test, expect, type Page } from "@playwright/test";

/**
 * Navigation and chrome behaviour a desktop reader meets on every visit:
 * arrow keys belong to the browser (and to focused scrollers), Back lands where
 * the reader left without a visible scroll sweep, the theme toggle can hand
 * the choice back to the OS, and the search palette closes on a click outside.
 */

const THEME_KEY = "sc:theme:DEMO101";

/** Resolves true if a ClientRouter swap happens within `ms`. */
const swapWithin = (page: Page, ms: number) =>
  page.evaluate(
    (ms) =>
      new Promise<boolean>((resolve) => {
        document.addEventListener("astro:after-swap", () => resolve(true), {
          once: true,
        });
        setTimeout(() => resolve(false), ms);
      }),
    ms,
  );

test.describe("arrow keys", () => {
  test("→ on a focused formula does not leave the module", async ({ page }) => {
    await page.goto("/oversikt");
    await expect(page.locator("a[data-page-next]").first()).toBeAttached();
    await page.locator(".katex-display").first().focus();
    const swapped = swapWithin(page, 1500);
    await page.keyboard.press("ArrowRight");
    expect(await swapped).toBe(false);
    await expect(page).toHaveURL(/\/oversikt$/);
  });
});

test.describe("Back", () => {
  test("restores the scroll position without sweeping down the page", async ({
    page,
  }) => {
    await page.goto("/oversikt");
    const next = page.locator("a[data-page-next]").first();
    await next.scrollIntoViewIfNeeded();
    const left = await page.evaluate(() => Math.round(scrollY));
    expect(left).toBeGreaterThan(1000);

    await next.click();
    await page.waitForURL((url) => !url.pathname.endsWith("/oversikt"));
    await page.waitForFunction(() => scrollY === 0);

    const seen = await page.evaluate(async (target) => {
      const ys: number[] = [];
      const onScroll = () => ys.push(Math.round(scrollY));
      addEventListener("scroll", onScroll, { passive: true });
      history.back();
      const t0 = performance.now();
      await new Promise<void>((resolve) => {
        const tick = () =>
          Math.abs(scrollY - target) < 2 || performance.now() - t0 > 5000
            ? resolve()
            : requestAnimationFrame(tick);
        tick();
      });
      removeEventListener("scroll", onScroll);
      return ys;
    }, left);

    await expect(page).toHaveURL(/\/oversikt$/);
    expect(Math.abs((await page.evaluate(() => scrollY)) - left)).toBeLessThan(
      2,
    );
    // An instant restore jumps from the top to the saved position; a smooth
    // one passes through the positions in between.
    expect(seen.filter((y) => y > 50 && y < left - 50)).toEqual([]);
  });

  test("a reload keeps the position without sweeping down the page", async ({
    page,
  }) => {
    await page.goto("/oversikt");
    await page.locator("a[data-page-next]").first().scrollIntoViewIfNeeded();
    const left = await page.evaluate(() => Math.round(scrollY));
    expect(left).toBeGreaterThan(1000);
    // Let the router record the position in history.state (it saves on scroll).
    await page.waitForTimeout(400);

    // Record every scroll position from the very first script on the new page.
    await page.addInitScript(() => {
      const w = window as unknown as { __ys: number[] };
      w.__ys = [];
      addEventListener("scroll", () => w.__ys.push(Math.round(scrollY)), {
        passive: true,
      });
    });
    await page.reload();
    await page.waitForFunction(
      (target) => Math.abs(scrollY - target) < 2,
      left,
      { timeout: 5000 },
    );
    await page.waitForTimeout(300);
    const seen = await page.evaluate(
      () => (window as unknown as { __ys: number[] }).__ys,
    );
    expect(seen.filter((y) => y > 50 && y < left - 50)).toEqual([]);
  });
});

test.describe("in-page links", () => {
  // The TOC rail shows from --layout-max (1440px) up.
  test.use({ viewport: { width: 1600, height: 900 } });

  test("a table-of-contents link still scrolls smoothly", async ({ page }) => {
    await page.goto("/oversikt");
    const link = page.locator(".toc-rail a[href^='#']").last();
    await expect(link).toBeVisible();
    const id = decodeURIComponent((await link.getAttribute("href"))!.slice(1));

    await page.evaluate(() => {
      const w = window as unknown as { __ys: number[] };
      w.__ys = [];
      addEventListener("scroll", () => w.__ys.push(Math.round(scrollY)), {
        passive: true,
      });
    });
    await link.click();
    await expect(page).toHaveURL(new RegExp(`#${encodeURIComponent(id)}$`));
    // Settled: no scroll movement for 300 ms.
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          let last = scrollY;
          let still = performance.now();
          const tick = () => {
            if (scrollY !== last) {
              last = scrollY;
              still = performance.now();
            }
            if (performance.now() - still > 300) resolve();
            else requestAnimationFrame(tick);
          };
          tick();
        }),
    );
    const ys = await page.evaluate(
      () => (window as unknown as { __ys: number[] }).__ys,
    );
    const end = ys[ys.length - 1];
    expect(end).toBeGreaterThan(1000);
    // Smooth: the page passes through positions between the top and the target
    // (headless WebKit reports only a couple of them; an instant jump, none).
    expect(ys.filter((y) => y > 50 && y < end - 50).length).toBeGreaterThan(0);
  });
});

test.describe("theme toggle", () => {
  const toggle = (page: Page) =>
    page.locator(".theme-toggle").filter({ visible: true }).first();
  // Light is the absence of data-theme="dark" (the bootstrap removes the
  // attribute; the toggle writes "light").
  const shownTheme = (page: Page) =>
    page.evaluate(() =>
      document.documentElement.getAttribute("data-theme") === "dark"
        ? "dark"
        : "light",
    );
  const stored = (page: Page) =>
    page.evaluate((k) => localStorage.getItem(k), THEME_KEY);

  test("toggling back to the system theme follows the system again", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/oversikt");
    expect(await shownTheme(page)).toBe("light");

    await toggle(page).click();
    await expect.poll(() => shownTheme(page)).toBe("dark");
    await toggle(page).click();
    await expect.poll(() => shownTheme(page)).toBe("light");
    expect(await stored(page)).toBeNull();

    await page.emulateMedia({ colorScheme: "dark" });
    await expect.poll(() => shownTheme(page)).toBe("dark");
  });

  test("a choice away from the system stays pinned", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/oversikt");

    await toggle(page).click();
    await expect.poll(() => shownTheme(page)).toBe("dark");
    expect(await stored(page)).toBe("dark");

    // The OS later switching to dark and back must not unpin it.
    await page.emulateMedia({ colorScheme: "dark" });
    await page.emulateMedia({ colorScheme: "light" });
    await expect.poll(() => shownTheme(page)).toBe("dark");
    expect(await stored(page)).toBe("dark");
  });
});

test.describe("search palette", () => {
  const openPalette = async (page: Page) => {
    await page.goto("/oversikt");
    await page.locator(".search-trigger").click();
    const dialog = page.locator(".search-dialog");
    await expect(dialog).toHaveAttribute("open", "");
    const box = (await dialog.boundingBox())!;
    const vp = page.viewportSize()!;
    // A point on the backdrop: below the palette, near the left edge.
    const outside = { x: 8, y: vp.height - 8 };
    expect(outside.y).toBeGreaterThan(box.y + box.height);
    return { dialog, outside };
  };

  test("a click outside closes it", async ({ page }) => {
    const { dialog, outside } = await openPalette(page);
    await page.locator(".search-input").click();
    await expect(dialog).toHaveAttribute("open", "");
    await page.mouse.click(outside.x, outside.y);
    await expect(dialog).not.toHaveAttribute("open");
  });

  test("a drag that starts in the search field does not close it", async ({
    page,
  }) => {
    const { dialog, outside } = await openPalette(page);
    await page.locator(".search-input").fill("bølge");
    const input = (await page.locator(".search-input").boundingBox())!;
    await page.mouse.move(input.x + 20, input.y + input.height / 2);
    await page.mouse.down();
    await page.mouse.move(outside.x, outside.y, { steps: 5 });
    await page.mouse.up();
    await expect(dialog).toHaveAttribute("open", "");
  });
});
