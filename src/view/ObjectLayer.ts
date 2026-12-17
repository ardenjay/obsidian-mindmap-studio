/**
 * Free images and videos, as HTML over the SVG map with the same pan and zoom (free-media decision 9).
 * Elements are kept and updated by object id: the map redraws on every change, and recreating a video, or moving it
 * in the DOM, would stop it. So the stacking order is a z-index, not the order of the elements.
 */
import type { Box } from "../core/layout";
import type { MediaKind } from "../core/media";
import type { Guide } from "../core/snap";

const SVG_NS = "http://www.w3.org/2000/svg";

export interface Line { x1: number; y1: number; x2: number; y2: number }
export interface DrawnObject {
  id: string;
  box: Box;
  /** Shown when the file is missing or cannot be decoded */
  name: string;
  /** null: the file is missing, or not an image or video */
  src: string | null;
  kind: MediaKind | null;
  /** The line to the node it is attached to */
  join: Line | null;
  faded: boolean;
}
interface Item { el: HTMLElement; video: HTMLVideoElement | null; key: string }

export class ObjectLayer {
  readonly el: HTMLElement;
  private readonly lines: SVGSVGElement;
  private items = new Map<string, Item>();
  private joins = new Map<string, Line>();
  private guides: Guide[] = [];
  /** Group in the map's SVG, behind the nodes, for the lines to attached objects */
  private joinGroup: SVGGElement | null = null;
  private selected: string | null = null;
  private playing: string | null = null;

  constructor(parent: HTMLElement) {
    this.el = parent.createDiv({ cls: "mindmap-studio-objects" });
    this.lines = document.createElementNS(SVG_NS, "svg");
    this.lines.addClass("mindmap-studio-object-lines");
    this.el.appendChild(this.lines);
  }

  transform(pan: { x: number; y: number }, zoom: number): void {
    this.el.setCssProps({ "--mm-pan-x": `${pan.x}px`, "--mm-pan-y": `${pan.y}px`, "--mm-zoom": String(zoom) });
  }

  /** The map was redrawn: draw the lines to nodes in this group of it */
  joinsIn(group: SVGGElement): void { this.joinGroup = group; }

  show(objects: DrawnObject[]): void {
    const keep = new Set(objects.map(o => o.id));
    for (const [id, item] of this.items) if (!keep.has(id)) this.drop(id, item);
    this.joins.clear();
    this.guides = [];
    objects.forEach((o, i) => {
      const key = `${o.kind ?? ""}|${o.src ?? ""}|${o.name}`;
      let item = this.items.get(o.id);
      if (item && item.key !== key) { this.drop(o.id, item); item = undefined; }
      if (!item) this.items.set(o.id, item = this.create(o, key));
      item.el.setCssProps({ "--mm-z": String(i + 1) });
      item.el.toggleClass("is-hidden", o.faded);
      item.el.toggleClass("is-selected", o.id === this.selected);
      this.setBox(item.el, o.box);
      if (o.join) this.joins.set(o.id, o.join);
    });
    this.drawLines();
  }

  /** Where an object is while it is dragged; the next `show` puts it where it was saved */
  move(id: string, box: Box, join: Line | null, guides: Guide[]): void {
    const item = this.items.get(id);
    if (!item) return;
    this.setBox(item.el, box);
    if (join) this.joins.set(id, join); else this.joins.delete(id);
    this.guides = guides;
    this.drawLines();
  }

  select(id: string | null): void {
    this.selected = id;
    for (const [k, item] of this.items) item.el.toggleClass("is-selected", k === id);
  }

  idAt(target: EventTarget | null): string | null {
    const el = (target as Element | null)?.closest?.(".mindmap-studio-object");
    for (const [id, item] of this.items) if (item.el === el) return id;
    return null;
  }

  /** Whether the event belongs to the controls of the video being played */
  inPlayer(target: EventTarget | null): boolean {
    return !!this.playing && target === this.items.get(this.playing)?.video;
  }

  /** Play on the map with the usual controls, which then get the mouse (decision 12); false for anything but a video */
  play(id: string): boolean {
    const item = this.items.get(id);
    if (!item?.video) return false;
    this.stop();
    this.playing = id;
    item.el.addClass("is-playing");
    item.video.controls = true;
    void item.video.play().catch(() => { /* paused again before it began, or cannot be decoded: the placeholder shows it */ });
    return true;
  }

  stop(): void {
    const item = this.playing ? this.items.get(this.playing) : undefined;
    this.playing = null;
    if (!item?.video) return;
    item.video.pause();
    item.video.controls = false;
    item.el.removeClass("is-playing");
  }

  clear(): void {
    this.selected = null;
    this.show([]);
  }

  private drop(id: string, item: Item): void {
    if (this.playing === id) this.stop();
    if (item.video) { item.video.removeAttribute("src"); item.video.load(); }   // lets go of the file
    item.el.remove();
    this.items.delete(id);
  }

  private create(o: DrawnObject, key: string): Item {
    const el = this.el.createDiv({ cls: "mindmap-studio-object" });
    const item: Item = { el, video: null, key };
    const missing = () => {
      el.empty();
      item.video = null;
      el.removeClass("is-video", "is-playing");
      el.addClass("is-missing");
      el.createSpan({ text: o.name });
    };
    if (!o.src || !o.kind) { missing(); return item; }
    if (o.kind === "image") {
      const img = el.createEl("img", { attr: { draggable: "false", alt: o.name } });
      img.onerror = missing;
      img.src = o.src;
    } else {
      const video = item.video = el.createEl("video", { attr: { preload: "metadata", playsinline: "" } });
      el.addClass("is-video");
      video.onerror = () => { if (video.getAttribute("src")) missing(); };
      // A start time makes the browser show the first frame instead of nothing
      video.src = `${o.src}#t=0.001`;
    }
    return item;
  }

  private setBox(el: HTMLElement, b: Box): void {
    el.setCssProps({ "--mm-x": `${b.x}px`, "--mm-y": `${b.y}px`, "--mm-w": `${b.w}px`, "--mm-h": `${b.h}px` });
  }

  private drawLines(): void {
    this.lines.empty();
    this.joinGroup?.empty();
    const add = (to: SVGElement | null, l: Line, cls: string) => {
      const line = document.createElementNS(SVG_NS, "line");
      for (const k of ["x1", "y1", "x2", "y2"] as const) line.setAttribute(k, String(l[k]));
      line.addClass(cls);
      to?.appendChild(line);
    };
    for (const l of this.joins.values()) add(this.joinGroup, l, "mindmap-studio-object-join");
    for (const g of this.guides) {
      add(this.lines, g.axis === "x" ? { x1: g.at, y1: g.from, x2: g.at, y2: g.to } : { x1: g.from, y1: g.at, x2: g.to, y2: g.at }, "mindmap-studio-object-guide");
    }
  }
}

/** A file's own size in pixels; null when it cannot be read, or not in time */
export function naturalSize(src: string, kind: MediaKind): Promise<{ w: number; h: number } | null> {
  return new Promise(resolve => {
    const timer = window.setTimeout(() => resolve(null), 5000);
    const done = (w: number, h: number) => { window.clearTimeout(timer); resolve(w > 0 && h > 0 ? { w, h } : null); };
    if (kind === "image") {
      const img = new Image();
      img.onload = () => done(img.naturalWidth, img.naturalHeight);
      img.onerror = () => done(0, 0);
      img.src = src;
    } else {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => done(video.videoWidth, video.videoHeight);
      video.onerror = () => done(0, 0);
      video.src = src;
    }
  });
}
