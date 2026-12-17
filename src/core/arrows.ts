/** Arrows between any two things on a map file (map-arrows): their data, and the curve they are drawn as. Pure. */
import type { Box } from "./layout";

export type Heads = "end" | "both" | "none";
/** `from` and `to`: a node id, an object id, or ROOT_END (decision 1) */
export interface MapArrow { id: string; from: string; to: string; label: string; heads: Heads }
/** The root has no line to carry an id */
export const ROOT_END = "root";

export function readArrow(id: string, d: Record<string, unknown>): MapArrow | null {
  if (typeof d.from !== "string" || typeof d.to !== "string") return null;
  return { id, from: d.from, to: d.to, label: typeof d.label === "string" ? d.label : "", heads: d.heads === "both" || d.heads === "none" ? d.heads : "end" };
}

interface Point { x: number; y: number }
export interface Route {
  from: Point; to: Point;
  /** Middle of the curve, where the label goes */
  mid: Point;
  /** Triangles at the end and at the start, tip first */
  head: Point[]; tail: Point[];
  /** Path data; with a head, the line stops inside it */
  path(heads: Heads): string;
  /** The point at t, from 0 to 1 */
  at(t: number): Point;
}

const HEAD = 10, HALF = 4.5;
const round = (v: number) => Math.round(v * 100) / 100;
const pt = (x: number, y: number): Point => ({ x: round(x), y: round(y) });
const along = (p: Point, n: Point, by: number) => pt(p.x + n.x * by, p.y + n.y * by);

/** The curve from p to q with its control points */
function curve(p: Point, c1: Point, c2: Point, q: Point): Route {
  const unit = (from: Point, to: Point) => { const d = Math.hypot(to.x - from.x, to.y - from.y) || 1; return { x: (to.x - from.x) / d, y: (to.y - from.y) / d }; };
  const n = unit(p, c1), m = unit(q, c2);                  // the way each end leaves its box
  const triangle = (tip: Point, out: Point) => {
    const base = along(tip, out, HEAD);
    return [tip, pt(base.x + out.y * HALF, base.y + out.x * HALF), pt(base.x - out.y * HALF, base.y - out.x * HALF)];
  };
  return {
    from: p, to: q,
    mid: pt((p.x + 3 * c1.x + 3 * c2.x + q.x) / 8, (p.y + 3 * c1.y + 3 * c2.y + q.y) / 8),
    head: triangle(q, m), tail: triangle(p, n),
    path: heads => {
      const s = heads === "both" ? along(p, n, HEAD - 2) : p, e = heads === "none" ? q : along(q, m, HEAD - 2);
      return `M${s.x},${s.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${e.x},${e.y}`;
    },
    at: t => {
      const u = 1 - t, f = (k: "x" | "y") => u ** 3 * p[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t ** 3 * q[k];
      return { x: f("x"), y: f("y") };
    },
  };
}

type Way = "left" | "right" | "up" | "down";
const centre = (b: Box): Point => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
/** Off the middle of the side when the other end is higher or lower, clear of the tree's own line and fold dot */
const lean = (b: Box, dy: number) => (Math.abs(dy) > b.h / 2 ? (Math.sign(dy) * b.h) / 4 : 0);
const onSide = (b: Box, right: boolean, dy: number) => pt(right ? b.x + b.w : b.x, b.y + b.h / 2 + lean(b, dy));

/** Both ends leave the same way, and the curve reaches `rise` beyond the outer one */
function around(a: Box, b: Box, way: Way, rise: number): Route {
  const dy = centre(b).y - centre(a).y;
  if (way === "left" || way === "right") {
    const right = way === "right", p = onSide(a, right, dy), q = onSide(b, right, -dy);
    const x = right ? Math.max(p.x, q.x) + rise : Math.min(p.x, q.x) - rise;
    return curve(p, pt(x, p.y), pt(x, q.y), q);
  }
  const down = way === "down", p = pt(centre(a).x, down ? a.y + a.h : a.y), q = pt(centre(b).x, down ? b.y + b.h : b.y);
  const y = down ? Math.max(p.y, q.y) + rise : Math.min(p.y, q.y) - rise;
  return curve(p, pt(p.x, y), pt(q.x, y), q);
}

/** Between the sides that face each other, or round on the `bow` side */
function direct(a: Box, b: Box, bow: "left" | "right" | null): Route {
  const ca = centre(a), cb = centre(b), dy = cb.y - ca.y;
  const gapX = Math.max(b.x - a.x - a.w, a.x - b.x - b.w), gapY = Math.max(b.y - a.y - a.h, a.y - b.y - b.h);
  if (gapX >= 0 && gapX >= Math.min(40, gapY)) {
    const right = cb.x > ca.x, reach = (right ? 1 : -1) * Math.max(24, gapX / 2);
    const p = onSide(a, right, dy), q = onSide(b, !right, -dy);
    return curve(p, pt(p.x + reach, p.y), pt(q.x - reach, q.y), q);
  }
  if (gapY >= 0 && (!bow || gapX >= 0)) {
    const down = dy > 0, reach = (down ? 1 : -1) * Math.max(12, gapY / 2);
    const p = pt(ca.x, down ? a.y + a.h : a.y), q = pt(cb.x, down ? b.y : b.y + b.h);
    return curve(p, pt(p.x, p.y + reach), pt(q.x, q.y - reach), q);
  }
  return around(a, b, bow ?? "right", Math.min(120, 40 + Math.abs(dy) * 0.2));
}

/** How far the curve leaves straight out of each end, when looking for a way round */
const REACHES = [30, 60, 110, 180, 270, 400];
const STEPS = 24;
const ways = (b: Box): { from: Point; out: Point }[] => {
  const c = centre(b);
  return [{ from: pt(c.x, b.y), out: { x: 0, y: -1 } }, { from: pt(c.x, b.y + b.h), out: { x: 0, y: 1 } },
          { from: pt(b.x, c.y), out: { x: -1, y: 0 } }, { from: pt(b.x + b.w, c.y), out: { x: 1, y: 0 } }];
};

/**
 * A curve leaving each box from the side that faces the other (decision 4). `bow`: for boxes above one another with
 * something between them, such as siblings, the side to go round on. An arrow is drawn behind the nodes, so when
 * others are in the way it goes round them instead: the shortest curve, with each box it still crosses counting as a
 * detour, and more so one that would hide the label.
 */
export function arrowRoute(a: Box, b: Box, bow: "left" | "right" | null, others: Box[] = []): Route {
  const first = direct(a, b, bow);
  if (!others.length) return first;
  const inside = (o: Box, p: Point) => p.x > o.x - 3 && p.x < o.x + o.w + 3 && p.y > o.y - 3 && p.y < o.y + o.h + 3;
  /** Null when it cannot cost less than `limit` */
  const look = (r: Route, limit: number) => {
    const points = Array.from({ length: STEPS + 1 }, (_, i) => r.at(i / STEPS));
    let cost = 0, crossed = 0;
    for (let i = 0; i < STEPS; i++) cost += Math.hypot(points[i + 1]!.x - points[i]!.x, points[i + 1]!.y - points[i]!.y);
    const middle = points[STEPS / 2]!;
    const cross = (o: Box, among: Point[]) => {
      if (!among.some(p => inside(o, p))) return;
      crossed++;
      cost += inside(o, middle) ? 600 : 200;
    };
    // Back through its own boxes looks wrong too
    for (const o of [a, b]) cross(o, points.slice(3, -3));
    for (const o of others) { if (cost >= limit) return null; cross(o, points); }
    return cost < limit ? { r, cost, crossed } : null;
  };
  let best = look(first, Infinity)!;
  if (!best.crossed) return first;
  for (const p of ways(a)) {
    for (const q of ways(b)) {
      for (const i of REACHES) {
        for (const j of REACHES) best = look(curve(p.from, along(p.from, p.out, i), along(q.from, q.out, j), q.from), best.cost) ?? best;
      }
    }
  }
  return best.r;
}
