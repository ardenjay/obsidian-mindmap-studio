/**
 * The brief box around the section an editor jumped to (follow-in-editor). A CodeMirror state field of line
 * decorations, registered once for every editor (main.ts); MindmapView dispatches `flashEffect` and, a moment later,
 * `clearFlash` with the same id. A clear left over from an earlier flash leaves the newer box alone.
 */
import { RangeSetBuilder, StateField } from "@codemirror/state";
import { Decoration, EditorView, type DecorationSet } from "@codemirror/view";
import { clearFlash, flashEffect } from "./flash-effects";

export { clearFlash, flashEffect };

interface Flash { id: number; deco: DecorationSet }

export const flashField = StateField.define<Flash>({
  create: () => ({ id: 0, deco: Decoration.none }),
  update(value, tr) {
    let next: Flash = { id: value.id, deco: value.deco.map(tr.changes) };
    for (const e of tr.effects) {
      if (e.is(flashEffect)) {
        const doc = tr.state.doc;
        const first = Math.min(e.value.from + 1, doc.lines), last = Math.min(Math.max(e.value.to + 1, first), doc.lines);
        const b = new RangeSetBuilder<Decoration>();
        for (let n = first; n <= last; n++) {
          const cls = ["mindmap-studio-flash", n === first ? "mindmap-studio-flash-first" : "", n === last ? "mindmap-studio-flash-last" : ""]
            .filter(Boolean).join(" ");
          const at = doc.line(n).from;
          b.add(at, at, Decoration.line({ class: cls }));
        }
        next = { id: e.value.id, deco: b.finish() };
      } else if (e.is(clearFlash) && e.value === next.id) {
        next = { id: next.id, deco: Decoration.none };
      }
    }
    return next;
  },
  provide: f => EditorView.decorations.from(f, v => v.deco),
});
