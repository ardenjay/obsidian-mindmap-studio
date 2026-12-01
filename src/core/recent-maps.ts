/**
 * The last zoom, position and folds of each note's map in this Obsidian session (remember-map-per-note), so a
 * link reopens a map as the user left it. History entries keep their own state; this covers new entries.
 */
import type { MapState } from "./mapstate";

const copy = (s: MapState): MapState => ({
  ...(s.zoom !== undefined ? { zoom: s.zoom } : {}),
  ...(s.pan ? { pan: { x: s.pan.x, y: s.pan.y } } : {}),
  folds: [...s.folds],
});

export class RecentMaps {
  /** Insertion order is recency: the first entry was remembered longest ago (decision 1) */
  private states = new Map<string, MapState>();

  constructor(private readonly limit = 100) {}

  remember(path: string, state: MapState): void {
    this.states.delete(path);
    this.states.set(path, copy(state));
    while (this.states.size > this.limit) this.states.delete(this.states.keys().next().value!);
  }

  recall(path: string): MapState | null {
    const s = this.states.get(path);
    return s ? copy(s) : null;
  }

  rename(from: string, to: string): void {
    const s = this.states.get(from);
    if (!s) return;
    this.states.delete(from);
    this.states.set(to, s);
  }

  forget(path: string): void {
    this.states.delete(path);
  }
}
