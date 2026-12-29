/**
 * 節點上顯示的文字：v1 是純文字（design.md Non-Goals），只把連結換成看得懂的樣子。
 * 編輯時仍用原文（含 [[ ]]），這裡只影響顯示。
 */
export function displayText(text: string): string {
  return text
    .replace(/<(https?:\/\/[^\s>]+)>/g, "$1")                 // <https://…> shows the address (node-web-links)
    .replace(/!?\[\[([^\]|]+)\|([^\]]+)\]\]/g, (_, _t: string, alias: string) => alias)
    .replace(/!?\[\[([^\]]+)\]\]/g, (_, t: string) => t.replace(/#/g, " > "))
    .replace(/\[([^\]]+)\]\([^)]*\)/g, (_, label: string) => label)
    // 行內記號（pinned-sides）：程式碼 → 粗體 → 刪除線、標記 → 斜體；成對包住文字才算
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*(\S(?:.*?\S)?)\*\*/g, "$1")
    .replace(/(^|[^\w])__(\S(?:.*?\S)?)__(?=$|[^\w])/g, "$1$2")
    .replace(/~~(\S(?:.*?\S)?)~~/g, "$1")
    .replace(/==(\S(?:.*?\S)?)==/g, "$1")
    .replace(/\*(\S(?:.*?\S)?)\*/g, "$1")
    .replace(/(^|[^\w])_(\S(?:.*?\S)?)_(?=$|[^\w])/g, "$1$2");
}

/** Checkbox drawn before a task node's text ("" for non-tasks) */
export function taskPrefix(task: "todo" | "done" | null): string {
  return task === "done" ? "☑ " : task === "todo" ? "☐ " : "";
}
