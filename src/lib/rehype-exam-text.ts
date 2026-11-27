/**
 * Exam mode, build half (see lib/examMode.ts). Walks a module's top-level hast,
 * split into sections at each `<h2>`. For a section that holds an `<ExamText>`:
 *
 * - the heading's content moves into `<span class="heading-text">` and a
 *   «Kort | Hele» switch (`span.exam-seg`) is appended after it. Rendering the
 *   switch here rather than from the client script means the heading never
 *   reflows when the script runs. PageToc's deep-link marker reuses the
 *   wrapper and goes between the two.
 * - the module is flagged `examText: true` in the remark-plugin frontmatter, so
 *   the page renders the module switch and marks the article, and
 *   `examSections` lists which sections have an exam text (0 = the opening,
 *   n = the section under the n-th `<h2>`), with `examH2Count`, so the page
 *   can hide exactly those sections' folding text before the script runs
 *   (examFoldCss in lib/examMode.ts).
 *
 * The switch's labels come from CSS (`content: attr(data-l)`), so the heading's
 * text, and with it the slug Astro's rehypeHeadingIds derives after this plugin,
 * the ToC entry and the search index, stay exactly the heading's own words.
 *
 * Only a top-level `<ExamText>` counts: one inside another widget has no section
 * of its own to stand for. A module with none is left untouched.
 */
type HastNode = {
  type: string;
  tagName?: string;
  name?: string | null;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

type VFileLike = {
  data: { astro?: { frontmatter?: Record<string, unknown> } };
};

const isExamText = (n: HastNode) =>
  n.type === "mdxJsxFlowElement" && n.name === "ExamText";

const isH2 = (n: HastNode) => n.type === "element" && n.tagName === "h2";

const el = (
  tagName: string,
  properties: Record<string, unknown>,
  children: HastNode[] = [],
): HastNode => ({ type: "element", tagName, properties, children });

const button = (mode: "kort" | "hele", label: string) =>
  el("button", {
    type: "button",
    dataMode: mode,
    dataL: label,
    ariaLabel: label,
    ariaPressed: mode === "kort" ? "true" : "false",
  });

/** The heading's switch. A section starts on «Kort» whenever it shows at all. */
export const sectionSwitch = (): HastNode =>
  el(
    "span",
    {
      className: ["exam-seg"],
      role: "group",
      ariaLabel: "Visning av seksjonen",
      dataPagefindIgnore: "all",
    },
    [button("kort", "Kort"), button("hele", "Hele")],
  );

function decorate(h2: HastNode): void {
  const children = h2.children ?? [];
  if (
    children.some(
      (c) =>
        c.type === "element" &&
        c.tagName === "span" &&
        (c.properties?.className as string[] | undefined)?.includes("exam-seg"),
    )
  )
    return;
  h2.children = [
    el("span", { className: ["heading-text"] }, children),
    sectionSwitch(),
  ];
}

export function rehypeExamText() {
  return (tree: HastNode, file?: VFileLike) => {
    const sections: number[] = [];
    let index = 0;
    let head: HastNode | null = null;
    let has = false;
    const close = () => {
      if (!has) return;
      sections.push(index);
      if (head) decorate(head);
    };
    for (const node of tree.children ?? []) {
      if (isH2(node)) {
        close();
        index += 1;
        head = node;
        has = false;
      } else if (isExamText(node)) {
        has = true;
      }
    }
    close();
    if (sections.length && file) {
      const fm = ((file.data.astro ??= {}).frontmatter ??= {});
      fm.examText = true;
      fm.examSections = sections;
      fm.examH2Count = index;
    }
  };
}
