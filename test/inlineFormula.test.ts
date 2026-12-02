import { test } from "node:test";
import assert from "node:assert/strict";
import katex from "katex";
import { inlineFormulaTex } from "../src/lib/inlineFormula.ts";

// A bare <FormulaRef> drops a Formelsamling formula into a sentence. Display
// fractions and aligned rows must not stand two or three lines tall there.
test("display fractions become text-size fractions", () => {
  assert.equal(
    inlineFormulaTex(
      "\\langle n \\rangle = \\dfrac{1}{e^{\\hbar\\omega/k_BT} - 1}",
    ),
    "\\langle n \\rangle = \\frac{1}{e^{\\hbar\\omega/k_BT} - 1}",
  );
  assert.equal(
    inlineFormulaTex("R_H = \\dfrac{E_y}{j_xB_z} = -\\dfrac{1}{ne}"),
    "R_H = \\frac{E_y}{j_xB_z} = -\\frac{1}{ne}",
  );
  assert.equal(
    inlineFormulaTex("\\displaystyle \\binom{n}{k}"),
    "\\binom{n}{k}",
  );
  assert.equal(inlineFormulaTex("\\dbinom{n}{k}"), "\\binom{n}{k}");
});

test("a break point the sheet row may take is dropped", () => {
  assert.equal(
    inlineFormulaTex(
      "S = f\\bigl[1 + e^{-i\\pi(h+k)} \\allowbreak + e^{-i\\pi(h+l)}\\bigr]",
    ),
    "S = f\\bigl[1 + e^{-i\\pi(h+k)} + e^{-i\\pi(h+l)}\\bigr]",
  );
});

test("TeX with nothing to change comes back as written", () => {
  for (const tex of [
    "\\frac{1}{f} = \\frac{1}{s} + \\frac{1}{s'}",
    "S_{hkl} = \\sum_j f_j\\, e^{-2\\pi i (hx_j + ky_j + lz_j)}",
    "L' = \\alpha L, \\qquad L' = L + \\frac{dF(q, t)}{dt}",
  ])
    assert.equal(inlineFormulaTex(tex), tex);
});

test("separate equations in aligned rows go on one line after a comma", () => {
  assert.equal(
    inlineFormulaTex(
      "\\begin{aligned} k &= \\frac{2\\pi}{L}\\,m \\\\ m &= 0, \\pm1, \\pm2, \\dots \\end{aligned}",
    ),
    "k = \\frac{2\\pi}{L}\\,m,\\quad m = 0, \\pm1, \\pm2, \\dots",
  );
});

test("a continuation row follows the row before it with no comma", () => {
  assert.equal(
    inlineFormulaTex(
      "\\begin{aligned} C &= a + b \\\\ &\\approx a \\\\[4pt] &+ c \\end{aligned}",
    ),
    "C = a + b \\approx a + c",
  );
  // \left is not \le.
  assert.equal(
    inlineFormulaTex(
      "\\begin{aligned} x &= 1 \\\\ \\left(y\\right) &= 2 \\end{aligned}",
    ),
    "x = 1,\\quad \\left(y\\right) = 2",
  );
});

test("alignedat drops its column count, gathered joins too", () => {
  assert.equal(
    inlineFormulaTex(
      "\\begin{alignedat}{2} a &= 1 \\\\ b &= 2 \\end{alignedat}",
    ),
    "a = 1,\\quad b = 2",
  );
  assert.equal(
    inlineFormulaTex("\\begin{gathered} a = 1 \\\\ b = 2 \\end{gathered}"),
    "a = 1,\\quad b = 2",
  );
});

test("an escaped ampersand and the TeX around the block survive", () => {
  assert.equal(
    inlineFormulaTex(
      "F = \\begin{aligned} a &= \\text{A \\& B} \\end{aligned}",
    ),
    "F = a = \\text{A \\& B}",
  );
});

test("matrices, cases and nested blocks are left as written", () => {
  const cases =
    "f(x) = \\begin{cases} 1 & x > 0 \\\\ 0 & x \\le 0 \\end{cases}";
  assert.equal(inlineFormulaTex(cases), cases);
  const nested =
    "\\begin{aligned} A &= \\begin{pmatrix} 1 \\\\ 2 \\end{pmatrix} \\end{aligned}";
  assert.equal(inlineFormulaTex(nested), nested);
});

test("the joined formula renders as one row", () => {
  const html = katex.renderToString(
    inlineFormulaTex(
      "\\begin{aligned} k &= \\frac{2\\pi}{L}\\,m \\\\ m &= 0, \\pm1, \\pm2, \\dots \\end{aligned}",
    ),
  );
  assert.ok(!html.includes("<mtable"), "no MathML table rows left");
  assert.ok(!html.includes("col-align"), "no aligned columns left");
});
