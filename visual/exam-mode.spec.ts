import { test, expect, type Page } from "@playwright/test";

/**
 * Exam mode (lib/examMode.ts). Demo module 01 («Oversikt») has an <ExamText> in
 * its opening and under «Matte i teksten», «Formler» and «Utledning»;
 * «Notater» has none. Module 04 («Mer») has none at all.
 *
 * Runs in Chromium and WebKit: the folding uses hidden="until-found" where the
 * browser has it and plain `hidden` where it doesn't, and both must hide.
 */

const KEY = "sc:exam:DEMO101";

/** The visible state of one section, by its heading id. */
const section = (page: Page, id: string) =>
  page.evaluate((id) => {
    const h = document.getElementById(id)!;
    const nodes: Element[] = [];
    for (
      let n = h.nextElementSibling;
      n && n.tagName !== "H2";
      n = n.nextElementSibling
    )
      nodes.push(n);
    const shown = (n: Element) => n.getBoundingClientRect().height > 0;
    const seg = h.querySelector<HTMLElement>(".exam-seg");
    return {
      examText: nodes.filter((n) => n.matches(".exam-text")).some(shown),
      prose: nodes.filter((n) => n.matches("p")).some(shown),
      derivation: nodes.filter((n) => n.matches(".derivation")).some(shown),
      formulas: nodes.filter((n) => n.matches("figure.formula")).every(shown),
      callouts: nodes.filter((n) => n.matches("aside.admonition")).every(shown),
      switchShown: !!seg && seg.getBoundingClientRect().width > 0,
      pressed:
        seg
          ?.querySelector('[aria-pressed="true"]')
          ?.getAttribute("data-mode") ?? null,
    };
  }, id);

const moduleMode = (page: Page) =>
  page.locator('.exam-switch [aria-pressed="true"]').getAttribute("data-mode");

test.describe("exam mode", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("only a module with exam texts has the switch, and it starts on «Hele»", async ({
    page,
  }) => {
    await page.goto("/mer");
    await expect(page.locator(".exam-switch")).toHaveCount(0);
    await expect(page.locator("article[data-exam]")).toHaveCount(0);

    await page.goto("/oversikt");
    await expect(page.locator(".mod-meta-row .exam-switch")).toBeVisible();
    expect(await moduleMode(page)).toBe("hele");
    const s = await section(page, "matte-i-teksten");
    expect(s).toMatchObject({
      examText: false,
      prose: true,
      switchShown: false,
    });
    // The heading's text and the ToC entry are the heading's own words.
    await expect(page.locator("#matte-i-teksten .heading-text")).toHaveText(
      "Matte i teksten",
    );
    await expect(
      page.locator('.page-toc a[href="#matte-i-teksten"]').first(),
    ).toHaveText("Matte i teksten");
  });

  test("«Kort» folds each section with an exam text and keeps the widgets", async ({
    page,
  }) => {
    await page.goto("/oversikt");
    await page.locator('.exam-switch [data-mode="kort"]').click();
    await expect(page.locator("html")).toHaveAttribute("data-exam", "kort");
    expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBe(
      "kort",
    );

    expect(await section(page, "matte-i-teksten")).toMatchObject({
      examText: true,
      prose: false,
      switchShown: true,
      pressed: "kort",
    });
    expect(await section(page, "formler")).toMatchObject({
      examText: true,
      prose: false,
      formulas: true,
    });
    expect(await section(page, "utledning")).toMatchObject({
      examText: true,
      derivation: false,
    });
    // No exam text: the section shows in full, with no switch of its own.
    expect(await section(page, "notater")).toMatchObject({
      examText: false,
      callouts: true,
      switchShown: false,
    });
    // The opening: its exam text shows, the learning goals stay, the intro folds.
    const opening = await page.evaluate(() => {
      const art = document.querySelector("article.prose")!;
      const before: Element[] = [];
      for (const c of art.children) {
        if (c.tagName === "H2") break;
        before.push(c);
      }
      const shown = (n: Element) => n.getBoundingClientRect().height > 0;
      return {
        examText: before.filter((n) => n.matches(".exam-text")).some(shown),
        goals: before.filter((n) => n.matches("aside.admonition")).every(shown),
        prose: before.filter((n) => n.matches("p")).some(shown),
      };
    });
    expect(opening).toEqual({ examText: true, goals: true, prose: false });

    // «Hele» puts the normal page back.
    await page.locator('.exam-switch [data-mode="hele"]').click();
    await expect(page.locator("html")).not.toHaveAttribute("data-exam", /.*/);
    expect(await section(page, "matte-i-teksten")).toMatchObject({
      examText: false,
      prose: true,
      switchShown: false,
    });
  });

  test("a heading's switch shows one section in full, and is not saved", async ({
    page,
  }) => {
    await page.addInitScript((k) => localStorage.setItem(k, "kort"), KEY);
    await page.goto("/oversikt");
    expect(await moduleMode(page)).toBe("kort");

    // Measured in the viewport, so bring the heading on screen first: the
    // click below must not need to scroll.
    await page.locator("#utledning .exam-seg").scrollIntoViewIfNeeded();
    const before = await page.locator("#utledning").boundingBox();
    await page.locator('#utledning .exam-seg [data-mode="hele"]').click();
    expect(await section(page, "utledning")).toMatchObject({
      examText: false,
      derivation: true,
      pressed: "hele",
    });
    // The heading stays put while the text below it changes.
    expect((await page.locator("#utledning").boundingBox())!.y).toBeCloseTo(
      before!.y,
      0,
    );
    // The other sections stay on «Kort».
    expect(await section(page, "formler")).toMatchObject({
      examText: true,
      prose: false,
    });

    await page.reload();
    expect(await section(page, "utledning")).toMatchObject({
      examText: true,
      derivation: false,
      pressed: "kort",
    });
  });

  test("the choice carries to the next module and back", async ({ page }) => {
    await page.goto("/oversikt");
    await page.locator('.exam-switch [data-mode="kort"]').click();
    await page.locator("a[data-page-next]").click();
    await expect(page).toHaveURL(/\/eksempler/);
    await page.goBack();
    await expect(page).toHaveURL(/\/oversikt/);
    expect(await moduleMode(page)).toBe("kort");
    expect(await section(page, "formler")).toMatchObject({
      examText: true,
      prose: false,
    });
  });

  test("a link into folded text opens its section; one to a heading does not", async ({
    page,
  }) => {
    await page.addInitScript((k) => localStorage.setItem(k, "kort"), KEY);
    await page.goto("/oversikt");
    // A deep link to something inside folded text.
    await page.evaluate(() => {
      const p = document.querySelector("#formler ~ p")!;
      p.id = "folded-target";
      location.hash = "folded-target";
    });
    await expect(page.locator("#folded-target")).toBeVisible();
    expect(await section(page, "formler")).toMatchObject({
      examText: false,
      prose: true,
    });

    // A plain link to a heading leaves its section on «Kort».
    await page.goto("/oversikt#matte-i-teksten");
    expect(await section(page, "matte-i-teksten")).toMatchObject({
      examText: true,
      prose: false,
    });
  });

  test("the switch sits under the heading text, and the marker still hugs it", async ({
    page,
  }) => {
    await page.addInitScript((k) => localStorage.setItem(k, "kort"), KEY);
    await page.goto("/oversikt");
    const r = await page.evaluate(() => {
      const h = document.getElementById("formler")!;
      const text = h.querySelector(".heading-text")!.getBoundingClientRect();
      const mark = h.querySelector(".heading-anchor")!.getBoundingClientRect();
      const seg = h.querySelector(".exam-seg")!.getBoundingClientRect();
      return {
        children: [...h.children].map((c) => c.className),
        gap: mark.left - text.right,
        segBelow: seg.top >= text.bottom - 1,
        segAtStart: Math.abs(seg.left - text.left) < 1,
      };
    });
    expect(r.children).toEqual(["heading-text", "heading-anchor", "exam-seg"]);
    expect(r.gap).toBeLessThan(24);
    expect(r.segBelow).toBe(true);
    expect(r.segAtStart).toBe(true);
  });

  test("an exam text keeps the reading measure of the prose it shortens", async ({
    page,
  }) => {
    await page.addInitScript((k) => localStorage.setItem(k, "kort"), KEY);
    await page.goto("/oversikt");
    const r = await page.evaluate(() => {
      const art = document.querySelector("article.prose")!;
      const et = art.querySelector(":scope > .exam-text:not([hidden])")!;
      const measure = getComputedStyle(
        art.querySelector(":scope > h2")!,
      ).maxWidth;
      return {
        width: et.getBoundingClientRect().width,
        measure: parseFloat(measure),
        frame: art.getBoundingClientRect().width,
      };
    });
    // The 1280px viewport gives the full 820px frame, wider than the measure.
    expect(r.frame).toBeGreaterThan(r.measure);
    expect(r.width).toBeCloseTo(r.measure, 0);
  });
});

test.describe("exam mode, edge cases", () => {
  test.use({ viewport: { width: 1280, height: 900 } });
  test.beforeEach(async ({ page }) => {
    await page.addInitScript((k) => localStorage.setItem(k, "kort"), KEY);
  });

  test("before the script runs, only sections with an exam text fold", async ({
    page,
  }) => {
    // No bundled scripts at all: what shows is the head script plus CSS.
    await page.route(/\/_astro\/.*\.js$/, (r) => r.abort());
    await page.goto("/oversikt");
    expect(await section(page, "formler")).toMatchObject({
      examText: true,
      prose: false,
    });
    // «Notater» has no exam text: its paragraph shows from the start.
    expect(await section(page, "notater")).toMatchObject({
      examText: false,
      prose: true,
    });
  });

  const search = async (page: Page, word: string) => {
    await page.locator(".search-trigger").click();
    await page.locator(".search-input").fill(word);
    const hit = page.locator('.search-result[href*="/oversikt"]').first();
    await expect(hit).toBeVisible();
    await hit.click();
  };

  test("a search hit in folded text opens its section, from this page too", async ({
    page,
  }) => {
    // From another module: the hit loads /oversikt.html#….
    await page.goto("/mer");
    await search(page, "venstrestilt");
    await expect(page).toHaveURL(/oversikt.*#matte-i-teksten/);
    await expect
      .poll(() => section(page, "matte-i-teksten"))
      .toMatchObject({ prose: true, pressed: "hele" });
    // From the same page: the router only moves within it.
    await page.locator('#matte-i-teksten .exam-seg [data-mode="kort"]').click();
    await search(page, "venstrestilt");
    await expect
      .poll(() => section(page, "matte-i-teksten"))
      .toMatchObject({ prose: true, pressed: "hele" });
  });

  test("a search hit in the opening opens the opening", async ({ page }) => {
    await page.goto("/mer");
    await search(page, "demokurs");
    await expect(page).toHaveURL(/oversikt/);
    await expect
      .poll(() =>
        page.evaluate(() => {
          const first = document.querySelector("article.prose > p")!;
          return first.getBoundingClientRect().height > 0;
        }),
      )
      .toBe(true);
  });

  test("without until-found, folding uses hidden and an in-page link still opens", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      delete (HTMLElement.prototype as any).onbeforematch;
    });
    await page.goto("/oversikt");
    expect(
      await page.evaluate(() => [
        ...new Set(
          [...document.querySelectorAll("article [hidden]")].map((n) =>
            n.getAttribute("hidden"),
          ),
        ),
      ]),
    ).toEqual([""]);
    await page.evaluate(() => {
      const p = document.querySelector("#formler ~ p")!;
      p.id = "folded-target";
      const a = document.createElement("a");
      a.href = "#folded-target";
      a.id = "jump";
      a.textContent = "hopp";
      document.querySelector(".mod-head")!.append(a);
    });
    await page.locator("#jump").click();
    await expect(page.locator("#folded-target")).toBeVisible();
  });

  test("a heading is named by its own words and names its switch", async ({
    page,
  }) => {
    await page.goto("/oversikt");
    await expect(
      page.getByRole("heading", { level: 2, name: "Formler", exact: true }),
    ).toHaveCount(1);
    const group = page.getByRole("group", { name: "Formler", exact: true });
    await expect(group.getByRole("button", { name: "Kort" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});

test.describe("exam mode on a phone", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });

  test("the switch sits under the heading and nothing scrolls sideways", async ({
    page,
  }) => {
    await page.addInitScript((k) => localStorage.setItem(k, "kort"), KEY);
    await page.goto("/oversikt");
    const r = await page.evaluate(() => {
      const h = document.getElementById("matte-i-teksten")!;
      const text = h.querySelector(".heading-text")!.getBoundingClientRect();
      const seg = h.querySelector(".exam-seg")!.getBoundingClientRect();
      return {
        below: seg.top >= text.bottom - 1,
        sideways:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      };
    });
    expect(r).toEqual({ below: true, sideways: 0 });
  });
});
