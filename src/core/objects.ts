/**
 * Free objects of a map file (free-media, web-on-map) and arrows (map-arrows): reading and writing their block,
 * attaching objects to nodes, and where they are on the map. Pure functions: (text, operation) → new text, as in edit.ts.
 */
import type { Box } from "./layout";
import { parse, splitLines, type MindNode } from "./parse";
import { lift, putBack } from "./object-block";
import { nodeAt, setNodeId, type EditResult, type Path } from "./edit";
import { readArrow, ROOT_END, type Heads, type MapArrow } from "./arrows";
import { isWeb, webLink } from "./web";

export interface MapObject {
  id: string;
  /** Path to resolve, as written in the block's link, or a web address */
  link: string;
  /** Centre, from the root's centre, or from the node's when attached (decision 5) */
  x: number; y: number; w: number; h: number;
  /** Id of the node it is attached to */
  node: string | null;
}

/** An end of an arrow, as the user picked it */
export type ArrowEnd = { path: Path; expect: string } | { object: string };

interface Place { x: number; y: number; w: number; h: number }
export type ObjectOp =
  | { type: "addObjects"; items: (Place & { link: string })[] }
  | ({ type: "setObject"; id: string } & Place)
  | { type: "removeObject"; id: string }
  | { type: "attachObject"; id: string; path: Path; expect: string; x: number; y: number }
  | { type: "detachObject"; id: string; x: number; y: number }
  | { type: "addArrow"; from: ArrowEnd; to: ArrowEnd }
  | { type: "setArrow"; id: string; label?: string; heads?: Heads; reverse?: boolean }
  | { type: "removeArrow"; id: string };
export const isObjectOp = (op: { type: string }): op is ObjectOp =>
  ["addObjects", "setObject", "removeObject", "attachObject", "detachObject", "addArrow", "setArrow", "removeArrow"].includes(op.type);
export type ObjectResult = EditResult | { ok: false; reason: "unreadable" };

// ── The block ───────────────────────────────────────────────────────────────

/** `head`: the lines before the JSON as written, each with the id it links, if any */
interface Block { head: { raw: string; id: string | null; link: string }[]; data: Record<string, unknown> }

const LINK = /^([\w-]+):\s*!?(?:\[\[([^\]|]+)(?:\|[^\]]*)?\]\]|\[[^\]]*\]\((?:<([^>]*)>|([^)\s]+))\))\s*$/;

function linkOf(line: string): { id: string | null; link: string } {
  const m = LINK.exec(line);
  if (!m) return { id: null, link: "" };
  if (m[2] !== undefined) return { id: m[1]!, link: m[2].trim() };
  const url = m[3] ?? m[4] ?? "";
  if (isWeb(url)) return { id: m[1]!, link: url };          // as given: "%2F" is not "/"
  try { return { id: m[1]!, link: decodeURIComponent(url) }; } catch { return { id: m[1]!, link: url }; }
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** null when the JSON cannot be read (decision 4) */
function readBlock(text: string): Block | null {
  const lines = text.split(/\r?\n/);
  const open = lines.findIndex(l => /^```json\s*$/.test(l));
  const close = lines.findIndex((l, i) => i > open && /^```\s*$/.test(l));
  if (open < 0 || close < 0) return null;
  let data: unknown;
  try { data = JSON.parse(lines.slice(open + 1, close).join("\n")); } catch { return null; }
  if (!isRecord(data)) return null;
  return { head: lines.slice(1, open).filter(l => l.trim() !== "").map(raw => ({ raw, ...linkOf(raw) })), data };
}

/** One entry per line, with no `%%` in it that would end the comment, so diffs and sync conflicts stay small (decision 2) */
function writeBlock(b: Block, eol: string): string {
  const entries = Object.entries(b.data);
  if (!entries.length && !b.head.length) return "";
  const json = entries.map(([id, v], i) =>
    `${JSON.stringify(id)}: ${JSON.stringify(v, null, 1).replace(/\n\s*/g, " ").replace(/%%/g, "\\u0025%")}${i < entries.length - 1 ? "," : ""}`);
  return ["%%mindmap-objects", ...b.head.map(h => h.raw), "```json", "{", ...json, "}", "```", "%%", ""].join(eol);
}

const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function objectsOf(b: Block): MapObject[] {
  return Object.entries(b.data).flatMap(([id, d]) => {
    const link = b.head.find(h => h.id === id)?.link;
    if (!link || !isRecord(d) || !finite(d.x) || !finite(d.y) || !finite(d.w) || !finite(d.h) || d.w <= 0 || d.h <= 0) return [];
    return [{ id, link, x: d.x, y: d.y, w: d.w, h: d.h, node: typeof d.node === "string" ? d.node : null }];
  });
}

const arrowsOf = (data: Record<string, unknown>): MapArrow[] =>
  Object.entries(data).flatMap(([id, d]) => (isRecord(d) ? readArrow(id, d) : null) ?? []);

export function readObjects(text: string): { objects: MapObject[]; arrows: MapArrow[]; broken: boolean } {
  const l = lift(splitLines(text));
  if (!l) return { objects: [], arrows: [], broken: false };
  const b = l.closed ? readBlock(l.block) : null;
  return b ? { objects: objectsOf(b), arrows: arrowsOf(b.data), broken: false } : { objects: [], arrows: [], broken: true };
}

// ── Operations ──────────────────────────────────────────────────────────────

const round = (v: number) => Math.round(v * 100) / 100;
const place = (p: Place) => ({ x: round(p.x), y: round(p.y), w: round(p.w), h: round(p.h) });

const nodesOf = (root: MindNode): MindNode[] => [root, ...root.children.flatMap(nodesOf)];
/** Whether any entry still names this node id, including data of a newer version */
const names = (data: Record<string, unknown>, id: string) => JSON.stringify(Object.values(data)).includes(JSON.stringify(id));
const firstFree = (prefix: string, taken: (id: string) => boolean) => {
  for (let i = 1; ; i++) if (!taken(prefix + i)) return prefix + i;
};

/** Take an id nothing names any more off its node's line */
function dropUnusedId(rest: string, data: Record<string, unknown>, id: string | undefined): string {
  if (!id || names(data, id)) return rest;
  const note = parse(rest, "");
  const n = nodesOf(note.root).find(x => x.id === id);
  return n ? setNodeId(note, n, null) : rest;
}

/** The id to name a node by, written on its line if it has none of its own yet */
function nodeIdFor(rest: string, data: Record<string, unknown>, path: Path, expect: string): { rest: string; id: string } | null {
  const note = parse(rest, "");
  const n = nodeAt(note.root, path);
  if (!n || (n.kind !== "root" && n.text !== expect)) return null;
  if (n.kind === "root") return { rest, id: ROOT_END };
  const all = nodesOf(note.root);
  // A line copied with its id does not own it: the first one does (free-media decision 6)
  if (n.id && all.find(x => x.id === n.id) === n) return { rest, id: n.id };
  const id = firstFree("n", x => all.some(a => a.id === x) || names(data, x));
  return { rest: setNodeId(note, n, id), id };
}

/** Remove the arrows that start or end at one of these; returns the ids at their other ends */
function dropArrows(data: Record<string, unknown>, gone: Set<string>): string[] {
  const out = arrowsOf(data).filter(a => gone.has(a.from) || gone.has(a.to));
  for (const a of out) delete data[a.id];
  return out.flatMap(a => [a.from, a.to]);
}

export function applyObjectOp(text: string, op: ObjectOp): ObjectResult {
  const lines = splitLines(text);
  const l = lift(lines);
  const b: Block | null = !l ? { head: [], data: {} } : l.closed ? readBlock(l.block) : null;
  if (!b) return { ok: false, reason: "unreadable" };
  const eol = /\r?\n/.exec(text)?.[0] ?? "\n";
  let rest = l ? l.rest : text;

  if (op.type === "addObjects") {
    for (const it of op.items) {
      const id = firstFree("m", x => x in b.data || b.head.some(h => h.id === x) || names(b.data, x));
      b.head.push({ raw: `${id}: ${isWeb(it.link) ? webLink(it.link) : `[[${it.link}]]`}`, id, link: it.link });
      b.data[id] = place(it);
    }
  } else if (op.type === "addArrow") {
    const ends: string[] = [];
    for (const end of [op.from, op.to]) {
      if ("object" in end) {
        if (!isRecord(b.data[end.object])) return { ok: false, reason: "stale" };
        ends.push(end.object);
        continue;
      }
      const got = nodeIdFor(rest, b.data, end.path, end.expect);
      if (!got) return { ok: false, reason: "stale" };
      ({ rest } = got);
      ends.push(got.id);
    }
    const [from, to] = ends as [string, string];
    if (from === to || arrowsOf(b.data).some(a => a.from === from && a.to === to)) return { ok: false, reason: "invalid" };
    b.data[firstFree("a", x => x in b.data)] = { from, to };
  } else if (op.type === "setArrow" || op.type === "removeArrow") {
    const d = b.data[op.id], a = isRecord(d) ? readArrow(op.id, d) : null;
    if (!isRecord(d) || !a) return { ok: false, reason: "stale" };
    if (op.type === "removeArrow") {
      delete b.data[op.id];
      for (const id of [a.from, a.to]) rest = dropUnusedId(rest, b.data, id);
    } else {
      const next: Record<string, unknown> = { ...d };
      if (op.reverse) {
        if (arrowsOf(b.data).some(x => x.from === a.to && x.to === a.from)) return { ok: false, reason: "invalid" };
        next.from = a.to; next.to = a.from;
      }
      const label = (op.label ?? a.label).trim(), heads = op.heads ?? a.heads;
      if (label) next.label = label; else delete next.label;
      if (heads !== "end") next.heads = heads; else delete next.heads;
      b.data[op.id] = next;
    }
  } else {
    const d = b.data[op.id];
    if (!isRecord(d)) return { ok: false, reason: "stale" };
    const was = typeof d.node === "string" ? d.node : undefined;
    switch (op.type) {
      case "setObject": b.data[op.id] = { ...d, ...place(op) }; break;
      case "removeObject":
        delete b.data[op.id];
        b.head = b.head.filter(h => h.id !== op.id);
        for (const id of [was, ...dropArrows(b.data, new Set([op.id]))]) rest = dropUnusedId(rest, b.data, id);
        break;
      case "detachObject": {
        const { node: _, ...free } = d;
        b.data[op.id] = { ...free, x: round(op.x), y: round(op.y) };
        rest = dropUnusedId(rest, b.data, was);
        break;
      }
      case "attachObject": {
        if (!op.path.length) return { ok: false, reason: "invalid" };
        const got = nodeIdFor(rest, b.data, op.path, op.expect);
        if (!got) return { ok: false, reason: "stale" };
        const { id } = got;
        ({ rest } = got);
        b.data[op.id] = { ...d, node: id, x: round(op.x), y: round(op.y) };
        if (was !== id) rest = dropUnusedId(rest, b.data, was);
        break;
      }
    }
  }
  return { ok: true, text: putBack(rest, writeBlock(b, eol), l?.sep), focus: null };
}

// ── On the map ──────────────────────────────────────────────────────────────

export interface Placed { box: Box; node: MindNode | null }
const centre = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

/** The first node carrying an id owns it */
function idOwners(root: MindNode): Map<string, MindNode> {
  const owners = new Map<string, MindNode>();
  for (const n of nodesOf(root)) if (n.id && !owners.has(n.id)) owners.set(n.id, n);
  return owners;
}

/** What an arrow's end is on the map: its box, and the node if it is one; null while it is not drawn (map-arrows decision 7) */
export function arrowEnds(root: MindNode, boxes: Map<MindNode, Box>, placed: Map<string, Placed>): (end: string) => Placed | null {
  const owners = idOwners(root);
  return end => {
    const object = placed.get(end);
    if (object) return { box: object.box, node: null };
    const node = end === ROOT_END ? root : owners.get(end), box = node && boxes.get(node);
    return node && box ? { box, node } : null;
  };
}

/** Where each object is drawn; one whose node is folded away or hidden is left out (decisions 5, 6 and 8) */
export function placeObjects(objects: MapObject[], root: MindNode, boxes: Map<MindNode, Box>): Map<string, Placed> {
  const owners = idOwners(root);
  const out = new Map<string, Placed>();
  for (const o of objects) {
    const node = (o.node && owners.get(o.node)) || null;
    const from = boxes.get(node ?? root);
    if (!from) continue;
    const c = centre(from);
    out.set(o.id, { box: { x: c.x + o.x - o.w / 2, y: c.y + o.y - o.h / 2, w: o.w, h: o.h }, node });
  }
  return out;
}

/** The x and y to store for a box, measured from another one's centre */
export function relativeTo(box: Box, from: Box): { x: number; y: number } {
  const a = centre(box), b = centre(from);
  return { x: round(a.x - b.x), y: round(a.y - b.y) };
}

/** The line joining two boxes' centres, cut at their edges; null when they overlap */
export function joinLine(a: Box, b: Box): { x1: number; y1: number; x2: number; y2: number } | null {
  if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) return null;
  const p = centre(a), q = centre(b), dx = q.x - p.x, dy = q.y - p.y;
  const reach = (box: Box) => Math.min(dx ? box.w / 2 / Math.abs(dx) : Infinity, dy ? box.h / 2 / Math.abs(dy) : Infinity);
  const s = reach(a), t = reach(b);
  return { x1: p.x + dx * s, y1: p.y + dy * s, x2: q.x - dx * t, y2: q.y - dy * t };
}

/**
 * The tree's text and the block after a node was deleted: objects attached to nodes that went with it go too
 * (decision 8), and the arrows of all of them (map-arrows decision 8).
 */
export function withoutOrphans(before: string, after: string, block: string, closed: boolean): { rest: string; block: string } {
  const b = closed ? readBlock(block) : null;
  if (!b) return { rest: after, block };
  const ids = (t: string) => new Set(nodesOf(parse(t, "").root).flatMap(n => n.id ?? []));
  const left = ids(after), gone = new Set([...ids(before)].filter(id => !left.has(id)));
  const drop = new Set(Object.entries(b.data).filter(([, d]) => isRecord(d) && typeof d.node === "string" && gone.has(d.node)).map(([id]) => id));
  const data = Object.fromEntries(Object.entries(b.data).filter(([id]) => !drop.has(id)));
  const loose = dropArrows(data, new Set([...gone, ...drop]));
  if (!drop.size && !loose.length) return { rest: after, block };
  return {
    rest: loose.reduce((t, id) => dropUnusedId(t, data, id), after),
    block: writeBlock({ head: b.head.filter(h => !h.id || !drop.has(h.id)), data }, /\r?\n/.exec(block)?.[0] ?? "\n"),
  };
}
