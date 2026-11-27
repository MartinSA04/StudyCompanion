import { test } from "node:test";
import assert from "node:assert/strict";
import { rehypeExamText } from "../src/lib/rehype-exam-text.ts";
import { EXAM_KEEP, examFoldCss } from "../src/lib/examMode.ts";

/**
 * Hand-built hast trees, shaped like MDX's: top-level `<h2>` elements and
 * `mdxJsxFlowElement` widgets side by side under the root.
 */
const el = (tagName: string, children: any[] = [], properties: any = {}) => ({
  type: "element",
  tagName,
  properties,
  children,
});
const text = (value: string) => ({ type: "text", value });
const h2 = (t: string) => el("h2", [text(t)]);
const jsx = (name: string, children: any[] = []) => ({
  type: "mdxJsxFlowElement",
  name,
  attributes: [],
  children,
});
const run = (children: any[]) => {
  const tree = { type: "root", children };
  const file = { data: {} as any };
  rehypeExamText()(tree, file);
  return { tree, flag: file.data.astro?.frontmatter?.examText };
};
const classes = (n: any) => n.properties?.className ?? [];

test("a section with an exam text gets the switch in its heading", () => {
  const a = h2("Med");
  const b = h2("Uten");
  const { flag } = run([
    a,
    jsx("ExamText", [el("p", [text("Kort.")])]),
    el("p", [text("Lang.")]),
    b,
    el("p", [text("Lang.")]),
  ]);
  assert.equal(flag, true);
  assert.deepEqual(
    a.children.map((c: any) => classes(c)[0]),
    ["heading-text", "exam-seg"],
  );
  // The heading's own words stay its only text: the switch's labels are CSS.
  assert.deepEqual(a.children[0].children, [text("Med")]);
  const seg = a.children[1];
  assert.deepEqual(
    seg.children.map((btn: any) => [
      btn.properties.dataMode,
      btn.properties.ariaPressed,
    ]),
    [
      ["kort", "true"],
      ["hele", "false"],
    ],
  );
  assert.equal(seg.children.flatMap((btn: any) => btn.children).length, 0);
  // A section without an exam text keeps its heading as it was.
  assert.deepEqual(b.children, [text("Uten")]);
});

test("an exam text in the opening flags the module but touches no heading", () => {
  const a = h2("Første");
  const { flag } = run([jsx("ExamText"), el("p"), a, el("p")]);
  assert.equal(flag, true);
  assert.deepEqual(a.children, [text("Første")]);
});

test("a module without exam texts is left alone", () => {
  const a = h2("Overskrift");
  const { tree, flag } = run([a, el("p", [text("Tekst.")]), jsx("Callout")]);
  assert.equal(flag, undefined);
  assert.deepEqual(a.children, [text("Overskrift")]);
  assert.equal(tree.children.length, 3);
});

test("only a top-level exam text counts", () => {
  const a = h2("Overskrift");
  const { flag } = run([a, jsx("Example", [jsx("ExamText")])]);
  assert.equal(flag, undefined);
  assert.deepEqual(a.children, [text("Overskrift")]);
});

test("running the plugin twice adds one switch", () => {
  const a = h2("Overskrift");
  const tree = { type: "root", children: [a, jsx("ExamText")] };
  rehypeExamText()(tree, { data: {} });
  rehypeExamText()(tree, { data: {} });
  assert.equal(a.children.length, 2);
});

test("the frontmatter lists which sections have an exam text", () => {
  const tree = {
    type: "root",
    children: [
      jsx("ExamText"),
      h2("En"),
      el("p"),
      h2("To"),
      jsx("ExamText"),
      h2("Tre"),
      jsx("ExamText"),
    ],
  };
  const file = { data: {} as any };
  rehypeExamText()(tree, file);
  assert.deepEqual(file.data.astro.frontmatter, {
    examText: true,
    examSections: [0, 2, 3],
    examH2Count: 3,
  });
});

test("the before-script rule hides only the sections with an exam text", () => {
  const css = examFoldCss([0, 2], 3);
  const keep = `:not(${EXAM_KEEP.join(", ")})`;
  const at =
    'html[data-exam="kort"] .prose[data-exam]:not([data-exam-ready]) >';
  assert.equal(
    css,
    `${at} ${keep}:not(h2 ~ *),\n` +
      `${at} h2:nth-of-type(2) ~ ${keep}:not(h2:nth-of-type(3) ~ *) {\n` +
      "  display: none;\n}\n",
  );
  // The last section runs to the end of the article.
  assert.match(examFoldCss([3], 3), /h2:nth-of-type\(3\) ~ :not\([^)]*\) \{/);
  assert.equal(examFoldCss([], 3), "");
});
