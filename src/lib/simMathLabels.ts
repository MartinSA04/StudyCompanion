import type { SimTex } from "./simTex.ts";

/** How one label is placed and drawn. */
export interface MathLabelOptions {
  /** Font size in CSS px (default 14). KaTeX draws its glyphs at 1.21 × this. */
  size?: number;
  /** CSS colour, normally a token such as "var(--muted)" (default var(--fg)). */
  color?: string;
  /** Which point of the label sits at x: its start, middle (default) or end. */
  anchor?: "start" | "middle" | "end";
  /** Which point of the label sits at y: its top, middle (default) or bottom. */
  valign?: "top" | "middle" | "bottom";
  /** Typeset in display mode (default inline). */
  display?: boolean;
  /**
   * Outline the whole label (glyphs, roots, arrows, fraction bars) in the
   * stage's ground colour, like the `paint-order: stroke` halo on an SVG
   * label, so it stays legible where it crosses a curve, a grid line or a
   * filled shape (default false).
   */
  halo?: boolean;
}

/**
 * KaTeX labels over a sim's drawing: `api.mathLabels` for a module that
 * exports `usesMath = true`. The sim draws its shapes on the canvas or in its
 * SVG as before and puts the math here, in the same CSS-pixel coordinates.
 */
export interface MathLabels {
  /** Remove every label. Call it at the start of each redraw. */
  clear(): void;
  /** Typeset `source` at (x, y), in the host's CSS pixels. */
  add(x: number, y: number, source: string, options?: MathLabelOptions): void;
  /** The rendered width of `source` in px at `size`, for laying out boxes. */
  width(source: string, size?: number, display?: boolean): number;
}

const SHIFT_X = { start: "0", middle: "-50%", end: "-100%" } as const;
const SHIFT_Y = { top: "0", middle: "-50%", bottom: "-100%" } as const;

/**
 * A 2 px outline in the canvas ground round everything the label draws. Chained
 * drop-shadows compound: each copies what the earlier ones drew, so the steps
 * +1, −2, +1 spread the label over every offset from −2 to +2 px, along x and
 * then along y. A filter on the element reaches what a text-shadow misses:
 * KaTeX draws roots, `\vec` arrows and wide accents as SVG and fraction bars
 * and overlines as borders. Two px out also closes the gaps between glyphs,
 * as the 4 px `paint-order: stroke` of an SVG label does.
 */
export const HALO_FILTER = [
  [1, 0],
  [-2, 0],
  [1, 0],
  [0, 1],
  [0, -2],
  [0, 1],
]
  .map(([x, y]) => `drop-shadow(${x}px ${y}px 0.5px var(--canvas-bg))`)
  .join(" ");

/**
 * Build the label layer for one sim. The layer is a sibling of the host
 * (the dom stage or the canvas), so a sim that rewrites `stage.innerHTML`
 * keeps it, and it lies over the host's content box with `pointer-events:
 * none`, so clicks and drags reach the drawing below. KaTeX glyphs load as
 * they are first painted; once they have, the cached widths are dropped and
 * the sim redraws, so boxes sized from `width()` fit the real glyphs.
 *
 * It is HTML over the drawing on purpose: KaTeX inside an SVG <foreignObject>
 * is misplaced in Safari, which mispositions its relatively positioned spans.
 */
export function makeMathLabels(
  host: HTMLElement,
  tex: SimTex,
  signal: AbortSignal,
  redraw: () => void,
): MathLabels {
  const layer = document.createElement("div");
  layer.className = "sim-math";
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText =
    "position:absolute;left:0;top:0;pointer-events:none;user-select:none;-webkit-user-select:none";
  host.insertAdjacentElement("afterend", layer);

  const meas = document.createElement("div");
  meas.setAttribute("aria-hidden", "true");
  meas.style.cssText =
    "position:absolute;left:-10000px;top:0;visibility:hidden;white-space:nowrap;line-height:1";
  document.body.append(meas);
  signal.addEventListener("abort", () => {
    layer.remove();
    meas.remove();
  });

  const widths = new Map<string, number>();
  let fontsWatched = false;
  const watchFonts = () => {
    if (fontsWatched || !document.fonts) return;
    fontsWatched = true;
    // One frame later the glyphs drawn so far have started loading.
    requestAnimationFrame(() => {
      document.fonts.ready.then(() => {
        if (signal.aborted) return;
        widths.clear();
        redraw();
      });
    });
  };

  return {
    clear() {
      // Over the host's content box: its own border is outside the drawing.
      layer.style.left = `${host.offsetLeft + host.clientLeft}px`;
      layer.style.top = `${host.offsetTop + host.clientTop}px`;
      layer.replaceChildren();
    },
    add(x, y, source, options = {}) {
      const {
        size = 14,
        color = "var(--fg)",
        anchor = "middle",
        valign = "middle",
        display = false,
        halo = false,
      } = options;
      const el = document.createElement("div");
      el.style.cssText =
        `position:absolute;left:${x}px;top:${y}px;` +
        `transform:translate(${SHIFT_X[anchor]},${SHIFT_Y[valign]});` +
        `white-space:nowrap;line-height:1;font-size:${size}px;color:${color}` +
        (halo ? `;filter:${HALO_FILTER}` : "");
      el.innerHTML = tex(source, { display });
      layer.append(el);
      watchFonts();
    },
    width(source, size = 14, display = false) {
      const key = `${size}|${display ? "D" : "I"}|${source}`;
      let w = widths.get(key);
      if (w === undefined) {
        meas.style.fontSize = `${size}px`;
        meas.innerHTML = tex(source, { display });
        w = meas.getBoundingClientRect().width;
        widths.set(key, w);
        watchFonts();
      }
      return w;
    },
  };
}
