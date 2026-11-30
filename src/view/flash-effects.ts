/**
 * Effects for the brief box around the section an editor jumped to (follow-in-editor). Kept apart from the
 * decoration field (flash.ts) so MindmapView needs only @codemirror/state, not @codemirror/view.
 */
import { StateEffect } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";

/** `from` / `to` are 0-based line numbers, both included */
export const flashEffect = StateEffect.define<{ id: number; from: number; to: number }>();
export const clearFlash = StateEffect.define<number>();

/** How long the box stays, including its fade (styles.css) */
export const FLASH_MS = 2600;
let seq = 0;

/** Box lines `from`..`to` (0-based) in a CodeMirror view for a moment */
export function flashLines(cm: EditorView, from: number, to: number): void {
  const id = ++seq;
  cm.dispatch({ effects: flashEffect.of({ id, from, to }) });
  window.setTimeout(() => cm.dispatch({ effects: clearFlash.of(id) }), FLASH_MS);
}
