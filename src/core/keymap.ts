/**
 * 鍵盤操作對應（design.md 決策 9）與方向鍵選取的移動規則。純函式，view 只負責接事件。
 */
import type { Side } from "./layout";
import type { MindNode } from "./parse";

export type Action =
  | "rename" | "editEdge" | "addChild" | "addSibling" | "delete"
  | "moveUp" | "moveDown" | "indent" | "outdent"
  | "toggleFold" | "undo" | "redo"
  | "selectUp" | "selectDown" | "selectParent" | "selectChild";

export interface KeyLike { key: string; altKey: boolean; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean }

export function keyToAction(e: KeyLike): Action | null {
  const mod = e.ctrlKey || e.metaKey;                      // macOS 用 Cmd
  if (mod && e.key.toLowerCase() === "z") return e.shiftKey ? "redo" : "undo";
  if (mod) return null;                                    // 其他組合鍵交給 Obsidian（指令面板等）
  if (e.altKey) {
    return ({ ArrowUp: "moveUp", ArrowDown: "moveDown", ArrowRight: "indent", ArrowLeft: "outdent" } as const)[
      e.key as "ArrowUp"] ?? null;
  }
  if (e.shiftKey && e.key === "F2") return "editEdge";
  switch (e.key) {
    case "Tab": return "addChild";
    case "Enter": return "addSibling";
    case "Delete": return "delete";
    case "F2": return "rename";
    case " ": return "toggleFold";
    case "ArrowUp": return "selectUp";
    case "ArrowDown": return "selectDown";
    case "ArrowLeft": return "selectParent";
    case "ArrowRight": return "selectChild";
    default: return null;
  }
}

/**
 * The action in the note's order for a key pressed on the map: up and down swap on a first-level node on the left,
 * where the order goes upwards (clockwise-order decision 4)
 */
export function onMap<A extends Action>(action: A, path: number[], side: Side | undefined): A | "selectUp" | "selectDown" | "moveUp" | "moveDown" {
  if (path.length !== 1 || side !== "left") return action;
  switch (action) {
    case "selectUp": return "selectDown";
    case "selectDown": return "selectUp";
    case "moveUp": return "moveDown";
    case "moveDown": return "moveUp";
    default: return action;
  }
}

/** 方向鍵移動選取；走不動就停在原地 */
export function navigate(
  root: MindNode, path: number[],
  dir: "selectUp" | "selectDown" | "selectParent" | "selectChild",
  isCollapsed: (n: MindNode) => boolean = () => false,
  /** Nodes left out of the map are skipped (hide-nodes) */
  isHidden: (n: MindNode) => boolean = () => false,
): number[] {
  const at = (p: number[]) => p.reduce<MindNode | undefined>((n, i) => n?.children[i], root);
  const node = at(path);
  if (!node) return [];
  switch (dir) {
    case "selectParent": return path.slice(0, -1);
    case "selectChild": {
      const i = isCollapsed(node) ? -1 : node.children.findIndex(c => !isHidden(c));
      return i >= 0 ? [...path, i] : path;
    }
    default: {
      if (!path.length) return path;
      const parent = at(path.slice(0, -1))!;
      const step = dir === "selectUp" ? -1 : 1;
      let i = path[path.length - 1]! + step;
      while (i >= 0 && i < parent.children.length && isHidden(parent.children[i]!)) i += step;
      return i >= 0 && i < parent.children.length ? [...path.slice(0, -1), i] : path;
    }
  }
}
