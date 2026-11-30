/**
 * Callout geometry (callouts decisions 2 and 3): where a node's speech bubble sits and the tail that points at
 * the node. Pure, so it can be tested without a DOM.
 */
import type { Box } from "./layout";

/** Smaller than the deepest node text (13.5px), so a callout reads as a side note; scaled like the nodes */
export const CALLOUT_FONT = 11;
export const CALLOUT_H = 22;
export const CALLOUT_PAD_X = 7;
/** Space between the node and a callout that has not been moved */
export const CALLOUT_GAP = 28;
/** Width of the tail where it leaves the bubble */
const TAIL_BASE = 10;

export interface Point { x: number; y: number }
export interface Offset { dx: number; dy: number }
export interface CalloutShape { box: Box; tail: [Point, Point, Point] | null }

/** Size of a callout box for text of this width, at the font size setting's scale */
export function calloutSize(textWidth: number, scale = 1): { w: number; h: number } {
  return { w: textWidth + Math.round(CALLOUT_PAD_X * scale) * 2, h: Math.round(CALLOUT_H * scale) };
}

/** Offset of a callout that has not been moved: centred above the node */
export function defaultCalloutOffset(node: Box, size: { w: number; h: number }): Offset {
  return { dx: 0, dy: -(node.h / 2 + CALLOUT_GAP + size.h / 2) };
}

const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * The callout box, centred at the node centre plus the offset, and its tail: a triangle from a base across the line
 * between the two centres (at the callout centre, hidden under the box) to a tip on the node's border. No tail when
 * the boxes overlap.
 */
export function calloutShape(node: Box, size: { w: number; h: number }, off: Offset): CalloutShape {
  const cx = node.x + node.w / 2, cy = node.y + node.h / 2;
  const qx = cx + off.dx, qy = cy + off.dy;
  const box = { x: qx - size.w / 2, y: qy - size.h / 2, w: size.w, h: size.h };
  if (overlaps(box, node)) return { box, tail: null };
  const { dx, dy } = off;
  const t = Math.min(dx ? node.w / 2 / Math.abs(dx) : Infinity, dy ? node.h / 2 / Math.abs(dy) : Infinity);
  const tip = { x: cx + dx * t, y: cy + dy * t };
  const len = Math.hypot(dx, dy);
  const nx = (-dy / len) * (TAIL_BASE / 2), ny = (dx / len) * (TAIL_BASE / 2);
  return { box, tail: [{ x: qx + nx, y: qy + ny }, tip, { x: qx - nx, y: qy - ny }] };
}
