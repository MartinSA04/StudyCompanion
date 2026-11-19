import { z } from "zod";

/**
 * Bump this on any BREAKING schema change and document the migration in
 * MIGRATIONS.md. loadCourse (src/lib/loadCourse.ts) compares a course's
 * `schemaVersion` against this number and fails the build on a mismatch, so a
 * version skew surfaces as a clear error instead of a mysterious break.
 *
 * SemVer mapping (see CLAUDE.md): breaking schema change => MAJOR release.
 */
export const SCHEMA_VERSION = 5;

/** A single exam paper / past-exam reference (rendered by <ExamList>). */
/**
 * When an exam was held. Accepts a full `YYYY-MM-DD`, or a month-precision
 * `YYYY-MM` for a paper whose day is not published anywhere — several NTNU sets
 * are named after the semester (…_221200), not the exam day, and carry no date
 * on the paper itself. Both forms sort; only the full form renders a day, so an
 * unknown day is shown as a month instead of being guessed into existence
 * (AUTHORING.md §7).
 */
const examDateSchema = z.union([
  z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .transform((m) => ({
      value: new Date(`${m}-01T00:00:00Z`),
      precision: "month" as const,
    })),
  z.coerce.date().transform((d) => ({ value: d, precision: "day" as const })),
]);

/**
 * Tasks in a past paper marked as not worth the reader's time this year. Each
 * value is the task list as free text, written the way the paper numbers its
 * tasks ("1 og 3", "1 og deler av 2", "2 i, iv og v"), since a lecturer may say
 * "parts of 2". The Eksamen page shows each kind with its own icon under the
 * paper's name, explained once by a legend above the list (ui.examMark*).
 */
const examMarksSchema = z.strictObject({
  /** Tasks the lecturer has said are not relevant this year. */
  lecturer: z.string().optional(),
  /** Tasks the guide judges less relevant, from what the lecturer has said. */
  guide: z.string().optional(),
});

/** The lines of an `exam.focus` list: a string or `{ label, text }` (a bold
 *  run-in label), both with `$inline$` math. Shared by `items` and `groups`. */
const examFocusItemsSchema = z
  .array(
    z.union([
      z.string(),
      z.strictObject({ label: z.string(), text: z.string() }),
    ]),
  )
  .min(1);

const examPaperSchema = z.strictObject({
  label: z.string(),
  /**
   * Lookup key an `<ExamRef id>` resolves against `course.exams` to link a
   * quoted task straight to this paper's `url` (opened in a new tab) — not a
   * same-page anchor; `<ExamList>` renders no id on the row. Must be unique.
   * Same shape rule as `formulas[].id`.
   */
  id: z
    .string()
    .regex(
      /^[A-Za-z0-9_-]+$/,
      'An exam id is a lookup key an <ExamRef id> resolves against course.exams (same shape rule as formulas[].id), so it must be ASCII letters, digits, "-" or "_" (e.g. "2025-des" or "kont-2024") — no spaces, punctuation or non-ASCII.',
    )
    .optional(),
  /** May be an absolute URL or a path into the course's public/ folder. */
  url: z.string().optional(),
  solutionUrl: z.string().optional(),
  date: examDateSchema.optional(),
  /** Tasks in this paper marked as not relevant this year. Optional: a paper
   *  without marks renders exactly as before, and the legend appears only
   *  when some paper has marks. */
  marks: examMarksSchema.optional(),
});

/** A reference-sheet formula entry (rendered by <FormulaSheet>). */
const formulaEntrySchema = z.strictObject({
  tex: z.string(),
  label: z.string().optional(),
  /** Free-text grouping, e.g. a section title. */
  section: z.string().optional(),
  /**
   * Is this formula on the formula sheet handed out at the exam? The one
   * per-formula sheet switch: `false` puts a «Ikke på formelarket» tag
   * (`ui.offSheetLabel`) above the formula and enables the on/off-sheet filter
   * chips. Ignored when `exam.formulaSheet` is `false` (no sheet at all).
   */
  onSheet: z.boolean().default(true),
  /**
   * Stable anchor id for deep-linking from prose via `<FormulaRef id>`. When set,
   * the formula's row in the sheet becomes a `#id` target. Must be unique.
   */
  id: z
    .string()
    .regex(
      /^[A-Za-z0-9_-]+$/,
      'A formula id is emitted verbatim as a DOM id and a <FormulaRef> "#fragment", so it must be ASCII letters, digits, "-" or "_" (e.g. "snells" or "thin-lens") — no spaces, punctuation or math.',
    )
    .optional(),
});

/**
 * A row on the Symboler page (rendered by <SymbolList>): what a symbol means,
 * in what unit, and where its concept and defining formula live. This is the
 * course's list of symbols — the lookup a reader needs mid-formula ("what was
 * $N_c$ again?"), which is a different question from the glossary's "what IS
 * effective density of states?". Keep `meaning` to one line; the explanation
 * belongs in the glossary row `term` points at.
 */
const symbolEntrySchema = z.strictObject({
  /** The symbol as LaTeX, e.g. "N_c", "\\mu_n" or "\\mathcal{E}". */
  tex: z.string(),
  /** One-line meaning. May contain `$inline$` math and simple inline HTML. */
  meaning: z.string(),
  /**
   * Unit as the course writes it, e.g. "cm⁻³", "cm²/V·s", "eV". Omit for a
   * dimensionless quantity. May contain `$inline$` math.
   */
  unit: z.string().optional(),
  /**
   * Optional second line: a typical value, a sign convention, or a collision
   * warning ("ikke energien $E$"). May contain `$inline$` math.
   */
  note: z.string().optional(),
  /** Free-text grouping, e.g. a topic or "Latinske bokstaver". */
  section: z.string().optional(),
  /**
   * Stable anchor id for deep-linking (`/symboler#id`). Same shape rule as
   * `formulas[].id`; must be unique among symbols. Rows without an id get no
   * anchor — ids are explicit because deriving one from `tex` would collide on
   * exactly the pairs a symbol list exists to separate ($E$ vs $\mathcal{E}$).
   */
  id: z
    .string()
    .regex(
      /^[A-Za-z0-9_-]+$/,
      'A symbol id is emitted verbatim as a DOM id and a "#fragment", so it must be ASCII letters, digits, "-" or "_" (e.g. "nc" or "e-felt") — no spaces, punctuation or math.',
    )
    .optional(),
  /**
   * Glossary headword (a `glossary[].term`) this symbol names. The meaning
   * becomes a link to that Begreper row. The build fails if it matches nothing.
   */
  term: z.string().optional(),
  /**
   * A `formulas[].id` that defines or uses this symbol; renders as a link to
   * that Formelsamling row. The build fails if it matches nothing.
   */
  formula: z.string().optional(),
});

/** A glossary term + definition (rendered by <Glossary>, linked by <Term>). */
const glossaryEntrySchema = z.strictObject({
  term: z.string(),
  /** May contain `$inline$` math and simple inline HTML. */
  definition: z.string(),
  /** Free-text grouping, e.g. a section title. */
  section: z.string().optional(),
});

// strictObject everywhere (v3): an unknown or typo'd key fails the build naming
// the key, instead of being silently ignored and "not working".
export const courseSchema = z.strictObject({
  /**
   * The schema version this course's content was written against. DELIBERATELY
   * no default: defaulting to the framework's own SCHEMA_VERSION would make the
   * version-skew guard in loadCourse vacuous — a course that omitted the field
   * would always "match", and a real skew would surface as a mysterious break
   * instead of the guard's clear migrate/bump-the-pin error.
   */
  schemaVersion: z.int().positive(),
  code: z.string(), //  "TFY4195"
  /**
   * "Optikk". May carry soft hyphens (U+00AD) to choose where a long compound
   * wraps on a phone — `title: "Halvleder\xADkomponenter"` in YAML. They are
   * display-only: `lib/text.ts` `plain()` strips them everywhere the title
   * becomes machine-read data. See AUTHORING.md §6.
   */
  title: z.string(),
  /** Same soft-hyphen convention as `title`. */
  subtitle: z.string().optional(),
  term: z.string(), //  "V2026"
  language: z.enum(["nb", "nn", "en"]).default("nb"),
  /** Brand accent for LIGHT mode (any CSS color). */
  accent: z.string().default("#205ea6"),
  /**
   * Brand accent for DARK mode. Defaults to `accent`. Set a lighter/brighter
   * shade so accent text, links and labels stay legible on dark surfaces — the
   * framework uses exactly this value (no auto-derivation), so each course
   * controls how its brand reads in each theme.
   */
  accentDark: z.string().optional(),

  /** Upcoming-exam metadata shown in the course header / sidebar. */
  exam: z
    .strictObject({
      date: z.coerce.date().optional(),
      /** Exam start time as a VERBATIM string (e.g. "09:00") — never a Date; a
       *  time-of-day Date would reintroduce the UTC-midnight print bug lib/dates.ts guards. */
      time: z.string().optional(),
      durationMinutes: z.number().optional(),
      format: z.string().optional(),
      aids: z.string().optional(),
      /**
       * Link to the OFFICIAL formula sheet handed out at the exam — distinct
       * from the guide's own Formelsamling. Prefer the university-hosted PDF
       * when one exists; only if it does not, vendor the PDF in the course's
       * `public/` and point here at that path. May be an absolute URL or a
       * `public/` path (same convention as `exams[].url`).
       */
      formulaSheetUrl: z.string().optional(),
      /**
       * Does the exam hand out a formula sheet at all? Default `true`. Set
       * `false` for closed-book / no-aids exams: the Formelsamling page then
       * shows a clear "no sheet is provided" notice and drops the on/off-sheet
       * chips and the off-sheet tags (they are meaningless when nothing is on a
       * sheet — everything must be known). Prefer this over marking every
       * `formulas[]` entry `onSheet: false`.
       */
      formulaSheet: z.boolean().default(true),
      /** Portal that owns the authoritative exam facts. Every surface that renders
       *  exam facts also renders ui.examAuthorityNote linking here. */
      authorityUrl: z
        .url()
        .default("https://fsweb.no/studentweb/login.jsf?inst=FSNTNU"),
      /**
       * What this year's exam covers, as the lecturer has said it: a list in
       * the exam-priority box (the <ExamFocus> look) under the exam card, on
       * the Eksamen page only. `title` defaults to ui.examFocusLabel. Each item
       * is a string or `{ label, text }` (a bold run-in label); both may
       * contain `$inline$` math. `message` is the lecturer's own words, shown
       * verbatim with its line breaks in a dropdown labelled
       * ui.examFocusMessageLabel; set `messageLang` when it is written in
       * another language than the course (e.g. "en"). `groups` adds further
       * lists after the message, each under its own sub-heading (`title`),
       * for what the lecturer said somewhere else than in the message, such as
       * aloud in a Q&A session, so the reader can tell the sources apart.
       */
      focus: z
        .strictObject({
          title: z.string().optional(),
          items: examFocusItemsSchema,
          message: z.string().optional(),
          messageLang: z.string().optional(),
          groups: z
            .array(
              z.strictObject({
                title: z.string(),
                items: examFocusItemsSchema,
              }),
            )
            .min(1)
            .optional(),
        })
        .optional(),
    })
    .optional(),

  /** Past exam papers for <ExamList>. Additive since v1 (optional). */
  exams: z.array(examPaperSchema).default([]),

  /** Dated coursework (øvinger, prosjekt, vurderinger) for the overview agenda. */
  deadlines: z
    .array(
      z.strictObject({
        title: z.string(),
        date: z.coerce.date(),
        /** Optional context line, e.g. "Innlevering i Blackboard". */
        note: z.string().optional(),
        url: z.url().optional(),
      }),
    )
    .default([]),

  /**
   * Link to the official, COMPLETE past-exam archive (e.g. the institute's
   * arkiv page). When set, the Eksamen page shows a short note that `exams[]`
   * is a curated selection and appends an "open the full archive" row to the
   * list. Use when you hand-pick the most relevant papers but more exist.
   */
  examArchive: z
    .strictObject({
      url: z.url(),
      label: z.string().default("Hele eksamensarkivet"),
    })
    .optional(),

  /** Reference-sheet formulas for <FormulaSheet>. Additive since v1 (optional). */
  formulas: z.array(formulaEntrySchema).default([]),

  /** List of symbols for the Symboler tool page (<SymbolList>). */
  symbols: z.array(symbolEntrySchema).default([]),

  /** Glossary terms for the <Glossary> tool page + inline <Term> links. */
  glossary: z.array(glossaryEntrySchema).default([]),

  /**
   * Canonical link to the OFFICIAL university course page (e.g. the NTNU
   * emneside). Distinct from the free-form `links` list: it has one consistent
   * home (the overview hero + footer) so its placement never drifts between
   * courses. Setting it is part of the per-course definition-of-done (AUTHORING).
   */
  courseUrl: z.url().optional(),

  /**
   * URL of the reader's course-hub site (the directory of all their study
   * guides). When set, the sidebar gets an "up" link above «Oversikt» back to
   * that hub. Deliberately just a URL: the hub itself owns the course list
   * (live, redeployed on push), so no sibling-course data is ever baked into a
   * pinned course build where it would go stale.
   */
  hubUrl: z.url().optional(),

  /**
   * Institution / provider name (e.g. "NTNU"), used as the schema.org `provider`
   * of the OFFICIAL course this guide is `about`. Explicit, not derived from a
   * URL host — omit it and no provider is emitted (no guessing).
   *
   * Note the claim it makes: the provider sits on the referenced course, never
   * on this site. A study guide is `about` a course; it is not the course, and
   * naming the institution as ITS provider would assert an institutional
   * authorship the footer disclaimer explicitly denies. See lib/jsonLd.ts.
   */
  institution: z.string().optional(),

  /**
   * Who wrote this guide. Drives the schema.org `author` on every page's
   * JSON-LD (via a shared `@id`, so the graph connects) and
   * `<meta name="author">`. Explicit only — omit it and no author is emitted,
   * the same no-guessing rule `institution` follows.
   */
  author: z.string().optional(),

  /** Optional URL identifying `author` (personal site, GitHub profile, …). */
  authorUrl: z.url().optional(),

  links: z
    .array(
      z.strictObject({
        label: z.string(),
        url: z.url(),
        /** Optional grouping for the sidebar Lenker list (groupBySection idiom). */
        group: z.string().optional(),
        /** Optional muted one-line description under the link. */
        note: z.string().optional(),
      }),
    )
    .default([]),

  /**
   * Optional SEO / social-card metadata. Additive: omit the object and every
   * value below falls back to data derived from the rest of `course.yaml`
   * (title, subtitle, accent, language). Absolute-URL features additionally
   * need `site` in astro.config.mjs.
   */
  seo: z
    .strictObject({
      /**
       * X / Twitter handle (with or without a leading "@") for
       * `twitter:site` / `twitter:creator` on the social card.
       */
      twitter: z.string().optional(),
    })
    .optional(),

  /**
   * Privacy-friendly analytics. Optional and additive: omit the whole object to
   * disable analytics entirely. The framework owns the wiring; a course only
   * provides the endpoint here.
   */
  analytics: z
    .strictObject({
      /**
       * GoatCounter count endpoint, e.g. "https://mycode.goatcounter.com/count"
       * — must include the /count path (taken verbatim, no derivation). When
       * set, the framework injects GoatCounter's async count.js on every page IN
       * PRODUCTION BUILDS ONLY (never in `astro dev`). GoatCounter is cookieless,
       * so no consent banner is needed.
       */
      goatcounter: z.url().optional(),
    })
    .optional(),

  /**
   * Source repository for THIS course's content (not the framework). When set,
   * each module page gets a «Foreslå endring» deep-link to the repo's new-issue
   * route (GitHub-style `/issues/new?title=…&body=…`), prefilled with the page
   * and its source file — an issue needs no fork, unlike GitHub's `/edit/`
   * route, which walls non-collaborators behind a fork prompt. Also drives the
   * footer's plain report-an-error issue link.
   */
  repoUrl: z.url().optional(),
  /** Branch the prefilled issue's source-file (`blob/`) link points at. */
  repoBranch: z.string().default("main"),

  features: z
    .strictObject({
      progress: z.boolean().default(true),
      search: z.boolean().default(true),
      flashcards: z.boolean().default(false),
      theme: z.boolean().default(true),
    })
    // prefault (not default) so omitting `features` entirely still applies the
    // inner per-flag defaults above. Zod 4's plain .default({}) would yield {}.
    .prefault({}),

  /** UI string overrides for localizing the chrome. */
  ui: z
    .strictObject({
      progressLabel: z.string().default("Fremgang"),
      searchLabel: z.string().default("Søk"),
      resetLabel: z.string().default("Nullstill"),
      skipToContent: z.string().default("Hopp til innhold"),
      flashcardsLabel: z.string().default("Flashcards"),
      /** Rate a card known — raises its level (it surfaces later). */
      knownLabel: z.string().default("Kan"),
      /** Rate a card for review — resets its level (it surfaces sooner). */
      reviewLabel: z.string().default("Øv"),
      /** Flip the active card between front and back. */
      flipLabel: z.string().default("Snu"),
      examsLabel: z.string().default("Eksamen"),
      /**
       * The word `<ExamRef task>` puts before a task number ("oppgave 3b").
       * Lower-case: it follows the exam label mid-sentence. Override for `nn`/`en`.
       */
      examTaskLabel: z.string().default("oppgave"),
      formulaSheetLabel: z.string().default("Formelsamling"),
      officialFormulaSheetLabel: z
        .string()
        .default("Offisiell formelsamling til eksamen"),
      /**
       * Notice shown atop the Formelsamling page when `exam.formulaSheet` is
       * `false` (the exam provides no sheet). Override per course for `nn`/`en`.
       */
      noFormulaSheetNote: z
        .string()
        .default(
          "Til eksamen i dette emnet deles det ikke ut noen formelsamling. Oversikten under er en studieressurs: på eksamen må alt kunnes uten hjelpemidler.",
        ),
      /** Placeholder for the Formelsamling search field. */
      sheetSearchPlaceholder: z.string().default("Søk i formler …"),
      /** Accessible name (aria-label) for the Formelsamling search field. */
      sheetSearchLabel: z.string().default("Søk i formler"),
      /** Filter chip: only formulas that ARE on the exam sheet. */
      onSheetLabel: z.string().default("På formelarket"),
      /**
       * Filter chip + the tag above every `onSheet: false` formula (on the
       * Formelsamling and on a module `<Formula onSheet={false}>`).
       */
      offSheetLabel: z.string().default("Ikke på formelarket"),
      /** Empty state when no formula matches the sheet search. */
      sheetEmptyLabel: z.string().default("Ingen formler matcher søket."),
      /** Heading for section-less formulas when the sheet is otherwise grouped. */
      formulaSheetOtherGroupLabel: z.string().default("Andre formler"),
      symbolsLabel: z.string().default("Symboler"),
      /** Placeholder for the Symboler search field. */
      symbolsSearchPlaceholder: z.string().default("Søk i symboler …"),
      /** Accessible name (aria-label) for the Symboler search field. */
      symbolsSearchLabel: z.string().default("Søk i symboler"),
      /** Empty state when no symbol matches the search. */
      symbolsEmptyLabel: z.string().default("Ingen symboler matcher søket."),
      /** Heading for section-less symbols when the list is otherwise grouped. */
      symbolsOtherGroupLabel: z.string().default("Andre symboler"),
      /** Column headers of the symbol table. */
      symbolsColSymbol: z.string().default("Symbol"),
      symbolsColMeaning: z.string().default("Betydning"),
      symbolsColUnit: z.string().default("Enhet"),
      /** Accessible name of the per-row link to a symbol's formula. */
      symbolsFormulaLink: z.string().default("Vis formelen i formelsamlingen"),
      glossaryLabel: z.string().default("Begreper"),
      /** Placeholder for the Begreper search field. */
      glossarySearchPlaceholder: z.string().default("Søk i begreper …"),
      /** Accessible name (aria-label) for the Begreper search field. */
      glossarySearchLabel: z.string().default("Søk i begreper"),
      /** Empty state when no glossary term matches the search. */
      glossaryEmptyLabel: z.string().default("Ingen begreper matcher søket."),
      /** Heading for section-less terms when the glossary is otherwise grouped. */
      glossaryOtherGroupLabel: z.string().default("Andre begreper"),
      /** Heading for group-less links when the sidebar Lenker list is otherwise grouped. */
      linksOtherGroupLabel: z.string().default("Andre lenker"),
      /** Note above <ExamList> when `examArchive` is set (curated selection). */
      examArchiveNote: z
        .string()
        .default(
          "Utvalget under er de mest relevante settene. Eldre eksamener finnes i det fullstendige arkivet.",
        ),
      /** Muted link to exam.authorityUrl rendered on every exam-facts surface. */
      examAuthorityNote: z.string().default("Offisiell eksamensinfo"),
      /** Default kicker of the exam.focus box on the Eksamen page. */
      examFocusLabel: z.string().default("Eksamensfokus"),
      /** Summary of the dropdown that holds exam.focus.message verbatim. */
      examFocusMessageLabel: z.string().default("Se meldingen ordrett"),
      /**
       * Meaning of the lecturer's mark on a past paper (exams[].marks.lecturer):
       * the legend line above the list, the hover label on the mark, the line
       * a tap opens on a phone, and the screen-reader text before the tasks.
       */
      examMarkLecturer: z
        .string()
        .default("Ikke relevant i år, ifølge foreleseren."),
      /** Meaning of the guide's own mark (exams[].marks.guide), used like examMarkLecturer. */
      examMarkGuide: z
        .string()
        .default(
          "Trolig lite relevant i år, ut fra det foreleseren har sagt om pensum.",
        ),
      /** Heading for the dated-coursework agenda block on the overview. */
      deadlinesLabel: z.string().default("Frister"),
      /**
       * DEPRECATED (unused since the almanac-leaf agenda replaced the "Neste
       * frist: …" lede; the next deadline is now marked in the list itself).
       * Kept because removing a ui key is a breaking schema change.
       */
      nextDeadlineLabel: z.string().default("Neste frist"),
      courseLabel: z.string().default("Emneside"),
      /**
       * What the site IS, as one noun: in the overview's `<title>`
       * ("TDT4120 Algoritmer og datastrukturer · Kompendium · NTNU") and in
       * every page's meta description ("Kompendium i TDT4120 … ved NTNU").
       * "Kompendium" is the word Norwegian students pair with a course in
       * search ("algdat kompendium", "kompendium ntnu"); "studieguide" and
       * "pensumguide" draw no Norwegian searches at all. Override for `en`.
       */
      guideLabel: z.string().default("Kompendium"),
      /** Sidebar "up" link to the course hub (only rendered when `hubUrl` is set). */
      hubLinkLabel: z.string().default("Alle emner"),
      tocLabel: z.string().default("Innhold"),
      editPageLabel: z.string().default("Foreslå endring"),
      /**
       * Report-an-error link (→ `${repoUrl}/issues/new`, only rendered when
       * repoUrl is set). Rendered as a link directly after `footerDisclaimer`,
       * so the disclaimer + link pair reads as one flowing note.
       */
      reportIssueLabel: z.string().default("Meld fra om eventuelle feil her."),
      /**
       * Always-rendered footer disclaimer (renders even without repoUrl). Must
       * stand alone as a complete sentence when repoUrl is unset (no link joins it).
       */
      footerDisclaimer: z.string().default("Merk at siden kan inneholde feil."),
      updatedLabel: z.string().default("Oppdatert"),
      /**
       * Screen-reader prefix on a `<Video>` facade, so the link announces as an
       * action ("Spill av: <title>") rather than as a bare title. Visually
       * hidden — the play glyph carries it for sighted readers.
       */
      videoPlayLabel: z.string().default("Spill av"),

      /**
       * `<meta name="description">` for the five tool pages, each composed as
       * `"<phrase>. <guideLabel> i <code> <title> ved <institution>."` (see
       * `guideSentence` in lib/seo.ts). They exist because the tool pages
       * otherwise shared one `"<Label> — <Course title>"` boilerplate, giving
       * five pages per site the same duplicate description. Phrase the override
       * to describe the PAGE, not the course; the course half is appended.
       *
       * Unlike the other `ui` strings these carry NO terminal punctuation: the
       * page adds the full stop before the appended course sentence.
       * The exam page puts `"<examsLabel> <exam.date>. "` in front of its
       * phrase when `exam.date` is set, so start `examsMetaDesc` with a
       * capital letter.
       */
      formulaSheetMetaDesc: z
        .string()
        .default("Alle formler fra emnet samlet på én søkbar side"),
      symbolsMetaDesc: z
        .string()
        .default(
          "Alle symboler fra emnet med betydning og enhet på én søkbar side",
        ),
      glossaryMetaDesc: z
        .string()
        .default("Alle sentrale begreper fra emnet, forklart og søkbare"),
      flashcardsMetaDesc: z
        .string()
        .default(
          "Øv med flashcards på sentrale begreper og resultater fra emnet",
        ),
      examsMetaDesc: z
        .string()
        .default("Tidligere eksamensoppgaver med løsningsforslag"),
    })
    .prefault({}),
});

export const sectionSchema = z.strictObject({
  order: z.number(),
  /**
   * Display label shown in the sidebar, overview tile and module header.
   * Defaults to the zero-padded `order` (e.g. 4 → "04"); override for special
   * modules, e.g. `num: "RT"` for a ray-tracing interlude.
   */
  num: z.string().optional(),
  title: z.string(),
  /**
   * One-sentence description of the module. REQUIRED (SCHEMA_VERSION 4): it is
   * the module's `<meta name="description">`, its Open Graph description and
   * its JSON-LD `description`, so an absent one meant every module shipped the
   * same `"<Title> — <Course title>"` boilerplate — duplicate meta descriptions
   * across a whole guide, and nothing for a search engine to build a snippet
   * from. Write it for a reader deciding whether to open the module.
   */
  summary: z.string(),
  importance: z.enum(["core", "useful", "extra"]).default("useful"),
  /**
   * Short kicker label shown on the module's overview tile (e.g. a week or
   * theme marker like "Uke 3" or "Interaktivt"). It renders NOWHERE else — not
   * in the sidebar, module header or search — so keep it a single glanceable
   * word or two, or omit it.
   */
  tag: z.string().optional(),
  /**
   * Optional chapter grouping, e.g. "Del 1: Geometrisk optikk". When any section
   * sets a `part`, the sidebar and overview group modules under part headers (in
   * `order`); part-less sections fall back to a generic "Moduler" group. Absent
   * everywhere → today's flat list. Global numbering is unaffected.
   */
  part: z.string().optional(),
  /** Last-updated date, shown as a freshness line in the module footer. */
  updated: z.coerce.date().optional(),
  /**
   * Keep this module out of search results: emits
   * `<meta name="robots" content="noindex">` and drops it from the sitemap
   * and Open Graph. The page is still built and linked in-site — only crawlers
   * are told to skip it. Use for low-value or duplicate pages.
   */
  noindex: z.boolean().default(false),
  /**
   * Hide this module from a PRODUCTION build: dropped from the nav, the overview
   * and routing (no page emitted), and from the sitemap. Stays fully visible in
   * `astro dev` so you can keep drafting it. Use to publish a guide before every
   * module is finished. Additive optional field → backward-compatible.
   */
  draft: z.boolean().default(false),
});

export const flashcardsSchema = z.strictObject({
  cards: z.array(
    z.strictObject({
      front: z.string(),
      back: z.string(),
      section: z.string().optional(),
      tags: z.array(z.string()).default([]),
    }),
  ),
});

export type Course = z.infer<typeof courseSchema>;
export type Section = z.infer<typeof sectionSchema>;
export type Flashcards = z.infer<typeof flashcardsSchema>;
export type ExamPaper = z.infer<typeof examPaperSchema>;
export type ExamDate = z.infer<typeof examDateSchema>;
export type FormulaEntry = z.infer<typeof formulaEntrySchema>;
export type SymbolEntry = z.infer<typeof symbolEntrySchema>;
export type GlossaryEntry = z.infer<typeof glossaryEntrySchema>;
