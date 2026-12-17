/**
 * Moving and resizing free objects (free-media decisions 10 and 11): the dragged edges or the centre snap to
 * those of other boxes, otherwise to a grid. Pure; `tol` is in map units, and 0 turns snapping off.
 */
import type { Box } from "./layout";
import { WEB_MIN } from "./web";

export const GRID = 20;
const MIN = 24;

/** A line showing what was snapped to: at x (axis "x", vertical) or y, between two points on the other axis */
export interface Guide { axis: "x" | "y"; at: number; from: number; to: number }
export type Handle = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

type Span = { lo: number; len: number };
const span = (b: Box, axis: "x" | "y"): Span => (axis === "x" ? { lo: b.x, len: b.w } : { lo: b.y, len: b.h });
const marks = (s: Span) => [s.lo, s.lo + s.len / 2, s.lo + s.len];
const round = (v: number) => Math.round(v * 100) / 100;

/** The closest mark of any target within `tol` of one of `own` */
function nearest(own: number[], targets: Box[], axis: "x" | "y", tol: number): { by: number; at: number; target: Box } | null {
  let best: { by: number; at: number; target: Box } | null = null;
  for (const target of targets) {
    for (const at of marks(span(target, axis))) {
      for (const o of own) {
        const by = at - o;
        if (Math.abs(by) <= tol && (!best || Math.abs(by) < Math.abs(best.by))) best = { by, at, target };
      }
    }
  }
  return best;
}

function guide(axis: "x" | "y", at: number, box: Box, target: Box): Guide {
  const other = axis === "x" ? "y" : "x";
  const a = span(box, other), b = span(target, other);
  return { axis, at, from: Math.min(a.lo, b.lo), to: Math.max(a.lo + a.len, b.lo + b.len) };
}

export function snapMove(box: Box, targets: Box[], tol: number): { box: Box; guides: Guide[] } {
  if (!tol) return { box, guides: [] };
  const hit = { x: nearest(marks(span(box, "x")), targets, "x", tol), y: nearest(marks(span(box, "y")), targets, "y", tol) };
  const to = (axis: "x" | "y") => { const h = hit[axis]; return round(h ? box[axis] + h.by : Math.round(box[axis] / GRID) * GRID); };
  const out: Box = { x: to("x"), y: to("y"), w: box.w, h: box.h };
  const guides = (["x", "y"] as const).flatMap(a => { const h = hit[a]; return h ? [guide(a, h.at, out, h.target)] : []; });
  return { box: out, guides };
}

/** `b` scaled by `s`, with the side or corner opposite `handle` staying where it is */
function scaled(b: Box, handle: Handle, s: number): Box {
  const w = round(b.w * s), h = round(b.h * s);
  return { x: round(handle.includes("w") ? b.x + b.w - w : b.x), y: round(handle.includes("n") ? b.y + b.h - h : b.y), w, h };
}

function scaleFor(b: Box, handle: Handle, dx: number, dy: number): number {
  const sx = handle.includes("e") ? (b.w + dx) / b.w : handle.includes("w") ? (b.w - dx) / b.w : null;
  const sy = handle.includes("s") ? (b.h + dy) / b.h : handle.includes("n") ? (b.h - dy) / b.h : null;
  return Math.max(sx ?? -Infinity, sy ?? -Infinity);
}

const smallest = (b: Box) => Math.min(1, MIN / Math.min(b.w, b.h));

export function resizeBox(b: Box, handle: Handle, dx: number, dy: number): Box {
  return scaled(b, handle, Math.max(smallest(b), scaleFor(b, handle, dx, dy)));
}

export function snapResize(b: Box, handle: Handle, dx: number, dy: number, targets: Box[], tol: number): { box: Box; guides: Guide[] } {
  const free = resizeBox(b, handle, dx, dy);
  if (!tol) return { box: free, guides: [] };
  const axes: ("x" | "y")[] = [];
  if (/[ew]/.test(handle)) axes.push("x");
  if (/[ns]/.test(handle)) axes.push("y");
  // Where the dragged edge is on an axis, and the scale that puts it at `at`
  const edge = (axis: "x" | "y") => (axis === "x" ? (handle.includes("w") ? free.x : free.x + free.w) : handle.includes("n") ? free.y : free.y + free.h);
  const scaleTo = (axis: "x" | "y", at: number) => axis === "x"
    ? (handle.includes("w") ? b.x + b.w - at : at - b.x) / b.w : (handle.includes("n") ? b.y + b.h - at : at - b.y) / b.h;

  const hits = axes.flatMap(axis => { const h = nearest([edge(axis)], targets, axis, tol); return h ? [{ axis, ...h }] : []; })
    .sort((p, q) => Math.abs(p.by) - Math.abs(q.by));
  for (const h of hits) {
    const s = scaleTo(h.axis, h.at);
    if (s < smallest(b)) continue;
    const box = scaled(b, handle, s);
    return { box, guides: [guide(h.axis, h.at, box, h.target)] };
  }
  const s = scaleTo(axes[0]!, Math.round(edge(axes[0]!) / GRID) * GRID);
  return { box: s >= smallest(b) ? scaled(b, handle, s) : free, guides: [] };
}

/** Resizing a web page (web-on-map decision 7): an edge changes one side, a corner both */
export function resizeFree(b: Box, handle: Handle, dx: number, dy: number, min = WEB_MIN): Box {
  const w = handle.includes("e") ? b.w + dx : handle.includes("w") ? b.w - dx : b.w;
  const h = handle.includes("s") ? b.h + dy : handle.includes("n") ? b.h - dy : b.h;
  const size = { w: round(Math.max(min.w, w)), h: round(Math.max(min.h, h)) };
  return { x: round(handle.includes("w") ? b.x + b.w - size.w : b.x), y: round(handle.includes("n") ? b.y + b.h - size.h : b.y), ...size };
}

export function snapFree(b: Box, handle: Handle, dx: number, dy: number, targets: Box[], tol: number): { box: Box; guides: Guide[] } {
  const free = resizeFree(b, handle, dx, dy);
  if (!tol) return { box: free, guides: [] };
  const snap = (axis: "x" | "y", low: boolean, moves: boolean) => {
    if (!moves) return { by: 0, hit: null };
    const s = span(free, axis), at = low ? s.lo : s.lo + s.len, hit = nearest([at], targets, axis, tol);
    return { by: hit ? hit.by : Math.round(at / GRID) * GRID - at, hit };
  };
  const x = snap("x", handle.includes("w"), /[ew]/.test(handle)), y = snap("y", handle.includes("n"), /[ns]/.test(handle));
  const box = resizeFree(free, handle, x.by, y.by);
  // At the smallest size the edge stays short of what it would have snapped to
  const reached = (axis: "x" | "y", at: number) => marks(span(box, axis)).some(m => Math.abs(m - at) < 0.01);
  const guides = ([["x", x.hit], ["y", y.hit]] as const).flatMap(([axis, hit]) => (hit && reached(axis, hit.at) ? [guide(axis, hit.at, box, hit.target)] : []));
  return { box, guides };
}

/** The edge or corner of a box within `reach` of a point inside it; null is the middle, for moving */
export function handleAt(b: Box, p: { x: number; y: number }, reach: number): Handle | null {
  const rx = Math.min(reach, b.w / 4), ry = Math.min(reach, b.h / 4);
  const v = p.y <= b.y + ry ? "n" : p.y >= b.y + b.h - ry ? "s" : "";
  const h = p.x <= b.x + rx ? "w" : p.x >= b.x + b.w - rx ? "e" : "";
  return (v + h || null) as Handle | null;
}
