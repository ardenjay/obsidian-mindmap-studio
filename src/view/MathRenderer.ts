/**
 * Obsidian's MathJax for node labels (node-math, extract-math-renderer decision 1): loads it once, renders
 * each TeX source once, and measures each formula once in em after the MathJax stylesheet and fonts are in.
 * The owner redraws on onChange and reads formulas with get.
 */
import { finishRenderMath, loadMathJax, renderMath } from "obsidian";

export interface Formula {
  /** The rendered HTML (CHTML); clone it to draw */
  el: HTMLElement;
  /** Its size in em of the font it is drawn at */
  em: { w: number; h: number };
}

/** Font size formulas are measured at; sizes are stored in em */
const REF_PX = 100;

export class MathRenderer {
  private ready = false;
  private loading = false;
  /** By TeX source: the rendered formula, em null until measured; null when the source fails */
  private cache = new Map<string, { el: HTMLElement; em: Formula["em"] | null } | null>();
  /** Sources rendered but not measured yet */
  private queue: string[] = [];
  private flushing: Promise<void> | null = null;
  private measureEl: HTMLElement | null = null;

  /**
   * @param host where the hidden measuring element goes
   * @param onChange called when MathJax has loaded and after formulas were measured
   */
  constructor(private host: () => HTMLElement, private onChange: () => void) {}

  /** The measured formula; null while MathJax loads, before the formula is measured, or when it fails */
  get(src: string): Formula | null {
    if (!this.ready) {
      if (!this.loading) {
        this.loading = true;
        loadMathJax().then(() => { this.ready = true; this.onChange(); }, () => undefined);
      }
      return null;
    }
    let f = this.cache.get(src);
    if (f === undefined) {
      try {
        f = { el: renderMath(src, false), em: null };
        this.queue.push(src);
      } catch {
        f = null;
      }
      this.cache.set(src, f);
    }
    return f?.em ? { el: f.el, em: f.em } : null;
  }

  /** Measure the queued formulas once the stylesheet and fonts are in, then report; one run at a time */
  flush(): Promise<void> {
    if (!this.queue.length) return Promise.resolve();
    return this.flushing ??= (async () => {
      await finishRenderMath().catch(() => undefined);
      await (globalThis.document as { fonts?: { ready: Promise<unknown> } } | undefined)?.fonts?.ready;
      for (const src of this.queue.splice(0)) {
        const f = this.cache.get(src);
        if (!f) continue;
        f.em = this.measure(f.el);
        if (!f.em) this.cache.set(src, null);
      }
      this.flushing = null;
      this.onChange();
    })();
  }

  /** A formula's size in em, read from a hidden copy at the reference size; null when it is empty */
  protected measure(el: HTMLElement): Formula["em"] | null {
    const parent = this.measureEl ??= this.host().createDiv({ cls: "mindmap-studio-math-measure" });
    const box = parent.createDiv({ cls: "mindmap-studio-math-box" });
    box.appendChild(el.cloneNode(true));
    const r = box.getBoundingClientRect();
    box.remove();
    return r.width > 0 && r.height > 0 ? { w: r.width / REF_PX, h: r.height / REF_PX } : null;
  }
}
