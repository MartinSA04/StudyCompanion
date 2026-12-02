import type katexNs from "katex";

/** What a sim's `api.tex` does: TeX → KaTeX HTML, inline unless `display` is set. */
export type SimTex = (
  source: string,
  options?: { display?: boolean },
) => string;

/**
 * Build the `api.tex` a course sim gets when it exports `usesMath = true`.
 *
 * The sim redraws often (every slider tick, every resize), and many of its
 * labels repeat, so results are cached per source and mode. A TeX error
 * renders KaTeX's red fallback instead of throwing: the sim keeps drawing, and
 * the author sees the bad label on the stage. (Sim TeX is built at runtime,
 * so the build-time KaTeX check cannot see it.) Output is HTML only: the
 * sim's own aria-label describes the scene, and a MathML layer inside an SVG
 * <foreignObject> adds nothing a screen reader can use there.
 */
export function makeSimTex(katex: typeof katexNs): SimTex {
  const cache = new Map<string, string>();
  return (source, options = {}) => {
    const display = !!options.display;
    const key = (display ? "D:" : "I:") + source;
    let html = cache.get(key);
    if (html === undefined) {
      html = katex.renderToString(source, {
        displayMode: display,
        throwOnError: false,
        output: "html",
      });
      cache.set(key, html);
    }
    return html;
  };
}
