/**
 * 心智圖 view：把 core 的純函式接到 Obsidian 與 DOM 上。
 *
 * 這一層刻意保持薄：剖析（parse）、編輯（applyEdit）、版面（layout）、按鍵（keyToAction）、
 * 狀態延續（carryOver）都在 core 裡有測試；這裡只負責讀寫檔、量字寬、畫 SVG、接事件。
 */
import { ItemView, Notice, TFile, type ViewStateResult, type WorkspaceLeaf } from "obsidian";
import { displayText } from "../core/display";
import { applyEdit, dropCheck, type EditOp, type Path } from "../core/edit";
import { History } from "../core/history";
import { keyToAction, navigate, type Action } from "../core/keymap";
import { layout, type Box } from "../core/layout";
import { parse, type MindNode } from "../core/parse";
import { carryOver, keyOf, pathOf } from "../core/state";

export const VIEW_TYPE = "mindmap-lab-view";

const SVG_NS = "http://www.w3.org/2000/svg";
const PAD_X = 10, PAD_Y = 6, H_GAP = 48, V_GAP = 12;
const DRAG_THRESHOLD = 4;

interface ViewState { file?: string }

export class MindmapView extends ItemView {
  private file: TFile | null = null;
  private root: MindNode | null = null;
  private boxes = new Map<MindNode, Box>();
  private collapsed = new Set<MindNode>();
  private selected: MindNode | null = null;
  private history = new History();

  private svg!: SVGSVGElement;
  private stage!: SVGGElement;
  private pan = { x: 40, y: 0 };
  private zoom = 1;
  private centered = false;
  private input: HTMLInputElement | null = null;
  private measureCtx = document.createElement("canvas").getContext("2d")!;

  constructor(leaf: WorkspaceLeaf) {
    super(leaf);
  }

  getViewType(): string { return VIEW_TYPE; }
  getDisplayText(): string { return this.file ? `心智圖：${this.file.basename}` : "心智圖"; }
  getIcon(): string { return "git-fork"; }

  getState(): Record<string, unknown> { return { file: this.file?.path }; }

  async setState(state: ViewState, result: ViewStateResult): Promise<void> {
    const f = state.file ? this.app.vault.getAbstractFileByPath(state.file) : null;
    this.file = f instanceof TFile ? f : null;
    this.history.clear();
    this.collapsed.clear();
    this.selected = null;
    this.centered = false;
    await this.reload();
    await super.setState(state, result);
  }

  async onOpen(): Promise<void> {
    const el = this.contentEl;
    el.empty();
    el.addClass("mindmap-lab");
    el.tabIndex = 0;
    this.svg = document.createElementNS(SVG_NS, "svg");
    this.svg.addClass("mindmap-lab-svg");
    this.stage = document.createElementNS(SVG_NS, "g");
    this.svg.appendChild(this.stage);
    el.appendChild(this.svg);

    this.registerDomEvent(el, "keydown", e => this.onKey(e));
    // registerDomEvent 只收 HTMLElement；SVG 的事件自己掛，並登記在卸載時拿掉
    const wheel = (e: WheelEvent) => this.onWheel(e);
    const down = (e: MouseEvent) => this.onMouseDown(e);
    this.svg.addEventListener("wheel", wheel, { passive: false });
    this.svg.addEventListener("mousedown", down);
    this.register(() => { this.svg.removeEventListener("wheel", wheel); this.svg.removeEventListener("mousedown", down); });

    // 與筆記同步：任何來源的修改都重新剖析重畫（design.md 決策 6）
    this.registerEvent(this.app.vault.on("modify", f => { if (f === this.file) void this.reload(); }));
    this.registerEvent(this.app.vault.on("delete", f => { if (f === this.file) this.leaf.detach(); }));
    this.registerEvent(this.app.vault.on("rename", f => {
      if (f === this.file) { this.root && (this.root.text = this.file.basename); this.render(); }
    }));
  }

  async onClose(): Promise<void> { this.input?.remove(); }

  // ── 讀檔與重畫 ──────────────────────────────────────────────────────────────

  private async reload(): Promise<void> {
    if (!this.file || !this.stage) return;
    const text = await this.app.vault.read(this.file);
    const old = this.root;
    const foldKeys = old ? this.keysOf(this.collapsed) : new Set<string>();
    const selKeys = old && this.selected ? this.keysOf(new Set([this.selected])) : new Set<string>();
    this.root = parse(text, this.file.basename).root;
    this.collapsed = carryOver(foldKeys, this.root);
    this.selected = [...carryOver(selKeys, this.root)][0] ?? null;
    this.render();
  }

  private keysOf(nodes: Set<MindNode>): Set<string> {
    const out = new Set<string>();
    for (const n of nodes) {
      const p = this.root && pathOf(this.root, n);
      if (p) out.add(keyOf(p, n));
    }
    return out;
  }

  private label(n: MindNode): string {
    const box = n.task === "done" ? "☑ " : n.task === "todo" ? "☐ " : "";
    return box + (displayText(n.text) || " ");
  }

  private measure(n: MindNode): { w: number; h: number } {
    const style = getComputedStyle(this.contentEl);
    const size = n.kind === "root" ? 18 : n.kind === "heading" ? 15 : 14;
    this.measureCtx.font = `${n.kind === "list" ? 400 : 600} ${size}px ${style.fontFamily}`;
    return { w: Math.ceil(this.measureCtx.measureText(this.label(n)).width) + PAD_X * 2, h: Math.round(size * 1.5) + PAD_Y * 2 };
  }

  private render(): void {
    if (!this.root) return;
    this.stage.empty();
    this.boxes = layout(this.root, n => this.measure(n), { hGap: H_GAP, vGap: V_GAP }, n => this.collapsed.has(n));

    if (!this.centered) {
      this.pan = { x: 40, y: this.contentEl.clientHeight / 2 || 200 };
      this.centered = true;
    }
    this.applyTransform();

    const edges = document.createElementNS(SVG_NS, "g");
    const nodes = document.createElementNS(SVG_NS, "g");
    this.stage.append(edges, nodes);

    for (const [n, b] of this.boxes) {
      const parentBox = b;
      if (!this.collapsed.has(n)) {
        for (const c of n.children) {
          const cb = this.boxes.get(c);
          if (!cb) continue;
          const x1 = parentBox.x + parentBox.w, y1 = parentBox.y + parentBox.h / 2;
          const x2 = cb.x, y2 = cb.y + cb.h / 2, mx = (x1 + x2) / 2;
          const path = document.createElementNS(SVG_NS, "path");
          path.setAttribute("d", `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`);
          path.addClass("mindmap-lab-edge");
          edges.appendChild(path);
        }
      }
      nodes.appendChild(this.drawNode(n, b));
    }
  }

  private drawNode(n: MindNode, b: Box): SVGGElement {
    const g = document.createElementNS(SVG_NS, "g");
    g.addClass("mindmap-lab-node", `is-${n.kind}`);
    if (n.task === "done") g.addClass("is-done");
    if (n === this.selected) g.addClass("is-selected");
    g.setAttribute("transform", `translate(${b.x},${b.y})`);
    (g as unknown as { _node: MindNode })._node = n;

    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("width", String(b.w));
    rect.setAttribute("height", String(b.h));
    rect.setAttribute("rx", "6");
    const text = document.createElementNS(SVG_NS, "text");
    text.setAttribute("x", String(PAD_X));
    text.setAttribute("y", String(b.h / 2));
    text.setAttribute("dominant-baseline", "central");
    text.textContent = this.label(n);
    g.append(rect, text);

    if (n.children.length) {
      // 收合標記：圓點；收合時顯示隱藏的子節點數
      const fold = document.createElementNS(SVG_NS, "g");
      fold.addClass("mindmap-lab-fold");
      fold.setAttribute("transform", `translate(${b.w + 8},${b.h / 2})`);
      const c = document.createElementNS(SVG_NS, "circle");
      c.setAttribute("r", "7");
      fold.appendChild(c);
      if (this.collapsed.has(n)) {
        const t = document.createElementNS(SVG_NS, "text");
        t.setAttribute("text-anchor", "middle");
        t.setAttribute("dominant-baseline", "central");
        t.textContent = String(n.children.length);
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
  }

  // ── 選取、收合、改字 ────────────────────────────────────────────────────────

  /**
   * 選取只換樣式、不重畫：重畫會把節點元素整批換掉，雙擊的第二下就點到另一個元素，
   * 瀏覽器不會觸發 dblclick（使用者回報「點心智圖無法編輯」的原因）。
   */
  private select(n: MindNode | null): void {
    this.selected = n;
    for (const el of Array.from(this.stage.querySelectorAll(".mindmap-lab-node"))) {
      el.toggleClass("is-selected", (el as unknown as { _node: MindNode })._node === n);
    }
    this.contentEl.focus();
  }

  private toggleFold(n: MindNode): void {
    if (!n.children.length) return;
    if (this.collapsed.has(n)) this.collapsed.delete(n); else this.collapsed.add(n);
    this.render();
  }

  /** 在節點上疊一個輸入框；Enter 寫回、Esc 取消；isNew 的空節點取消時刪掉 */
  private startEdit(n: MindNode, isNew: boolean): void {
    if (n.kind === "root" || !this.root) return;
    const b = this.boxes.get(n);
    if (!b) return;
    this.input?.remove();
    const input = this.contentEl.createEl("input", { cls: "mindmap-lab-input", type: "text", value: n.text });
    input.style.left = `${this.pan.x + b.x * this.zoom}px`;
    input.style.top = `${this.pan.y + b.y * this.zoom}px`;
    input.style.minWidth = `${Math.max(b.w * this.zoom, 160)}px`;
    input.style.height = `${b.h * this.zoom}px`;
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
      const path = this.root && pathOf(this.root, n);
      if (!path) return;
      const value = input.value.trim();
      if (isNew && (!commit || value === "")) await this.apply({ type: "delete", path, expect: n.text });
      else if (commit && value !== n.text) await this.apply({ type: "rename", path, expect: n.text, text: value });
    };
    input.addEventListener("keydown", e => {
      e.stopPropagation();
      if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); void finish(true); }
      if (e.key === "Escape") { e.preventDefault(); void finish(false); }
    });
    input.addEventListener("blur", () => void finish(true));
  }

  // ── 寫回筆記 ────────────────────────────────────────────────────────────────

  /** 套用編輯：在 vault.process 裡以當下最新內容重新定位節點（design.md 決策 5） */
  private async apply(op: EditOp, thenEdit = false): Promise<void> {
    if (!this.file) return;
    let before = "", after = "", focus: Path | null = null, reason: string | null = null;
    await this.app.vault.process(this.file, data => {
      const r = applyEdit(data, op);
      if (!r.ok) { reason = r.reason; return data; }
      before = data; after = r.text; focus = r.focus;
      return r.text;
    });
    if (reason === "stale") { new Notice("筆記剛被改過，這次編輯沒有寫入"); return; }
    if (reason) return;                                   // 做不到的操作（例如沒有兄弟可交換）：不做事
    this.history.record(before, after);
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
  }

  private async undoRedo(kind: "undo" | "redo"): Promise<void> {
    if (!this.file) return;
    const current = await this.app.vault.read(this.file);
    const r = kind === "undo" ? this.history.undo(current) : this.history.redo(current);
    if (!r.ok) {
      new Notice(kind === "undo" ? "沒有可復原的步驟，或筆記在這之間被改過" : "沒有可重做的步驟，或筆記在這之間被改過");
      return;
    }
    let changed = false;
    await this.app.vault.process(this.file, data => {
      if (data !== current) { changed = true; return data; }
      return r.text;
    });
    if (changed) { this.history.clear(); new Notice("筆記剛被改過，無法復原"); }
  }

  // ── 鍵盤 ────────────────────────────────────────────────────────────────────

  private onKey(e: KeyboardEvent): void {
    if (this.input || !this.root) return;
    const action = keyToAction(e);
    if (!action) return;
    e.preventDefault();
    e.stopPropagation();
    void this.run(action);
  }

  private async run(action: Action): Promise<void> {
    if (!this.root) return;
    if (action === "undo" || action === "redo") return this.undoRedo(action);
    const n = this.selected ?? this.root;
    const path = pathOf(this.root, n);
    if (!path) return;

    switch (action) {
      case "selectUp": case "selectDown": case "selectParent": case "selectChild": {
        const p = navigate(this.root, path, action, x => this.collapsed.has(x));
        this.select(p.reduce<MindNode>((x, i) => x.children[i]!, this.root));
        return;
      }
      case "toggleFold": return this.toggleFold(n);
      case "rename": return this.startEdit(n, false);
      case "addChild": return this.apply({ type: "addChild", path, expect: n.text, text: "" }, true);
      case "addSibling": return this.apply({ type: "addSibling", path, expect: n.text, text: "" }, true);
      case "delete": return this.apply({ type: "delete", path, expect: n.text });
      default: return this.apply({ type: action, path, expect: n.text });
    }
  }

  // ── 平移、縮放、拖放 ────────────────────────────────────────────────────────

  private onWheel(e: WheelEvent): void {
    e.preventDefault();
    const rect = this.svg.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    const next = Math.min(3, Math.max(0.2, this.zoom * Math.exp(-e.deltaY * 0.0015)));
    // 以游標為中心：游標下的那一點縮放前後位置不變
    this.pan.x = mx - ((mx - this.pan.x) * next) / this.zoom;
    this.pan.y = my - ((my - this.pan.y) * next) / this.zoom;
    this.zoom = next;
    this.applyTransform();
  }

  private nodeAt(target: EventTarget | null): MindNode | null {
    const g = (target as Element | null)?.closest?.(".mindmap-lab-node");
    return g ? (g as unknown as { _node: MindNode })._node : null;
  }

  private onMouseDown(e: MouseEvent): void {
    if (e.button !== 0 || this.input || !this.root) return;
    const start = { x: e.clientX, y: e.clientY };
    const hit = this.nodeAt(e.target);
    const panFrom = { ...this.pan };
    let dragging = false;
    let dropTarget: MindNode | null = null;
    const dragEl = hit ? (e.target as Element).closest(".mindmap-lab-node") as SVGGElement : null;
    const hitBox = hit ? this.boxes.get(hit)! : null;

    const move = (ev: MouseEvent) => {
      const dx = ev.clientX - start.x, dy = ev.clientY - start.y;
      if (!dragging && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      dragging = true;
      if (!hit) { this.pan = { x: panFrom.x + dx, y: panFrom.y + dy }; this.applyTransform(); return; }
      if (hit.kind === "root") return;
      // 拖曳節點：跟著游標走，底下的節點標示能不能放
      dragEl!.setAttribute("transform", `translate(${hitBox!.x + dx / this.zoom},${hitBox!.y + dy / this.zoom})`);
      dragEl!.addClass("is-dragging");
      dragEl!.style.pointerEvents = "none";
      const under = this.nodeAt(document.elementFromPoint(ev.clientX, ev.clientY));
      this.stage.querySelectorAll(".is-drop-ok, .is-drop-no").forEach(x => x.removeClass("is-drop-ok", "is-drop-no"));
      dropTarget = under && under !== hit ? under : null;
      if (dropTarget) {
        const ok = this.canDropOn(hit, dropTarget);
        const el = [...this.stage.querySelectorAll(".mindmap-lab-node")]
          .find(x => (x as unknown as { _node: MindNode })._node === dropTarget);
        el?.addClass(ok ? "is-drop-ok" : "is-drop-no");
      }
    };

    const up = () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      if (!dragging) {
        this.select(hit);
        // 雙擊（第二下的 mousedown，detail = 2）進入改字；自己判斷，不靠 dblclick 事件
        if (hit && e.detail >= 2) this.startEdit(hit, false);
        return;
      }
      if (hit && hit.kind !== "root") {
        if (dropTarget && this.canDropOn(hit, dropTarget) && this.root) {
          const path = pathOf(this.root, hit)!, target = pathOf(this.root, dropTarget)!;
          void this.apply({ type: "drop", path, expect: hit.text, target, targetExpect: dropTarget.text });
        } else this.render();
      }
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
  }

  private canDropOn(n: MindNode, target: MindNode): boolean {
    if (!this.root) return false;
    const path = pathOf(this.root, n), tp = pathOf(this.root, target);
    return !!path && !!tp && dropCheck(this.root, path, tp) !== null;
  }
}
