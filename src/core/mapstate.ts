/**
 * Zoom, pan and folds saved in the mindmap tab's view state (remember-map-view). Obsidian keeps that
 * state with Back/Forward entries and in workspace.json, so it can come back stale or hand-edited:
 * readMapState keeps only well-formed fields.
 */

/** Wheel zoom limits (MindmapView.onWheel) */
export const ZOOM_MIN = 0.2, ZOOM_MAX = 3;

export interface Point { x: number; y: number }
export interface MapState { zoom?: number; pan?: Point; folds: string[] }

/** What getState adds next to `file` */
export function mapState(zoom: number, pan: Point, folds: Iterable<string>): Required<MapState> {
  return { zoom, pan: { x: pan.x, y: pan.y }, folds: [...folds] };
}

const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** The restorable part of a view state; a field that is missing or malformed is left out */
export function readMapState(raw: unknown): MapState {
  const s = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out: MapState = { folds: Array.isArray(s.folds) ? s.folds.filter((k): k is string => typeof k === "string") : [] };
  if (finite(s.zoom)) out.zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, s.zoom));
  const p = s.pan as Record<string, unknown> | null | undefined;
  if (p && typeof p === "object" && !Array.isArray(p) && finite(p.x) && finite(p.y)) out.pan = { x: p.x, y: p.y };
  return out;
}
