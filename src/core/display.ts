/**
 * 節點上顯示的文字：v1 是純文字（design.md Non-Goals），只把連結換成看得懂的樣子。
 * 編輯時仍用原文（含 [[ ]]），這裡只影響顯示。
 */
export function displayText(text: string): string {
  return text
    .replace(/!?\[\[([^\]|]+)\|([^\]]+)\]\]/g, (_, _t: string, alias: string) => alias)
    .replace(/!?\[\[([^\]]+)\]\]/g, (_, t: string) => t.replace(/#/g, " > "))
    .replace(/\[([^\]]+)\]\([^)]*\)/g, (_, label: string) => label);
}
