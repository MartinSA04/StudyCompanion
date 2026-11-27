/**
 * Exam mode (WRITING.md §11, AUTHORING.md §11): a module that carries `<ExamText>`
 * blocks gets a «Kort | Hele» switch under its title. On «Kort» each section
 * that has an exam text shows that text plus the widgets below, and its running
 * text and derivations fold away; a switch on the section's heading shows the
 * full section instead. On «Hele» the page is the normal page.
 *
 * Shared by the client script (ExamSwitch.astro), the head no-flash script
 * (CourseLayout) and the tests.
 */

/**
 * What stays visible in a section on «Kort»: the headings, the exam text, and
 * the widgets a reader revises from. Everything else among the article's
 * direct children folds: paragraphs, lists, display math in the running text,
 * <Derivation>, <Video>, <Sidenote>, block quotes, and a <CodeBlock> unless a
 * stepper drives it (it then has an `id`) or the author marked it `exam`.
 *
 * examFoldCss below builds the rule that hides the same nodes before the
 * script runs.
 */
export const EXAM_KEEP = [
  "h2",
  "h3",
  ".exam-text",
  // <LearningGoals>, <Callout>, <KeyTakeaways>, <ExamFocus>
  "aside.admonition",
  "aside.statement",
  "figure.formula",
  "figure.figure",
  "figure.data-table",
  // A markdown table, wrapped by rehype-table-scroll.
  ".table-scroll",
  // Exam tasks.
  "figure.example",
  "form.quiz",
  ".selfcheck",
  ".hints",
  "figure.simulation",
  "figure.stepper",
  "figure.codeblock[data-code-block]",
  "[data-exam-keep]",
  ".compare",
  "ol.steps",
  "script",
  "style",
  "template",
] as const;

/**
 * The rule that hides, before ExamSwitch.astro's script has run, what will fold
 * in exam mode: the non-kept children of each section that has an exam text,
 * and nothing in a section that has none. Built per module from the
 * `examSections` / `examH2Count` that lib/rehype-exam-text.ts records
 * (0 = the opening before the first `<h2>`, n = the section under the n-th).
 * The article's direct children are the module's MDX, so `h2:nth-of-type(n)`
 * is the n-th section heading. The page puts the rule in a <style> before the
 * article; it lapses once the script marks the article `data-exam-ready` and
 * `hidden` on each folded node takes over, so the layout never changes then.
 */
export function examFoldCss(sections: number[], h2Count: number): string {
  const at =
    'html[data-exam="kort"] .prose[data-exam]:not([data-exam-ready]) >';
  const folds = `:not(${EXAM_KEEP.join(", ")})`;
  const selectors = sections.map((n) => {
    if (n === 0) return `${at} ${folds}:not(h2 ~ *)`;
    const end = n < h2Count ? `:not(h2:nth-of-type(${n + 1}) ~ *)` : "";
    return `${at} h2:nth-of-type(${n}) ~ ${folds}${end}`;
  });
  return selectors.length
    ? `${selectors.join(",\n")} {\n  display: none;\n}\n`
    : "";
}

/** localStorage key for the reader's choice, per course like `sc:theme:<code>`. */
export const examKeyFor = (code: string): string => `sc:exam:${code}`;

/** The stored value that turns exam mode on. Anything else means «Hele». */
export const EXAM_ON = "kort";

/**
 * sessionStorage flag the search palette sets when a result is chosen: the
 * section a search hit lands in opens in full, since the hit may be in its
 * folded text.
 */
export const EXAM_SEARCH_FLAG = "sc:search-arrival";
