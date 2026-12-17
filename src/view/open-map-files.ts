/**
 * Show map files as maps wherever Obsidian would open them in the Markdown editor (standalone-map-files
 * decisions 3 and 4). Obsidian has no hook for this, so WorkspaceLeaf.setViewState is wrapped.
 */
import type { FileView, ViewState, WorkspaceLeaf } from "obsidian";

/** Tabs in the middle of a deliberate Markdown open */
const deliberate = new WeakSet<WorkspaceLeaf>();

/** Run `open`, letting a map file reach the Markdown editor in this tab */
export async function asMarkdown(leaf: WorkspaceLeaf, open: () => Promise<void>): Promise<void> {
  deliberate.add(leaf);
  try { await open(); } finally { deliberate.delete(leaf); }
}

/** Wrap setViewState; returns the function that removes the wrapper */
export function openMapFilesAsMaps(proto: WorkspaceLeaf, isMap: (path: string) => boolean, viewType: string): () => void {
  const original = proto.setViewState;
  let active = true;

  const redirect = (leaf: WorkspaceLeaf, s: ViewState, eState: unknown): ViewState => {
    const file = s.state?.file;
    if (!active || s.type !== "markdown" || typeof file !== "string" || deliberate.has(leaf) || !isMap(file)) return s;
    // Already in the editor there: Obsidian is only changing its mode
    const view = leaf.view as Partial<FileView> | null;
    if (view?.getViewType?.() === "markdown" && view.file?.path === file) return s;
    const subpath = (eState as { subpath?: unknown } | undefined)?.subpath;
    return { ...s, type: viewType, state: typeof subpath === "string" && subpath ? { file, subpath } : { file } };
  };
  const wrapper = function (this: WorkspaceLeaf, s: ViewState, eState?: unknown): Promise<void> {
    return original.call(this, redirect(this, s, eState), eState);
  };
  proto.setViewState = wrapper;
  return () => {
    active = false;
    // Another plugin may have wrapped it since: then ours stays in the chain and passes everything through
    if (proto.setViewState === wrapper) proto.setViewState = original;
  };
}
