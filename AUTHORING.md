# Authoring a course

This is the guide for **writing course content** with study-companion — the
primary brief for a content author, including an authoring agent. It tells you
*how to write a good module* and *which widget to reach for*; for the exhaustive
prop reference and architecture see `README.md`.

> **Read [`WRITING.md`](WRITING.md) too, before drafting prose.** It says how a
> module teaches: who the reader is, how to build intuition before the math with
> sims, figures and analogies, what one module covers, the plain-language and
> register rules, how to write a derivation, and what a course-owned simulation
> must show and look like. This file covers mechanics; that one covers the
> writing itself, and it is equally binding.
>
> Start a new course from `course-template/` (`npx degit
> MartinSA04/StudyCompanion/course-template course-mycode`). It encodes
> everything below by example.

---

## 1. Mental model

A course is **data**, not a website. You author a `course.yaml` plus
`sections/*.mdx` under `content/`, and the framework owns **all** design, schema,
page wiring, and widgets. Concretely:

- **Never edit the framework from a course repo.** No components, pages, layouts,
  styles, or toolchain config live in a course. If a widget is missing, add it to
  the framework and bump the pinned tag — don't hand-roll HTML in a section.
- **Everything renders from the schema.** Formulas, symbols, glossary, exams,
  links and metadata live in `course.yaml`; prose lives in `sections/`. Keeping
  data in the schema is what powers the Formelsamling, Symboler, Begreper,
  Eksamen and Flashcards pages for free.
- **Static-first.** Math renders server-side (KaTeX); interactivity is a few small
  islands that degrade without JS.

See also: `README.md` (widget + `course.yaml` reference), `MIGRATIONS.md`
(per-release content migrations when you move the pin).

---

## 2. Workflow

1. **`course.yaml` first.** Identity (`code`, `title`, `term`, `language`),
   `accent` + `accentDark`, `courseUrl`, the `exam` block, and the `formulas` /
   `symbols` / `glossary` you already know. This is the spine everything hangs
   off. Formulas, symbols and glossary answer three different questions — *what
   is the relation*, *what does this letter mean and in what unit*, *what is the
   concept* — so a fact lives in one of them, not all three: a symbol row is one
   line plus a unit, and its `term` / `formula` links point at the explanation. Also set
   **`site`** in `astro.config.mjs` to the guide's public origin — the framework
   needs it for the canonical link, social cards and the sitemap.
2. **Outline the sections** by `order` (and optional `part` for chapters). One
   `NN-slug.mdx` per module. Sketch the brief for each first — see
   `course-template/SECTION-BRIEF.md`.
3. **Draft each module against an archetype** (§4). Write prose, place widgets.
4. **Wire cross-references** — `<Term>`, `<FormulaRef>`, `<ExamRef>`, `<Statement>`
   ids — so prose links to the canonical definition (or the original paper)
   instead of repeating it.
5. **Verify** against the definition-of-done (§8): `pnpm build` (which *fails* on
   a dead cross-reference), then read the module in both themes.

---

## 3. Widget decision guide

Reach for a widget by intent. All are global in MDX — **no imports**.

| Want to … | Use |
|---|---|
| State a formula (with caption / «Ikke på formelarket» tag) | `<Formula>` |
| Show a captioned, numbered diagram/image | `<Figure>` |
| Offer an optional good watch on the passage's own topic (edutainment welcome) | `<Video>` — see below |
| Frame a named law / theorem / definition / principle (anchored) | `<Statement>` |
| Link a word in prose to the glossary | `<Term name="…">` |
| Link prose to a formula's row in the Formelsamling | `<FormulaRef id="…">` |
| Quote a task from a past exam, linked to the paper | `<Example label="Eksamensoppgave">` opened by `<ExamRef id="…" task="…">` — see below; a multiple-choice task carries a `<Quiz>` inside it |
| Give a worked example with a hidden solution | `<Example>` + `<Solution>` + `<Answer>` |
| Lay out a step-by-step procedure / method | `<Steps>` + `<Step>` |
| Offer graduated hints (nudge → method → solution) | `<Hints>` + `<Hint>` |
| Compare 2–3 concepts side by side | `<Compare>` + `<CompareCol>` |
| Lay out a reference / complexity table (math cells, scrolls) | `<Table>` |
| List module objectives / exam priorities | `<LearningGoals>` / `<ExamFocus>` |
| Recap at the end of a module | `<KeyTakeaways>` |
| Give a section its short text for exam mode | `<ExamText>` — see §11 |
| Add a note / tip / warning | `<Callout type="…">` |
| Drop a short aside / cross-ref in the margin | `<Sidenote>` |
| Put a derivation (for rigor) or an application of a result behind a toggle | `<Derivation>` |
| Pose a quick self-test or MCQ | `<SelfCheck>` / `<Quiz>` |
| Show code (syntax-highlighted, copy button) | `` ```lang `` fence, or `<CodeBlock>` for a title/active line |
| **Let the reader watch a mechanism and try it** (the text tells them what to try) | a **course-owned `<Simulation>`** — see §5 |
| **Animate stepping through code** | `<CodeBlock>` driven by a `<Simulation>` — see §5 |

When in doubt, prefer the most specific widget: it carries the consistent design,
a11y, and (for `<Statement>`/`<Term>`/`<FormulaRef>`) the cross-ref anchors.

### `<Video>` — an optional good watch

A video is a reward for the reader, not a teaching device the module depends on:
edutainment that makes the idea they just read stick, or simply a cool or fun
watch that gives a long module a break. It does not have to show anything the
module cannot; restating the module's idea in another voice, or overlapping its
simulation, is fine. `<Video>` embeds it as a click-to-load facade: a text-only
card until the reader clicks, so nothing reaches Google on a plain page view.

```mdx
<Video
  id="https://www.youtube.com/watch?v=1VPfZ_XzisU"
  title="The Bizarre Behavior of Rotating Bodies"
  channel="Veritasium"
  duration="14:48"
  caption="Gjenstander som snur seg om og om igjen i vektløs tilstand, og en forklaring på hvorfor rotasjon om den midterste aksen er ustabil."
  number={1}
/>
```

That is the reference case: it sits right after a simulation of the same
instability in a module that derives the result itself, and it adds real footage
and a second, intuitive explanation.

Paste the share link as `id` — a watch URL, a youtu.be link, with or without a
`?t=` timestamp. The build reads the video id out of it and fails on a link it
cannot parse. Type `title`, `channel` and `duration` from the video page: the
card is built from your text, not from YouTube's thumbnail.

One hard rule, and three that decide which video:

1. **The module must stand alone.** A reader who never clicks must still get the
   full argument from your prose. Never write "see the video for the derivation".
2. **It fits the passage it sits next to.** The video is about the very idea of
   that passage: the module's own example done for real, its central theorem,
   the history of that paragraph. A tangent (an application in another field, a
   related topic the module does not teach, industry history) does not fit,
   however good the video is. Place it right after the prose or simulation it
   belongs to.
3. **It is a good watch from a channel that will last.** Polished edutainment
   with real depth, of the kind Veritasium, PBS Space Time, 3Blue1Brown, Looking
   Glass Universe or Physics Girl make. Not lectures, tutoring or exam-prep
   channels, talking heads at a desk, school-level basics or one-off uploads, and
   never a video that contradicts how the course frames the subject. Unlike
   `<Figure>`, which fails the build on a missing file, a video that is deleted
   or set to private cannot be detected at build time, so prefer channels with a
   long track record and re-check `<Video>` links when you revise a course.
4. **Its card tells the truth.** Check what the video contains from the live
   page (description, chapters) before you write about it. The caption says what
   the reader gets out of it for this module, and nothing you have not confirmed.

Most modules have no video, and one is usually enough. `WRITING.md` §8.1 has the
rules for the caption's words.

### Exam tasks — quoted, cited, solvable here

A module quotes the past-exam tasks it can solve. That is what the reader is
practising for, and a real task is the honest test of whether the module taught
enough. Three rules:

1. **Quote, never paraphrase.** The task text is the paper's, word for word:
   the given values, the units, the sub-question letters. Keep the paper's
   language even when it differs from the guide's. You may drop sub-questions
   that fall outside the module; you never edit inside one. The `task` prop
   names exactly what you quoted (`"3"`, `"3a–b"`).
2. **Cite it with `<ExamRef>`.** Give the paper an `id` in `course.yaml`
   `exams[]` and open the task with the reference. It links straight to the
   paper (`url`, new tab), and the build fails if the id matches nothing or the
   entry has no `url`. The reference *is* the citation: write no sentence about
   where the task comes from.
3. **Wholly module-relevant.** A reader who has worked through this module and
   has the course's prerequisites can solve every sub-question you quote, with
   nothing from later modules. If a task needs a figure from the paper, ship the
   figure (`<Figure>`, vendored in `public/`) or skip the task. If only part of
   a task fits, quote that part and say so in `task`.
4. **A multiple-choice task is a `<Quiz>`.** Never list the alternatives as
   prose, a bullet list or `a) … b) …` lines: the reader must be able to pick
   one and be told, which is what the widget does. Put the `<Quiz>` inside the
   `<Example label="Eksamensoppgave">` after the `<ExamRef>`; a long stem (given
   values, a formula, a figure) stays verbatim in the body above it, and the
   final question goes in `question`. `options` are the paper's alternatives,
   verbatim and in the paper's order (typos included); `answer` is the index of
   the official key; `explanation` carries the reasoning in the guide's words.
   No `<Solution>`/`<Answer>` around a quiz: the widget already checks and
   explains. A "select two alternatives" task is ONE quiz with
   `answer={[i, j]}`: the widget switches to checkbox rows and a «Sjekk svar»
   button, and the paper's list stays whole and in order. Never split it into
   two quizzes.

**Better none than a bad one.** A task that needs something the module does not
teach, that rests on a figure you cannot ship, or that only brushes the topic,
teaches the reader that the guide is not enough. Leave it out; a module with no
exam task is complete, a module with a wrong one is not. Prefer the tasks
whose *every* sub-question the module answers.

Wrap it in `<Example label="Eksamensoppgave">` with the reference as the first
line of the body, then the quoted text, then a `<Solution>` in the guide's own
words (`WRITING.md` §4.7) whose final answer you have checked against the
official solution where one exists. Place it right after the prose that teaches
what it needs, not in a block at the end. `WRITING.md` §3 sets how many.

```mdx
<Example label="Eksamensoppgave" title="Totalrefleksjon i glass">
<ExamRef id="v2025" task="2b" />

En lysstråle går inne i en glassplate med brytningsindeks $n = 1{,}50$ og
treffer grenseflaten mot luft. Finn den minste innfallsvinkelen som gir
totalrefleksjon.

<Solution>
…
<Answer>$\theta_c \approx 42^\circ$</Answer>
</Solution>
</Example>
```

A multiple-choice task keeps the same wrapper and swaps the solution for the
widget:

```mdx
<Example label="Eksamensoppgave" title="Gitterkonstanten fra lydhastigheten">
<ExamRef id="2022-mai" task="26" />

A monatomic linear chain has acoustic lattice vibrations with phase velocity
$v_\mathrm p = 2200$ m/s, and the maximum frequency is
$\omega_0 = 2 \cdot 10^{13}$ rad s$^{-1}$.

<Quiz
  question={"What is the lattice constant $a$?"}
  options={["3.2 Å", "2.1 Å", "4.2 Å", "2.2 Å", "2.3 Å"]}
  answer={3}
  explanation={"$v_\\mathrm p = a\\sqrt{C/M}$ og $\\omega_0 = 2\\sqrt{C/M}$, så $a = 2v_\\mathrm p/\\omega_0 = 2{,}2$ Å."}
/>
</Example>
```

Inline in prose the same tag reads as a plain citation: without `task` it shows
the paper's label, and slotted text overrides the label.

---

## 4. Module archetypes & section anatomy

Three starting shapes — **not rigid rules**. Each ships as a worked example
section in `course-template/content/sections/`. `WRITING.md` §2 is how to fill
them; TFE4146 module 01 «Energibånd og ladningsbærere» (the October 2026 rewrite)
is the reference concept module.

### Concept module — teach one idea

`<LearningGoals>` → a concrete case or problem the module answers → for each
idea: something the reader sees (a `<Simulation>` the text tells them what to
try in, a `<Figure>` it points at, a `<Stepper>`, or a case with numbers) → the
reason in prose → `<Formula>` / `<Statement>`; any derivation in a
`<Derivation>`; a `<Callout>` where a section makes a point to keep →
`<Example>` → `<SelfCheck>`/`<Quiz>` → `<KeyTakeaways>`. Usually
`importance: core`.

### Method / problem module — teach a procedure for a problem type

A problem the reader cannot solve yet → the method run on one instance (a
`<Stepper>` or a traced case) → `<Steps>` naming what they watched → a worked
`<Example>` with `<Solution>`/`<Answer>` → a `<Hints>` ladder → `<SelfCheck>`.
Usually `importance: core`.

### Reference / overview module — summarise and contrast

`<Compare>` tables and tight prose that links out via `<Term>`/`<FormulaRef>`
rather than re-deriving. Usually `importance: useful` or `extra`.

**Headings start at `##`.** The page shell renders the module title as the
`<h1>`, so a module's own sections are `##` and a subsection inside one is
`###`. The in-page table of contents reads exactly those two levels and indents
`###` beneath `##` — open a module at `###` and you skip a heading level *and*
flatten every section into a sub-item with no parent.

**Section frontmatter** is the contract — `order` (the source of truth for
sequence, not the filename), `title`, `summary` (**required**: it is the
module's meta description and its search-result snippet — write one sentence for
a reader deciding whether to open it), `importance`, optional `tag`
(a single kicker label on the overview tile — e.g. "Uke 3"; renders nowhere
else), `num`, `part`, `updated`, plus `draft: true` (hide the module from
**production** builds while you draft it — still visible in `astro dev`) and
`noindex: true` (keep it in-site but out of search + the sitemap). The schema is
**strict**: an unknown or misspelled frontmatter key **fails the build** naming
the key, rather than being silently ignored. Section files must be **flat
`*.mdx`** directly under `content/sections/` — a nested folder or a `.md` stray
now errors at build time instead of vanishing from the guide.

---

## 5. Course-owned simulations & sim-driven code

Interactive simulations live in the **course** repo so the framework carries no
per-course code. Put an ES module in `public/sims/` and mount it:

```mdx
<Simulation src="/sims/thin-lens.js" title="Tynnlinse" height={300} />
```

The module default-exports `init(api)`, called when the figure scrolls into view:

```js
export default function init({ canvas, ctx, controls, getSize, onResize }) {
  function draw() { const { w, h } = getSize(); /* paint in CSS px */ }
  onResize(draw); // framework re-runs after a DPR resize / theme change
  draw();
}
```

`api = { canvas, ctx, controls, getSize, onResize, codeBlock, signal }`, plus
`mathLabels` and `tex` for a sim that typesets math (below). The
context is pre-scaled for `devicePixelRatio`, so you work in CSS pixels; the
framework owns the chrome, sizing, and lazy mount. `signal` is a page-lifecycle
`AbortSignal` that fires when the page is swapped out (view transitions): stop
any `requestAnimationFrame` loop or timer on it — or bind listeners with `{
signal }` — so a navigated-away sim doesn't keep painting a detached canvas.

**Layout by width.** `height` is the stage height on a computer, where the
stage is about 786 px wide; design for that first (`WRITING.md` §8.2). Read the
width from `getSize()` on every redraw and pick the layout from it: side by
side at 600 px and up, stacked below. The stacked layout usually needs a taller
stage, so a `host="dom"` sim sets it itself and draws to its own height:

```js
const PHONE_H = 470;
function render() {
  const { w, h: desktopH } = getSize();
  const h = w >= 600 ? desktopH : PHONE_H;
  // <Simulation> sets the prop as both height and min-height.
  stage.style.height = stage.style.minHeight = h + "px";
  /* draw the side-by-side or the stacked layout into w × h */
}
onResize(render);
```

`onResize` fires on a window resize and a theme change, not when only the
plate's own width changes.

**Math in a sim.** A sim typesets its math with KaTeX, like the text does
(`WRITING.md` §8.2). Opt in with one named export, and `api` gains
`mathLabels`, a layer of KaTeX labels over the drawing, and `tex`:

```js
export const usesMath = true; // KaTeX loads before init, only for such sims

export default function init({ stage, controls, mathLabels, tex /* … */ }) {
  function render() {
    mathLabels.clear(); // at the start of every redraw
    /* draw the shapes in SVG or on the canvas as before, then the math: */
    mathLabels.add(120, 40, "\\lvert \\tfrac32, -\\tfrac12\\rangle", {
      size: 16, color: "var(--muted)", anchor: "start", // start | middle | end
    });
    const w = mathLabels.width("\\sqrt{\\tfrac23}", 16); // px, to size a box
  }
  output.innerHTML = tex("\\tfrac12"); // a control: KaTeX HTML string
}
```

`add(x, y, source, { size, color, anchor, valign, display, halo })` places the label in
the drawing's own CSS pixels, for a canvas or a dom stage alike. `halo: true`
outlines the whole label, roots, arrows and fraction bars included, in the stage's
ground colour, like the `paint-order: stroke` halo on an SVG label, for a label that
crosses a curve, a grid line or a filled shape. The layer sits
over the drawing with `pointer-events: none`, so clicks and drags reach the
shapes below, and it survives a sim that rewrites `stage.innerHTML`. Once
KaTeX's fonts have loaded, the framework drops the cached widths and calls the
`onResize` callback, so boxes sized from `width()` fit the real glyphs. Do not
put KaTeX inside an SVG `<foreignObject>` yourself: Safari places its
positioned spans wrongly there. A TeX error draws the source in red and does
not stop the sim. Plain numbers with units and single words stay plain text.
Write a ket as `\lvert … \rangle`, so a minus sign right after the bar is a
sign, not an operator.

The `src` is checked **at build time**: a root-relative path (`/sims/…`) that
doesn't resolve to a real file under the course's `public/` **fails the build**,
so a typo can't ship a green build with a permanently dead widget. The same
check covers `<Stepper src>`.

**Sim-driven code stepping.** Give a `<CodeBlock>` an `id` and a simulation can
walk its highlighted line(s) in lockstep with what it paints:

```mdx
<CodeBlock id="sum-loop" lang="js" activeLine={2} code={`…`} />
<Simulation src="/sims/code-step.js" title="Steg gjennom løkka" />
```

```js
export default function init({ codeBlock /* … */ }) {
  const code = codeBlock("sum-loop"); // controller for that block (or null)
  code?.setActiveLine(4);             // highlight line 4
  // also: setActiveLines([3,4]), clear()
}
```

### Stepped algorithm traces — `<Stepper>`

For **algorithms you step through**, prefer `<Stepper>` over a hand-rolled
`<Simulation>`: the framework owns the whole player (transport, scrubber, speed,
step caption, code-line sync + a variable strip on the linked code block,
keyboard, a11y) and
the render *stage*. The course module (in `public/steppers/`) supplies only the
**trace** and how to **draw one frame**:

```mdx
<CodeBlock id="maks" lang="python" code={`def maks(a): ...`} />
<Stepper src="/steppers/maks.js" codeId="maks" title="Lineært søk etter største" />
```

```js
// public/steppers/maks.js — default export
export default {
  run(input) { return [frame, frame, …]; },     // required: build the trace
  render(stage, frame, api) { /* paint SVG/HTML into `stage` */ }, // required
  defaultData(size) { return [...]; },  // optional → adds a shuffle button
  sizeRange: { min, max, default },      // optional → adds a size slider
  label(frame) { /* override step text */ },     // optional
};
```

The framework reads only three fields off each frame — `line` (number | number[],
drives the linked `<CodeBlock>`), `desc`/`label` (the step text), and
`vars`/`variables` (a `key = value` strip on the linked code block). Everything
else is **your** payload, passed
straight back to `render`. Draw with SVG/HTML (not canvas) so labels stay crisp;
use `var(--accent)`, `var(--green)`, etc. via inline `style` so frames re-theme.
Keep `run(input)` deterministic for a given input (shuffle re-calls
`defaultData`). For a non-stepped interactive diagram, use
`<Simulation host="dom">` and draw into `api.stage` instead.

---

## 6. Conventions

- **Math.** Inline `$d\sin\theta = m\lambda$`, display `$$ … $$`. In **`course.yaml`**
  LaTeX scalars must be **double-quoted with escaped backslashes**:
  `tex: "\\dfrac{a}{b}"`.

  The build fails on four math traps that would otherwise ship silently: a
  one-line `$$…$$` block (it renders inline — put each `$$` on a line of its
  own); a doubled backslash in the `$…$` math of a quoted MDX prop
  (`question="$\\Theta$"` — string props take single backslashes, and `\\` is a
  KaTeX line break; an expression prop `{"…"}` takes doubled ones); inline
  `$…$` math wrapped onto a line that starts with `+`, `-`, `*` or `1.`
  (Markdown starts a list there and splits the formula — rewrap the source);
  and any TeX KaTeX cannot parse (a typo'd command, an unbalanced brace),
  reported at its file and line, or for a prop or `course.yaml` string at its
  page.

  **Props that render `$…$` with KaTeX.** Every reader-visible string prop below
  goes through the same renderer, so put math in the prop rather than working
  around it in the body:

  | Where | Props |
  |---|---|
  | `course.yaml` | formula `label`, symbol `meaning` + `unit` + `note`, glossary `term` + `definition`, flashcard `front` + `back` |
  | Captions | `<Figure>`, `<Formula>`, `<Table>`, `<Simulation>`, `<Stepper>`, `<Video>` |
  | Tables | `<Table columns>` and every cell in `rows` |
  | Headings/titles | `<Statement name>`, `<Step title>`, `<CompareCol title>`, `<Example title>`, `<Simulation title>`, `<Stepper title>`, `<Callout title>`, `<Derivation title>` |
  | Self-tests | `<Quiz question / options / explanation>`, `<SelfCheck question>` |

  Everything else is escaped, except the simple inline tags
  `<b> <i> <em> <strong> <sub> <sup> <code> <br>` (attribute-less) — use
  `<b>`/`<em>`, not Markdown `**…**`. A literal `<`/`&` (`n<m`, `T&C`) is safe
  plain text; anything fancier belongs in the section body, not a prop string.

  **Wide formulas scroll; they never break.** A `<Formula>` card, a
  Formelsamling row and display math all scroll horizontally when they are
  wider than the column, and a scrollbar on a phone is fine. What is *not*
  fine is a formula broken at an unnatural place — `C_V =` alone on a line, a
  `\qquad`-joined pair split at its comma, a numerator parted from its `=` —
  because it reads as broken. Never reflow a formula to dodge a scrollbar.
  Use `\begin{aligned}` only at seams a textbook would break at: one equation
  per row, or a continuation that starts with `=`, `+`, `−` or `±`. When the
  wide part is the second row, put `&` at the start of both rows so the
  continuation sits flush left instead of at the `=` column.

  A continuation that only needs its own line on a phone gets `\allowbreak`
  instead of `aligned`:

  ```latex
  L = \tfrac12 m_1\dot{\vec r}_1^{\,2} + \tfrac12 m_2\dot{\vec r}_2^{\,2} \allowbreak - V(|\vec r_1 - \vec r_2|)
  ```

  stays on one line wherever it fits and wraps at exactly that seam, with a
  hanging indent, where it does not. Put it right before the operator that
  should start the next line. It works in display math, `<Formula>` and
  Formelsamling rows, only at the top level of the formula (not inside
  `\left(…\right)`, braces or a fraction), and a formula may carry several.
  Safari (every iPhone browser) never takes the break: there the formula
  stays on one line and scrolls like any wide formula. Keep `aligned` for
  rows that are separate equations, or a break wanted on every screen.
- **Explicit numbering.** Figures (`number`), formulas, and statement ids are set
  **by hand**, never auto-derived — so reordering content never silently
  renumbers, and a cross-ref target stays stable. Section display numbers are the
  one exception (auto, gap-free from `order`; override with `num`).
- **Cross-ref anchors.** `<Term name>` → the glossary row `slugify(term)`;
  `<FormulaRef id>` → the `formulas[].id`; `<ExamRef id>` → the `exams[].id`
  (whose entry must have a `url`, since the link opens the paper); `<Statement id>` defaults to
  `slugify(name)`; a `symbols[].id` is the row's `/symboler#id` (explicit, never
  derived from the TeX — `E` and `\mathcal{E}` would collide). A symbol's
  `term` / `formula` must name an existing glossary headword / formula id.
  Norwegian æ/ø/å fold to ae/o/a. The build fails on any dead or duplicate
  anchor (§8).
- **Language.** Defaults and chrome are Norwegian (`language: nb`). Override
  individual strings under `course.yaml` → `ui` for `nn`/`en` courses.
- **Long titles.** A long compound (`Halvlederkomponenter`) has to wrap somewhere
  on a 360 px phone. The browser hyphenates the hero and module headings on its
  own, but it picks a syllable; to choose the seam yourself, put a **soft hyphen**
  (U+00AD) there using YAML's `\xAD` escape in a **double-quoted** scalar:

  ```yaml
  title: "Halvleder\xADkomponenter" # wraps as "Halvleder-" / "komponenter"
  ```

  It is invisible when the line fits and renders as a real hyphen when used. It
  is display-only — the framework strips it from `<title>`, social cards,
  JSON-LD and the web manifest, so the course is still spelled
  `Halvlederkomponenter` everywhere a machine reads it. Works in `title`,
  `subtitle` and section `title`s. Use it sparingly: one seam per compound, at
  the morpheme boundary.
- **Strict schema.** `course.yaml` is validated against a strict schema: an
  unknown or misspelled top-level or nested key **fails the build** naming the
  key. `course.yaml` also requires `schemaVersion` (no default) — set it to the
  framework's `SCHEMA_VERSION` (currently **5**); a mismatch fails the build with
  a migrate/bump-the-pin message (see `MIGRATIONS.md`).

---

## 7. External references — link the authoritative sources

Every course has official external documents. Surface them as first-class fields,
not ad-hoc `links[]` entries:

- **`course.courseUrl`** — always set it to the official university course page
  (the emneside). It renders in the hero + footer. *(Part of the per-course DoD.)*
- **`course.exams[]`** — link **university-hosted** exam and solution PDFs when
  they exist. Only if one does *not* exist, vendor the PDF in `public/` and link
  that path (`/exams/2024.pdf`). Each entry's `date` takes a full `YYYY-MM-DD`
  **or** a month-precision `YYYY-MM`: several institutes name a paper after the
  semester (`…_221200`) and print no date on it, so the exam day is genuinely
  unknown. Write `date: 2022-08` there. The row still sorts into the right
  place, and the Eksamen page prints "august 2022" instead of a day nobody
  verified — do **not** reach for the 1st of the month to make it sort. A paper
  whose month is also unknown simply omits `date`. Give every paper you quote a
  task from an `id` (`2025-des`, `kont-2024`; same ASCII rule as
  `formulas[].id`) so the module can cite it with `<ExamRef>` (§3).
- **`course.exams[].marks`** — `{ lecturer?, guide? }`: tasks in a paper not
  worth the reader's time this year, as free text the way the paper numbers
  them («1 og 3», «1 og deler av 2»). `lecturer` is only for tasks the lecturer
  actually named; tasks you infer from what the lecturer said about the syllabus
  go in `guide`. Never mix the two, since the legend tells the reader which is
  whose. A paper the lecturer did not comment on gets no `lecturer` mark, even
  when the same rule clearly covers it.
- **`course.exam.focus`** — when the lecturer says what the exam covers, put it
  here: `items` in the guide's own words as short labelled lines (`{ label,
  text }`), and the lecturer's message itself in `message`, verbatim, typos
  included, since the dropdown promises the exact words. It shows on the Eksamen
  page only. This is the exam's scope, not logistics: rooms, times and rules stay
  out of the guide. What the lecturer said somewhere else, such as aloud in a
  Q&A session, goes in `groups`: `{ title, items }` lists after the message,
  each under its own sub-heading («Sagt muntlig i spørretimen»). Never fold such
  points into `items`, since the reader takes those to be in the message.
- **`course.examArchive`** — `{ url, label? }` to the official **complete**
  archive. When the `exams[]` you list are a hand-picked selection, set this: the
  Eksamen page then shows a "these are the most relevant; older sets are in the
  archive" note (`ui.examArchiveNote`) and appends an "open the full archive" row.
- **`course.exam.formulaSheetUrl`** — link the **official formula sheet handed out
  at the exam** (distinct from the guide's own Formelsamling). University-hosted
  PDF first; vendor in `public/` only as a fallback.
- **`course.exam.formulaSheet`** — defaults to `true`. Set `false` for a
  **closed-book / no-aids exam**: the Formelsamling page then shows a clear
  "no sheet is provided" notice and drops the on/off-sheet chips and the
  off-sheet tags (they are meaningless when nothing is on a sheet). Use this
  instead of marking every `formulas[]` entry `onSheet: false`.
  Override the notice wording with `ui.noFormulaSheetNote` for `nn`/`en` courses.
- **`formulas[].onSheet`** — defaults to `true`. Set `false` on a formula that is
  not on the official sheet: its Formelsamling row gets the «Ikke på
  formelarket» tag above the formula, and the page offers on/off-sheet filter
  chips. Do the same in a module with `<Formula onSheet={false}>`. Only mark a
  formula after checking it against the official sheet; with no sheet in hand,
  leave every entry at the default.

> **Accuracy is non-negotiable — these pages are a source of truth.** Never seed a
> placeholder or guessed value (an exam date, a duration, a room, a syllabus
> reference) into `course.yaml` or a module. A plausible-but-wrong fact is worse
> than an absent one. Every schema field is optional with a sensible default, so
> **omit what you cannot verify** rather than inventing it — e.g. leave
> `exam.date` unset until the official date is published, and add it later. If a
> value is genuinely needed but unknown, ask; do not fabricate.

---

## 8. Quality bar & section definition-of-done

The polish bar is **library-grade**. A module is done when:

- [ ] **Frontmatter complete** — `order`, `title`, `summary`, `importance`. The
      `summary` is what search results and social shares show; a vague one costs
      real clicks.
- [ ] **Goals + recap** — has `<LearningGoals>` and at least one `<KeyTakeaways>`
      bullet (concept/method modules).
- [ ] **All math renders** — no raw `$…$` leaking; results that are *the point* are
      in display mode.
- [ ] **Cross-refs resolve** — every `<Term>` / `<FormulaRef>` / `<ExamRef>` /
      `<Statement>` target exists and is unique. *Enforced: `pnpm build` fails
      otherwise.*
- [ ] **No fabricated facts** — every concrete value (dates, durations, syllabus
      refs, figures) is verified; anything unknown is **omitted**, never guessed.
- [ ] **A self-check** — a `<SelfCheck>` or `<Quiz>` where the material supports it.
- [ ] **Exam tasks** — the past-exam tasks this module alone can solve are quoted
      verbatim, each opened by `<ExamRef>`, with a solution checked against the
      official one (§3); every multiple-choice task is a `<Quiz>`, never a list.
- [ ] **No formula broken at an unnatural place** — a wide formula may scroll,
      it may not wrap after `=` or at a `\qquad` comma (§6); read every
      `<Formula>` card and display block at phone width.
- [ ] **Both themes read** — light *and* dark, AA contrast, no clipped widgets.
- [ ] **Honest `importance`** — core vs useful vs extra reflects the syllabus.
- [ ] **No ad-hoc HTML/Markdown table** where a widget exists (use `<Compare>`,
      `<Steps>`, `<Statement>`, …).
- [ ] **No unknown frontmatter keys** — the schema is strict, so a typo'd key
      fails the build; keep the frontmatter to the documented fields.
- [ ] **`WRITING.md` §10 passed** — taught, not stated: every idea starts from
      something the reader can see and gets its reason before its formula; the sims
      and figures carry the steps and match what the text says about them;
      derivations give rigor in one place; one topic per module, scope limited to
      what the course teaches, one word per concept, no coined names, §6 register
      read against the finished text in prose *and* in reader-visible props,
      `course.yaml` entries swept too.

Per-course (in addition): **`site`** set in `astro.config.mjs` (canonical / social
cards / sitemap); `courseUrl` set; exam metadata + `formulaSheetUrl` where the exam
is known; screenshot-compared against the source guide.

---

## 9. Reduce duplication

If a content pattern recurs across modules, it should become a **framework
widget or a `course.yaml` field** — not be re-authored per file. Spot the
repetition, then request the feature in the framework (see `ROADMAP.md`); don't
work around it with copy-pasted markup. New widgets earn their place by removing
repetition, not by adding surface area.

---

## 10. Analytics (optional)

To measure traffic, set a [GoatCounter](https://www.goatcounter.com/) count
endpoint in `course.yaml`:

```yaml
analytics:
  goatcounter: "https://yourcode.goatcounter.com/count"
```

The framework then injects GoatCounter's async script on every page. Notes:

- **Production only.** The tag is emitted by `pnpm build`, never by `pnpm dev`,
  so local development sends no traffic.
- **Cookieless.** GoatCounter sets no cookies and collects no personal data, so
  no consent banner is required.
- **Verbatim endpoint.** Use the full count URL including the `/count` path; it
  is taken as-is (no derivation). Omit the whole `analytics` block to disable.

---

## 11. Exam mode — `<ExamText>`

Exam mode is a much shorter version of a module for a reader going over the
whole syllabus before an exam. What to write is WRITING.md §11; this is the
mechanics.

Put an `<ExamText>` directly under each `##` heading, and one in the opening
after `<LearningGoals>`. Write it as a block, with blank lines inside the tags:

```mdx
## Dybde-først-søk

<ExamText>

DFS går videre fra den nyeste grå noden …

</ExamText>
```

A module with any exam text gets a «Kort | Hele» switch under its title.
«Hele», the default, is the normal page, and the exam texts are hidden. On
«Kort», every section with an exam text shows it in place of its running text,
and its heading gets a «Kort | Hele» switch of its own that shows that one
section in full. The reader's choice is saved for the course, so the next module
opens the same way. Exam texts are left out of the search index, which has the
full text.

On «Kort», a section keeps its headings (`##` and `###`), `<LearningGoals>`,
`<Callout>`, `<ExamFocus>`, `<KeyTakeaways>`, `<Statement>`, `<Formula>`,
`<Figure>`, `<Table>` and markdown tables, `<Example>` (exam tasks and worked
examples, with the solution closed), `<Quiz>`, `<SelfCheck>`, `<Hints>`,
`<Steps>`, `<Compare>`, `<Simulation>` and `<Stepper>`. Everything else
folds: paragraphs, lists, display math in the running text, `<Derivation>`,
`<Video>`, `<Sidenote>`, block quotes and code. In browsers that support
`hidden="until-found"` (current Chrome, Edge, Firefox and Safari), find-in-page
still reaches folded text, and a match opens its section. A link into folded
text, or a search hit in a folded section, opens it too. Printing on «Kort»
prints the short version.

- **Code.** A `<CodeBlock>` a stepper drives (one with an `id`) stays with its
  stepper. Give any other block `exam` to keep it, for code the reader must be
  able to write: `<CodeBlock exam title="DFS-Visit" code={…} />`. Fenced code
  always folds.
- **Subsections.** A `###` heading stays, so give its subsection an exam text
  of its own when it has nothing else that stays, or the heading stands empty.
- **A section without an exam text** shows in full in exam mode and has no
  switch. Only a top-level `<ExamText>` counts, not one inside another widget.
