import { test } from "node:test";
import assert from "node:assert/strict";
import katex from "katex";
import { makeSimTex } from "../src/lib/simTex.ts";

/**
 * `makeSimTex` is the `api.tex` a sim gets with `export const usesMath = true`:
 * KaTeX HTML (no MathML layer), cached, and never throwing on a TeX error.
 */

test("inline TeX renders KaTeX HTML without a MathML layer", () => {
  const tex = makeSimTex(katex);
  const out = tex("\\tfrac{1}{\\sqrt2}");
  assert.match(out, /class="katex"/);
  assert.ok(out.includes("katex-html"));
  assert.ok(!out.includes("katex-mathml"));
  assert.ok(!out.includes("katex-display"));
});

test("display mode is honoured and cached apart from inline", () => {
  const tex = makeSimTex(katex);
  const inline = tex("x^2");
  const display = tex("x^2", { display: true });
  assert.ok(display.includes("katex-display"));
  assert.notEqual(inline, display);
});

test("the same source returns the same string from the cache", () => {
  let calls = 0;
  const counting = {
    ...katex,
    renderToString: (s: string, o: object) => (
      calls++,
      katex.renderToString(s, o)
    ),
  } as typeof katex;
  const tex = makeSimTex(counting);
  const a = tex("|j, m\\rangle");
  const b = tex("|j, m\\rangle");
  assert.equal(a, b);
  assert.equal(calls, 1);
});

test("a TeX error shows the bad source in the sim instead of throwing", () => {
  const tex = makeSimTex(katex);
  // An unknown command is drawn in KaTeX's error colour, a parse error as its error span.
  assert.ok(tex("\\thetq").includes("\\thetq"));
  assert.match(tex("\\frac{1"), /katex-error/);
});
