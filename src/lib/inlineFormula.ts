/**
 * A `course.formulas` entry's TeX, made to sit inside one line of prose.
 *
 * The Formelsamling sets a formula as display math, so its `tex` may use
 * `\dfrac`, `\displaystyle` and `aligned` rows. A bare `<FormulaRef>` puts that
 * same TeX into a sentence, where a `\dfrac` stands a full display fraction tall
 * and an `aligned` block stacks its rows inside one text line. This rewrites
 * the TeX for that inline use only:
 *
 * - `\dfrac` → `\frac`, `\dbinom` → `\binom`, `\displaystyle` dropped, so
 *   fractions are text size like any other inline fraction;
 * - `\allowbreak` dropped: the sheet row may wrap there on a phone, but the
 *   link keeps the formula whole and scrolls it instead;
 * - the rows of an `aligned`, `alignedat` or `gathered` block go on one line.
 *   A row that continues the one before it (it starts with `=`, `+`, `\approx`
 *   and so on) follows it after a space; a row that is a new equation follows
 *   after `,\quad`.
 *
 * A block with another environment inside it, and the rows of a matrix or
 * `cases`, are left as written: there the rows are part of what they mean.
 * TeX without any of these comes back unchanged.
 */
export function inlineFormulaTex(tex: string): string {
  return tex
    .replace(/\\dfrac(?![a-zA-Z])/g, "\\frac")
    .replace(/\\dbinom(?![a-zA-Z])/g, "\\binom")
    .replace(/\\displaystyle(?![a-zA-Z])\s*/g, "")
    .replace(/\s*\\allowbreak(?![a-zA-Z])/g, "")
    .replace(
      /\\begin\{(aligned|alignedat|gathered)\}(\{\d+\})?([\s\S]*?)\\end\{\1\}/g,
      (block, _env: string, _cols: string | undefined, body: string) =>
        body.includes("\\begin") ? block : joinRows(body),
    );
}

// An operator that opens a continuation row (`&= …`, `&+ …`). A letter right
// after the command name rules it out, so `\left` does not read as `\le`.
const CONTINUES =
  /^(?:[=+\-−<>]|\\(?:approx|leq?|geq?|neq?|equiv|sim|simeq|cong|propto|pm|mp|cdot|times|to|rightarrow|Rightarrow|implies|iff|ll|gg)(?![a-zA-Z]))/;

function joinRows(body: string): string {
  const rows = body
    .split(/\\\\(?:\[[^\]]*\])?/)
    .map((row) => row.replace(/(?<!\\)&/g, "").trim())
    .filter(Boolean);
  return rows
    .map((row, i) =>
      i === 0 ? row : CONTINUES.test(row) ? ` ${row}` : `,\\quad ${row}`,
    )
    .join("");
}
