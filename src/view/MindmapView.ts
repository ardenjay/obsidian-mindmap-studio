/**
 * 心智圖 view：把 core 的純函式接到 Obsidian 與 DOM 上。
 *
 * 這一層刻意保持薄：剖析（parse）、編輯（applyEdit）、版面（layout）、按鍵（keyToAction）、
 * 狀態延續（carryOver）都在 core 裡有測試；這裡只負責讀寫檔、量字寬、畫 SVG、接事件。
 */
import { FileView, MarkdownView, Menu, Notice, Scope, TFile, normalizePath, type HoverParent, type HoverPopover, type ViewStateResult, type WorkspaceLeaf } from "obsidian";
import { displayText, taskPrefix } from "../core/display";
import { dropSide, findSlot, slotKey } from "../core/dropzone";
import { applyEditCore, dropCheck, sidesAfterEdit, type DropPosition, type EditOp, type Path } from "../core/edit";
import { History } from "../core/history";
import { CALLOUT_FONT, calloutShape, calloutSize, defaultCalloutOffset, type Offset } from "../core/callout";
import { keyToAction, navigate, onMap, type Action } from "../core/keymap";
import { EDGE_FONT, edgeLabelBox, edgeLabelHoles, edgeLabelSpace, edgeMaskRegion, layout, type Box } from "../core/layout";
import { findLinks, labelSegments, nodeForSubpath, type Link } from "../core/links";
import { findMath, mathSize } from "../core/math";
import { FOOTNOTE_SCALE, findFootnotes, footnoteDefs } from "../core/footnotes";
import { imageBox, imageEmbed, pastedImageName, stackNode, withWidth, type ImagePlace } from "../core/images";
import { LinkSuggest } from "./LinkSuggest";
import { MathRenderer } from "./MathRenderer";
import { NOTE_LINK, NOTE_MARK, noteFileName, noteLinkpath, uniqueNotePath } from "../core/notes";
import { offMap, parse, splitLines, type MindNode } from "../core/parse";
import { sectionRange, sourceLine, subtreeMarkdown } from "../core/selection";
import { asMarkdown } from "./open-map-files";
import { flashLines } from "./flash-effects";
import type { EditorView } from "@codemirror/view";
import { isMapFrontmatter, isMapText } from "../core/map-file";
import { mediaBox, mediaKind, type MediaKind } from "../core/media";
import { applyObjectOp, arrowEnds, isObjectOp, joinLine, placeObjects, readObjects, relativeTo, type ArrowEnd, type MapObject, type ObjectOp, type Placed } from "../core/objects";
import { arrowRoute, type Heads, type MapArrow } from "../core/arrows";
import { handleAt, snapFree, snapMove, snapResize } from "../core/snap";
import { cardText, isWeb, webAddress, webBox, webSrc } from "../core/web";
import { MediaModal } from "./MediaModal";
import { WebModal } from "./WebModal";
import { naturalSize, ObjectLayer, type DrawnObject } from "./ObjectLayer";
import { mapState, readMapState, ZOOM_MAX, ZOOM_MIN } from "../core/mapstate";
import { RecentMaps } from "../core/recent-maps";
import { previewDrop, withPlaceholder } from "../core/preview";
import { DEFAULT_SETTINGS, fitTransform, fontScale, gapsFor, tiersFor, type Settings, type Tier, type TierStyle } from "../core/appearance";
import { readSides, type Sides } from "../core/sides";
import { carryOver, foldable, keyOf, pathOf, shownAncestor } from "../core/state";
import { addTag, findTags, removeTag, tagColour } from "../core/tags";
import { TagModal } from "./TagModal";
import { ColourModal } from "./ColourModal";

export const VIEW_TYPE = "mindmap-studio-view";

/** A piece of a label with math: a text run (maybe a link), or a rendered formula with its size in px */
interface LabelPiece { text: string; link?: number; footnote?: string; math?: { el: HTMLElement; w: number; h: number } }
/** Space above and below a formula taller than the node's text (node-math decision 5) */
const MATH_PAD_Y = 8;
const XHTML_NS = "http://www.w3.org/1999/xhtml";

const SVG_NS = "http://www.w3.org/2000/svg";
/**
 * 字級、留白、間距由設定算出（core/appearance）。量字寬用 tiersFor 的數字，畫出來用 CSS 乘 --mm-scale；
 * 兩邊不同的話卡片會比字窄或寬（e2e 有檢查）。
 */
const DRAG_THRESHOLD = 4;
/** Free objects (free-media): how close, in screen pixels, an edge snaps and can be grabbed for resizing */
const SNAP_REACH = 6, EDGE_REACH = 8;
const UNREADABLE = "The data for images, web pages and arrows in this map file cannot be read, so it is not changed. Open the file as Markdown to repair the block at its end.";
/** 原位置橙色小標記的大小 */
const PLACEHOLDER = { w: 36, h: 14 };

/** View state: the note, an optional heading to reveal, and saved zoom, pan and folds (remember-map-view) */
interface ViewState { file?: string; subpath?: string; zoom?: number; pan?: { x: number; y: number }; folds?: string[] }

/** Hover-link source id (registered in main.ts) */
export const HOVER_SOURCE = "mindmap-studio";

let maskSeq = 0;

/**
 * A file view of its note (mindmap-file-view): Obsidian treats the tab as that note, so the active file,
 * file menu, rename and delete follow it. Not a TextFileView: writes go through vault.process so
 * untouched lines stay byte-identical (design decision 1).
 */
export class MindmapView extends FileView implements HoverParent {
  hoverPopover: HoverPopover | null = null;
  /** A map always shows a note; deleting the note closes the tab */
  allowNoFile = false;
  /** 最近一次讀到的筆記原文：拖曳預覽用它跑 applyEdit */
  private text = "";
  /** frontmatter 記錄的第一層左右固定（pinned-sides） */
  private sides: Sides = { left: [], right: [] };
  private root: MindNode | null = null;
  private boxes = new Map<MindNode, Box>();
  /** The layer callouts are drawn in; a dragged callout is redrawn there (callouts decision 6) */
  private calloutLayer: SVGGElement | null = null;
  /** The pane beside the map that node notes open in, while it is still open (node-notes decision 6) */
  private noteLeaf: WorkspaceLeaf | null = null;
  private collapsed = new Set<MindNode>();
  /** Nodes picked with Shift + click, to tag together (tag-colours decision 4) */
  private picked = new Set<MindNode>();
  /** New texts of nodes a tag edit is changing, so their folds and picks carry over the reload */
  private retext = new Map<MindNode, string>();
  private selected: MindNode | null = null;
  /** Free images and videos, only on map files (free-media decision 1) */
  private isMap = false;
  private objects: MapObject[] = [];
  private placed = new Map<string, Placed>();
  private layer: ObjectLayer | null = null;
  private selectedObject: string | null = null;
  /** The object whose node the next click picks */
  private attaching: string | null = null;
  /** Arrows between any two things, only on map files (map-arrows decision 2) */
  private arrows: MapArrow[] = [];
  private selectedArrow: string | null = null;
  /** Where the arrow starts whose other end the next click picks */
  private arrowFrom: ArrowEnd | null = null;
  private arrowLayer: SVGGElement | null = null;
  /** Middle of each drawn arrow, where its label and the label's editor sit */
  private arrowMid = new Map<string, { x: number; y: number }>();
  /** Pointer position in the window, while it is over the map; pasted images go there */
  private pointer: { x: number; y: number } | null = null;
  private toldUnreadable = false;
  private history = new History();

  private svg!: SVGSVGElement;
  private stage!: SVGGElement;
  /** Id of this view's edge mask; unique so two open maps never share one */
  private readonly maskId = `mindmap-studio-edge-mask-${++maskSeq}`;
  private pan = { x: 40, y: 0 };
  private zoom = 1;
  private centered = false;
  private input: HTMLInputElement | null = null;
  /** Hidden, selectable copy of the selected node's Markdown: the page selection others read (node-selection-text) */
  private selText: HTMLElement | null = null;
  private measureCtx = document.createElement("canvas").getContext("2d")!;

  private settings: Settings = DEFAULT_SETTINGS;
  private tiers = tiersFor("medium");
  private gaps = gapsFor("normal");

  /**
   * @param memory the plugin's last map state per note, shared by all views (remember-map-per-note decision 2)
   */
  constructor(leaf: WorkspaceLeaf, private readonly getSettings: () => Settings = () => DEFAULT_SETTINGS,
              private readonly memory: RecentMaps = new RecentMaps(),
              /** Saves settings and redraws every open map; a tag colour chosen on the map goes here (tag-colours decision 6) */
              private readonly saveSettings: (patch: Partial<Settings>) => Promise<void> = async () => {}) {
    super(leaf);
    // Navigable: following a link in the same tab is recorded in the tab's Back/Forward history
    this.navigation = true;
    // A navigable view makes Obsidian's F2 ("Rename file") apply to it; F2 here renames the node
    this.scope = new Scope(this.app.scope);
    this.scope.register([], "F2", e => { if (this.input) return true; this.onKey(e); return false; });
    this.loadSettings();
  }

  private loadSettings(): void {
    this.settings = this.getSettings();
    this.tiers = tiersFor(this.settings.fontSize);
    this.gaps = gapsFor(this.settings.spacing);
    const el = this.contentEl;
    el.removeClass("mm-theme-business", "mm-theme-accent", "mm-theme-colorful");
    el.addClass(`mm-theme-${this.settings.theme}`);
    el.setCssProps({ "--mm-scale": String(fontScale(this.settings.fontSize)) });
  }

  /** 設定變更時由外掛呼叫：重新套用並重畫（重新置中／縮放） */
  applySettings(): void {
    this.loadSettings();
    this.centered = false;
    this.render();
  }

  getViewType(): string { return VIEW_TYPE; }
  getDisplayText(): string { return this.file ? `Mindmap: ${this.file.basename}` : "Mindmap"; }
  getIcon(): string { return "git-fork"; }

  /** FileView resolves `state.file` and swaps notes via onUnloadFile / onLoadFile (mindmap-file-view decision 3) */
  async setState(state: ViewState, result: ViewStateResult): Promise<void> {
    const prev = this.file;
    await super.setState(state, result);
    // Same view type, different note: tell Obsidian to record Back/Forward history (it skips popstate itself)
    if (prev && this.file && prev !== this.file) result.history = true;
    this.restoreMapState(state);
    if (state.subpath) this.reveal(state.subpath);
  }

  /** Zoom, pan and folds ride along with the file in history entries and workspace.json (remember-map-view) */
  getState(): Record<string, unknown> {
    return { ...super.getState(), ...this.mapStateNow() };
  }

  private mapStateNow() { return mapState(this.zoom, this.pan, this.keysOf(this.collapsed)); }

  /** After the note loaded: put back saved folds and, if both are valid, zoom and pan (no re-centring) */
  private restoreMapState(state: unknown): void {
    const saved = readMapState(state);
    if (saved.folds.length && this.root) this.collapsed = carryOver(new Set(saved.folds), this.root);
    if (saved.zoom !== undefined && saved.pan) {
      this.zoom = saved.zoom;
      this.pan = saved.pan;
      this.centered = true;
    }
    if (saved.folds.length || saved.pan) this.render();
  }

  /** Pan, zoom or folds changed: let Obsidian save the workspace (debounced) so a restart sees them */
  private saveLayout(): void {
    if (this.file) this.memory.remember(this.file.path, this.mapStateNow());
    this.app.workspace.requestSaveLayout();
  }

  /** A new note: start from a clean map (no undo history, folds or selection carried over) */
  async onLoadFile(_file: TFile): Promise<void> {
    this.history.clear();
    this.collapsed.clear();
    this.picked.clear();
    this.selected = null;
    this.centered = false;
    this.root = null;
    this.selectedObject = null;
    this.selectedArrow = null;
    this.toldUnreadable = false;
    this.setAttaching(null);
    this.setArrowFrom(null);
    await this.reload();
  }

  async onUnloadFile(file: TFile): Promise<void> {
    // Before leaving: a link back here reopens the map as it is now (remember-map-per-note decision 3)
    this.memory.remember(file.path, this.mapStateNow());
    this.root = null;
    this.stage?.empty();
    this.layer?.clear();
  }

  /**
   * FileView tracks the new path and tab title; the root shows the note's name, so it follows too.
   * Obsidian calls this for every rename in the vault, so other files are ignored (fix-rename-root).
   */
  async onRename(file: TFile): Promise<void> {
    await super.onRename(file);
    if (file !== this.file) return;
    if (this.root) this.root.text = file.basename;
    this.render();
  }

  async onOpen(): Promise<void> {
    const el = this.contentEl;
    el.empty();
    el.addClass("mindmap-studio");
    this.loadSettings();
    el.tabIndex = 0;
    this.svg = document.createElementNS(SVG_NS, "svg");
    this.svg.addClass("mindmap-studio-svg");
    this.stage = document.createElementNS(SVG_NS, "g");
    this.svg.appendChild(this.stage);
    el.appendChild(this.svg);
    this.layer = new ObjectLayer(el);
    this.selText = el.createDiv({ cls: "mindmap-studio-seltext", attr: { "aria-hidden": "true" } });
    // In the tab's header, beside its ⋮ menu (fold-all-commands decision 3); added right to left
    this.addAction("chevrons-down-up", "Collapse all", () => this.collapseAll());
    this.addAction("chevrons-up-down", "Expand all", () => this.expandAll());

    this.registerDomEvent(el, "keydown", e => this.onKey(e));
    this.registerDomEvent(el, "paste", e => this.onPaste(e));
    this.registerDomEvent(el, "dragover", e => this.onFileDragOver(e));
    this.registerDomEvent(el, "drop", e => this.onFileDrop(e));
    this.registerDomEvent(el, "mousemove", e => { this.pointer = { x: e.clientX, y: e.clientY }; });
    this.registerDomEvent(el, "mouseleave", () => { this.pointer = null; });
    this.registerDomEvent(this.layer.el, "wheel", e => this.onWheel(e), { passive: false });
    this.registerDomEvent(this.layer.el, "mousedown", e => this.onObjectDown(e));
    this.registerDomEvent(this.layer.el, "mousemove", e => this.onObjectHover(e));
    this.registerDomEvent(this.layer.el, "contextmenu", e => this.onObjectMenu(e));
    // registerDomEvent 只收 HTMLElement；SVG 的事件自己掛，並登記在卸載時拿掉
    const wheel = (e: WheelEvent) => this.onWheel(e);
    const down = (e: MouseEvent) => this.onMouseDown(e);
    const menu = (e: MouseEvent) => this.onContextMenu(e);
    this.svg.addEventListener("wheel", wheel, { passive: false });
    this.svg.addEventListener("mousedown", down);
    this.svg.addEventListener("contextmenu", menu);
    this.register(() => {
      this.svg.removeEventListener("wheel", wheel);
      this.svg.removeEventListener("mousedown", down);
      this.svg.removeEventListener("contextmenu", menu);
    });

    // 與筆記同步：任何來源的修改都重新剖析重畫（design.md 決策 6）
    this.registerEvent(this.app.vault.on("modify", f => { if (f === this.file) void this.reload(); }));
    // Link targets created, renamed or deleted elsewhere: redraw if a link's resolved state changed
    this.registerEvent(this.app.metadataCache.on("resolved", () => {
      if (this.dragging || !this.root) return;
      const sig = this.linkSignature();
      if (sig !== this.linkSig) this.render();
    }));
    // A file placed on the map was deleted or came back: no note changed, so "resolved" need not follow (free-media)
    const media = () => window.setTimeout(() => { if (!this.dragging && this.root && this.mediaSignature() !== this.mediaSig) this.render(); });
    this.registerEvent(this.app.vault.on("delete", media));
    this.registerEvent(this.app.vault.on("create", media));
    // Rename and delete of the note itself are handled by FileView (onRename; allowNoFile = false closes the tab)
  }

  /** The tab got a size, perhaps its first: web pages may have come into view */
  onResize(): void { this.layer?.loadSoon(); }

  async onClose(): Promise<void> {
    this.input?.remove();
    this.layer?.clear();
  }

  // ── 讀檔與重畫 ──────────────────────────────────────────────────────────────

  private async reload(): Promise<void> {
    if (!this.file || !this.stage) return;
    const text = await this.app.vault.read(this.file);
    this.text = text;
    this.sides = readSides(text);
    const old = this.root;
    const foldKeys = old ? this.keysOf(this.collapsed) : new Set<string>();
    const selKeys = old && this.selected ? this.keysOf(new Set([this.selected])) : new Set<string>();
    const pickKeys = old ? this.keysOf(this.picked) : new Set<string>();
    this.retext.clear();
    this.root = parse(text, this.file.basename).root;
    this.footnotes = footnoteDefs(text);
    this.isMap = isMapText(text);
    const read = this.isMap ? readObjects(text) : { objects: [], arrows: [], broken: false };
    this.objects = read.objects;
    this.arrows = read.arrows;
    if (read.broken && !this.toldUnreadable) new Notice(UNREADABLE);
    this.toldUnreadable = read.broken;
    if (!this.objects.some(o => o.id === this.selectedObject)) this.selectedObject = null;
    if (!this.arrows.some(a => a.id === this.selectedArrow)) this.selectedArrow = null;
    this.collapsed = carryOver(foldKeys, this.root);
    this.picked = carryOver(pickKeys, this.root);
    this.selected = [...carryOver(selKeys, this.root)][0] ?? null;
    // A node hidden meanwhile (e.g. from the editor) cannot stay selected: keys would act on it unseen
    if (this.selected) this.selected = shownAncestor(this.root, this.selected, this.isHiddenNow);
    this.render();
    // Only re-select if the page selection is still ours: the note may be changing in an editor that has it
    this.syncSelectionText(this.ownsPageSelection());
  }

  private keysOf(nodes: Set<MindNode>): Set<string> {
    const out = new Set<string>();
    for (const n of nodes) {
      const p = this.root && pathOf(this.root, n);
      const text = this.retext.get(n);
      if (p) out.add(keyOf(p, text === undefined ? n : { ...n, text }));
    }
    return out;
  }

  private label(n: MindNode): string {
    return taskPrefix(n.task) + (displayText(n.text) || " ");
  }

  /** 預覽樹裡的佔位節點（原位置的橙色小標記） */
  private placeholder: MindNode | null = null;
  /** 每個節點屬於第幾個第一層分支（彩色分支主題） */
  private branch = new Map<MindNode, number>();
  /** 目前畫的這棵樹每個節點的層級（根 0、第一層 1）；每次 draw 重算 */
  private depth = new Map<MindNode, number>();
  /** Show hidden nodes, faded (hide-nodes decision 4); per tab, off when it opens */
  private showHidden = false;
  /** Hidden nodes and everything under them, in the tree being drawn */
  private faded = new Set<MindNode>();
  /** Left out of the map right now (hide-nodes decision 3) */
  private isHiddenNow = (n: MindNode): boolean => offMap(n) && !this.showHidden;
  /** Children the map shows */
  private shownChildren(n: MindNode): MindNode[] { return n.children.filter(c => !this.isHiddenNow(c)); }

  private tierOf(n: MindNode): Tier {
    const d = this.depth.get(n) ?? 2;
    return d === 0 ? "root" : d === 1 ? "d1" : "deep";
  }

  private measure(n: MindNode): { w: number; h: number } {
    if (n === this.placeholder) return PLACEHOLDER;
    const size = this.textSize(n);
    const st = this.stackOf(n, size);
    return st ? { w: st.w, h: st.h } : size;
  }

  /** The node's box without its image: the label (with formulas and footnotes), badges and padding */
  private textSize(n: MindNode): { w: number; h: number } {
    const t = this.tiers[this.tierOf(n)], font = this.nodeFont(t);
    const badge = (findLinks(n.text).length ? this.badgeWidth(t.size) : 0) + (n.note ? this.badgeWidth(t.size) : 0);
    const pieces = this.labelPieces(n, t.size);
    if (!pieces) {
      // Web addresses keep their `_` and `*`, which displayText would strip (node-web-links decision 3)
      const textW = findFootnotes(n.text).length || findLinks(n.text).length
        ? labelSegments(n.text).reduce((sum, seg) => sum + this.runWidth(seg, font), this.textWidth(taskPrefix(n.task), font))
        : this.textWidth(this.label(n), font);
      return { w: Math.ceil(textW) + badge + t.padX * 2, h: t.h };
    }
    const textW = (p: LabelPiece) => (p.math ? p.math.w : this.runWidth(p, font));
    const tallest = Math.max(0, ...pieces.map(p => p.math?.h ?? 0));
    return {
      w: Math.ceil(pieces.reduce((sum, p) => sum + textW(p), 0)) + badge + t.padX * 2,
      h: Math.max(t.h, Math.ceil(tallest) + MATH_PAD_Y),
    };
  }

  /** Footnote text by label, from the note's "[^label]: …" lines (node-footnotes decision 2) */
  private footnotes = new Map<string, string>();

  /** CSS font for text of a size and weight in the view's interface font (extract-math-renderer decision 2) */
  private font(size: number, weight: number | string = 400): string {
    return `${weight} ${size}px ${getComputedStyle(this.contentEl).fontFamily}`;
  }
  private nodeFont(t: TierStyle): string { return this.font(t.size, t.weight); }

  /** The font measureCtx was last given by textWidth; reading ctx.font back gives a normalised string */
  private measuredFont = "";
  /** Width of text in a font; every caller names its font, so none depends on what was measured before */
  private textWidth(text: string, font: string): number {
    if (font !== this.measuredFont) { this.measureCtx.font = font; this.measuredFont = font; }
    return this.measureCtx.measureText(text).width;
  }

  /** Width of a label run in the label's font; a footnote reference is drawn smaller (node-footnotes decision 5) */
  private runWidth(seg: { text: string; footnote?: string }, font: string): number {
    const w = this.textWidth(seg.text, font);
    return seg.footnote === undefined ? w : w * FOOTNOTE_SCALE;
  }

  /** Add a label run to a <text>: plain, a link tspan, or a superscript footnote reference with its text on hover */
  /** The first tag of a node that tag colours apply to, or null */
  private tagOf(n: MindNode): string | null {
    if (!this.settings.tagColours || n.kind === "root" || n === this.placeholder) return null;
    return findTags(n.text)[0]?.tag ?? null;
  }

  private appendRun(text: SVGTextElement, seg: { text: string; link?: number; footnote?: string }, links: Link[]): void {
    if (seg.link === undefined && seg.footnote === undefined) {
      // Tags in the plain text take the node's tag colour
      const tags = this.settings.tagColours ? findTags(seg.text) : [];
      let last = 0;
      for (const s of tags) {
        if (s.index > last) text.appendChild(document.createTextNode(seg.text.slice(last, s.index)));
        const span = document.createElementNS(SVG_NS, "tspan");
        span.addClass("mindmap-studio-tag");
        span.textContent = s.raw;
        text.appendChild(span);
        last = s.index + s.raw.length;
      }
      if (last < seg.text.length || !tags.length) text.appendChild(document.createTextNode(seg.text.slice(last)));
      return;
    }
    const span = document.createElementNS(SVG_NS, "tspan");
    span.textContent = seg.text;
    if (seg.link !== undefined) {
      span.addClass("mindmap-studio-link");
      if (this.unresolved(links[seg.link]!)) span.addClass("is-unresolved");
    } else {
      span.addClass("mindmap-studio-footnote");
      const def = this.footnotes.get(seg.footnote!);
      if (def === undefined) span.addClass("is-unresolved");
      else {
        const tip = document.createElementNS(SVG_NS, "title");
        tip.textContent = def;
        span.appendChild(tip);
      }
    }
    text.appendChild(span);
  }

  /** Formulas in labels, drawn with Obsidian's MathJax (extract-math-renderer decision 1) */
  private math = new MathRenderer(() => this.contentEl, () => this.render());

  /** The label as text runs and rendered formulas; null when it has no formula to draw (node-math decision 4) */
  private labelPieces(n: MindNode, size: number): LabelPiece[] | null {
    if (!findMath(n.text).length) return null;
    const out: LabelPiece[] = [];
    const box = taskPrefix(n.task);
    if (box) out.push({ text: box });
    let any = false;
    for (const seg of labelSegments(n.text)) {
      if (seg.math === undefined) { out.push({ text: seg.text, link: seg.link, footnote: seg.footnote }); continue; }
      const f = this.math.get(seg.math);
      if (f) { out.push({ text: seg.text, math: { el: f.el, ...mathSize(f.em, size) } }); any = true; }
      else out.push({ text: seg.text });
    }
    return any ? out : null;
  }

  // ── Node images (node-images) ────────────────────────────────────────────────

  /** Natural sizes of loaded images, keyed by path and mtime; "loading" / "error" while unknown (decision 3) */
  private imageSizes = new Map<string, { w: number; h: number } | "loading" | "error">();
  private imageRedraw = 0;

  private imageFile(n: MindNode): TFile | null {
    if (!n.image) return null;
    const f = this.app.metadataCache.getFirstLinkpathDest(n.image.linkpath, this.file?.path ?? "");
    return f instanceof TFile ? f : null;
  }

  /** Virtual proxy: the natural size when known; otherwise null, and start loading, redrawing once it is known */
  private naturalSize(f: TFile): { w: number; h: number } | null {
    const key = `${f.path}@${f.stat.mtime}`;
    const got = this.imageSizes.get(key);
    if (got === "loading" || got === "error") return null;
    if (got) return got;
    this.imageSizes.set(key, "loading");
    const img = new Image();
    const done = (v: { w: number; h: number } | "error") => {
      this.imageSizes.set(key, v);
      if (this.imageRedraw) return;
      this.imageRedraw = window.requestAnimationFrame(() => { this.imageRedraw = 0; if (!this.dragging) this.render(); });
    };
    img.onload = () => done({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => done("error");
    img.src = this.app.vault.getResourcePath(f);
    return null;
  }

  /** Box layout of a node with an image: its size and where the image and the text row go; null without an image */
  private stackOf(n: MindNode, text: { w: number; h: number }) {
    if (!n.image || n === this.placeholder) return null;
    const f = this.imageFile(n);
    const img = imageBox(f ? this.naturalSize(f) : null, n.image.width);
    const pad = this.tiers[this.tierOf(n)].padX;
    return { img, ...stackNode(text, img, n.image.place, n.text !== "" || n.task !== null, pad) };
  }

  /** Width the label on the line into n needs in the layout (edge-labels decision 4); 0 without a label */
  private edgeWidth(n: MindNode): number {
    if (!n.edge) return 0;
    return edgeLabelSpace(this.edgeTextWidth(n.edge));
  }

  /** Midpoint of each drawn parent→child line, keyed by the child; where labels and their editor sit */
  private edgeMid = new Map<MindNode, { x: number; y: number }>();

  /** Space for the ↗ badge: a gap plus the glyph (drawn at 0.9em, see styles.css) */
  private badgeWidth(size: number): number { return Math.ceil(size * 1.25); }

  /** Which links currently resolve, as drawn; lets "resolved" events skip needless redraws */
  private linkSig = "";
  private dragging = false;

  private linkSignature(): string {
    const out: string[] = [];
    const walk = (n: MindNode) => {
      for (const l of findLinks(n.text)) out.push(l.url ?? this.resolve(l)?.path ?? "?");
      // Note links too, so the 📝 icon fades when its note goes away elsewhere (fix-node-note-edits decision 4)
      if (n.note) out.push(`📝${this.noteFile(n)?.path ?? "?"}`);
      n.children.forEach(walk);
    };
    if (this.root) walk(this.root);
    return out.join("|");
  }

  private render(): void {
    if (!this.root || !this.stage) return;
    this.linkSig = this.linkSignature();
    this.boxes = this.draw(this.root, n => this.collapsed.has(n), {});
  }

  /**
   * 排版並畫出一棵樹。平常畫 this.root；拖曳預覽時畫「放下後的樹」，
   * preview 裡的節點以預覽色呈現、dropNo 標成不可放置。
   */
  private draw(root: MindNode, isCollapsed: (n: MindNode) => boolean,
               marks: { preview?: Set<MindNode>; dropNo?: MindNode | null }, sides: Sides = this.sides): Map<MindNode, Box> {
    this.stage.empty();
    this.depth = new Map();
    this.faded = new Set();
    const walk = (n: MindNode, d: number, hidden: boolean) => {
      this.depth.set(n, d);
      if (hidden) this.faded.add(n);
      n.children.forEach(c => walk(c, d + 1, hidden || offMap(c)));
    };
    walk(root, 0, false);
    // 只往右：所有第一層都放右邊，不讀 frontmatter 的固定（settings 決策 4）
    const rightOnly = this.settings.direction === "right";
    const pinned = (n: MindNode) => rightOnly ? "right" as const
      : sides.left.includes(n.text) ? "left" as const : sides.right.includes(n.text) ? "right" as const : undefined;
    const boxes = layout(root, n => this.measure(n), this.gaps, isCollapsed, pinned, n => this.edgeWidth(n), this.isHiddenNow);
    // 彩色分支主題用：每個節點屬於第幾個第一層分支
    const branch = new Map<MindNode, number>();
    root.children.forEach((c, i) => { const walkB = (x: MindNode) => { branch.set(x, i % 6); x.children.forEach(walkB); }; walkB(c); });
    this.branch = branch;

    this.placed = placeObjects(this.objects, root, boxes);
    if (!this.centered) {
      const rb = boxes.get(root)!;
      const all = [...boxes.values(), ...[...this.placed.values()].map(p => p.box)];
      const bbox = { minX: Math.min(...all.map(b => b.x)), maxX: Math.max(...all.map(b => b.x + b.w)),
                     minY: Math.min(...all.map(b => b.y)), maxY: Math.max(...all.map(b => b.y + b.h)) };
      const view = { w: this.contentEl.clientWidth || 800, h: this.contentEl.clientHeight || 400 };
      if (this.settings.fitOnOpen) {
        // 開啟時自動縮放：整張圖放進視窗、置中（不放大，下限 0.3）
        const f = fitTransform(bbox, view);
        this.zoom = f.zoom;
        this.pan = { x: f.x, y: f.y };
      } else {
        // 整張圖水平置中、根節點垂直置中（balanced-layout 決策 5）
        this.zoom = 1;
        this.pan = { x: view.w / 2 - (bbox.minX + bbox.maxX) / 2, y: view.h / 2 - rb.h / 2 };
      }
      this.centered = true;
    }
    this.applyTransform();

    const edges = document.createElementNS(SVG_NS, "g");
    const labels = document.createElementNS(SVG_NS, "g");
    const nodes = document.createElementNS(SVG_NS, "g");
    // Callouts over the nodes, outside the node groups, so pressing a bubble never starts a node drag (callouts decision 4)
    const callouts = document.createElementNS(SVG_NS, "g");
    callouts.addClass("mindmap-studio-callouts");
    this.calloutLayer = callouts;
    const joins = document.createElementNS(SVG_NS, "g");
    this.layer?.joinsIn(joins);
    // Over the tree's lines, behind the nodes (map-arrows decision 5)
    const arrows = this.arrowLayer = document.createElementNS(SVG_NS, "g");
    this.stage.append(joins, edges, labels, arrows, nodes, callouts);
    this.edgeMid = new Map();
    const labelled: { mid: { x: number; y: number }; textWidth: number }[] = [];

    for (const [n, b] of boxes) {
      const parentBox = b;
      if (!isCollapsed(n)) {
        for (const c of n.children) {
          const cb = boxes.get(c);
          if (!cb) continue;
          // 右側：父節點右緣 → 子節點左緣；左側：父節點左緣 → 子節點右緣
          const left = cb.side === "left";
          const x1 = left ? parentBox.x : parentBox.x + parentBox.w, y1 = parentBox.y + parentBox.h / 2;
          const x2 = left ? cb.x + cb.w : cb.x, y2 = cb.y + cb.h / 2, mx = (x1 + x2) / 2;
          const path = document.createElementNS(SVG_NS, "path");
          path.setAttribute("d", `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`);
          path.addClass("mindmap-studio-edge");
          if (this.depth.get(c) === 1) path.addClass("is-d1");
          if (this.branch.has(c)) path.addClass(`mm-branch-${this.branch.get(c)}`);
          if (marks.preview?.has(c)) path.addClass("is-preview");
          if (this.faded.has(c)) path.addClass("is-hidden");
          edges.appendChild(path);
          // Invisible wide stroke so the thin line is easy to double-click (edge-labels decision 5)
          const hitPath = document.createElementNS(SVG_NS, "path");
          hitPath.setAttribute("d", path.getAttribute("d")!);
          hitPath.addClass("mindmap-studio-edge-hit");
          (hitPath as unknown as { _edge: MindNode })._edge = c;
          edges.appendChild(hitPath);
          const mid = { x: mx, y: (y1 + y2) / 2 };
          this.edgeMid.set(c, mid);
          if (c.edge) {
            labels.appendChild(this.drawEdgeLabel(c, c.edge, mid));
            labelled.push({ mid, textWidth: this.edgeTextWidth(c.edge) });
          }
        }
      }
      if (n === this.placeholder) {
        const bar = document.createElementNS(SVG_NS, "rect");
        bar.setAttribute("x", String(b.x)); bar.setAttribute("y", String(b.y));
        bar.setAttribute("width", String(b.w)); bar.setAttribute("height", String(b.h));
        bar.setAttribute("rx", "3");
        bar.addClass("mindmap-studio-placeholder");
        nodes.appendChild(bar);
        continue;
      }
      const g = this.drawNode(n, b, isCollapsed(n));
      if (marks.preview?.has(n)) g.addClass("is-preview");
      if (marks.dropNo === n) g.addClass("is-drop-no");
      if (this.faded.has(n)) g.addClass("is-hidden");
      nodes.appendChild(g);
      if (n.callout && n.kind !== "root") callouts.appendChild(this.drawCallout(n, b));
    }
    this.maskEdges(edges, edgeLabelHoles(labelled), edgeMaskRegion([...boxes.values()]));
    this.drawObjects(boxes);
    this.drawArrows(root, boxes);
    void this.math.flush();
    return boxes;
  }

  /** Cut the lines behind labels with an SVG mask instead of painting a background (edge-label-plain-style decision 1) */
  private maskEdges(edges: SVGGElement, holes: Box[], region: Box): void {
    if (!holes.length) return;
    const setBox = (el: SVGElement, b: Box) => {
      el.setAttribute("x", String(b.x)); el.setAttribute("y", String(b.y));
      el.setAttribute("width", String(b.w)); el.setAttribute("height", String(b.h));
    };
    const mask = document.createElementNS(SVG_NS, "mask");
    mask.id = this.maskId;
    mask.setAttribute("maskUnits", "userSpaceOnUse");
    setBox(mask, region);
    const keep = document.createElementNS(SVG_NS, "rect");
    setBox(keep, region);
    keep.setAttribute("fill", "white");
    mask.appendChild(keep);
    for (const h of holes) {
      const cut = document.createElementNS(SVG_NS, "rect");
      setBox(cut, h);
      cut.setAttribute("fill", "black");
      mask.appendChild(cut);
    }
    const defs = document.createElementNS(SVG_NS, "defs");
    defs.appendChild(mask);
    this.stage.prepend(defs);
    edges.setAttribute("mask", `url(#${this.maskId})`);
  }

  /** Width of a label's text at the label font */
  private edgeTextWidth(label: string): number {
    return Math.ceil(this.textWidth(label, this.font(EDGE_FONT)));
  }

  private drawEdgeLabel(c: MindNode, label: string, mid: { x: number; y: number }): SVGGElement {
    const g = document.createElementNS(SVG_NS, "g");
    g.addClass("mindmap-studio-edge-label");
    if (this.branch.has(c)) g.addClass(`mm-branch-${this.branch.get(c)}`);
    (g as unknown as { _edge: MindNode })._edge = c;
    // Transparent hit area over the text; the line behind it is cut by the mask (maskEdges)
    const box = edgeLabelBox(mid, this.edgeTextWidth(label));
    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("x", String(box.x)); rect.setAttribute("y", String(box.y));
    rect.setAttribute("width", String(box.w)); rect.setAttribute("height", String(box.h));
    const text = document.createElementNS(SVG_NS, "text");
    text.setAttribute("x", String(mid.x)); text.setAttribute("y", String(mid.y));
    text.textContent = label;
    g.append(rect, text);
    return g;
  }

  /** Size of n's callout box at the callout font */
  private calloutSizeOf(text: string): { w: number; h: number } {
    const s = fontScale(this.settings.fontSize);
    return calloutSize(Math.ceil(this.textWidth(text, this.font(CALLOUT_FONT * s))), s);
  }

  /** Where n's callout sits now: its stored offset, or above the node when it has not been moved */
  private calloutOffset(n: MindNode, nodeBox: Box, text = n.callout?.text ?? ""): Offset {
    const c = n.callout;
    return c && c.dx !== undefined && c.dy !== undefined ? { dx: c.dx, dy: c.dy }
      : defaultCalloutOffset(nodeBox, this.calloutSizeOf(text));
  }

  /**
   * A speech bubble pointing at n (callouts decision 4): box and tail stroked, then filled without a stroke on
   * top, which leaves one merged outline.
   */
  private drawCallout(n: MindNode, nodeBox: Box, off = this.calloutOffset(n, nodeBox)): SVGGElement {
    const label = n.callout?.text ?? "";
    const { box, tail } = calloutShape(nodeBox, this.calloutSizeOf(label), off);
    const g = document.createElementNS(SVG_NS, "g");
    g.addClass("mindmap-studio-callout");
    if (this.faded.has(n)) g.addClass("is-hidden");
    (g as unknown as { _callout: MindNode })._callout = n;
    const shapes = (cls: string) => {
      const rect = document.createElementNS(SVG_NS, "rect");
      rect.setAttribute("x", String(box.x)); rect.setAttribute("y", String(box.y));
      rect.setAttribute("width", String(box.w)); rect.setAttribute("height", String(box.h));
      rect.setAttribute("rx", "6");
      rect.addClass(cls);
      const out: SVGElement[] = [rect];
      if (tail) {
        const path = document.createElementNS(SVG_NS, "path");
        path.setAttribute("d", `M${tail[0].x},${tail[0].y} L${tail[1].x},${tail[1].y} L${tail[2].x},${tail[2].y} Z`);
        path.addClass(cls);
        out.push(path);
      }
      return out;
    };
    const text = document.createElementNS(SVG_NS, "text");
    text.setAttribute("x", String(box.x + box.w / 2));
    text.setAttribute("y", String(box.y + box.h / 2));
    text.setAttribute("dominant-baseline", "central");
    text.textContent = label;
    g.append(...shapes("mm-callout-line"), ...shapes("mm-callout-fill"), text);
    return g;
  }

  /** A label with formulas: text runs and math laid out left to right, vertically centred (node-math decision 4) */
  private drawPieces(pieces: LabelPiece[], links: Link[], x0: number, cy: number, t: TierStyle): SVGElement[] {
    const font = this.nodeFont(t);
    const out: SVGElement[] = [];
    let x = x0;
    for (const p of pieces) {
      if (p.math) {
        const fo = document.createElementNS(SVG_NS, "foreignObject");
        fo.addClass("mindmap-studio-math");
        fo.setAttribute("x", String(x));
        fo.setAttribute("y", String(cy - p.math.h / 2));
        fo.setAttribute("width", String(Math.ceil(p.math.w) + 1));
        fo.setAttribute("height", String(Math.ceil(p.math.h)));
        const box = document.createElementNS(XHTML_NS, "div") as HTMLDivElement;
        box.addClass("mindmap-studio-math-box");
        box.setCssProps({ "font-size": `${t.size}px` });
        box.appendChild(p.math.el.cloneNode(true));
        fo.appendChild(box);
        out.push(fo);
        x += p.math.w;
        continue;
      }
      if (!p.text) continue;
      const text = document.createElementNS(SVG_NS, "text");
      text.setAttribute("x", String(x));
      text.setAttribute("y", String(cy));
      text.setAttribute("dominant-baseline", "central");
      text.addClass("mm-label-run");
      this.appendRun(text, p, links);
      out.push(text);
      x += this.runWidth(p, font);
    }
    return out;
  }

  /** The node's image, or a dashed placeholder with the file name while loading or when missing */
  private drawImage(n: MindNode, size: { w: number; h: number }, x: number, y: number): SVGGElement {
    const g = document.createElementNS(SVG_NS, "g");
    g.addClass("mindmap-studio-image");
    const f = this.imageFile(n);
    const known = f && this.naturalSize(f);
    if (f && known) {
      const img = document.createElementNS(SVG_NS, "image");
      img.setAttribute("href", this.app.vault.getResourcePath(f));
      img.setAttribute("x", String(x)); img.setAttribute("y", String(y));
      img.setAttribute("width", String(size.w)); img.setAttribute("height", String(size.h));
      img.setAttribute("preserveAspectRatio", "xMidYMid meet");
      g.appendChild(img);
      return g;
    }
    g.addClass(f ? "is-loading" : "is-missing");
    const box = document.createElementNS(SVG_NS, "rect");
    box.setAttribute("x", String(x)); box.setAttribute("y", String(y));
    box.setAttribute("width", String(size.w)); box.setAttribute("height", String(size.h));
    box.setAttribute("rx", "4");
    const label = document.createElementNS(SVG_NS, "text");
    label.setAttribute("x", String(x + size.w / 2)); label.setAttribute("y", String(y + size.h / 2));
    label.setAttribute("text-anchor", "middle"); label.setAttribute("dominant-baseline", "central");
    label.textContent = f ? "…" : n.image!.linkpath.split("/").pop()!;
    g.append(box, label);
    return g;
  }

  private drawNode(n: MindNode, b: Box, folded = this.collapsed.has(n)): SVGGElement {
    const g = document.createElementNS(SVG_NS, "g");
    const tier = this.tierOf(n), t = this.tiers[tier];
    g.addClass("mindmap-studio-node", `is-${n.kind}`, `is-${tier === "root" ? "root-tier" : tier}`);
    if (this.branch.has(n)) g.addClass(`mm-branch-${this.branch.get(n)}`);
    if (n.task === "done") g.addClass("is-done");
    if (n === this.selected) g.addClass("is-selected");
    if (this.picked.has(n)) g.addClass("is-picked");
    // Coloured by its first tag (tag-colours decision 3)
    const tag = this.tagOf(n);
    if (tag) { g.addClass("has-tag"); g.setCssProps({ "--mm-tag": tagColour(tag, this.settings.tagColourMap) }); }
    g.setAttribute("transform", `translate(${b.x},${b.y})`);
    (g as unknown as { _node: MindNode })._node = n;

    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("width", String(b.w));
    rect.setAttribute("height", String(b.h));
    rect.setAttribute("rx", String(t.rx));
    // With an image, the text row sits above or below it (node-images decision 3)
    const st = n.image ? this.stackOf(n, this.textSize(n)) : null;
    const cy = st?.textCY ?? b.h / 2;
    const text = document.createElementNS(SVG_NS, "text");
    text.setAttribute("x", String(t.padX));
    text.setAttribute("y", String(cy));
    text.setAttribute("dominant-baseline", "central");
    const links = findLinks(n.text);
    const pieces = this.labelPieces(n, t.size);
    if (pieces) {
      g.append(rect, ...this.drawPieces(pieces, links, t.padX, cy, t));
    } else if (!links.length && !findFootnotes(n.text).length && !tag) text.textContent = this.label(n);
    else {
      const box = taskPrefix(n.task);
      if (box) text.appendChild(document.createTextNode(box));
      for (const seg of labelSegments(n.text)) this.appendRun(text, seg, links);
    }
    if (!pieces) g.append(rect, text);
    if (st) g.appendChild(this.drawImage(n, st.img, (b.w - st.img.w) / 2, st.imageY));

    if (links.length) {
      const badge = document.createElementNS(SVG_NS, "text");
      badge.addClass("mindmap-studio-link-badge");
      badge.setAttribute("x", String(b.w - t.padX));
      badge.setAttribute("y", String(cy));
      badge.setAttribute("text-anchor", "end");
      badge.setAttribute("dominant-baseline", "central");
      badge.textContent = "↗";
      const tip = document.createElementNS(SVG_NS, "title");
      tip.textContent = links.every(l => l.url) ? "Open in browser (or Ctrl/Cmd+click the node)" : "Open link (or Ctrl/Cmd+click the node)";
      badge.appendChild(tip);
      badge.addEventListener("mousedown", e => e.stopPropagation());
      badge.addEventListener("click", e => { e.stopPropagation(); this.openLinks(links, e, (e.ctrlKey || e.metaKey) && e.shiftKey); });
      badge.addEventListener("auxclick", e => { if (e.button === 1) { e.preventDefault(); e.stopPropagation(); this.openLinks(links, e, true); } });
      g.appendChild(badge);
      // Page preview: Obsidian's Page Preview plugin decides whether the modifier is needed
      const note = links.find(l => !l.url);
      if (note) g.addEventListener("mouseover", e => {
        if ((e.relatedTarget as Node | null) && g.contains(e.relatedTarget as Node)) return;
        const l = note;
        this.app.workspace.trigger("hover-link", {
          event: e, source: HOVER_SOURCE, hoverParent: this, targetEl: g,
          linktext: l.linkpath + l.subpath, sourcePath: this.file?.path ?? "",
        });
      });
    }

    if (n.note && n.kind !== "root") {
      // The note icon, left of the ↗ badge when there is one (node-notes decision 5)
      const icon = document.createElementNS(SVG_NS, "g");
      icon.addClass("mindmap-studio-note-icon");
      if (!this.noteFile(n)) icon.addClass("is-unresolved");
      const right = b.w - t.padX - (links.length ? this.badgeWidth(t.size) : 0);
      // A highlight behind the glyph, shown on hover; the emoji itself cannot change colour
      const glyph = t.size, pad = 3;
      const hover = document.createElementNS(SVG_NS, "rect");
      hover.addClass("mm-note-hover");
      hover.setAttribute("x", String(right - glyph - pad));
      hover.setAttribute("y", String(cy - glyph / 2 - pad));
      hover.setAttribute("width", String(glyph + pad * 2));
      hover.setAttribute("height", String(glyph + pad * 2));
      hover.setAttribute("rx", "4");
      const mark = document.createElementNS(SVG_NS, "text");
      mark.setAttribute("x", String(right));
      mark.setAttribute("y", String(cy));
      mark.setAttribute("text-anchor", "end");
      mark.setAttribute("dominant-baseline", "central");
      mark.textContent = NOTE_MARK;
      const tip = document.createElementNS(SVG_NS, "title");
      tip.textContent = "Open note";
      icon.append(hover, mark, tip);
      icon.addEventListener("mousedown", e => e.stopPropagation());
      icon.addEventListener("click", e => { e.stopPropagation(); this.select(n); void this.openNote(n); });
      g.appendChild(icon);
    }

    const shown = this.shownChildren(n).length;           // hidden children do not count (hide-nodes)
    if (shown) {
      // 收合標記：圓點；收合時顯示隱藏的子節點數
      const fold = document.createElementNS(SVG_NS, "g");
      fold.addClass("mindmap-studio-fold");
      // 收合圓點畫在朝外的一側：右側節點在右、左側節點在左（根在右）
      fold.setAttribute("transform", `translate(${b.side === "left" ? -8 : b.w + 8},${b.h / 2})`);
      const c = document.createElementNS(SVG_NS, "circle");
      c.setAttribute("r", "5.5");
      fold.appendChild(c);
      if (folded) {
        const t = document.createElementNS(SVG_NS, "text");
        t.setAttribute("text-anchor", "middle");
        t.setAttribute("dominant-baseline", "central");
        t.textContent = String(shown);
        fold.appendChild(t);
      }
      fold.addEventListener("mousedown", e => e.stopPropagation());
      fold.addEventListener("click", e => { e.stopPropagation(); this.toggleFold(n); });
      g.appendChild(fold);
    }

    return g;
  }

  private applyTransform(): void {
    this.stage.setAttribute("transform", `translate(${this.pan.x},${this.pan.y}) scale(${this.zoom})`);
    this.layer?.transform(this.pan, this.zoom);
  }

  // ── 選取、收合、改字 ────────────────────────────────────────────────────────

  /**
   * 選取只換樣式、不重畫：重畫會把節點元素整批換掉，雙擊的第二下就點到另一個元素，
   * 瀏覽器不會觸發 dblclick（使用者回報「點心智圖無法編輯」的原因）。
   */
  private select(n: MindNode | null): void {
    this.selected = n;
    this.selectedObject = null;
    this.layer?.select(null);
    this.markArrow(null);
    for (const el of Array.from(this.stage.querySelectorAll(".mindmap-studio-node"))) {
      el.toggleClass("is-selected", (el as unknown as { _node: MindNode })._node === n);
    }
    this.contentEl.focus();
    // After focusing, so the focus change cannot collapse the new selection (node-selection-text decision 3)
    this.syncSelectionText(true);
  }

  /** Whether the page's text selection currently sits in this view's hidden selection text */
  private ownsPageSelection(): boolean {
    const anchor = this.selText?.ownerDocument.getSelection()?.anchorNode;
    return !!anchor && !!this.selText?.contains(anchor);
  }

  /**
   * Put the selected node's subtree Markdown in the hidden text and, when `take`, make it the page's
   * selection, so Claudian and copy see it. An open node or label editor keeps its own selection.
   */
  private syncSelectionText(take: boolean): void {
    const el = this.selText;
    if (!el || this.input) return;
    const owned = this.ownsPageSelection();
    const md = this.selected && this.root ? subtreeMarkdown(splitLines(this.text), this.selected) : "";
    el.setText(md);
    const sel = el.ownerDocument.getSelection();
    if (!sel) return;
    if (md && take) sel.selectAllChildren(el);
    else if (!md && owned) sel.removeAllRanges();
  }

  /**
   * Show a node the user selected in every open editor of this note (follow-in-editor): cursor at the start of
   * its line in editing mode, scrolled to it in reading mode. Neither takes focus, so the map keeps the keyboard
   * and its page selection. Only user selections call this; the map's own re-selections would move the cursor
   * while the user types in the note.
   */
  private async followInEditors(n: MindNode | null): Promise<void> {
    if (!n || !this.file) return;
    const ws = this.app.workspace, path = this.file.path;
    // By view state, which also names the file of a background tab Obsidian has not loaded yet
    const leaves = ws.getLeavesOfType("markdown").filter(l => (l.getViewState().state as { file?: string } | undefined)?.file === path);
    if (!leaves.length) return;
    const shown = (l: WorkspaceLeaf) => l.view instanceof MarkdownView && l.view.containerEl.isShown();
    // A tab in the map's own pane would cover the map if brought forward (follow-same-pane decision 1)
    const away = leaves.find(l => l.parent !== this.leaf.parent);
    if (!leaves.some(shown) && away) {
      // Only behind other tabs: bring one forward (loading it), then take focus back for the keyboard and Claudian
      await ws.revealLeaf(away);
      ws.setActiveLeaf(this.leaf, { focus: true });
      this.contentEl.focus();
      this.syncSelectionText(true);
    }
    const target = sourceLine(n);
    const section = n.kind === "root" ? null : sectionRange(splitLines(this.text), n);
    for (const leaf of leaves) {
      const v = leaf.view;
      if (!(v instanceof MarkdownView)) continue;
      if (v.getMode() === "preview") { v.previewMode.applyScroll(target); continue; }
      const pos = { line: Math.min(target, v.editor.lastLine()), ch: 0 };
      v.editor.setCursor(pos);
      v.editor.scrollIntoView({ from: pos, to: pos }, true);
      // Box the section for a moment; `cm` is the editor's CodeMirror view (not in the typed API)
      const cm = (v.editor as unknown as { cm?: EditorView }).cm;
      if (section && cm) flashLines(cm, section.from, section.to);
    }
  }

  /**
   * Paste an image onto the selected node (node-images decision 4), or with no node or only the root selected, an image
   * (free-media) or a web address (web-on-map) on the map where the pointer is; anything else is left alone
   */
  private onPaste(e: ClipboardEvent): void {
    const n = this.selected;
    if (this.input || !this.root) return;
    const item = [...(e.clipboardData?.items ?? [])].find(i => i.kind === "file" && i.type.startsWith("image/"));
    const blob = item?.getAsFile();
    const onNode = n && n.kind !== "root" ? n : null;
    const address = blob || onNode ? null : webAddress(e.clipboardData?.getData("text/plain") ?? "");
    if (!blob && !address) return;
    e.preventDefault();
    e.stopPropagation();
    const r = this.contentEl.getBoundingClientRect();
    const p = this.pointer ?? { x: r.left + r.width / 2, y: r.top + r.height / 2 }, at = this.mapPoint(p.x, p.y);
    if (!blob) { void this.addWeb(address!, at); return; }
    const ext = (blob.type.split("/")[1] ?? "png").replace("jpeg", "jpg").replace(/\+.*$/, "");
    const name = pastedImageName(new Date(), ext);
    if (onNode) void this.attachImage(onNode, blob, name); else void this.addObjects([{ blob, name }], at);
  }

  /** What is being dragged inside Obsidian; dragManager is not in the typed API */
  private draggedHere(): { file?: unknown; files?: unknown[] } | null {
    return (this.app as unknown as { dragManager?: { draggable?: { file?: unknown; files?: unknown[] } | null } }).dragManager?.draggable ?? null;
  }

  /** Images and videos dragged from Obsidian's file explorer */
  private draggedFiles(): TFile[] {
    const d = this.draggedHere();
    return [d?.file, ...(d?.files ?? [])].filter((f): f is TFile => f instanceof TFile && mediaKind(f.path) !== null);
  }

  /** A link dragged from a browser (web-on-map), not from inside Obsidian */
  private dragsLink(e: DragEvent): boolean {
    return !this.draggedHere() && !!e.dataTransfer?.types.includes("text/uri-list");
  }

  private onFileDragOver(e: DragEvent): void {
    const n = this.nodeAt(e.target);
    if (this.input || n?.kind === "root" || !e.dataTransfer) return;
    if (!(e.dataTransfer.types.includes("Files") || this.draggedFiles().length || (!n && this.dragsLink(e)))) return;
    e.preventDefault();
    e.stopPropagation();                               // else Obsidian offers to open the file here
    e.dataTransfer.dropEffect = "copy";
  }

  /**
   * Drop files from the desktop or the file explorer: an image on a node becomes the node's image, keeping the
   * file's name; in empty space, images and videos are placed there (free-media), and so is a link from a browser
   */
  private onFileDrop(e: DragEvent): void {
    const n = this.nodeAt(e.target);
    if (this.input || n?.kind === "root") return;
    const own = this.draggedFiles(), dropped = [...(e.dataTransfer?.files ?? [])];
    if (!own.length && !dropped.length) {
      if (n || !this.dragsLink(e)) return;
      e.preventDefault();
      e.stopPropagation();
      // One address per line, after optional comment lines
      const address = webAddress(e.dataTransfer!.getData("text/uri-list").split(/\r?\n/).find(l => l && !l.startsWith("#")) ?? "");
      if (address) void this.addWeb(address, this.mapPoint(e.clientX, e.clientY));
      else new Notice("Only images, videos and web pages can be placed on a map.");
      return;
    }
    if (n) {
      const file = dropped.find(f => f.type.startsWith("image/")), image = own.find(f => mediaKind(f.path) === "image");
      if (!file && !image) return;
      e.preventDefault();
      e.stopPropagation();
      this.select(n);
      if (image) this.setNodeImage(n, image); else void this.attachImage(n, file!, file!.name);
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const blobs = dropped.filter(f => mediaKind(f.name)).map(f => ({ blob: f, name: f.name }));
    if (!own.length && !blobs.length) { new Notice("Only images, videos and web pages can be placed on a map."); return; }
    void this.addObjects(own.length ? own : blobs, this.mapPoint(e.clientX, e.clientY));
  }

  private setNodeImage(n: MindNode, file: TFile): void {
    const path = this.root && pathOf(this.root, n);
    if (path) void this.apply({ type: "setImage", path, expect: n.text, embed: imageEmbed(this.linkTo(file)) });
  }

  private linkTo(file: TFile): string {
    return this.app.metadataCache.fileToLinktext(file, this.file?.path ?? "", true);
  }

  private async saveAttachment(blob: Blob, name: string): Promise<TFile> {
    const dest = await this.app.fileManager.getAvailablePathForAttachment(name, this.file?.path);
    return this.app.vault.createBinary(dest, await blob.arrayBuffer());
  }

  /** Save the image where Obsidian puts attachments and attach it to the node, keeping the image's place */
  private async attachImage(n: MindNode, blob: Blob, name: string): Promise<void> {
    if (!this.file || !this.root) return;
    const path = pathOf(this.root, n);
    if (!path) return;
    try {
      const saved = await this.saveAttachment(blob, name);
      await this.apply({ type: "setImage", path, expect: n.text, embed: imageEmbed(this.linkTo(saved)) });
    } catch (err) {
      new Notice(`Could not save the image: ${String(err)}`);
    }
  }

  /**
   * Right-click menu (hide-nodes decision 5): on a node other than the root, hide it from the map or show it
   * again; everywhere, the per-tab "Show hidden nodes" toggle.
   */
  private onContextMenu(e: MouseEvent): void {
    if (this.input || !this.root) return;
    e.preventDefault();
    const arrow = this.arrowAt(e.target);
    if (arrow) { this.showArrowMenu(arrow, e); return; }
    const n = this.nodeAt(e.target) ?? this.calloutAt(e.target);
    const menu = new Menu();
    if (n) {
      this.select(n);
      const path = pathOf(this.root, n);
      // First in the menu, on every node (show-node-in-editor decision 3)
      menu.addItem(i => i.setTitle("Show in editor").setIcon("pencil-line").onClick(() => void this.showInEditor(n)));
      if (this.isMap && path) this.addArrowItem(menu, { path, expect: n.text });
      menu.addSeparator();
      if (n.kind !== "root" && path) {
        // Node notes (node-notes decision 7)
        if (n.note) {
          menu.addItem(i => i.setTitle("Open note").setIcon("file-text").onClick(() => void this.openNote(n)));
          menu.addItem(i => i.setTitle("Delete note").setIcon("trash-2").onClick(() => void this.deleteNote(n)));
        } else {
          menu.addItem(i => i.setTitle("Add note").setIcon("file-plus").onClick(() => void this.addNote(n)));
        }
        // Tags (tag-colours decision 5): on all picked nodes when this is one of them
        const targets = this.picked.has(n) ? [...this.picked] : [n];
        const many = targets.length > 1 ? ` (${targets.length} nodes)` : "";
        menu.addItem(i => i.setTitle(`Add tag…${many}`).setIcon("tag")
          .onClick(() => new TagModal(this.app, targets.length, tag => void this.setTag(targets, tag, true)).open()));
        const held = new Map<string, string>();
        for (const x of targets) for (const s of findTags(x.text)) if (!held.has(s.tag.toLowerCase())) held.set(s.tag.toLowerCase(), s.tag);
        for (const tag of held.values()) {
          menu.addItem(i => i.setTitle(`Remove #${tag}${many}`).setIcon("tag")
            .onClick(() => void this.setTag(targets, tag, false)));
        }
        for (const tag of held.values()) {
          const own = !Object.prototype.hasOwnProperty.call(this.settings.tagColourMap, tag.toLowerCase());
          menu.addItem(i => i.setTitle(`Colour of #${tag}…`).setIcon("palette")
            .onClick(() => new ColourModal(this.app, tag, tagColour(tag, this.settings.tagColourMap), own, c => void this.setTagColour(tag, c)).open()));
        }
        // Callouts (callouts decision 6)
        menu.addItem(i => i.setTitle(n.callout ? "Edit callout" : "Add callout").setIcon("message-square")
          .onClick(() => this.startCalloutEdit(n)));
        if (n.callout) {
          menu.addItem(i => i.setTitle("Remove callout").setIcon("message-square-x")
            .onClick(() => void this.apply({ type: "setCallout", path, expect: n.text, callout: null })));
        }
        // Node images (node-images decision 5)
        if (n.image) {
          const img = n.image;
          const setImg = (embed: string | null, place?: ImagePlace) => void this.apply({ type: "setImage", path, expect: n.text, embed, place });
          menu.addSeparator();
          for (const [title, w] of [["Image size: Small", 120], ["Image size: Medium", 240], ["Image size: Large", 400], ["Image size: Original", null]] as const) {
            menu.addItem(i => i.setTitle(title).setIcon("image").setChecked(img.width === w).onClick(() => setImg(withWidth(img.raw, w))));
          }
          if (n.text) {
            const other: ImagePlace = img.place === "above" ? "below" : "above";
            menu.addItem(i => i.setTitle(other === "below" ? "Text above image" : "Text below image").setIcon("arrow-up-down")
              .onClick(() => setImg(img.raw, other)));
          }
          menu.addItem(i => i.setTitle("Remove image").setIcon("image-off").onClick(() => setImg(null)));
        }
        menu.addSeparator();
        // A code-line note is off the map by its text, not a comment (skip-code-line-notes decision 3)
        if (!n.skipped) {
          menu.addItem(i => i.setTitle(n.hidden ? "Show in mindmap" : "Hide from mindmap").setIcon(n.hidden ? "eye" : "eye-off")
            .onClick(() => void this.apply({ type: "setHidden", path, expect: n.text, hidden: !n.hidden })));
        }
        menu.addSeparator();
      }
    }
    if (!n && this.isMap) {
      const at = this.mapPoint(e.clientX, e.clientY);
      menu.addItem(i => i.setTitle("Add image or video…").setIcon("image-plus")
        .onClick(() => new MediaModal(this.app, f => void this.addObjects([f], at)).open()));
      menu.addItem(i => i.setTitle("Add web page…").setIcon("globe")
        .onClick(() => new WebModal(this.app, address => void this.addWeb(address, at)).open()));
      menu.addSeparator();
    }
    menu.addItem(i => i.setTitle("Show hidden nodes").setIcon("eye").setChecked(this.showHidden)
      .onClick(() => {
        this.showHidden = !this.showHidden;
        // A node that is about to disappear cannot stay selected
        if (!this.showHidden && this.selected && this.faded.has(this.selected)) this.select(null);
        this.render();
      }));
    menu.showAtMouseEvent(e);
  }

  /** Set a tag's colour for every map, or with null go back to its own (tag-colours decision 6) */
  async setTagColour(tag: string, colour: string | null): Promise<void> {
    const key = tag.toLowerCase();
    const { [key]: _old, ...rest } = this.getSettings().tagColourMap;
    await this.saveSettings({ tagColourMap: colour ? { ...rest, [key]: colour.toLowerCase() } : rest });
  }

  /** Show which nodes are picked, without redrawing */
  private markPicked(): void {
    for (const el of Array.from(this.stage.querySelectorAll(".mindmap-studio-node"))) {
      el.toggleClass("is-picked", this.picked.has((el as unknown as { _node: MindNode })._node));
    }
  }

  /** Add a tag to, or take it out of, the nodes in one edit; their folds and picks stay (tag-colours decision 5) */
  private async setTag(nodes: MindNode[], tag: string, add: boolean): Promise<void> {
    if (!this.root) return;
    const targets = nodes.flatMap(n => { const path = pathOf(this.root!, n); return path && n.kind !== "root" ? [{ n, path, expect: n.text }] : []; });
    if (!targets.length) return;
    for (const t of targets) this.retext.set(t.n, add ? addTag(t.n.text, tag) : removeTag(t.n.text, tag));
    const [first, ...also] = targets;
    const ok = await this.apply({ type: "setTag", path: first!.path, expect: first!.expect, tag, add, also: also.map(t => ({ path: t.path, expect: t.expect })) });
    if (!ok) this.retext.clear();
  }

  /** Unfold every node (fold-all-commands) */
  expandAll(): void {
    if (!this.root) return;
    this.collapsed.clear();
    this.render();
    this.saveLayout();
  }

  /** Fold every node but the root that has children shown; a selection folded away moves to its first-level node (decision 5) */
  collapseAll(): void {
    if (!this.root) return;
    this.collapsed = foldable(this.root, this.isHiddenNow);
    const path = this.selected && pathOf(this.root, this.selected);
    if (path && path.length > 1) this.select(this.root.children[path[0]!]!);
    this.render();
    this.saveLayout();
  }

  private toggleFold(n: MindNode): void {
    if (!this.shownChildren(n).length) return;
    if (this.collapsed.has(n)) this.collapsed.delete(n); else this.collapsed.add(n);
    this.render();
    this.saveLayout();
  }

  /** 在節點上疊一個輸入框；Enter 寫回、Esc 取消；isNew 的空節點取消時刪掉 */
  private startEdit(n: MindNode, isNew: boolean): void {
    if (n.kind === "root" || !this.root) return;
    const b = this.boxes.get(n);
    if (!b) return;
    this.input?.remove();
    const input = this.contentEl.createEl("input", { cls: "mindmap-studio-input", type: "text", value: n.text });
    // 位置與大小用 CSS 變數（外掛準則：不直接寫 inline style），樣式表負責套用
    input.setCssProps({
      "--mm-input-x": `${this.pan.x + b.x * this.zoom}px`,
      "--mm-input-y": `${this.pan.y + b.y * this.zoom}px`,
      "--mm-input-w": `${Math.max(b.w * this.zoom, 160)}px`,
      "--mm-input-h": `${b.h * this.zoom}px`,
    });
    this.input = input;
    const suggest = new LinkSuggest(this.app, input, () => this.file?.path ?? "");
    input.focus();
    input.select();

    let finished = false;
    const finish = async (commit: boolean) => {
      if (finished) return;
      finished = true;
      input.remove();
      this.input = null;
      this.contentEl.focus();
      this.syncSelectionText(true);   // the editor's selection went with it; the node's takes over again
      const path = this.root && pathOf(this.root, n);
      if (!path) return;
      const value = input.value.trim();
      if (isNew && (!commit || value === "")) await this.apply({ type: "delete", path, expect: n.text });
      else if (commit && value !== n.text) await this.apply({ type: "rename", path, expect: n.text, text: value });
    };
    input.addEventListener("keydown", e => {
      e.stopPropagation();
      if (suggest.shown && ["Enter", "Escape", "ArrowUp", "ArrowDown", "Tab"].includes(e.key)) return;   // the suggester's own keys
      if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); void finish(true); }
      if (e.key === "Escape") { e.preventDefault(); void finish(false); }
    });
    // Picking a suggestion does not blur the input (Obsidian cancels that mousedown), and the
    // suggester closes itself on blur, so a blur always means the edit is done
    input.addEventListener("blur", () => void finish(true));
  }

  /**
   * A one-line input centred on a point of the map, for texts that are not a node's: Enter/blur hands the trimmed text
   * to `save` if it changed, Esc cancels
   */
  private openInput(cls: string, placeholder: string, current: string, mid: { x: number; y: number }, w: number, h: number,
                    save: (value: string) => Promise<unknown>): void {
    this.input?.remove();
    const input = this.contentEl.createEl("input", { cls: `mindmap-studio-input ${cls}`, type: "text", value: current });
    input.placeholder = placeholder;
    input.setCssProps({
      "--mm-input-x": `${this.pan.x + mid.x * this.zoom - w / 2}px`,
      "--mm-input-y": `${this.pan.y + mid.y * this.zoom - h / 2}px`,
      "--mm-input-w": `${w}px`,
      "--mm-input-h": `${h}px`,
    });
    this.input = input;
    input.focus();
    input.select();

    let finished = false;
    const finish = async (commit: boolean) => {
      if (finished) return;
      finished = true;
      input.remove();
      this.input = null;
      this.contentEl.focus();
      this.syncSelectionText(true);   // the editor's selection went with it; the node's takes over again
      const value = input.value.trim();
      if (commit && value !== current) await save(value);
    };
    input.addEventListener("keydown", e => {
      e.stopPropagation();
      if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); void finish(true); }
      if (e.key === "Escape") { e.preventDefault(); void finish(false); }
    });
    input.addEventListener("blur", () => void finish(true));
  }

  /** Input on the line into n (edge-labels); an empty text removes the label */
  private startEdgeEdit(n: MindNode): void {
    const mid = this.edgeMid.get(n);
    if (n.kind === "root" || !this.root || !mid) return;
    this.openInput("is-edge", "Line label", n.edge ?? "", mid, 160, (EDGE_FONT + 12) * Math.max(this.zoom, 1), async label => {
      const path = this.root && pathOf(this.root, n);
      if (path) await this.apply({ type: "setEdge", path, expect: n.text, label });
    });
  }

  /** Input over n's callout, or over where a new one will appear (callouts decision 6); empty removes it. The offset is kept. */
  private startCalloutEdit(n: MindNode): void {
    const nb = this.boxes.get(n);
    if (n.kind === "root" || !this.root || !nb) return;
    const current = n.callout?.text ?? "";
    const { box } = calloutShape(nb, this.calloutSizeOf(current), this.calloutOffset(n, nb, current));
    const mid = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
    this.openInput("is-callout", "Callout", current, mid, Math.max(box.w * this.zoom, 200), (CALLOUT_FONT + 12) * Math.max(this.zoom, 1), async text => {
      const path = this.root && pathOf(this.root, n);
      if (path) await this.apply({ type: "setCallout", path, expect: n.text, callout: { ...(n.callout ?? {}), text } });
    });
  }

  /**
   * Press on a callout (callouts decision 6): a click selects its node, a double-click edits it, and a drag moves
   * it, redrawn live, then written as one setCallout on release; Esc cancels the drag.
   */
  private onCalloutDown(e: MouseEvent, n: MindNode): void {
    const nb = this.boxes.get(n);
    if (!nb || !this.root) return;
    e.stopPropagation();
    const start = { x: e.clientX, y: e.clientY };
    const from = this.calloutOffset(n, nb);
    let dragging = false, off = from;
    let el = (e.target as Element).closest(".mindmap-studio-callout") as SVGGElement | null;

    const move = (ev: MouseEvent) => {
      const dx = ev.clientX - start.x, dy = ev.clientY - start.y;
      if (!dragging && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      dragging = true;
      this.dragging = true;
      off = { dx: from.dx + dx / this.zoom, dy: from.dy + dy / this.zoom };
      const next = this.drawCallout(n, nb, off);
      next.addClass("is-moving");
      if (el) el.replaceWith(next); else this.calloutLayer?.appendChild(next);
      el = next;
    };
    const cleanup = () => {
      this.dragging = false;
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      window.removeEventListener("keydown", esc, true);
    };
    const esc = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape" || !dragging) return;
      ev.preventDefault();
      ev.stopPropagation();
      cleanup();
      this.render();
    };
    const up = () => {
      cleanup();
      if (!dragging) {
        this.select(n);
        if (e.detail >= 2) this.startCalloutEdit(n);
        else void this.followInEditors(n);
        return;
      }
      const path = this.root && pathOf(this.root, n);
      if (!path || !n.callout) { this.render(); return; }
      void this.apply({ type: "setCallout", path, expect: n.text,
                        callout: { text: n.callout.text, dx: Math.round(off.dx), dy: Math.round(off.dy) } });
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    window.addEventListener("keydown", esc, true);
  }

  // ── Free images, videos and web pages (free-media, web-on-map) ──────────────

  /** A point of the window in map units */
  private mapPoint(x: number, y: number): { x: number; y: number } {
    const r = this.svg.getBoundingClientRect();
    return { x: (x - r.left - this.pan.x) / this.zoom, y: (y - r.top - this.pan.y) / this.zoom };
  }

  private objectFile(o: MapObject): TFile | null {
    const f = this.app.metadataCache.getFirstLinkpathDest(o.link, this.file?.path ?? "");
    return f instanceof TFile ? f : null;
  }

  /** Which file each object shows, as drawn */
  private mediaSig = "";
  private mediaSignature(): string {
    return this.objects.map(o => isWeb(o.link) ? "" : this.objectFile(o)?.path ?? "").join("\n");
  }

  private drawObjects(boxes: Map<MindNode, Box>): void {
    this.mediaSig = this.mediaSignature();
    this.layer?.show(this.objects.flatMap((o): DrawnObject[] => {
      const p = this.placed.get(o.id);
      if (!p) return [];
      const nb = p.node && boxes.get(p.node);
      const common = { id: o.id, box: p.box, join: nb ? joinLine(nb, p.box) : null, faded: !!p.node && this.faded.has(p.node) };
      if (isWeb(o.link)) {
        const { src, player } = webSrc(o.link);
        return [{ ...common, name: cardText(o.link), src, kind: player ? "player" : "web" }];
      }
      const f = this.objectFile(o), kind = f && mediaKind(f.path);
      return [{ ...common, name: o.link.split("/").pop()!, src: f && kind ? this.app.vault.getResourcePath(f) : null, kind }];
    }));
    this.layer?.select(this.selectedObject);
  }

  private selectObject(id: string): void {
    this.select(null);
    this.selectedObject = id;
    this.layer?.select(id);
  }

  /** Whether things can be placed on this map; says why not */
  private canPlace(): boolean {
    if (!this.file || !this.root) return false;
    if (!this.isMap) {
      new Notice("Images, videos and web pages can only be placed on a map file. Run “Turn current note into a map file”, or “Create mindmap from current note” to keep the note and make a separate map.");
      return false;
    }
    if (readObjects(this.text).broken) { new Notice(UNREADABLE); return false; }
    return true;
  }

  /** Place files on the map, each a step further; in one undoable edit */
  private async addObjects(files: (TFile | { blob: Blob; name: string })[], at: { x: number; y: number }): Promise<void> {
    if (!this.canPlace()) return;
    const map = this.file;
    try {
      const added: { link: string; size: { w: number; h: number } }[] = [];
      for (const f of files) {
        const file = f instanceof TFile ? f : await this.saveAttachment(f.blob, f.name);
        const kind: MediaKind = mediaKind(file.path) ?? "image";
        added.push({ link: this.linkTo(file), size: mediaBox(kind, await naturalSize(this.app.vault.getResourcePath(file), kind)) });
      }
      // Reading the files takes a moment; the tab may show another note by now
      if (this.file === map) await this.placeItems(added, at);
    } catch (err) {
      new Notice(`Could not add the file: ${String(err)}`);
    }
  }

  /** A web page or YouTube video (web-on-map) */
  private async addWeb(address: string, at: { x: number; y: number }): Promise<void> {
    if (this.canPlace()) await this.placeItems([{ link: address, size: webBox(address) }], at);
  }

  private async placeItems(added: { link: string; size: { w: number; h: number } }[], at: { x: number; y: number }): Promise<void> {
    const rb = this.root && this.boxes.get(this.root);
    if (!rb || !added.length) return;
    const items = added.map(({ link, size }, i) =>
      ({ link, ...relativeTo({ x: at.x - size.w / 2 + i * 30, y: at.y - size.h / 2 + i * 30, ...size }, rb), ...size }));
    if (!await this.apply({ type: "addObjects", items })) return;
    const last = this.objects[this.objects.length - 1];
    if (last) this.selectObject(last.id);
  }

  private onObjectHover(e: MouseEvent): void {
    const el = (e.target as Element).closest<HTMLElement>(".mindmap-studio-object");
    const id = this.layer?.idAt(el), box = id && this.placed.get(id)?.box;
    if (!el || !box || this.dragging) return;
    const h = handleAt(box, this.mapPoint(e.clientX, e.clientY), EDGE_REACH / this.zoom);
    el.setCssProps({ "--mm-cursor": h ? `${h}-resize` : "move" });
  }

  /** Press on an object: drag its middle to move it, an edge or corner to resize it, double-click to play a video */
  private onObjectDown(e: MouseEvent): void {
    const layer = this.layer, root = this.root, id = layer?.idAt(e.target), from = id && this.placed.get(id);
    if (e.button !== 0 || this.input || !root || !layer || !id || !from || layer.inPlayer(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    layer.stop();
    if (this.attaching) { this.setAttaching(null); return; }
    if (this.arrowFrom) { void this.arrowTo({ object: id }); return; }
    this.selectObject(id);
    if (e.detail >= 2 && layer.play(id)) return;

    const anchor = this.boxes.get(from.node ?? root)!;
    const handle = handleAt(from.box, this.mapPoint(e.clientX, e.clientY), EDGE_REACH / this.zoom);
    // Only what is in view can be snapped to
    const r = this.svg.getBoundingClientRect(), a = this.mapPoint(r.left, r.top), z = this.mapPoint(r.right, r.bottom);
    const targets = [...this.boxes.values(), ...[...this.placed].filter(([k]) => k !== id).map(([, p]) => p.box)]
      .filter(b => b.x < z.x && b.x + b.w > a.x && b.y < z.y && b.y + b.h > a.y);
    // A page can have any shape; a picture or a player keeps its own (web-on-map decision 7)
    const link = this.objects.find(o => o.id === id)?.link ?? "", resize = isWeb(link) && !webSrc(link).player ? snapFree : snapResize;
    let dragging = false, box = from.box;

    const move = (ev: MouseEvent) => {
      const dx = ev.clientX - e.clientX, dy = ev.clientY - e.clientY;
      if (!dragging && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      dragging = true;
      this.dragging = true;
      const mx = dx / this.zoom, my = dy / this.zoom, tol = ev.altKey ? 0 : SNAP_REACH / this.zoom;
      const next = handle ? resize(from.box, handle, mx, my, targets, tol)
        : snapMove({ ...from.box, x: from.box.x + mx, y: from.box.y + my }, targets, tol);
      box = next.box;
      layer.move(id, box, from.node ? joinLine(anchor, box) : null, next.guides);
      this.drawArrows(root, this.boxes, new Map(this.placed).set(id, { ...from, box }), id);
    };
    const cleanup = () => {
      this.dragging = false;
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      window.removeEventListener("keydown", esc, true);
    };
    const esc = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape" || !dragging) return;
      ev.preventDefault();
      ev.stopPropagation();
      cleanup();
      this.render();
    };
    const up = () => {
      cleanup();
      if (!dragging) return;
      void this.apply({ type: "setObject", id, ...relativeTo(box, anchor), w: box.w, h: box.h }).then(ok => { if (!ok) this.render(); });
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    window.addEventListener("keydown", esc, true);
  }

  private onObjectMenu(e: MouseEvent): void {
    const id = this.layer?.idAt(e.target), o = this.objects.find(x => x.id === id), p = id && this.placed.get(id);
    if (this.input || !this.root || !o || !p) return;
    e.preventDefault();
    e.stopPropagation();
    this.selectObject(o.id);
    const menu = new Menu(), rb = this.boxes.get(this.root)!, file = isWeb(o.link) ? null : this.objectFile(o);
    if (isWeb(o.link)) {
      const { player } = webSrc(o.link);
      menu.addItem(i => i.setTitle(player ? "Play" : "Use page").setIcon(player ? "play" : "mouse-pointer-click").onClick(() => void this.layer?.play(o.id)));
      menu.addItem(i => i.setTitle("Open in browser").setIcon("external-link").onClick(() => void window.open(o.link)));
      menu.addItem(i => i.setTitle("Copy address").setIcon("copy").onClick(() => void navigator.clipboard.writeText(o.link)));
      menu.addSeparator();
    }
    if (file && mediaKind(file.path) === "video") {
      menu.addItem(i => i.setTitle("Play").setIcon("play").onClick(() => void this.layer?.play(o.id)));
    }
    menu.addItem(i => i.setTitle("Attach to a node…").setIcon("link").onClick(() => this.setAttaching(o.id)));
    if (o.node) {
      menu.addItem(i => i.setTitle("Detach").setIcon("unlink")
        .onClick(() => void this.apply({ type: "detachObject", id: o.id, ...relativeTo(p.box, rb) })));
    }
    this.addArrowItem(menu, { object: o.id });
    if (file) menu.addItem(i => i.setTitle("Open file").setIcon("file").onClick(() => void this.app.workspace.getLeaf("tab").openFile(file)));
    menu.addSeparator();
    menu.addItem(i => i.setTitle("Remove from map").setIcon("trash-2").onClick(() => void this.apply({ type: "removeObject", id: o.id })));
    menu.showAtMouseEvent(e);
  }

  /** Attaching takes two steps (decision 7): the menu item, then a click on the node */
  private setAttaching(id: string | null): void {
    this.attaching = id;
    this.contentEl.toggleClass("is-attaching", id !== null);
    if (id) this.setArrowFrom(null);
    if (id) { this.contentEl.focus(); new Notice("Click the node to attach it to. Esc cancels."); }
  }

  private attachTo(n: MindNode | null): void {
    const id = this.attaching;
    this.setAttaching(null);
    if (!id || !n || !this.root) return;
    if (n.kind === "root") { new Notice("Choose a node other than the centre: an object that is not attached already keeps its place from the centre."); return; }
    const p = this.placed.get(id), nb = this.boxes.get(n), path = pathOf(this.root, n);
    if (p && nb && path) void this.apply({ type: "attachObject", id, path, expect: n.text, ...relativeTo(p.box, nb) });
  }

  // ── Arrows (map-arrows) ─────────────────────────────────────────────────────

  /** All arrows, or only those of one object, while it is dragged */
  private drawArrows(root: MindNode, boxes: Map<MindNode, Box>, placed = this.placed, object?: string): void {
    const g = this.arrowLayer;
    if (!g) return;
    const redraw = (a: MapArrow | undefined) => !object || a?.from === object || a?.to === object;
    for (const el of Array.from(g.children)) if (redraw(this.arrowAt(el) ?? undefined)) el.remove();
    const rb = boxes.get(root);
    if (!rb || !this.arrows.length) return;
    const at = arrowEnds(root, boxes, placed), middle = rb.x + rb.w / 2;
    const all = [...boxes.values(), ...[...placed.values()].map(p => p.box)];
    for (const a of this.arrows) {
      if (!redraw(a)) continue;
      this.arrowMid.delete(a.id);
      const from = at(a.from), to = at(a.to);
      if (!from || !to) continue;
      // Two nodes one above the other have others between them: go round, away from the root (decision 4)
      const bow = !from.node || !to.node ? null : from.box.x + from.box.w / 2 < middle ? "left" : "right";
      const el = this.drawArrow(a, arrowRoute(from.box, to.box, bow, all.filter(b => b !== from.box && b !== to.box)));
      if ([from, to].some(x => x.node && this.faded.has(x.node))) el.addClass("is-hidden");
      g.appendChild(el);
    }
  }

  private drawArrow(a: MapArrow, route: ReturnType<typeof arrowRoute>): SVGGElement {
    const g = document.createElementNS(SVG_NS, "g");
    g.addClass("mindmap-studio-arrow");
    if (a.id === this.selectedArrow) g.addClass("is-selected");
    (g as unknown as { _arrow: string })._arrow = a.id;
    const path = (d: string, cls: string) => {
      const el = document.createElementNS(SVG_NS, "path");
      el.setAttribute("d", d);
      el.addClass(cls);
      g.appendChild(el);
    };
    const triangle = (p: { x: number; y: number }[]) => path(`M${p.map(v => `${v.x},${v.y}`).join(" L")} Z`, "mm-arrow-head");
    path(route.path("none"), "mm-arrow-hit");            // wide and invisible, easy to click
    path(route.path(a.heads), "mm-arrow-line");
    if (a.heads !== "none") triangle(route.head);
    if (a.heads === "both") triangle(route.tail);
    if (a.label) {
      const text = document.createElementNS(SVG_NS, "text");
      text.setAttribute("x", String(route.mid.x));
      text.setAttribute("y", String(route.mid.y));
      text.textContent = a.label;
      g.appendChild(text);
    }
    this.arrowMid.set(a.id, route.mid);
    return g;
  }

  private arrowAt(target: EventTarget | null): MapArrow | null {
    const g = (target as Element | null)?.closest?.(".mindmap-studio-arrow");
    const id = g && (g as unknown as { _arrow: string })._arrow;
    return this.arrows.find(a => a.id === id) ?? null;
  }

  /** Only the style changes, so the second press of a double-click meets the same element */
  private markArrow(id: string | null): void {
    this.selectedArrow = id;
    for (const el of Array.from(this.stage.querySelectorAll(".mindmap-studio-arrow"))) {
      el.toggleClass("is-selected", (el as unknown as { _arrow: string })._arrow === id);
    }
  }

  private selectArrow(id: string): void {
    this.select(null);
    this.markArrow(id);
  }

  private startArrowEdit(id: string): void {
    const a = this.arrows.find(x => x.id === id), mid = this.arrowMid.get(id);
    if (!a || !mid) return;
    this.openInput("is-edge", "Arrow label", a.label, mid, 160, (EDGE_FONT + 12) * Math.max(this.zoom, 1), label => this.apply({ type: "setArrow", id, label }));
  }

  private showArrowMenu(a: MapArrow, e: MouseEvent): void {
    this.selectArrow(a.id);
    const menu = new Menu();
    menu.addItem(i => i.setTitle("Edit label").setIcon("type").onClick(() => this.startArrowEdit(a.id)));
    menu.addItem(i => i.setTitle("Reverse direction").setIcon("arrow-left-right").onClick(() => void this.apply({ type: "setArrow", id: a.id, reverse: true })));
    menu.addSeparator();
    for (const [title, heads] of [["Heads: end", "end"], ["Heads: both", "both"], ["Heads: none", "none"]] as [string, Heads][]) {
      menu.addItem(i => i.setTitle(title).setChecked(a.heads === heads).onClick(() => void this.apply({ type: "setArrow", id: a.id, heads })));
    }
    menu.addSeparator();
    menu.addItem(i => i.setTitle("Remove arrow").setIcon("trash-2").onClick(() => void this.apply({ type: "removeArrow", id: a.id })));
    menu.showAtMouseEvent(e);
  }

  /** Drawing takes two steps, as attaching does (decision 3): the menu item, then a click on the target */
  private addArrowItem(menu: Menu, from: ArrowEnd): void {
    menu.addItem(i => i.setTitle("Draw arrow to…").setIcon("move-up-right").onClick(() => this.setArrowFrom(from)));
  }

  private setArrowFrom(from: ArrowEnd | null): void {
    if (from) this.setAttaching(null);
    this.arrowFrom = from;
    this.contentEl.toggleClass("is-linking", from !== null);
    if (from) { this.contentEl.focus(); new Notice("Click what the arrow should point to. Esc cancels."); }
  }

  private async arrowTo(to: ArrowEnd | null): Promise<void> {
    const from = this.arrowFrom;
    this.setArrowFrom(null);
    if (!from || !to) return;
    const had = new Set(this.arrows.map(a => a.id));
    if (!await this.apply({ type: "addArrow", from, to })) return;
    const made = this.arrows.find(a => !had.has(a.id));
    if (made) this.selectArrow(made.id);
  }

  /** The file n's note link points to, or null when it does not resolve */
  private noteFile(n: MindNode): TFile | null {
    if (!n.note) return null;
    return this.app.metadataCache.getFirstLinkpathDest(noteLinkpath(n.note), this.file?.path ?? "");
  }

  /** Open n's note beside the map; an unresolved link creates the note at its path first (node-notes decision 5) */
  private async openNote(n: MindNode): Promise<void> {
    if (!n.note || !this.file) return;
    let file = this.noteFile(n);
    if (!file) {
      const target = noteLinkpath(n.note);
      const name = target.endsWith(".md") ? target : `${target}.md`;
      const parent = this.app.fileManager.getNewFileParent(this.file.path);
      const path = normalizePath(target.includes("/") || parent.path === "/" ? name : `${parent.path}/${name}`);
      try { file = await this.app.vault.create(path, ""); }
      catch (err) { new Notice(`Cannot create ${path}: ${(err as Error).message}`); return; }
      this.render();
    }
    await this.showNote(file);
  }

  /**
   * Open a note in the pane split off to the right of the map, reused while it is open, and focus it so the user
   * types at once (node-notes decision 6)
   */
  private async showNote(file: TFile): Promise<WorkspaceLeaf> {
    const ws = this.app.workspace;
    let pane = this.noteLeaf;
    if (!pane || !ws.getLeavesOfType("markdown").includes(pane)) pane = this.noteLeaf = ws.createLeafBySplit(this.leaf, "vertical");
    const target = pane;
    if (file === this.file) await asMarkdown(target, () => target.openFile(file));   // the map's own file: its editor, not a second map
    else await target.openFile(file);
    ws.setActiveLeaf(pane, { focus: true });
    return pane;
  }

  /**
   * Show the map's note at n's line, ready to type (show-node-in-editor): a tab of the note in another pane is
   * brought forward, else the note opens in the notes pane beside the map; then the editors follow n.
   */
  private async showInEditor(n: MindNode): Promise<void> {
    if (!this.file) return;
    const ws = this.app.workspace, path = this.file.path;
    const away = ws.getLeavesOfType("markdown").find(l =>
      (l.getViewState().state as { file?: string } | undefined)?.file === path && l.parent !== this.leaf.parent);
    let leaf: WorkspaceLeaf;
    if (away) { await ws.revealLeaf(away); leaf = away; }
    else leaf = await this.showNote(this.file);
    await this.followInEditors(n);
    ws.setActiveLeaf(leaf, { focus: true });
    if (leaf.view instanceof MarkdownView) leaf.view.editor.focus();
  }

  /**
   * Create an empty note for n in the default folder for new notes, named after the node, link it from n's line and
   * open it beside the map ready to type (node-notes decisions 2, 3 and 7)
   */
  private async addNote(n: MindNode): Promise<void> {
    if (!this.file || !this.root || n.kind === "root") return;
    const source = this.file.path;
    const parent = this.app.fileManager.getNewFileParent(source);
    const path = uniqueNotePath(parent.path, noteFileName(n.text), p => !!this.app.vault.getAbstractFileByPath(p));
    let file: TFile;
    try { file = await this.app.vault.create(path, ""); }
    catch (err) { new Notice(`Cannot create ${path}: ${(err as Error).message}`); return; }
    let link = this.app.fileManager.generateMarkdownLink(file, source, undefined, NOTE_MARK);
    // A link form the map would not read back as a note (unusual settings): fall back to a wikilink
    if (!NOTE_LINK.test(` ${link}`)) link = `[[${this.app.metadataCache.fileToLinktext(file, source, true)}|${NOTE_MARK}]]`;
    const at = pathOf(this.root, n);
    const saved = at ? await this.apply({ type: "setNote", path: at, expect: n.text, note: link }) : false;
    if (!saved) {
      // No node points at the empty file this command just made: remove it (fix-node-note-edits decision 3)
      await this.app.vault.delete(file).catch(() => undefined);
      return;
    }
    await this.showNote(file);
  }

  /**
   * Remove n's note link in one undoable edit, then move the note to the trash as Obsidian's "Deleted files" setting
   * says (node-notes decision 7). An unresolved link is only removed.
   */
  private async deleteNote(n: MindNode): Promise<void> {
    if (!this.root || !n.note) return;
    const at = pathOf(this.root, n);
    if (!at) return;
    const file = this.noteFile(n);
    // Only once the link is gone: a refused edit must not leave a link to a trashed note (fix-node-note-edits)
    const saved = await this.apply({ type: "setNote", path: at, expect: n.text, note: null });
    if (!saved || !file) return;
    const fm = this.app.fileManager as { trashFile?: (f: TFile) => Promise<void> };
    try {
      if (typeof fm.trashFile === "function") await fm.trashFile(file);
      else await this.app.vault.trash(file, true);            // before Obsidian 1.6.6
    } catch (err) { new Notice(`Cannot delete ${file.path}: ${(err as Error).message}`); }
  }

  // ── 寫回筆記 ────────────────────────────────────────────────────────────────

  /** 套用編輯：在 vault.process 裡以當下最新內容重新定位節點（design.md 決策 5） */
  /** Returns whether the edit was written (fix-node-note-edits decision 1) */
  private async apply(op: EditOp | ObjectOp, thenEdit = false): Promise<boolean> {
    if (!this.file) return false;
    let before = "", focus: Path | null = null, reason = null as string | null;
    let sides: Sides | null = null;
    // 第一步：內容（Vault.process，寫入當下重新定位節點）
    await this.app.vault.process(this.file, data => {
      const r = isObjectOp(op) ? applyObjectOp(data, op) : applyEditCore(data, op);
      if (!r.ok) { reason = r.reason; return data; }
      before = data; focus = r.focus;
      sides = isObjectOp(op) ? null : sidesAfterEdit(data, op, r);
      return r.text;
    });
    if (reason === "unreadable") { new Notice(UNREADABLE); return false; }
    if (reason === "stale") { new Notice("The note changed in the meantime; this edit was not saved."); return false; }
    if (reason === "invalid" && (op.type === "addArrow" || op.type === "setArrow")) {
      new Notice("There is already an arrow in that direction, or both ends are the same.");
    }
    if (reason) return false;                                  // 做不到的操作（例如沒有兄弟可交換）：不做事
    // 第二步：左右固定清單用 Obsidian 的 frontmatter API 寫（publish-prep 決策 2）
    const next = sides as Sides | null;
    if (next) {
      await this.app.fileManager.processFrontMatter(this.file, fm => {
        for (const [side, key] of [["left", "mindmap-left"], ["right", "mindmap-right"]] as const) {
          if (next[side].length) fm[key] = next[side]; else delete fm[key];
        }
      });
    }
    // 兩步都完成後才記入復原：復原會整篇寫回編輯前的內容
    this.history.record(before, await this.app.vault.read(this.file));
    await this.reload();
    if (focus && this.root) {
      const n = (focus as Path).reduce<MindNode | undefined>((x, i) => x?.children[i], this.root);
      if (n) {
        // 新節點若落在收合的祖先底下，展開祖先才看得到
        let p: MindNode | undefined = this.root;
        for (const i of (focus as Path).slice(0, -1)) { this.collapsed.delete(p!); p = p!.children[i]; }
        this.collapsed.delete(p!);
        this.select(n);
        if (thenEdit) this.startEdit(n, true);
      }
    }
    return true;
  }

  private async undoRedo(kind: "undo" | "redo"): Promise<void> {
    if (!this.file) return;
    const current = await this.app.vault.read(this.file);
    const r = kind === "undo" ? this.history.undo(current) : this.history.redo(current);
    if (!r.ok) {
      new Notice(kind === "undo" ? "Nothing to undo, or the note changed in the meantime." : "Nothing to redo, or the note changed in the meantime.");
      return;
    }
    let changed = false;
    await this.app.vault.process(this.file, data => {
      if (data !== current) { changed = true; return data; }
      return r.text;
    });
    if (changed) { this.history.clear(); new Notice("The note changed in the meantime; cannot undo."); }
  }

  // ── Links (note-links) ──────────────────────────────────────────────────────

  /** A note link whose note does not exist; a web address never is (node-web-links decision 4) */
  private unresolved(l: Link): boolean {
    return !l.url && !this.resolve(l);
  }

  private resolve(l: Link): TFile | null {
    if (l.url) return null;
    if (!l.linkpath) return this.file;
    return this.app.metadataCache.getFirstLinkpathDest(l.linkpath, this.file?.path ?? "");
  }

  /** One link opens directly; several show a menu at the pointer */
  private openLinks(links: Link[], e: MouseEvent, newTab: boolean): void {
    if (links.length === 1) { void this.follow(links[0]!, newTab); return; }
    const menu = new Menu();
    for (const l of links) menu.addItem(i => i.setTitle(l.display).setIcon(l.url ? "globe" : "file-text").onClick(() => void this.follow(l, newTab)));
    menu.showAtMouseEvent(e);
  }

  /** Open a link's target: a map file as a mindmap, anything else the way Obsidian does (links-open-notes-as-text) */
  private async follow(l: Link, newTab: boolean): Promise<void> {
    // Obsidian hands a web address to the system browser (node-web-links decision 4)
    if (l.url) { window.open(l.url); return; }
    let dest = this.resolve(l);
    if (!dest) dest = await this.createNote(l.linkpath);
    if (!dest) return;
    // A heading in the note already shown: just reveal it, keeping undo history and folds
    if (!newTab && dest === this.file) { if (l.subpath) this.reveal(l.subpath); return; }
    const leaf = newTab ? this.app.workspace.getLeaf("tab") : this.leaf;
    if (!isMapFrontmatter(this.app.metadataCache.getFileCache(dest)?.frontmatter)) {
      await leaf.openFile(dest, l.subpath ? { eState: { subpath: l.subpath } } : undefined);
      return;
    }
    // The target's last zoom, position and folds this session; a heading is still revealed (remember-map-per-note)
    const state = { file: dest.path, subpath: l.subpath || undefined, ...this.memory.recall(dest.path) };
    await leaf.setViewState({ type: VIEW_TYPE, active: true, state });
  }

  /** Same as clicking an unresolved link in a note: create it in the "new note" folder */
  private async createNote(linkpath: string): Promise<TFile | null> {
    const name = linkpath.endsWith(".md") ? linkpath : `${linkpath}.md`;
    const parent = this.app.fileManager.getNewFileParent(this.file?.path ?? "", name);
    const path = normalizePath(linkpath.includes("/") || parent.isRoot() ? name : `${parent.path}/${name}`);
    try { return await this.app.vault.create(path, ""); }
    catch (err) { new Notice(`Could not create ${path}: ${String(err)}`); return null; }
  }

  /** Select a heading target, expand its ancestors and centre it */
  private reveal(subpath: string): void {
    if (!this.root) return;
    const n = nodeForSubpath(this.root, subpath);
    const path = n && pathOf(this.root, n);
    if (!n || !path) return;
    let p: MindNode = this.root;
    for (const i of path) { this.collapsed.delete(p); p = p.children[i]!; }
    this.render();
    this.select(n);
    const b = this.boxes.get(n);
    if (!b) return;
    const view = { w: this.contentEl.clientWidth || 800, h: this.contentEl.clientHeight || 400 };
    this.pan = { x: view.w / 2 - (b.x + b.w / 2) * this.zoom, y: view.h / 2 - (b.y + b.h / 2) * this.zoom };
    this.applyTransform();
  }

  // ── 鍵盤 ────────────────────────────────────────────────────────────────────

  private onKey(e: KeyboardEvent): void {
    if (this.input || !this.root || this.layer?.inPlayer(e.target)) return;
    if (e.key === "Escape" && this.picked.size && !(this.attaching || this.arrowFrom)) {
      e.preventDefault();
      e.stopPropagation();
      this.picked.clear();
      this.markPicked();
      return;
    }
    if (e.key === "Escape" && (this.attaching || this.arrowFrom || this.selectedObject || this.selectedArrow)) {
      e.preventDefault();
      e.stopPropagation();
      if (this.attaching) this.setAttaching(null); else if (this.arrowFrom) this.setArrowFrom(null); else { this.layer?.stop(); this.select(null); }
      return;
    }
    const action = keyToAction(e);
    if (!action) return;
    // An object or an arrow is selected, not a node: keys that act on nodes do nothing (free-media, map-arrows)
    const arrow = this.selectedArrow;
    if ((this.selectedObject || arrow) && action !== "undo" && action !== "redo") {
      e.preventDefault();
      e.stopPropagation();
      if (action === "delete") void this.apply(arrow ? { type: "removeArrow", id: arrow } : { type: "removeObject", id: this.selectedObject! });
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    void this.run(action);
  }

  private async run(key: Action): Promise<void> {
    if (!this.root) return;
    if (key === "undo" || key === "redo") return this.undoRedo(key);
    const n = this.selected ?? this.root;
    const path = pathOf(this.root, n);
    if (!path) return;

    const action = onMap(key, path, this.boxes.get(n)?.side);
    switch (action) {
      case "selectUp": case "selectDown": case "selectParent": case "selectChild": {
        const p = navigate(this.root, path, action, x => this.collapsed.has(x), this.isHiddenNow);
        const next = p.reduce<MindNode>((x, i) => x.children[i]!, this.root);
        this.select(next);
        void this.followInEditors(next);
        return;
      }
      case "toggleFold": return this.toggleFold(n);
      case "rename": return this.startEdit(n, false);
      case "editEdge": return this.startEdgeEdit(n);
      case "addChild": await this.apply({ type: "addChild", path, expect: n.text, text: "" }, true); return;
      case "addSibling": await this.apply({ type: "addSibling", path, expect: n.text, text: "" }, true); return;
      case "delete": await this.apply({ type: "delete", path, expect: n.text }); return;
      // Moves and indents relative to what the map shows (fix-hidden-node-keys)
      default: await this.apply({ type: action, path, expect: n.text, skipHidden: !this.showHidden });
    }
  }

  // ── 平移、縮放、拖放 ────────────────────────────────────────────────────────

  private onWheel(e: WheelEvent): void {
    e.preventDefault();
    const rect = this.svg.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    const next = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, this.zoom * Math.exp(-e.deltaY * 0.0015)));
    // 以游標為中心：游標下的那一點縮放前後位置不變
    this.pan.x = mx - ((mx - this.pan.x) * next) / this.zoom;
    this.pan.y = my - ((my - this.pan.y) * next) / this.zoom;
    this.zoom = next;
    this.applyTransform();
    this.saveLayout();
  }

  private nodeAt(target: EventTarget | null): MindNode | null {
    const g = (target as Element | null)?.closest?.(".mindmap-studio-node");
    return g ? (g as unknown as { _node: MindNode })._node : null;
  }

  private edgeAt(target: EventTarget | null): MindNode | null {
    const el = (target as Element | null)?.closest?.(".mindmap-studio-edge-hit, .mindmap-studio-edge-label");
    return el ? (el as unknown as { _edge: MindNode })._edge : null;
  }

  private calloutAt(target: EventTarget | null): MindNode | null {
    const g = (target as Element | null)?.closest?.(".mindmap-studio-callout");
    return g ? (g as unknown as { _callout: MindNode })._callout : null;
  }

  private onMouseDown(e: MouseEvent): void {
    if (e.button !== 0 || this.input || !this.root) return;
    this.layer?.stop();
    if (this.attaching) { this.attachTo(this.nodeAt(e.target)); return; }
    const callout = this.calloutAt(e.target);
    if (this.arrowFrom) {
      const n = this.nodeAt(e.target) ?? callout, path = n && pathOf(this.root, n);
      void this.arrowTo(n && path ? { path, expect: n.text } : null);
      return;
    }
    if (callout) { this.onCalloutDown(e, callout); return; }
    const start = { x: e.clientX, y: e.clientY };
    const hit = this.nodeAt(e.target);
    const edgeHit = hit ? null : this.edgeAt(e.target), arrowHit = this.arrowAt(e.target);
    const panFrom = { ...this.pan };
    let dragging = false;

    // 拖曳期間的判定一律用「開始那一刻」的版面（drag-reorder design 決策 7）
    const root = this.root, text = this.text, title = this.file?.basename ?? "";
    const origBoxes = new Map(this.boxes);
    const hitBox = hit ? origBoxes.get(hit)! : null;
    const excluded = new Set<MindNode>();
    if (hit) { const walk = (x: MindNode) => { excluded.add(x); x.children.forEach(walk); }; walk(hit); }
    const srcPath = hit ? pathOf(root, hit) : null;
    const foldKeys = this.keysOf(this.collapsed);

    let current: { key: string; op: Extract<EditOp, { type: "drop" }> | null } = { key: "", op: null };
    let floating: SVGGElement | null = null;

    const toLayout = (cx: number, cy: number) => {
      const r = this.svg.getBoundingClientRect();
      return { x: (cx - r.left - this.pan.x) / this.zoom, y: (cy - r.top - this.pan.y) / this.zoom };
    };

    /** 被拖的節點跟著游標（半透明），畫在最上層、不擋滑鼠 */
    const drawFloating = (dx: number, dy: number) => {
      floating?.remove();
      if (!hit || !hitBox) return;
      floating = this.drawNode(hit, { ...hitBox, x: hitBox.x + dx / this.zoom, y: hitBox.y + dy / this.zoom }, false);
      floating.addClass("is-dragging");
      // 不擋滑鼠：交給 .is-dragging 的 pointer-events: none
      this.stage.appendChild(floating);
    };

    /** 依落點重畫：可放置畫「放下後的樹」，不可放置畫原圖並標紅 */
    const update = (ev: MouseEvent) => {
      const p = toLayout(ev.clientX, ev.clientY);
      const t = findSlot(root, origBoxes, p, {
        excluded: n => excluded.has(n), isCollapsed: n => this.collapsed.has(n),
        dragKind: hit!.kind === "heading" ? "heading" : "list", maxReach: this.gaps.hGap * 3,
      });
      const tPath = t ? pathOf(root, t.node) : null;
      // 會成為第一層節點時記下要固定的那一側（pinned-sides 決策 5）; part of the key, so crossing the root's
      // middle while still "inside the root" recomputes the drop (fix-drop-side-across-root)
      const side = dropSide(root, origBoxes, t, p, this.settings.direction);
      const key = t ? slotKey(tPath, t.position, side) : "";
      if (key === current.key) return;
      const ok = !!(t && tPath && srcPath && dropCheck(root, srcPath, tPath, t.position));
      const op: Extract<EditOp, { type: "drop" }> | null = ok && t && tPath && srcPath
        ? { type: "drop", path: srcPath, expect: hit!.text, target: tPath, targetExpect: t.node.text, position: t.position as DropPosition, side,
            // 其他第一層節點凍結在目前畫面上的那一側（pinned-sides 決策 7）
            freeze: side ? Object.fromEntries(root.children.filter(c => c !== hit && origBoxes.get(c)?.side)
              .map(c => [c.text, origBoxes.get(c)!.side!])) : undefined }
        : null;
      const pv = op ? previewDrop(text, title, op) : null;
      current = { key, op: pv ? op : null };
      if (pv) {
        // 照 GitMind：目標位置只畫被拖的節點本身（視為收合），原位置留橙色小標記
        const folded = carryOver(foldKeys, pv.root);
        this.placeholder = srcPath ? withPlaceholder(pv.root, root, srcPath, pv.moved) : null;
        this.draw(pv.root, n => n === pv.moved || folded.has(n), { preview: new Set([pv.moved]) }, readSides(pv.text));
      } else {
        this.placeholder = null;
        this.draw(root, n => this.collapsed.has(n), { dropNo: t ? t.node : null });
      }
    };

    const move = (ev: MouseEvent) => {
      const dx = ev.clientX - start.x, dy = ev.clientY - start.y;
      if (!dragging && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      dragging = true;
      this.dragging = true;
      if (!hit) { this.pan = { x: panFrom.x + dx, y: panFrom.y + dy }; this.applyTransform(); return; }
      if (hit.kind === "root") return;
      update(ev);
      drawFloating(dx, dy);
    };

    const cleanup = () => {
      this.placeholder = null;
      this.dragging = false;
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      window.removeEventListener("keydown", esc, true);
    };
    const esc = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape" || !dragging) return;
      ev.preventDefault();
      ev.stopPropagation();
      cleanup();
      this.render();                                    // 取消：畫回原圖
    };
    const up = (ev: MouseEvent) => {
      cleanup();
      if (!dragging) {
        if (arrowHit) {
          this.selectArrow(arrowHit.id);
          if (e.detail >= 2) this.startArrowEdit(arrowHit.id);
          return;
        }
        // Double-click on a line or its label: edit the label (edge-labels)
        if (edgeHit && e.detail >= 2) { this.select(edgeHit); this.startEdgeEdit(edgeHit); return; }
        const links = hit ? findLinks(hit.text) : [];
        if (links.length && (ev.ctrlKey || ev.metaKey)) { this.select(hit); this.openLinks(links, ev, ev.shiftKey); return; }
        // Shift + click picks a node, or takes it out; a plain click drops the picks (tag-colours decision 4)
        if (ev.shiftKey && !(ev.ctrlKey || ev.metaKey) && hit && hit.kind !== "root") {
          if (this.picked.has(hit)) this.picked.delete(hit); else this.picked.add(hit);
          if (this.selected && this.selected !== hit && !this.picked.has(this.selected) && this.picked.size === 1 && this.selected.kind !== "root") this.picked.add(this.selected);
          this.select(hit);
          this.markPicked();
          return;
        }
        if (this.picked.size) { this.picked.clear(); this.markPicked(); }
        this.select(hit);
        if (e.detail < 2) void this.followInEditors(hit);
        // 雙擊（第二下的 mousedown，detail = 2）進入改字；自己判斷，不靠 dblclick 事件
        if (hit && e.detail >= 2) this.startEdit(hit, false);
        return;
      }
      if (!hit) { this.saveLayout(); return; }           // panned the background
      if (hit.kind === "root") return;
      if (current.op) void this.apply(current.op);
      else this.render();                               // 不可放置或拖到空白：畫回原圖
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    window.addEventListener("keydown", esc, true);
  }
}
