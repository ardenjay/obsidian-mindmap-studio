/**
 * 心智圖 view 自己的復原／重做（design.md 決策 8）。
 *
 * 記的是整篇文字的前後快照。復原前先確認檔案現在的內容就是當時編輯完的樣子；
 * 不是的話代表別處改過，硬寫回會蓋掉那些改動——所以拒絕並清空。
 */
interface Entry { before: string; after: string }
export type HistoryResult = { ok: true; text: string } | { ok: false };

export class History {
  private undos: Entry[] = [];
  private redos: Entry[] = [];

  constructor(private readonly limit = 100) {}

  record(before: string, after: string): void {
    if (before === after) return;
    this.undos.push({ before, after });
    if (this.undos.length > this.limit) this.undos.shift();
    this.redos = [];
  }

  undo(current: string): HistoryResult {
    const e = this.undos[this.undos.length - 1];
    if (!e) return { ok: false };
    if (current !== e.after) { this.clear(); return { ok: false }; }
    this.undos.pop();
    this.redos.push(e);
    return { ok: true, text: e.before };
  }

  redo(current: string): HistoryResult {
    const e = this.redos[this.redos.length - 1];
    if (!e) return { ok: false };
    if (current !== e.before) { this.clear(); return { ok: false }; }
    this.redos.pop();
    this.undos.push(e);
    return { ok: true, text: e.after };
  }

  canUndo(): boolean { return this.undos.length > 0; }
  canRedo(): boolean { return this.redos.length > 0; }
  clear(): void { this.undos = []; this.redos = []; }
}
