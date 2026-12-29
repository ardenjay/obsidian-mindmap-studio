/**
 * 端對端測試：在真的 Obsidian（AppImage）裡跑外掛，用 CDP 操作並檢查寫回筆記的內容。
 *
 * 全部用臨時目錄：臨時 vault、臨時的 Obsidian 設定資料夾（--user-data-dir），
 * 不碰使用者的 vault 與 ~/.config/obsidian。需要先 npm run build。
 *   npm run e2e            （OBSIDIAN_APPIMAGE 可指定 AppImage 路徑）
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";

const APPIMAGE = process.env.OBSIDIAN_APPIMAGE ?? `${process.env.HOME}/Applications/Obsidian-1.15.1.AppImage`;
const PORT = 9300 + Math.floor(Math.random() * 500);
const ROOT = mkdtempSync(join(tmpdir(), "mindmap-studio-e2e-"));
const VAULT = join(ROOT, "vault"), UD = join(ROOT, "userdata"), SHOTS = process.env.E2E_SHOTS ?? join(ROOT, "shots");

const NOTE = "測試.md";
const INITIAL = "# 專案\n- 需求\n  - 訪談\n- 設計\n## 時程\n- [ ] 第一週\n";

// ── 臨時 vault 與設定 ─────────────────────────────────────────────────────────
mkdirSync(join(VAULT, ".obsidian/plugins/mindmap-studio"), { recursive: true });
mkdirSync(UD, { recursive: true });
mkdirSync(SHOTS, { recursive: true });
for (const f of ["main.js", "manifest.json", "styles.css"]) cpSync(f, join(VAULT, ".obsidian/plugins/mindmap-studio", f));
writeFileSync(join(VAULT, ".obsidian/community-plugins.json"), JSON.stringify(["mindmap-studio"]));
writeFileSync(join(VAULT, NOTE), INITIAL);
const NOTE2 = "兩邊.md";
// 第一層高度 A50、B20、C50、D20 → 分界在 A、B 之後：A B 在右，C D 在左
const INITIAL2 = "- A\n  - a1\n  - a2\n- B\n- C\n  - c1\n  - c2\n- D\n";
writeFileSync(join(VAULT, NOTE2), INITIAL2);
const NOTE3 = "固定.md";
// 重現使用者截圖：Video 有 7 個子節點最高，自動平衡會把它放在左邊
const INITIAL3 = "- 動作\n  - **一手叉腰**\n  - 頭往另一邊倒\n  - 手掌\n  - 整隻手臂\n  - 每天 5 組\n- 作用\n- Video\n" +
  [1, 2, 3, 4, 5, 6, 7].map(i => `  - 片段 ${i}\n`).join("");
writeFileSync(join(VAULT, NOTE3), INITIAL3);
const NOTE4 = "標題.md";
// 使用者實際的筆記結構：第一層是三個 # 標題，Video 最高 → 自動在左
const INITIAL4 = "---\ntags: x\n---\n說明\n# 動作\n" + [1, 2, 3, 4, 5].map(i => `${i}. 步驟 ${i}\n`).join("") +
  "# 作用\n段落\n# Video\n" + [1, 2, 3, 4, 5, 6, 7].map(i => `- 片段 ${i}\n`).join("");
writeFileSync(join(VAULT, NOTE4), INITIAL4);
// note-links: one map that links to other notes
const TRIP = "旅行.md";
const TRIP_TEXT = "- 看 [[行李清單|行李]]\n- [[行程#Day 2]]\n- [[還沒寫]]\n- [[行李清單]] 或 [[行程]]\n- [[地圖.pdf]]\n- 普通\n  - 細節\n- [[之後]]\n";
const SAME = "同頁.md";
writeFileSync(join(VAULT, SAME), "- 跳 [[#Day 2]]\n# Day 1\n- a\n  - a1\n# Day 2\n- b\n");
writeFileSync(join(VAULT, TRIP), TRIP_TEXT);
writeFileSync(join(VAULT, "行李清單.md"), "- 護照\n- 充電器\n");
writeFileSync(join(VAULT, "行程.md"), "# Day 1\n" + [1, 2, 3, 4, 5, 6].map(i => `- 景點 ${i}\n`).join("") + "# Day 2\n- 海邊\n");
writeFileSync(join(VAULT, "地圖.pdf"), "%PDF-1.1\n%%EOF\n");
// edge-labels: one line already labelled
const EDGES = "連線.md";
const EDGES_TEXT = "- 原因 %%edge: 因為%%\n  - 結果\n- 例子\n";
writeFileSync(join(VAULT, EDGES), EDGES_TEXT);
// node-images: an SVG of 480 × 240 (drawn capped at 240 × 120), and a map that uses it
const IMGS = "圖片.md";
const IMGS_TEXT = "- ![[corner.svg]] 牆角\n- 文字\n- ![[nope.png]] 遺失\n";
writeFileSync(join(VAULT, IMGS), IMGS_TEXT);
writeFileSync(join(VAULT, "corner.svg"), '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240"><rect width="480" height="240" fill="#3b6fd6"/></svg>');
writeFileSync(join(UD, "obsidian.json"), JSON.stringify({ vaults: { e2e00000: { path: VAULT, ts: Date.now(), open: true } } }));

const app = spawn("xvfb-run", ["-a", "-s", "-screen 0 1600x1000x24", APPIMAGE,
  "--no-sandbox", `--user-data-dir=${UD}`, `--remote-debugging-port=${PORT}`],
  { env: { ...process.env, APPIMAGE_EXTRACT_AND_RUN: "1" }, stdio: "ignore", detached: true });

const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok }); console.log(`${ok ? "✓" : "✗"} ${name}${ok ? "" : `\n    ${detail}`}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

let browser;
try {
  // 等 CDP 起來
  for (let i = 0; i < 60; i++) {
    try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(1000); }
  }
  browser = await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`);
  let page;
  for (let i = 0; i < 60 && !page; i++) {
    page = browser.contexts().flatMap(c => c.pages()).find(p => p.url().includes("index.html"));
    if (!page) await sleep(1000);
  }
  if (!page) throw new Error("找不到 Obsidian 的 vault 視窗");
  await page.waitForFunction(() => window.app?.workspace?.layoutReady, null, { timeout: 60000 });

  // 第一次開有外掛的 vault 會問要不要信任作者
  const trust = page.getByRole("button", { name: /Trust author|信任/ });
  if (await trust.count()) await trust.first().click();
  await page.waitForFunction(() => window.app.plugins.enabledPlugins.has("mindmap-studio"), null, { timeout: 30000 })
    .then(() => check("外掛載入並啟用", true), e => check("外掛載入並啟用", false, String(e)));

  const read = () => page.evaluate(p => window.app.vault.adapter.read(p), NOTE);
  const nodes = () => page.locator(".mindmap-studio-node");
  const node = text => page.locator(".mindmap-studio-node", { has: page.locator("text", { hasText: new RegExp(`^(☐ |☑ )?${text}$`) }) });

  // 開筆記 → 執行指令
  // Obsidian 剛開新 vault 時偶爾會自己重載一次，正在跑的 evaluate 會被丟掉：
  // 把「開筆記 → 等它成為作用中檔案 → 執行指令 → 等圖畫出來」整段一起重試
  let cmd = false;
  for (let i = 0; ; i++) {
    try {
      await page.waitForFunction(() => window.app?.workspace?.layoutReady, null, { timeout: 30000 });
      await page.evaluate(async p => {
        const leaf = window.app.workspace.getLeaf();
        await leaf.openFile(window.app.vault.getAbstractFileByPath(p));
        window.app.workspace.setActiveLeaf(leaf, { focus: true });
      }, NOTE);
      // 指令的 checkCallback 看的是「目前作用中的檔案」，要等 Obsidian 真的切過去
      await page.waitForFunction(p => window.app.workspace.getActiveFile()?.path === p, NOTE, { timeout: 10000 });
      cmd = await page.evaluate(() => window.app.commands.executeCommandById("mindmap-studio:open-current-note"));
      await page.waitForSelector(".mindmap-studio-node", { timeout: 10000 });
      break;
    } catch (e) {
      if (i >= 4) throw e;
      await sleep(1500);
    }
  }
  check("指令「Open current note as mindmap」存在且可執行", cmd === true);
  check("介面英文：指令名稱與分頁標題", await page.evaluate(() =>
    window.app.commands.commands["mindmap-studio:open-current-note"]?.name.endsWith("Open current note as mindmap") &&
    window.app.workspace.getLeavesOfType("mindmap-studio-view")[0]?.getDisplayText().startsWith("Mindmap: ")));
  await page.evaluate(() => window.app.commands.executeCommandById("mindmap-studio:open-current-note"));
  await sleep(500);
  const ver = await page.evaluate(async () => {
    window.app.setting.open();
    window.app.setting.openTabById("mindmap-studio");
    await new Promise(r => setTimeout(r, 300));
    const item = [...(window.app.setting.activeTab?.containerEl.querySelectorAll(".setting-item") ?? [])].at(-1);
    const out = { name: item?.querySelector(".setting-item-name")?.textContent, desc: item?.querySelector(".setting-item-description")?.textContent,
      version: window.app.plugins.plugins["mindmap-studio"].manifest.version };
    window.app.setting.close();
    return out;
  });
  check("show-version: settings tab ends with the version and build commit",
    ver.name === "Version" && new RegExp(`^${ver.version.replace(/\./g, "\\.")} \\(([0-9a-f]{7,}(-dirty)?|unknown)\\)$`).test(ver.desc ?? ""), JSON.stringify(ver));
  check("同一篇再執行一次指令，不會多開一個心智圖", await page.evaluate(() => window.app.workspace.getLeavesOfType("mindmap-studio-view").length) === 1);

  // mindmap-file-view: the map tab is a file view of its note
  check("mindmap-file-view: with the map focused, the active file is the note", await page.evaluate(n => {
    const leaf = window.app.workspace.getLeavesOfType("mindmap-studio-view")[0];
    window.app.workspace.setActiveLeaf(leaf, { focus: true });
    return window.app.workspace.getActiveFile()?.path === n;
  }, NOTE));
  const fv = await page.evaluate(async () => {
    const app = window.app, ws = app.workspace;
    const main = ws.getLeavesOfType("mindmap-studio-view")[0];
    const f = await app.vault.create("fv-before.md", "- a\n");
    const leaf = ws.getLeaf("tab");
    await leaf.setViewState({ type: "mindmap-studio-view", active: true, state: { file: f.path } });
    await new Promise(r => setTimeout(r, 300));
    await app.fileManager.renameFile(f, "fv-after.md");
    await new Promise(r => setTimeout(r, 300));
    const renamed = { open: ws.getLeavesOfType("mindmap-studio-view").includes(leaf), title: leaf.getDisplayText(),
      root: leaf.view.containerEl.querySelector(".mindmap-studio-node.is-root text")?.textContent };
    await app.vault.delete(app.vault.getAbstractFileByPath("fv-after.md"));
    await new Promise(r => setTimeout(r, 300));
    const closed = !ws.getLeavesOfType("mindmap-studio-view").includes(leaf);
    if (!closed) leaf.detach();
    ws.setActiveLeaf(main, { focus: true });
    return { renamed, closed };
  });
  check("mindmap-file-view: renaming the note keeps the map and updates title and root",
    fv.renamed.open && fv.renamed.title === "Mindmap: fv-after" && fv.renamed.root === "fv-after", JSON.stringify(fv.renamed));
  check("mindmap-file-view: deleting the note closes the map", fv.closed);
  const otherRename = await page.evaluate(async () => {
    const app = window.app;
    const main = app.workspace.getLeavesOfType("mindmap-studio-view")[0];
    const rootText = () => main.view.containerEl.querySelector(".mindmap-studio-node.is-root text")?.textContent;
    const other = await app.vault.create("fv-other.md", "- x\n");
    const before = rootText();
    await app.fileManager.renameFile(other, "fv-other-renamed.md");
    await new Promise(r => setTimeout(r, 400));
    const after = rootText();
    await app.vault.delete(app.vault.getAbstractFileByPath("fv-other-renamed.md"));
    return { before, after };
  });
  check("fix-rename-root: renaming another note leaves the map's root alone",
    otherRename.before === "測試" && otherRename.after === "測試", JSON.stringify(otherRename));
  await sleep(300);
  await sleep(500);
  check("畫出 7 個節點（根＋6）", (await nodes().count()) === 7, `實得 ${await nodes().count()}`);
  check("根節點顯示檔名", (await page.locator(".mindmap-studio-node.is-root text").textContent()) === "測試");
  check("待辦節點顯示 ☐", (await node("第一週").count()) === 1);
  await page.screenshot({ path: join(SHOTS, "1-open.png") });

  // node-selection-text: a selected node is the page's text selection of its subtree, inside the view
  const pageSel = () => page.evaluate(() => {
    const s = document.getSelection(), view = window.app.workspace.getLeavesOfType("mindmap-studio-view")[0].view;
    return { text: s?.toString() ?? "", inside: !!s?.anchorNode && view.containerEl.contains(s.anchorNode) };
  });
  await node("需求").click();
  await sleep(100);
  let sel = await pageSel();
  check("node-selection-text: clicking a node selects its subtree Markdown inside the view",
    sel.text === "- 需求\n  - 訪談" && sel.inside, JSON.stringify(sel));
  await page.keyboard.press("ArrowDown");
  await sleep(100);
  sel = await pageSel();
  check("node-selection-text: moving the selection with the keyboard updates the text", sel.text === "- 設計" && sel.inside, JSON.stringify(sel));
  const emptyBox = await page.locator(".mindmap-studio-svg").boundingBox();
  await page.mouse.click(emptyBox.x + 8, emptyBox.y + 8);
  await sleep(100);
  check("node-selection-text: clicking empty space clears the selection", (await pageSel()).text === "");
  await node("訪談").dblclick();
  await sleep(100);
  check("node-selection-text: the node editor keeps its own selection",
    await page.evaluate(() => { const i = document.querySelector(".mindmap-studio-input"); return !!i && i.selectionEnd > i.selectionStart; }));
  await page.keyboard.press("Escape");
  await sleep(100);

  // follow-in-editor: the note's open editor follows nodes the user selects; the map keeps focus
  const editorState = () => page.evaluate(p => {
    const v = window.app.workspace.getLeavesOfType("markdown").map(l => l.view).find(x => x.file?.path === p);
    const map = window.app.workspace.getLeavesOfType("mindmap-studio-view")[0].view;
    return { line: v?.editor.getCursor().line, mapFocused: map.containerEl.contains(document.activeElement) };
  }, NOTE);
  await node("需求").click();
  await sleep(100);
  let ed = await editorState();
  check("follow-in-editor: clicking a node moves the open editor to its line, the map keeps focus",
    ed.line === 1 && ed.mapFocused, JSON.stringify(ed));
  const boxedLines = () => page.evaluate(() => [...document.querySelectorAll(".cm-line.mindmap-studio-flash")].map(l => l.textContent));
  const flashBox = await boxedLines();      // 需求 and its child 訪談 (live preview may hide the list markers)
  check("follow-in-editor: the section is boxed", flashBox.length === 2, JSON.stringify(flashBox));
  await sleep(3000);
  check("follow-in-editor: the box goes away", (await boxedLines()).length === 0);
  await page.keyboard.press("ArrowDown");
  await sleep(100);
  ed = await editorState();
  check("follow-in-editor: arrow keys move the editor too", ed.line === 3, JSON.stringify(ed));
  const typed = await page.evaluate(async p => {
    const v = window.app.workspace.getLeavesOfType("markdown").map(l => l.view).find(x => x.file?.path === p);
    v.editor.setCursor({ line: 5, ch: 0 });
    v.editor.replaceRange("x", { line: 5, ch: 0 });
    await new Promise(r => setTimeout(r, 2500));      // Obsidian saves, the map reloads and keeps its selection
    const line = v.editor.getCursor().line;
    v.editor.replaceRange("", { line: 5, ch: 0 }, { line: 5, ch: 1 });
    await new Promise(r => setTimeout(r, 2500));      // back to the original text for the checks below
    return line;
  }, NOTE);
  check("follow-in-editor: the map reloading does not move the editor's cursor", typed === 5, String(typed));
  // The note behind another tab in its pane: clicking a node brings it to the front
  await page.evaluate(async p => {
    const ws = window.app.workspace;
    const note = ws.getLeavesOfType("markdown").find(l => l.view.file?.path === p);
    ws.setActiveLeaf(note, { focus: false });
    const front = ws.getLeaf("tab");
    await front.openFile(await window.app.vault.create("follow-front.md", "front"));
    window.__followFront = front;
    ws.setActiveLeaf(ws.getLeavesOfType("mindmap-studio-view")[0], { focus: true });
  }, NOTE);
  await sleep(300);
  await node("設計").click();
  await sleep(500);
  const bg = await page.evaluate(p => {
    const note = window.app.workspace.getLeavesOfType("markdown").find(l => l.view.file?.path === p);
    const map = window.app.workspace.getLeavesOfType("mindmap-studio-view")[0].view;
    return { shown: note.view.containerEl.isShown(), line: note.view.editor.getCursor().line,
      mapFocused: map.containerEl.contains(document.activeElement) };
  }, NOTE);
  check("follow-in-editor: a note behind another tab is brought to the front and followed",
    bg.shown && bg.line === 3 && bg.mapFocused, JSON.stringify(bg));
  await page.evaluate(async () => {
    window.__followFront.detach();
    await window.app.vault.delete(window.app.vault.getAbstractFileByPath("follow-front.md"));
    window.app.workspace.setActiveLeaf(window.app.workspace.getLeavesOfType("mindmap-studio-view")[0], { focus: true });
  });
  await sleep(300);

  // hide-nodes: hide from the right-click menu, show hidden nodes faded, show again
  const menuItem = title => page.locator(".menu-item", { hasText: title }).first();
  const beforeHide = await read();
  await node("設計").click({ button: "right" });
  await menuItem("Hide from mindmap").click();
  await sleep(600);
  check("hide-nodes: Hide from mindmap writes the comment and removes the node",
    (await read()) === beforeHide.replace("- 設計\n", "- 設計 %%mindmap: hide%%\n") && (await node("設計").count()) === 0, await read());
  const blank = await page.locator(".mindmap-studio-svg").boundingBox();
  await page.mouse.click(blank.x + 8, blank.y + 8, { button: "right" });
  await menuItem("Show hidden nodes").click();
  await sleep(300);
  check("hide-nodes: Show hidden nodes draws it faded", (await page.locator(".mindmap-studio-node.is-hidden").count()) === 1);
  await node("設計").click({ button: "right" });
  await menuItem("Show in mindmap").click();
  await sleep(600);
  check("hide-nodes: Show in mindmap removes the comment", (await read()) === beforeHide, await read());
  await page.mouse.click(blank.x + 8, blank.y + 8, { button: "right" });
  await menuItem("Show hidden nodes").click();
  await sleep(300);

  // callouts: add from the menu, drag it, the comment gets the offset; Ctrl+Z puts it back
  const beforeCallout = await read();
  await node("設計").click({ button: "right" });
  await menuItem("Add callout").click();
  await sleep(200);
  await page.keyboard.type("note");
  await page.keyboard.press("Enter");
  await sleep(600);
  const bubble = page.locator(".mindmap-studio-callout").first();
  check("callouts: Add callout writes the comment and draws a bubble",
    (await read()) === beforeCallout.replace("- 設計\n", "- 設計 %%callout: note%%\n") && (await bubble.count()) === 1, await read());
  const bubbleBox = await bubble.boundingBox();
  await page.mouse.move(bubbleBox.x + bubbleBox.width / 2, bubbleBox.y + bubbleBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(bubbleBox.x + bubbleBox.width / 2 + 40, bubbleBox.y + bubbleBox.height / 2 - 30, { steps: 5 });
  await page.mouse.up();
  await sleep(600);
  check("callouts: dragging writes dx/dy", /- 設計 %%callout dx=-?\d+ dy=-?\d+: note%%\n/.test(await read()), await read());
  await page.keyboard.press("Control+z");
  await sleep(600);
  check("callouts: undo puts the bubble back", (await read()) === beforeCallout.replace("- 設計\n", "- 設計 %%callout: note%%\n"), await read());
  await node("設計").click({ button: "right" });
  await menuItem("Remove callout").click();
  await sleep(600);
  check("callouts: Remove callout restores the line", (await read()) === beforeCallout && (await bubble.count()) === 0, await read());

  // node-notes: Add note creates the file and the 📝 link, the note opens beside the map, Delete note trashes the file
  const beforeNote = await read();
  await node("設計").click({ button: "right" });
  await menuItem("Add note").click();
  await sleep(800);
  check("node-notes: Add note links a new note and shows the icon",
    /- 設計 \[\[設計\|📝\]\]\n/.test(await read()) && (await page.locator(".mindmap-studio-note-icon").count()) === 1, await read());
  const pane = await page.evaluate(() => {
    const ws = window.app.workspace;
    const l = ws.getLeavesOfType("markdown").find(x => x.view.file?.path === "設計.md");
    return { open: !!l, active: ws.activeLeaf === l };
  });
  check("node-notes: the note opens in a focused pane beside the map", pane.open && pane.active, JSON.stringify(pane));
  await page.keyboard.type("more text");
  await sleep(2500);
  const noteText = await page.evaluate(async () => {
    const f = window.app.vault.getAbstractFileByPath("設計.md");
    return f ? await window.app.vault.read(f) : null;
  });
  check("node-notes: typing goes straight into the note", (noteText ?? "").includes("more text"), String(noteText));
  await page.evaluate(() => window.app.workspace.setActiveLeaf(window.app.workspace.getLeavesOfType("mindmap-studio-view")[0], { focus: true }));
  await sleep(200);
  await node("設計").click({ button: "right" });
  await menuItem("Delete note").click();
  await sleep(600);
  const gone = await page.evaluate(() => !window.app.vault.getAbstractFileByPath("設計.md"));
  check("node-notes: Delete note removes the link and the file", (await read()) === beforeNote && gone, await read());
  // The note's pane is left empty after the delete and covers part of the map: close it, as a user would
  await page.evaluate(() => {
    const ws = window.app.workspace;
    for (const l of ws.getLeavesOfType("empty")) if (l.getRoot() === ws.rootSplit) l.detach();
    ws.setActiveLeaf(ws.getLeavesOfType("mindmap-studio-view")[0], { focus: true });
  });
  await sleep(300);

  // 改字：點選 → F2 → 輸入 → Enter
  await node("訪談").click();
  await page.keyboard.press("F2");
  await page.locator(".mindmap-studio-input").fill("使用者訪談");
  await page.keyboard.press("Enter");
  await sleep(600);
  check("F2 改字寫回筆記（只改那一行）", (await read()) === INITIAL.replace("  - 訪談", "  - 使用者訪談"), await read());

  // 雙擊改字（使用者回報「點心智圖無法編輯」）
  await node("需求").dblclick();
  const dblInput = await page.locator(".mindmap-studio-input").count();
  check("雙擊節點出現改字輸入框", dblInput === 1);
  if (dblInput) {
    await page.locator(".mindmap-studio-input").fill("需求清單");
    await page.keyboard.press("Enter");
    await sleep(600);
    check("雙擊改字寫回筆記", (await read()).includes("- 需求清單\n"), await read());
    // 改回來，後面的步驟才對得上
    await node("需求清單").click();
    await page.keyboard.press("F2");
    await page.locator(".mindmap-studio-input").fill("需求");
    await page.keyboard.press("Enter");
    await sleep(600);
  }

  // Tab 新增子節點並輸入
  await node("設計").click();
  await page.keyboard.press("Tab");
  await page.locator(".mindmap-studio-input").waitFor();
  await page.keyboard.type("原型");
  await page.keyboard.press("Enter");
  await sleep(600);
  check("Tab 新增子節點（沿用兩格縮排）", (await read()).includes("- 設計\n  - 原型\n"), await read());

  // Alt+↑ 交換
  await node("設計").click();
  await page.keyboard.press("Alt+ArrowUp");
  await sleep(600);
  check("Alt+↑ 與前一個兄弟交換（子樹一起走）", (await read()).startsWith("# 專案\n- 設計\n  - 原型\n- 需求\n  - 使用者訪談\n"), await read());

  // 復原
  await page.keyboard.press("Control+z");
  await sleep(600);
  check("Ctrl+Z 復原交換", (await read()).startsWith("# 專案\n- 需求\n  - 使用者訪談\n- 設計\n"), await read());

  // 收合
  const before = await nodes().count();
  await node("專案").click();
  await page.keyboard.press(" ");
  await sleep(300);
  check("空白鍵收合子樹（筆記不變）", (await nodes().count()) < before && (await read()).includes("# 專案"), `收合後 ${await nodes().count()} / ${before}`);
  await page.screenshot({ path: join(SHOTS, "2-folded.png") });
  await page.keyboard.press(" ");
  await sleep(300);

  // 從編輯器端修改 → 圖跟著更新
  await page.evaluate(async p => {
    const f = window.app.vault.getAbstractFileByPath(p);
    await window.app.vault.modify(f, (await window.app.vault.read(f)) + "- [x] 第二週\n");
  }, NOTE);
  await sleep(800);
  check("筆記被別處修改後，圖上出現新節點", (await node("第二週").count()) === 1);

  // 拖放前先縮小到整張圖都在視窗裡：手動算的滑鼠座標不會自動捲動，節點在視窗外就按不到
  console.log(`    視窗 ${await page.evaluate(() => `${innerWidth}×${innerHeight}`)}`);
  const svgBox = await page.locator(".mindmap-studio-svg").boundingBox();
  await page.mouse.move(svgBox.x + 20, svgBox.y + svgBox.height / 2);
  await page.mouse.wheel(0, 400);
  await sleep(300);

  // 拖放：把「第二週」拖到「需求」上
  const src = await node("第二週").boundingBox(), dst = await node("需求").boundingBox();
  await page.mouse.move(src.x + src.width / 2, src.y + src.height / 2);
  await page.mouse.down();
  await page.mouse.move(src.x + 20, src.y + 10, { steps: 5 });
  await page.mouse.move(dst.x + dst.width / 2, dst.y + dst.height / 2, { steps: 10 });
  const okMark = await page.locator(".mindmap-studio-node.is-preview").count() >= 1 ? 1 : 0;
  await page.mouse.up();
  await sleep(700);
  check("拖曳中出現放下後的預覽", okMark === 1);
  check("拖放：待辦清單項目成為「需求」的子節點", (await read()).includes("- 需求\n  - 使用者訪談\n  - [x] 第二週\n"), await read());

  // 標題不能拖進清單
  const h = await node("時程").boundingBox(), l = await node("設計").boundingBox();
  await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
  await page.mouse.down();
  await page.mouse.move(h.x + 20, h.y + 10, { steps: 5 });
  await page.mouse.move(l.x + l.width / 2, l.y + l.height / 2, { steps: 10 });
  const noMark = await page.locator(".is-drop-no").count();
  const textBefore = await read();
  await page.mouse.up();
  await sleep(500);
  check("標題拖到清單上顯示不可放置，放開後筆記不變", noMark === 1 && (await read()) === textBefore);

  // Delete
  await node("原型").click();
  await page.keyboard.press("Delete");
  await sleep(600);
  check("Delete 刪除節點", !(await read()).includes("原型"), await read());

  // ── drag-reorder：拖到上緣／下緣排序，放開前先預覽 ──────────────────────
  const rectOf = async text => node(text).locator("rect").boundingBox();
  const dragTo = async (from, to, edge, { release = true } = {}) => {
    const a = await rectOf(from), b = await rectOf(to);
    // 以節點高度的比例指上緣／下緣：縮小顯示時固定 3px 會落進中間區段
    const ty = edge === "top" ? b.y + b.height * 0.12 : edge === "bottom" ? b.y + b.height * 0.88 : b.y + b.height / 2;
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(a.x + a.width / 2 + 15, a.y + a.height / 2 + 5, { steps: 4 });
    await page.mouse.move(b.x + b.width / 2, ty, { steps: 10 });
    await sleep(250);
    if (release) { await page.mouse.up(); await sleep(700); }
  };
  const preview = () => page.locator(".mindmap-studio-node.is-preview");
  /** 讀 frontmatter 的值（Obsidian 用 processFrontMatter 寫，格式會正規化，所以比值不比字） */
  const fm = async p => {
    await sleep(300);
    return page.evaluate(p => window.app.metadataCache.getFileCache(window.app.vault.getAbstractFileByPath(p))?.frontmatter ?? {}, p);
  };
  const body = t => t.replace(/^---\n[\s\S]*?\n---\n/, "");

  const s0 = await read();
  // A：「設計」拖到「需求」上緣 → 放開前出現預覽且位置在需求之前，筆記未變
  await dragTo("設計", "需求", "top", { release: false });
  const pv = await preview().count();
  const pvText = pv ? await preview().first().locator("text").textContent() : "";
  const pvBox = pv ? await preview().first().locator("rect").boundingBox() : null;
  const reqBox = await rectOf("需求");
  check("drag-reorder：放開前出現預覽節點（預覽色）", pv >= 1 && pvText === "設計", `預覽 ${pv} 個：${pvText}`);
  check("drag-reorder：預覽位置在目標之前", !!pvBox && pvBox.y < reqBox.y, JSON.stringify({ pvBox, reqBox }));
  check("drag-reorder：預覽時筆記尚未改變", (await read()) === s0);
  await page.screenshot({ path: join(SHOTS, "4-preview.png") });
  await page.mouse.up();
  await sleep(700);
  check("drag-reorder：放開後插在目標之前（與預覽一致）", (await read()).startsWith("# 專案\n- 設計\n- 需求\n"), await read());
  check("drag-reorder：放開後預覽樣式消失", (await preview().count()) === 0);

  // B：「第一週」（時程底下）拖到「使用者訪談」下緣 → 插在它之後、改用它的縮排
  await dragTo("第一週", "使用者訪談", "bottom");
  check("drag-reorder：跨分支插在目標之後並改縮排", (await read()).includes("  - 使用者訪談\n  - [ ] 第一週\n"), await read());

  // C：清單拖到標題上緣 → 不可放置、沒有預覽、放開後不變
  const s1 = await read();
  await dragTo("設計", "時程", "top", { release: false });
  check("drag-reorder：清單拖到標題旁不顯示預覽並標示不可放置",
    (await preview().count()) === 0 && (await page.locator(".is-drop-no").count()) === 1);
  await page.mouse.up();
  await sleep(500);
  check("drag-reorder：不可放置時放開筆記不變", (await read()) === s1);

  // D：拖到空白處 → 取消，畫面回原狀
  const d = await rectOf("設計"), svgB = await page.locator(".mindmap-studio-svg").boundingBox();
  await page.mouse.move(d.x + d.width / 2, d.y + d.height / 2);
  await page.mouse.down();
  await page.mouse.move(d.x + 30, d.y + 30, { steps: 4 });
  await page.mouse.move(svgB.x + svgB.width - 15, svgB.y + svgB.height - 15, { steps: 8 });
  await sleep(200);
  await page.mouse.up();
  await sleep(500);
  check("drag-reorder：拖到空白處放開＝取消", (await read()) === s1 && (await preview().count()) === 0);

  // ── 照 GitMind 影片：空白處落點、預覽不含子節點、原位置橙色標記 ──────────
  // E：拖「需求」（有子節點）到「設計」上緣但不放開 → 預覽只有節點本身、原位置有橙色標記；Esc 取消
  const s2 = await read();
  await dragTo("需求", "設計", "top", { release: false });
  check("GitMind：預覽只畫被拖節點本身，不畫它的子節點", (await preview().count()) === 1 && (await node("使用者訪談").count()) === 0,
    `預覽 ${await preview().count()}、使用者訪談 ${await node("使用者訪談").count()}`);
  check("GitMind：原位置顯示橙色小標記", (await page.locator(".mindmap-studio-placeholder").count()) === 1);
  await page.screenshot({ path: join(SHOTS, "5-gitmind-preview.png") });
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await sleep(500);
  check("GitMind：Esc 取消後筆記不變、子節點與畫面恢復",
    (await read()) === s2 && (await node("使用者訪談").count()) === 1 && (await page.locator(".mindmap-studio-placeholder").count()) === 0);

  // F：把「設計」拖到「需求」右側、它的子節點左方的空白處（高度在第一個子節點之上）→ 成為需求的第一個子節點
  const req = await rectOf("需求"), kid = await rectOf("使用者訪談"), dsn = await rectOf("設計");
  await page.mouse.move(dsn.x + dsn.width / 2, dsn.y + dsn.height / 2);
  await page.mouse.down();
  await page.mouse.move(dsn.x + 30, dsn.y + 20, { steps: 4 });
  const gapX = (req.x + req.width + kid.x) / 2;
  await page.mouse.move(gapX, kid.y - 2, { steps: 10 });
  await sleep(250);
  const onEmpty = await page.evaluate(([x, y]) => !document.elementFromPoint(x, y)?.closest(".mindmap-studio-node"), [gapX, kid.y - 2]);
  check("GitMind：游標在空白處（不在任何節點上）也出現預覽", onEmpty && (await preview().count()) === 1);
  await page.mouse.up();
  await sleep(700);
  check("GitMind：空白處放開 → 插在該父節點對應的子節點之間", (await read()).includes("- 需求\n  - 設計\n  - 使用者訪談\n"), await read());

  // 滾輪縮放與拖曳平移
  const t0 = await page.locator(".mindmap-studio-svg > g").getAttribute("transform");
  const box = await page.locator(".mindmap-studio-svg").boundingBox();
  await page.mouse.move(box.x + box.width - 30, box.y + box.height - 30);
  await page.mouse.wheel(0, -300);
  await sleep(200);
  const t1 = await page.locator(".mindmap-studio-svg > g").getAttribute("transform");
  check("滾輪縮放", t0 !== t1 && /scale\((?!1\))/.test(t1), `${t0} → ${t1}`);
  await page.screenshot({ path: join(SHOTS, "3-final.png") });

  console.log(`\n最後的筆記內容：\n${await read()}`);

  // ── balanced-layout：第一層左右自動平衡 ──────────────────────────────────
  await page.evaluate(async p => {
    for (const l of window.app.workspace.getLeavesOfType("mindmap-studio-view")) l.detach();
    // 剛關掉的是作用中的窗格，getLeaf() 可能回那個已關的窗格：直接用現有的 Markdown 窗格
    const leaf = window.app.workspace.getLeavesOfType("markdown")[0] ?? window.app.workspace.getLeaf(true);
    await leaf.openFile(window.app.vault.getAbstractFileByPath(p));
    window.app.workspace.setActiveLeaf(leaf, { focus: true });
  }, NOTE2);
  await page.waitForFunction(p => window.app.workspace.getActiveFile()?.path === p, NOTE2);
  await page.evaluate(() => window.app.commands.executeCommandById("mindmap-studio:open-current-note"));
  await page.waitForSelector(".mindmap-studio-node", { timeout: 10000 });
  await sleep(500);
  const read2 = () => page.evaluate(p => window.app.vault.adapter.read(p), NOTE2);
  const rootR = await page.locator(".mindmap-studio-node.is-root rect").boundingBox();
  const [ra, rb, rc, rd, rc1] = await Promise.all(["A", "B", "C", "D", "c1"].map(t => rectOf(t)));
  check("balanced：A、B 在根右側", ra.x > rootR.x + rootR.width && rb.x > rootR.x + rootR.width);
  check("balanced：C、D 在根左側", rc.x + rc.width < rootR.x && rd.x + rd.width < rootR.x, JSON.stringify({ rootR, rc, rd }));
  check("clockwise-order: A, B down the right side, then C, D up the left; children still top to bottom",
    ra.y < rb.y && rd.y < rc.y && rc1.y < (await rectOf("c2")).y, JSON.stringify({ ra, rb, rc, rd, rc1 }));
  check("balanced：左側子節點往左展開（c1 在 C 左邊）", rc1.x + rc1.width < rc.x);
  check("balanced：整張圖水平置中", await page.evaluate(() => {
    const svg = document.querySelector(".mindmap-studio-svg").getBoundingClientRect();
    const rects = [...document.querySelectorAll(".mindmap-studio-node rect")].map(r => r.getBoundingClientRect());
    const minX = Math.min(...rects.map(r => r.left)), maxX = Math.max(...rects.map(r => r.right));
    return Math.abs((minX + maxX) / 2 - (svg.left + svg.width / 2)) < 20;
  }));
  const foldC = await node("C").locator(".mindmap-studio-fold circle").boundingBox();
  check("balanced：左側節點的收合圓點畫在左邊", !!foldC && foldC.x + foldC.width <= rc.x + 1, JSON.stringify({ foldC, rc }));
  const edgeOk = await page.evaluate(() => {
    // 每條連線的兩端都要貼著節點：左側節點的線從父節點左緣接到子節點右緣
    const svgEdges = [...document.querySelectorAll(".mindmap-studio-edge")];
    return svgEdges.every(e => /^M-?[\d.]+,-?[\d.]+ C/.test(e.getAttribute("d") ?? ""));
  });
  const cEdgeX = await page.evaluate(() => {
    const nodes = [...document.querySelectorAll(".mindmap-studio-node")];
    const c = nodes.find(n => n.textContent === "C"), c1 = nodes.find(n => n.textContent === "c1");
    const box = el => el.querySelector("rect").getBoundingClientRect();
    const end = [...document.querySelectorAll(".mindmap-studio-edge")].map(e => e.getBoundingClientRect())
      .find(r => Math.abs(r.left - box(c1).right) < 2 && Math.abs(r.right - box(c).left) < 2);
    return !!end;
  });
  check("balanced：左側連線從父節點左緣接到子節點右緣", edgeOk && cEdgeX);
  // ── pro-style：沉穩商務樣式 ───────────────────────────────────────────────
  await page.locator(".mindmap-studio-svg").click({ position: { x: 5, y: 5 } });   // 取消選取，外框不干擾
  await sleep(200);
  const st = await page.evaluate(() => {
    const q = s => [...document.querySelectorAll(s)];
    const cs = el => getComputedStyle(el);
    const root = document.querySelector(".mindmap-studio-node.is-root rect");
    const d1 = q(".mindmap-studio-node.is-d1");
    const deep = q(".mindmap-studio-node.is-deep");
    const e1 = q(".mindmap-studio-edge.is-d1"), eDeep = q(".mindmap-studio-edge:not(.is-d1)");
    const fits = q(".mindmap-studio-node").every(g => {
      const t = g.querySelector("text").getBoundingClientRect(), r = g.querySelector("rect").getBoundingClientRect();
      return t.left >= r.left - 0.5 && t.right <= r.right + 0.5;
    });
    return {
      rootFill: cs(root).fill,
      d1Weight: d1.length ? Number(cs(d1[0].querySelector("text")).fontWeight) : 0,
      deepWeight: deep.length ? Number(cs(deep[0].querySelector("text")).fontWeight) : 0,
      e1Width: e1.length ? parseFloat(cs(e1[0]).strokeWidth) : 0,
      eDeepWidth: eDeep.length ? parseFloat(cs(eDeep[0]).strokeWidth) : 0,
      noBorder: d1.length > 0 && deep.length > 0 && [...d1, ...deep].every(g => cs(g.querySelector("rect")).stroke === "none" || parseFloat(cs(g.querySelector("rect")).strokeWidth) === 0),
      fits,
    };
  });
  check("pro-style：根節點深藍底", st.rootFill === "rgb(47, 74, 109)", JSON.stringify(st));
  check("pro-style：第一層粗體、深層一般字重", st.d1Weight >= 600 && st.deepWeight > 0 && st.deepWeight < 600, JSON.stringify(st));
  check("pro-style：第一層連線比深層粗", st.e1Width > st.eDeepWidth && st.eDeepWidth > 0, JSON.stringify(st));
  check("pro-style：卡片沒有框線", st.noBorder, JSON.stringify(st));
  check("pro-style：每個節點的文字都在卡片內（量測與顯示字級一致）", st.fits);
  const darkFill = await page.evaluate(() => {
    document.body.classList.add("theme-dark"); document.body.classList.remove("theme-light");
    const fill = getComputedStyle(document.querySelector(".mindmap-studio-node.is-d1 rect")).fill;
    document.body.classList.remove("theme-dark"); document.body.classList.add("theme-light");
    const m = fill.match(/\d+/g)?.map(Number) ?? [255, 255, 255];
    return (m[0] * 0.299 + m[1] * 0.587 + m[2] * 0.114);
  });
  check("pro-style：深色主題卡片為深色", darkFill < 90, `亮度 ${darkFill}`);
  await page.screenshot({ path: join(SHOTS, "6-balanced.png") });

  // 左側空白處：把 B 拖到 C 與 c1 之間的空白、高度在 c1 之上 → 成為 C 的第一個子節點
  const sB = await read2();
  const bb = await rectOf("B");
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await page.mouse.down();
  await page.mouse.move(bb.x + 20, bb.y + 15, { steps: 4 });
  const gx = (rc1.x + rc1.width + rc.x) / 2;
  await page.mouse.move(gx, rc1.y - 2, { steps: 12 });
  await sleep(250);
  check("balanced：左側空白處出現預覽", (await preview().count()) === 1 && (await read2()) === sB);
  await page.mouse.up();
  await sleep(700);
  check("balanced：左側空白處放開 → 成為 C 的第一個子節點", (await read2()).includes("- C\n  - B\n  - c1\n"), await read2());

  // 拖到另一側：復原後，把右側的 A 拖到左側 D 的下緣（C 與 D 之間）→ 筆記第一層順序變成 B C A D
  await page.keyboard.press("Control+z");
  await sleep(700);
  check("balanced：復原回原狀", (await read2()) === INITIAL2, await read2());
  await dragTo("A", "D", "bottom");
  const fm2 = await fm(NOTE2);
  check("balanced＋pinned：拖到另一側＝調整第一層順序，並在 frontmatter 固定到該側",
    body(await read2()) === "- B\n- C\n  - c1\n  - c2\n- A\n  - a1\n  - a2\n- D\n" &&
    JSON.stringify(fm2["mindmap-left"]) === '["C","A","D"]' && JSON.stringify(fm2["mindmap-right"]) === '["B"]', JSON.stringify(fm2) + "\n" + await read2());

  // ── clockwise-order: drops and keys on the left side ──────────────────────
  const downLeft = async () => (await Promise.all(["A", "B", "C", "D"].map(async t => ({ t, r: await rectOf(t) }))))
    .filter(x => x.r.x < rootR.x).sort((x, y) => x.r.y - y.r.y).map(x => x.t).join("");
  const inNote = async () => [...body(await read2()).matchAll(/^- (.)/gm)].map(m => m[1]).join("");
  check("clockwise-order: dropped between C and D, it is between them on the map", (await downLeft()) === "DAC", await downLeft());
  await dragTo("B", "D", "top");
  check("clockwise-order: dropped above the top left node, it is the last in the note and at the top left", (await downLeft()) === "BDAC" && (await inNote()) === "CADB", (await downLeft()) + " " + (await inNote()));
  await page.keyboard.press("Control+z");
  await sleep(700);
  const selectedText = () => page.locator(".mindmap-studio-node.is-selected text").first().textContent();
  await node("C").click();
  await page.keyboard.press("ArrowUp");
  const up1 = await selectedText();
  await page.keyboard.press("ArrowDown");
  const down1 = await selectedText();
  await page.keyboard.press("ArrowDown");
  const down2 = await selectedText();
  check("clockwise-order: arrow keys on the left go the way they point, and round to the right side", up1 === "A" && down1 === "C" && down2 === "B", [up1, down1, down2].join());
  await node("C").click();
  await page.keyboard.press("Alt+ArrowUp");
  await sleep(700);
  check("clockwise-order: Alt+↑ on the left moves the node up", (await downLeft()) === "DCA" && (await inNote()) === "BACD", (await downLeft()) + " " + (await inNote()));
  await page.screenshot({ path: join(SHOTS, "clockwise-order.png") });

  // ── pinned-sides：拖到哪側就固定在哪側（記在 frontmatter）──────────────────
  await page.evaluate(async p => {
    for (const l of window.app.workspace.getLeavesOfType("mindmap-studio-view")) l.detach();
    const leaf = window.app.workspace.getLeavesOfType("markdown")[0] ?? window.app.workspace.getLeaf(true);
    await leaf.openFile(window.app.vault.getAbstractFileByPath(p));
    window.app.workspace.setActiveLeaf(leaf, { focus: true });
  }, NOTE3);
  await page.waitForFunction(p => window.app.workspace.getActiveFile()?.path === p, NOTE3);
  await page.evaluate(() => window.app.commands.executeCommandById("mindmap-studio:open-current-note"));
  await page.waitForSelector(".mindmap-studio-node", { timeout: 10000 });
  await sleep(500);
  const read3 = () => page.evaluate(p => window.app.vault.adapter.read(p), NOTE3);
  const nodeTexts = await page.locator(".mindmap-studio-node text").allTextContents();
  check("pinned：粗體記號不顯示（**一手叉腰** → 一手叉腰）", nodeTexts.includes("一手叉腰") && !nodeTexts.some(t => t.includes("**")), JSON.stringify(nodeTexts));
  const rootP = await page.locator(".mindmap-studio-node.is-root rect").boundingBox();
  const vid = await rectOf("Video");
  check("pinned：前提——Video 原本被自動分到左側", vid.x + vid.width < rootP.x);
  // 把 Video 拖到右側「作用」的上緣 → 插在 動作 與 作用 之間、固定在右
  const act = await rectOf("作用");
  await page.mouse.move(vid.x + vid.width / 2, vid.y + vid.height / 2);
  await page.mouse.down();
  await page.mouse.move(vid.x + 20, vid.y + 10, { steps: 4 });
  await page.mouse.move(act.x + act.width / 2, act.y + 3, { steps: 14 });
  await sleep(300);
  const pvR = (await preview().count()) ? await preview().first().locator("rect").boundingBox() : null;
  const rootNow = await page.locator(".mindmap-studio-node.is-root rect").boundingBox();
  check("pinned：預覽中 Video 出現在右側", !!pvR && pvR.x > rootNow.x + rootNow.width, JSON.stringify({ pvR, rootNow }));
  await page.mouse.up();
  await sleep(800);
  const t3 = await read3();
  const fm3 = await fm(NOTE3);
  check("pinned：frontmatter 記錄被拖的 Video，其他節點也凍結在原本的一側", JSON.stringify(fm3["mindmap-right"]) === '["動作","Video","作用"]' && !fm3["mindmap-left"], JSON.stringify(fm3));
  const vid2 = await rectOf("Video"), root2 = await page.locator(".mindmap-studio-node.is-root rect").boundingBox();
  check("pinned：放開後 Video 留在右側（重新平衡也不會跑回左邊）", vid2.x > root2.x + root2.width, JSON.stringify({ vid2, root2 }));
  const clips = [1, 2, 3, 4, 5, 6, 7].map(i => `  - 片段 ${i}\n`).join("");
  check("pinned：內文只多了 frontmatter，第一層順序變成 動作、Video、作用",
    t3.endsWith(INITIAL3.replace("- 作用\n- Video\n" + clips, "- Video\n" + clips + "- 作用\n")), t3);

  // ── pinned-sides 修訂：使用者實際情境（標題）——Video 拖到右邊，其他節點不換邊 → 三個都在右 ──
  await page.evaluate(async p => {
    for (const l of window.app.workspace.getLeavesOfType("mindmap-studio-view")) l.detach();
    const leaf = window.app.workspace.getLeavesOfType("markdown")[0] ?? window.app.workspace.getLeaf(true);
    await leaf.openFile(window.app.vault.getAbstractFileByPath(p));
    window.app.workspace.setActiveLeaf(leaf, { focus: true });
  }, NOTE4);
  await page.waitForFunction(p => window.app.workspace.getActiveFile()?.path === p, NOTE4);
  await page.evaluate(() => window.app.commands.executeCommandById("mindmap-studio:open-current-note"));
  await page.waitForSelector(".mindmap-studio-node", { timeout: 10000 });
  await sleep(500);
  const read4 = () => page.evaluate(p => window.app.vault.adapter.read(p), NOTE4);
  const r4 = await page.locator(".mindmap-studio-node.is-root rect").boundingBox();
  const v4 = await rectOf("Video"), z4 = await rectOf("作用");
  check("freeze：前提——Video 在左、作用在右", v4.x + v4.width < r4.x && z4.x > r4.x + r4.width, JSON.stringify({ v4, z4, r4 }));
  await page.mouse.move(v4.x + v4.width / 2, v4.y + v4.height / 2);
  await page.mouse.down();
  await page.mouse.move(v4.x + 20, v4.y + 10, { steps: 4 });
  await page.mouse.move(z4.x + z4.width / 2, z4.y + z4.height - 3, { steps: 14 });
  await sleep(300);
  await page.mouse.up();
  await sleep(800);
  const r4b = await page.locator(".mindmap-studio-node.is-root rect").boundingBox();
  const sidesNow = await Promise.all(["動作", "作用", "Video"].map(async t => (await rectOf(t)).x > r4b.x + r4b.width));
  check("freeze：Video 拖到右邊後，三個第一層節點都在右邊", sidesNow.every(Boolean), JSON.stringify(sidesNow));
  const t4 = await read4();
  const fm4 = await fm(NOTE4);
  check("freeze：frontmatter 三個都記在右側、其他欄位的值不變", JSON.stringify(fm4["mindmap-right"]) === '["動作","作用","Video"]' && fm4.tags === "x", JSON.stringify(fm4));
  // 兩步寫入（內容＋processFrontMatter）後，Ctrl+Z 一次就整篇回到拖曳前
  await page.locator(".mindmap-studio-svg").click({ position: { x: 5, y: 5 } });
  await page.keyboard.press("Control+z");
  await sleep(800);
  check("publish-prep：拖曳換邊後 Ctrl+Z 一次還原內容與 frontmatter", (await read4()) === INITIAL4, await read4());

  // ── settings：設定頁與即時套用 ─────────────────────────────────────────────
  const plugin = "window.app.plugins.plugins['mindmap-studio']";
  await page.evaluate(() => { window.app.setting.open(); window.app.setting.openTabById("mindmap-studio"); });
  await sleep(500);
  // Obsidian 1.15 的設定頁不一定是 .modal：直接從我們設定頁自己的容器讀
  const names = await page.evaluate(() => [...window.app.setting.activeTab.containerEl.querySelectorAll(".setting-item-name")].map(e => e.textContent));
  check("settings：設定頁有六個選項（英文）", ["Layout", "Open in", "Fit on open", "Theme", "Font size", "Spacing"].every(n => names.includes(n)), JSON.stringify(names));
  const pick = async (name, value) => {
    const ok = await page.evaluate(([name, value]) => {
      const item = [...window.app.setting.activeTab.containerEl.querySelectorAll(".setting-item")]
        .find(i => i.querySelector(".setting-item-name")?.textContent === name);
      const sel = item?.querySelector("select");
      if (!sel) return false;
      sel.value = value;
      sel.dispatchEvent(new Event("change"));
      return true;
    }, [name, value]);
    if (!ok) throw new Error(`設定頁找不到「${name}」的下拉選單`);
    await sleep(400);
  };
  // 只往右
  await pick("Layout", "right");
  await page.evaluate(() => window.app.setting.close());
  await sleep(500);
  const r5 = await page.locator(".mindmap-studio-node.is-root rect").boundingBox();
  const allRight = await Promise.all(["動作", "作用", "Video"].map(async t => (await rectOf(t)).x > r5.x + r5.width));
  check("settings：改成只往右，已開的圖立即全部在右", allRight.every(Boolean), JSON.stringify(allRight));
  const before5 = JSON.stringify(await fm(NOTE4));
  await dragTo("Video", "動作", "top");
  const after5 = await read4();
  check("settings：只往右時拖曳不改 frontmatter 的左右清單", JSON.stringify(await fm(NOTE4)) === before5 && after5.includes("# Video\n"), after5.slice(0, 160));
  // 彩色分支＋字級大
  await page.evaluate(() => { window.app.setting.open(); window.app.setting.openTabById("mindmap-studio"); });
  await sleep(400);
  await pick("Theme", "colorful");
  await pick("Font size", "large");
  await page.evaluate(() => window.app.setting.close());
  await sleep(500);
  const colors = await page.evaluate(() => [...document.querySelectorAll(".mindmap-studio-node.is-d1 rect")].map(r => getComputedStyle(r).fill));
  check("settings：彩色分支——第一層分支各自不同色", colors.length === 3 && new Set(colors).size === 3, JSON.stringify(colors));
  const fitsLarge = await page.evaluate(() => [...document.querySelectorAll(".mindmap-studio-node")].every(g => {
    const t = g.querySelector("text").getBoundingClientRect(), r = g.querySelector("rect").getBoundingClientRect();
    return t.left >= r.left - 0.5 && t.right <= r.right + 0.5;
  }));
  const rootSize = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector(".mindmap-studio-node.is-root text")).fontSize));
  check("settings：字級大——文字變大且仍在卡片內", fitsLarge && rootSize > 19, `root ${rootSize}px`);
  await page.screenshot({ path: join(SHOTS, "7-settings.png") });
  // 開啟時自動縮放：圖比窄窗格寬 → 縮小到放得下
  const fit = await page.evaluate(() => {
    const svg = document.querySelector(".mindmap-studio-svg").getBoundingClientRect();
    const rs = [...document.querySelectorAll(".mindmap-studio-node rect")].map(r => r.getBoundingClientRect());
    const g = document.querySelector(".mindmap-studio-svg > g").getAttribute("transform");
    return { inside: rs.every(r => r.left >= svg.left - 1 && r.right <= svg.right + 1 && r.top >= svg.top - 1 && r.bottom <= svg.bottom + 1), g };
  });
  check("settings：開啟時自動縮放——整張圖都在視窗內", fit.inside && /scale\(0\./.test(fit.g), JSON.stringify(fit));
  // 新分頁開啟
  await page.evaluate(async p => {
    window.app.plugins.plugins["mindmap-studio"].prefs.openIn = "tab";
    for (const l of window.app.workspace.getLeavesOfType("mindmap-studio-view")) l.detach();
    const leaf = window.app.workspace.getLeavesOfType("markdown")[0];
    window.app.workspace.setActiveLeaf(leaf, { focus: true });
  }, NOTE4);
  await page.waitForFunction(p => window.app.workspace.getActiveFile()?.path === p, NOTE4);
  await page.evaluate(() => window.app.commands.executeCommandById("mindmap-studio:open-current-note"));
  await sleep(800);
  const sameGroup = await page.evaluate(() => {
    const md = window.app.workspace.getLeavesOfType("markdown")[0], mm = window.app.workspace.getLeavesOfType("mindmap-studio-view")[0];
    return !!mm && md.parent === mm.parent;
  });
  check("settings：開啟位置＝新分頁（與筆記在同一組分頁，不是分割）", sameGroup);
  // 還原預設，避免影響之後重跑
  await page.evaluate(async () => { const pl = window.app.plugins.plugins["mindmap-studio"]; Object.assign(pl.prefs, { direction: "balanced", openIn: "split", theme: "business", fontSize: "medium" }); await pl.saveData(pl.prefs); });

  // ── note-links: follow [[links]] between mindmaps ─────────────────────────
  await page.evaluate(async p => {
    for (const l of window.app.workspace.getLeavesOfType("mindmap-studio-view")) l.detach();
    const leaf = window.app.workspace.getLeavesOfType("markdown")[0] ?? window.app.workspace.getLeaf();
    await leaf.openFile(window.app.vault.getAbstractFileByPath(p));
    window.app.workspace.setActiveLeaf(leaf, { focus: true });
  }, TRIP);
  await page.waitForFunction(p => window.app.workspace.getActiveFile()?.path === p, TRIP);
  await page.evaluate(() => window.app.commands.executeCommandById("mindmap-studio:open-current-note"));
  await page.waitForSelector(".mindmap-studio-node", { timeout: 10000 });
  await sleep(500);
  const mmFile = () => page.evaluate(() => window.app.workspace.getLeavesOfType("mindmap-studio-view").map(l => l.view.getState().file));
  const mmLeaves = () => page.evaluate(() => window.app.workspace.getLeavesOfType("mindmap-studio-view").length);
  const back = async () => {
    await page.evaluate(() => {
      const leaf = window.app.workspace.getLeavesOfType("mindmap-studio-view")[0];
      window.app.workspace.setActiveLeaf(leaf, { focus: true });
      window.app.commands.executeCommandById("app:go-back");
    });
    await sleep(700);
  };
  const linkStyle = await page.evaluate(() => {
    const g = [...document.querySelectorAll(".mindmap-studio-node")].find(x => x.querySelector("text").textContent === "看 行李");
    const link = g?.querySelector("tspan.mindmap-studio-link");
    const plain = g?.querySelector("text");
    return { link: link?.textContent, linkFill: link && getComputedStyle(link).fill, plainFill: plain && getComputedStyle(plain).fill,
             badge: g?.querySelectorAll(".mindmap-studio-link-badge").length ?? 0,
             plainBadge: [...document.querySelectorAll(".mindmap-studio-node")].find(x => x.querySelector("text").textContent === "普通")?.querySelectorAll(".mindmap-studio-link-badge").length };
  });
  check("note-links：連結文字以連結色顯示", linkStyle.link === "行李" && linkStyle.linkFill !== linkStyle.plainFill, JSON.stringify(linkStyle));
  check("note-links：有連結的節點有 ↗ 標記，沒有連結的沒有", linkStyle.badge === 1 && linkStyle.plainBadge === 0, JSON.stringify(linkStyle));
  check("note-links：不存在的筆記以未解析樣式顯示",
    await page.locator(".mindmap-studio-node tspan.mindmap-studio-link.is-unresolved", { hasText: "還沒寫" }).count() === 1);
  check("note-links：文字與標記都在卡片內", await page.evaluate(() => [...document.querySelectorAll(".mindmap-studio-node")].every(g => {
    const r = g.querySelector("rect").getBoundingClientRect();
    return [...g.querySelectorAll(":scope > text")].every(t => { const b = t.getBoundingClientRect(); return b.left >= r.left - 0.5 && b.right <= r.right + 0.5; });
  })));
  await page.screenshot({ path: join(SHOTS, "8-links.png") });

  await node("看 行李").click();
  await sleep(300);
  check("note-links：單擊只選取，不跳轉", JSON.stringify(await mmFile()) === JSON.stringify([TRIP]) && await node("看 行李").evaluate(g => g.classList.contains("is-selected")));

  // links-open-notes-as-text: an ordinary note opens as text, at the heading; Back shows the map again
  const shownNote = () => page.evaluate(() => {
    const v = window.linkLeaf.view;
    return { type: v.getViewType(), file: v.file?.path, line: v.editor?.getCursor().line };
  });
  const backHere = async () => {
    await page.evaluate(() => { window.app.workspace.setActiveLeaf(window.linkLeaf, { focus: true }); window.app.commands.executeCommandById("app:go-back"); });
    await sleep(700);
  };
  await page.evaluate(() => { window.linkLeaf = window.app.workspace.getLeavesOfType("mindmap-studio-view")[0]; });
  await node("看 行李").click({ modifiers: ["ControlOrMeta"] });
  await sleep(800);
  let note = await shownNote();
  check("links-open-notes-as-text: a link to an ordinary note opens its text in the same tab", note.type === "markdown" && note.file === "行李清單.md", JSON.stringify(note));
  await backHere();
  note = await shownNote();
  check("links-open-notes-as-text: Back shows the map again", note.type === "mindmap-studio-view" && note.file === TRIP, JSON.stringify(note));
  await node("行程 > Day 2").click({ modifiers: ["ControlOrMeta"] });
  await sleep(900);
  note = await shownNote();
  check("links-open-notes-as-text: a heading link opens the text at the heading", note.type === "markdown" && note.file === "行程.md" && note.line === 7, JSON.stringify(note));
  await backHere();
  await node("看 行李").click({ modifiers: ["ControlOrMeta", "Shift"] });
  await sleep(900);
  const inTab = await page.evaluate(() => window.app.workspace.getLeavesOfType("markdown").filter(l => l !== window.linkLeaf && l.view.file?.path === "行李清單.md").map(l => { l.detach(); return 1; }).length);
  note = await shownNote();
  check("links-open-notes-as-text: in a new tab too, the map stays", inTab === 1 && note.type === "mindmap-studio-view", JSON.stringify({ inTab, note }));

  // From here the two targets are map files, and open as maps
  const targets = ["行李清單.md", "行程.md"];
  const targetTexts = await page.evaluate(ps => Promise.all(ps.map(p => window.app.vault.adapter.read(p))), targets);
  const writeTargets = async texts => {
    await page.evaluate(async ([ps, ts]) => { for (const [i, p] of ps.entries()) await window.app.vault.modify(window.app.vault.getAbstractFileByPath(p), ts[i]); }, [targets, texts]);
    await sleep(1200);
  };
  await writeTargets(targetTexts.map(t => `---\nmindmap-studio: map\n---\n${t}`));
  await node("看 行李").click({ modifiers: ["ControlOrMeta"] });
  await sleep(800);
  check("note-links：Ctrl/Cmd+點在同一個分頁開成目標的心智圖（目標是心智圖檔）", JSON.stringify(await mmFile()) === JSON.stringify(["行李清單.md"]) && (await node("護照").count()) === 1,
    JSON.stringify(await mmFile()));
  await back();
  check("note-links：上一頁回到原本的心智圖", JSON.stringify(await mmFile()) === JSON.stringify([TRIP]), JSON.stringify(await mmFile()));

  // remember-map-view: zoom, pan and folds survive following a link and coming Back
  const mapLook = () => page.evaluate(() => ({
    transform: document.querySelector(".mindmap-studio-svg > g")?.getAttribute("transform"),
    nodes: document.querySelectorAll(".mindmap-studio-node").length,
  }));
  const svgR = await page.locator(".mindmap-studio-svg").boundingBox();
  await page.mouse.move(svgR.x + svgR.width / 3, svgR.y + svgR.height / 3);
  await page.mouse.wheel(0, -300);
  await sleep(200);
  // Fold a branch, not the root: folding the root would hide the node followed below
  const foldHandles = await node("普通").locator(".mindmap-studio-fold").count();
  if (foldHandles) await node("普通").locator(".mindmap-studio-fold").click();
  await sleep(300);
  const arranged = await mapLook();
  await node("看 行李").click({ modifiers: ["ControlOrMeta"] });
  await sleep(800);
  await back();
  const restored = await mapLook();
  check("remember-map-view: Back restores zoom, pan and folds",
    foldHandles > 0 && restored.transform === arranged.transform && restored.nodes === arranged.nodes, JSON.stringify({ foldHandles, arranged, restored }));
  if (foldHandles) await node("普通").locator(".mindmap-studio-fold").click();   // unfold again for the checks below
  await sleep(300);
  // Zoom back out at the same point, so the nodes used below are on screen again
  await page.mouse.move(svgR.x + svgR.width / 3, svgR.y + svgR.height / 3);
  await page.mouse.wheel(0, 300);
  await sleep(200);

  await node("行程 > Day 2").click({ modifiers: ["ControlOrMeta"] });
  await sleep(900);
  const headingHit = await page.evaluate(() => {
    const g = document.querySelector(".mindmap-studio-node.is-selected");
    const svg = document.querySelector(".mindmap-studio-svg").getBoundingClientRect();
    const r = g?.querySelector("rect").getBoundingClientRect();
    return { text: g?.querySelector("text").textContent, dx: r ? Math.abs(r.left + r.width / 2 - (svg.left + svg.width / 2)) : -1,
             dy: r ? Math.abs(r.top + r.height / 2 - (svg.top + svg.height / 2)) : -1 };
  });
  check("note-links：[[筆記#標題]] 開啟後選取並置中該標題節點",
    JSON.stringify(await mmFile()) === JSON.stringify(["行程.md"]) && headingHit.text === "Day 2" && headingHit.dx < 5 && headingHit.dy < 5, JSON.stringify(headingHit));
  await back();

  await node("行李清單 或 行程").locator(".mindmap-studio-link-badge").click();
  await sleep(400);
  const items = await page.locator(".menu .menu-item-title").allTextContents();
  check("note-links：多個連結時點標記出現選單", items.includes("行李清單") && items.includes("行程"), JSON.stringify(items));
  await page.locator(".menu .menu-item", { hasText: "行程" }).click();
  await sleep(800);
  check("note-links：從選單選一個就開啟它", JSON.stringify(await mmFile()) === JSON.stringify(["行程.md"]), JSON.stringify(await mmFile()));
  await back();

  await node("看 行李").locator(".mindmap-studio-link-badge").click();
  await sleep(800);
  check("note-links：點 ↗ 標記開啟連結", JSON.stringify(await mmFile()) === JSON.stringify(["行李清單.md"]), JSON.stringify(await mmFile()));
  await back();

  await node("看 行李").click({ modifiers: ["ControlOrMeta", "Shift"] });
  await sleep(900);
  const files2 = await mmFile();
  check("note-links：Ctrl/Cmd+Shift+點開在新分頁", files2.length === 2 && files2.includes(TRIP) && files2.includes("行李清單.md"), JSON.stringify(files2));
  await page.evaluate(() => window.app.workspace.getLeavesOfType("mindmap-studio-view").find(l => l.view.getState().file !== "旅行.md")?.detach());
  await sleep(300);

  const hovered = await page.evaluate(() => new Promise(res => {
    const ref = window.app.workspace.on("hover-link", e => { window.app.workspace.offref(ref); res({ source: e.source, linktext: e.linktext, sourcePath: e.sourcePath }); });
    const g = [...document.querySelectorAll(".mindmap-studio-node")].find(x => x.querySelector("text").textContent === "看 行李");
    g.dispatchEvent(new MouseEvent("mouseover", { bubbles: true, ctrlKey: true }));
    setTimeout(() => res(null), 1500);
  }));
  check("note-links：滑到連結節點時觸發頁面預覽（hover-link）",
    hovered?.source === "mindmap-studio" && hovered.linktext === "行李清單" && hovered.sourcePath === TRIP, JSON.stringify(hovered));

  await node("還沒寫").click({ modifiers: ["ControlOrMeta"] });
  await sleep(1000);
  const created = await page.evaluate(() => !!window.app.vault.getAbstractFileByPath("還沒寫.md"));
  note = await shownNote();
  check("links-open-notes-as-text: a link to a missing note creates it and opens its text", created && note.type === "markdown" && note.file === "還沒寫.md", JSON.stringify(note));
  await backHere();

  // autocomplete
  await node("普通").click();
  await page.keyboard.press("F2");
  await page.locator(".mindmap-studio-input").fill("普通 [[行李");
  await sleep(500);
  const sugg = await page.locator(".suggestion-container .suggestion-item").allTextContents();
  check("note-links：編輯時打 [[ 會列出筆記", sugg.some(t => t.includes("行李清單")), JSON.stringify(sugg));
  await page.keyboard.press("Enter");
  await sleep(300);
  const val = await page.locator(".mindmap-studio-input").inputValue().catch(() => "(closed)");
  check("note-links：選擇建議會插入 [[行李清單]] 並繼續編輯", val === "普通 [[行李清單]]", val);
  await page.keyboard.press("Enter");
  await sleep(600);
  const tripNow = await page.evaluate(p => window.app.vault.adapter.read(p), TRIP);
  check("note-links：Enter 寫回筆記", tripNow.includes("- 普通 [[行李清單]]\n"), tripNow);

  // ── fix-note-links-review ──
  await node("看 行李").locator(".mindmap-studio-link-badge").click({ modifiers: ["ControlOrMeta"] });
  await sleep(800);
  check("review：Ctrl/Cmd+點 ↗ 標記在同一個分頁開啟", JSON.stringify(await mmFile()) === JSON.stringify(["行李清單.md"]), JSON.stringify(await mmFile()));
  await page.evaluate(() => { const ls = window.app.workspace.getLeavesOfType("mindmap-studio-view"); ls.slice(1).forEach(l => l.detach()); });
  await back();
  if (JSON.stringify(await mmFile()) !== JSON.stringify([TRIP])) await page.evaluate(async p => {
    await window.app.workspace.getLeavesOfType("mindmap-studio-view")[0].setViewState({ type: "mindmap-studio-view", state: { file: p } });
  }, TRIP);
  await sleep(500);
  await writeTargets(targetTexts);                     // ordinary notes again for the checks below

  const laterUnresolved = () => page.locator(".mindmap-studio-node tspan.mindmap-studio-link.is-unresolved", { hasText: "之後" }).count();
  const wasUnresolved = await laterUnresolved();
  await page.evaluate(() => window.app.vault.create("之後.md", "- x\n").then(() => true));
  await sleep(1500);
  check("review：目標筆記在別處建立後，連結改成已解析樣式", wasUnresolved === 1 && (await laterUnresolved()) === 0, `${wasUnresolved} → ${await laterUnresolved()}`);

  await node("普通 行李清單").click();
  await page.keyboard.press("F2");
  await sleep(200);
  await page.keyboard.press("F2");
  await sleep(600);
  const f2 = await page.evaluate(() => ({ input: document.querySelectorAll(".mindmap-studio-input").length,
    focused: document.activeElement?.classList.contains("mindmap-studio-input") ?? false,
    modal: document.querySelectorAll(".modal-container").length,
    titleEditing: [...document.querySelectorAll(".view-header-title, .inline-title")].some(e => e.isContentEditable && e === document.activeElement) }));
  check("review：編輯節點時按 F2 不會去改筆記檔名", f2.input === 1 && f2.focused && f2.modal === 0 && !f2.titleEditing, JSON.stringify(f2));
  await page.keyboard.press("Escape");
  await page.evaluate(() => { document.querySelectorAll(".modal-container").forEach(m => m.querySelector(".modal-close-button")?.click()); });
  await sleep(300);

  await page.evaluate(async p => {
    const leaf = window.app.workspace.getLeavesOfType("mindmap-studio-view")[0];
    window.app.workspace.setActiveLeaf(leaf, { focus: true });
    await leaf.setViewState({ type: "mindmap-studio-view", active: true, state: { file: p } });
  }, SAME);
  await sleep(800);
  await node("a").locator(".mindmap-studio-fold").click();
  await sleep(300);
  await node("b").click();
  await page.keyboard.press("F2");
  await page.locator(".mindmap-studio-input").fill("b2");
  await page.keyboard.press("Enter");
  await sleep(600);
  await page.locator(".mindmap-studio-node", { has: page.locator("tspan.mindmap-studio-link") }).click({ modifiers: ["ControlOrMeta"] });
  await sleep(800);
  const sameSel = await page.evaluate(() => document.querySelector(".mindmap-studio-node.is-selected text")?.textContent);
  const a1Hidden = (await node("a1").count()) === 0;
  await page.keyboard.press("ControlOrMeta+z");
  await sleep(700);
  const sameText = await page.evaluate(p => window.app.vault.adapter.read(p), SAME);
  check("review：同一篇的標題連結只選取該標題，保留收合與復原紀錄",
    sameSel === "Day 2" && a1Hidden && sameText.includes("- b\n"), JSON.stringify({ sameSel, a1Hidden, sameText }));
  await back();
  await sleep(300);

  // ── edge-labels ──────────────────────────────────────────────────────────────
  await page.evaluate(async p => {
    const leaf = window.app.workspace.getLeavesOfType("mindmap-studio-view")[0];
    window.app.workspace.setActiveLeaf(leaf, { focus: true });
    await leaf.setViewState({ type: "mindmap-studio-view", active: true, state: { file: p } });
  }, EDGES);
  await sleep(800);
  const readE = () => page.evaluate(p => window.app.vault.adapter.read(p), EDGES);
  const labelTexts = () => page.locator(".mindmap-studio-edge-label text").allTextContents();
  check("edge-labels: existing label is drawn on the line, not in the node",
    JSON.stringify(await labelTexts()) === '["因為"]' && (await node("原因").count()) === 1, JSON.stringify(await labelTexts()));
  const geo = await page.evaluate(() => {
    const r = el => el.getBoundingClientRect();
    const lab = document.querySelector(".mindmap-studio-edge-label rect");
    const nodeRect = t => [...document.querySelectorAll(".mindmap-studio-node")].find(g => g.textContent === t)?.querySelector("rect");
    return { lab: r(lab), root: r(nodeRect("連線")), child: r(nodeRect("原因")) };
  });
  const between = (a, b, l) => Math.min(a.right, b.right) <= Math.min(l.left, l.right) + 0.5 && Math.max(l.left, l.right) <= Math.max(a.left, b.left) + 0.5;
  check("edge-labels: label sits between the two nodes without overlapping", between(geo.root, geo.child, geo.lab), JSON.stringify(geo));
  const masked = await page.evaluate(() => {
    const id = document.querySelector(".mindmap-studio-edge")?.parentElement?.getAttribute("mask")?.match(/#([^)]+)/)?.[1];
    const mask = id ? document.getElementById(id) : null;
    return { holes: mask?.querySelectorAll('rect[fill="black"]').length ?? -1, labels: document.querySelectorAll(".mindmap-studio-edge-label").length };
  });
  check("edge-label-plain-style: lines are masked with one hole per label", masked.holes === masked.labels && masked.labels > 0, JSON.stringify(masked));
  // Middle of the line into a node, in screen coordinates
  const lineMid = t => page.evaluate(t => {
    const hit = [...document.querySelectorAll(".mindmap-studio-edge-hit")].find(h => h._edge?.text === t);
    const pt = hit.getPointAtLength(hit.getTotalLength() / 2).matrixTransform(hit.getScreenCTM());
    return { x: pt.x, y: pt.y };
  }, t);
  let m = await lineMid("結果");
  await page.mouse.dblclick(m.x, m.y);
  await sleep(200);
  check("edge-labels: double-clicking a line opens the label input", (await page.locator(".mindmap-studio-input.is-edge").count()) === 1);
  await page.locator(".mindmap-studio-input.is-edge").fill("導致");
  await page.keyboard.press("Enter");
  await sleep(600);
  check("edge-labels: label written to the child line only", (await readE()) === EDGES_TEXT.replace("  - 結果\n", "  - 結果 %%edge: 導致%%\n"), await readE());
  check("edge-labels: new label drawn", (await labelTexts()).includes("導致"), JSON.stringify(await labelTexts()));
  await page.keyboard.press("ControlOrMeta+z");
  await sleep(600);
  check("edge-labels: Ctrl+Z undoes the label", (await readE()) === EDGES_TEXT, await readE());
  await node("例子").click();
  await page.keyboard.press("Shift+F2");
  await sleep(200);
  await page.locator(".mindmap-studio-input.is-edge").fill("例如");
  await page.keyboard.press("Escape");
  await sleep(400);
  check("edge-labels: Esc cancels", (await readE()) === EDGES_TEXT, await readE());
  await node("例子").click();
  await page.keyboard.press("Shift+F2");
  await sleep(200);
  await page.locator(".mindmap-studio-input.is-edge").fill("例如");
  await page.keyboard.press("Enter");
  await sleep(600);
  check("edge-labels: Shift+F2 edits the line into the selected node", (await readE()).includes("- 例子 %%edge: 例如%%\n"), await readE());
  await page.locator(".mindmap-studio-edge-label", { hasText: "因為" }).dblclick();
  await sleep(200);
  await page.locator(".mindmap-studio-input.is-edge").fill("");
  await page.keyboard.press("Enter");
  await sleep(600);
  check("edge-labels: clearing a label removes the comment", (await readE()).startsWith("- 原因\n"), await readE());
  await node("例子").click();
  await page.keyboard.press("Alt+ArrowRight");
  await sleep(600);
  check("edge-labels: indenting keeps the label with the node", (await readE()).includes("  - 例子 %%edge: 例如%%\n"), await readE());
  await page.screenshot({ path: join(SHOTS, "edge-labels.png") });
  await back();
  await sleep(300);

  // ── node-images ──────────────────────────────────────────────────────────────
  await page.evaluate(async p => {
    const leaf = window.app.workspace.getLeavesOfType("mindmap-studio-view")[0];
    window.app.workspace.setActiveLeaf(leaf, { focus: true });
    await leaf.setViewState({ type: "mindmap-studio-view", active: true, state: { file: p } });
  }, IMGS);
  await sleep(1200);
  const readI = () => page.evaluate(p => window.app.vault.adapter.read(p), IMGS);
  const imgGeo = () => page.evaluate(() => {
    const g = [...document.querySelectorAll(".mindmap-studio-node")].find(x => x.querySelector("image"));
    if (!g) return null;
    const im = g.querySelector("image"), tx = g.querySelector(":scope > text");
    return { w: im.getAttribute("width"), h: im.getAttribute("height"), imgY: Number(im.getAttribute("y")), textY: Number(tx.getAttribute("y")), label: tx.textContent };
  });
  let geoI = await imgGeo();
  check("node-images: embed drawn in the node, capped at 240 wide, text below it",
    !!geoI && geoI.w === "240" && geoI.h === "120" && geoI.label === "牆角" && geoI.textY > geoI.imgY + 120, JSON.stringify(geoI));
  check("node-images: missing file shows a placeholder with its name",
    (await page.locator(".mindmap-studio-image.is-missing", { hasText: "nope.png" }).count()) === 1);

  // Paste a PNG onto 文字
  await node("文字").click();
  await page.evaluate(async () => {
    const c = document.createElement("canvas"); c.width = 60; c.height = 30;
    c.getContext("2d").fillRect(0, 0, 60, 30);
    const blob = await new Promise(r => c.toBlob(r, "image/png"));
    const dt = new DataTransfer();
    dt.items.add(new File([blob], "image.png", { type: "image/png" }));
    const ev = new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true });
    document.querySelector(".workspace-leaf.mod-active .mindmap-studio")?.dispatchEvent(ev);
  });
  await sleep(1000);
  const pasted = await page.evaluate(() => window.app.vault.getFiles().filter(f => f.name.startsWith("Pasted image ")).map(f => f.path));
  const afterPaste = await readI();
  check("node-images: paste saves a Pasted image file and puts it above the text",
    pasted.length === 1 && new RegExp(`^- !\\[\\[${pasted[0]?.replace(/[.]/g, "\\.")}\\]\\] 文字$`, "m").test(afterPaste), JSON.stringify({ pasted, afterPaste }));
  await page.keyboard.press("ControlOrMeta+z");
  await sleep(700);
  check("node-images: undo restores the line and keeps the file",
    (await readI()) === IMGS_TEXT && (await page.evaluate(p => !!window.app.vault.getAbstractFileByPath(p), pasted[0])), await readI());

  // Text on an image node
  await node("牆角").click();
  await page.keyboard.press("F2");
  await sleep(200);
  const editVal = await page.locator(".mindmap-studio-input").inputValue();
  await page.locator(".mindmap-studio-input").fill("角落");
  await page.keyboard.press("Enter");
  await sleep(600);
  check("node-images: the editor shows only the text, and saving keeps the image",
    editVal === "牆角" && (await readI()).startsWith("- ![[corner.svg]] 角落\n"), JSON.stringify({ editVal, text: await readI() }));
  await node("角落").click({ button: "right" });
  await menuItem("Text above image").click();
  await sleep(700);
  geoI = await imgGeo();
  check("node-images: Text above image moves the embed after the text and the text row on top",
    (await readI()).startsWith("- 角落 ![[corner.svg]]\n") && !!geoI && geoI.textY < geoI.imgY, JSON.stringify({ geoI, text: await readI() }));
  await node("角落").click({ button: "right" });
  await menuItem("Image size: Large").click();
  await sleep(700);
  geoI = await imgGeo();
  check("node-images: Image size Large writes |400 and draws it 400 wide",
    (await readI()).startsWith("- 角落 ![[corner.svg|400]]\n") && geoI?.w === "400", JSON.stringify({ geoI, text: await readI() }));
  await page.screenshot({ path: join(SHOTS, "node-images.png") });
  await node("角落").click({ button: "right" });
  await menuItem("Remove image").click();
  await sleep(700);
  check("node-images: Remove image drops the embed and keeps the file",
    (await readI()).startsWith("- 角落\n") && (await page.evaluate(() => !!window.app.vault.getAbstractFileByPath("corner.svg"))), await readI());
  await back();
  await sleep(300);

  // ── standalone-map-files ─────────────────────────────────────────────────────
  const SRC = "VIO.md", SRC_TEXT = "# 殘差\n說明文字\n- 牆角\n  - 觀測\n# 狀態\n", MAP = "VIO mindmap.md";
  await page.evaluate(async ([p, t]) => {
    const ws = window.app.workspace;
    window.mapMain = ws.getLeavesOfType("mindmap-studio-view")[0];
    const f = await window.app.vault.create(p, t);
    window.mapLeaf = ws.getLeaf("tab");
    await window.mapLeaf.openFile(f);
    ws.setActiveLeaf(window.mapLeaf, { focus: true });
  }, [SRC, SRC_TEXT]);
  await sleep(700);
  const tab = () => page.evaluate(() => {
    const v = window.mapLeaf.view;
    return { type: v.getViewType(), file: v.file?.path,
      nodes: [...v.containerEl.querySelectorAll(".mindmap-studio-node > text")].map(t => t.textContent) };
  });
  const run = id => page.evaluate(i => window.app.commands.executeCommandById(`mindmap-studio:${i}`), id);
  const readF = p => page.evaluate(x => window.app.vault.adapter.read(x), p);
  await run("create-map-from-note");
  await sleep(1000);
  let t = await tab();
  check("standalone-map-files: create from note shows the new map in the same tab",
    t.type === "mindmap-studio-view" && t.file === MAP && ["殘差", "牆角", "觀測", "狀態"].every(n => t.nodes.includes(n)), JSON.stringify(t));
  check("standalone-map-files: the map file has the nodes, the note is unchanged",
    (await readF(MAP)) === '---\nmindmap-studio: map\nmindmap-source: "[[VIO]]"\n---\n# 殘差\n- 牆角\n  - 觀測\n\n# 狀態\n' && (await readF(SRC)) === SRC_TEXT, await readF(MAP));
  await page.evaluate(async () => {
    const c = document.createElement("canvas"); c.width = 40; c.height = 20;
    const blob = await new Promise(r => c.toBlob(r, "image/png"));
    const v = window.mapLeaf.view;
    v.select(v.root.children[0].children[0]);
    const dt = new DataTransfer();
    dt.items.add(new File([blob], "image.png", { type: "image/png" }));
    v.containerEl.querySelector(".mindmap-studio").dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await sleep(1000);
  check("standalone-map-files: an image pasted on the map is not in the note",
    /^- !\[\[Pasted image .*\]\] 牆角$/m.test(await readF(MAP)) && (await readF(SRC)) === SRC_TEXT, await readF(MAP));
  await page.screenshot({ path: join(SHOTS, "map-file.png") });

  // Open from the file explorer, then Back once
  await page.evaluate(async p => {
    const leaf = window.mapLeaf;
    await leaf.openFile(window.app.vault.getAbstractFileByPath(p));
    const ex = window.app.workspace.getLeavesOfType("file-explorer")[0];
    await window.app.workspace.revealLeaf(ex);
  }, "行程.md");
  await sleep(700);
  await page.locator(`.nav-file-title[data-path="${MAP}"]`).click();
  await sleep(900);
  t = await tab();
  check("standalone-map-files: clicking the file in the explorer opens the map", t.type === "mindmap-studio-view" && t.file === MAP, JSON.stringify(t));
  await page.evaluate(() => window.mapLeaf.history.back());
  await sleep(700);
  t = await tab();
  check("standalone-map-files: Back once returns to the note before", t.type === "markdown" && t.file === "行程.md", JSON.stringify(t));
  await page.evaluate(() => window.mapLeaf.history.forward());
  await sleep(700);
  t = await tab();
  check("standalone-map-files: Forward shows the map again", t.type === "mindmap-studio-view" && t.file === MAP, JSON.stringify(t));

  // The editor on purpose, its reading view, and back to the map
  await run("open-map-as-markdown");
  await sleep(700);
  t = await tab();
  check("standalone-map-files: Open map file as Markdown shows the editor", t.type === "markdown" && t.file === MAP, JSON.stringify(t));
  await page.evaluate(() => window.app.commands.executeCommandById("markdown:toggle-preview"));
  await sleep(500);
  const mode = await page.evaluate(() => window.mapLeaf.view.getMode?.());
  check("standalone-map-files: switching to reading view stays in Markdown", mode === "preview", String(mode));
  await run("open-current-note-here");
  await sleep(700);
  t = await tab();
  check("standalone-map-files: Show current note as mindmap in this tab goes back to the map", t.type === "mindmap-studio-view" && t.file === MAP, JSON.stringify(t));
  const inEditor = await page.evaluate(async () => {
    const v = window.mapLeaf.view, ws = window.app.workspace;
    await v.showInEditor(v.root.children[1]);
    const ed = ws.getLeavesOfType("markdown").find(l => l.view.file?.path === v.file.path);
    const out = { map: window.mapLeaf.view.getViewType(), line: ed?.view.editor.getCursor().line };
    ed?.detach();
    return out;
  });
  check("standalone-map-files: Show in editor opens the editor beside the map", inEditor.map === "mindmap-studio-view" && inEditor.line === 8, JSON.stringify(inEditor));

  // An empty map
  await page.evaluate(() => window.app.workspace.setActiveLeaf(window.mapLeaf, { focus: true }));
  await run("create-map");
  await sleep(900);
  t = await tab();
  check("standalone-map-files: Create new mindmap shows an empty map", t.type === "mindmap-studio-view" && t.file === "Untitled mindmap.md" && t.nodes.length === 1, JSON.stringify(t));
  await page.evaluate(() => { const v = window.mapLeaf.view; v.select(v.root); v.contentEl.focus(); });
  await page.keyboard.press("Tab");
  await sleep(500);
  await page.keyboard.type("第一個");
  await page.keyboard.press("Enter");
  await sleep(600);
  check("standalone-map-files: Tab on the root adds a node", /^---\nmindmap-studio: map\n---\n[-#]+ 第一個\n$/.test(await readF("Untitled mindmap.md")), await readF("Untitled mindmap.md"));
  await page.evaluate(async () => { window.mapLeaf.detach(); window.app.workspace.setActiveLeaf(window.mapMain, { focus: true }); });
  await sleep(500);

  // ── free-media ───────────────────────────────────────────────────────────────
  {
  const FM = "自由.md", FM_TEXT = "---\nmindmap-studio: map\n---\n- 牆角\n  - 觀測\n- 狀態\n";
  await page.evaluate(async ([p, t]) => {
    const ws = window.app.workspace, v = window.app.vault;
    const f = await v.create(p, t);
    // Two files to place: a 400 × 200 picture, and a short recorded video of 320 × 240
    const c = document.createElement("canvas"); c.width = 400; c.height = 200;
    c.getContext("2d").fillRect(0, 0, 400, 200);
    await v.createBinary("pic.png", await (await new Promise(r => c.toBlob(r, "image/png"))).arrayBuffer());
    window.fmPic = await v.adapter.readBinary("pic.png");
    const k = document.createElement("canvas"); k.width = 320; k.height = 240;
    const g = k.getContext("2d");
    let hue = 0;
    const timer = setInterval(() => { g.fillStyle = `hsl(${hue += 20} 80% 50%)`; g.fillRect(0, 0, 320, 240); }, 30);
    const rec = new MediaRecorder(k.captureStream(30), { mimeType: "video/webm" });
    const parts = [];
    rec.ondataavailable = e => parts.push(e.data);
    const stopped = new Promise(r => { rec.onstop = r; });
    rec.start();
    await new Promise(r => setTimeout(r, 3000));
    rec.stop();
    await stopped;
    clearInterval(timer);
    window.fmClip = await new Blob(parts, { type: "video/webm" }).arrayBuffer();
    // Room for dragging: no other pane, no sidebar
    ws.getLeavesOfType("markdown").forEach(l => l.detach());
    ws.leftSplit.collapse();
    window.resizeTo(1600, 1000);
    window.fmLeaf = ws.getLeaf("tab");
    await window.fmLeaf.openFile(f);
    ws.setActiveLeaf(window.fmLeaf, { focus: true });
  }, [FM, FM_TEXT]);
  await sleep(1200);
  const fm = () => readF(FM);
  const fmRoot = page.locator(".workspace-leaf.mod-active .mindmap-studio");
  const fmNode = text => fmRoot.locator(".mindmap-studio-node", { has: page.locator("text", { hasText: new RegExp(`^${text}$`) }) });
  const objs = () => fmRoot.evaluate(el => [...el.querySelectorAll(".mindmap-studio-object")].map(o => {
    const r = o.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height, cls: o.className, text: o.textContent };
  }));
  const data = async () => { const m = /```json\n([\s\S]*?)\n```/.exec(await fm()); return m ? JSON.parse(m[1]) : null; };
  let area;
  // Zoom 1 with the root in the middle, so screen and map distances are the same
  const centre = async () => { area = await fmRoot.boundingBox(); await page.evaluate(() => { const v = window.fmLeaf.view, r = v.contentEl.getBoundingClientRect(); v.zoom = 1; v.pan = { x: r.width / 2 - 40, y: r.height / 2 - 20 }; v.render(); }); };
  await centre();
  const at = (dx, dy) => ({ x: area.x + area.width / 2 + dx, y: area.y + area.height / 2 + dy });
  const dropFile = (p, name, type) => page.evaluate(async ([p, name, type]) => {
    const bytes = type.startsWith("video") ? window.fmClip : window.fmPic;
    const dt = new DataTransfer();
    dt.items.add(new File([bytes], name, { type }));
    const el = document.elementFromPoint(p.x, p.y);
    const fire = t => el.dispatchEvent(new DragEvent(t, { dataTransfer: dt, clientX: p.x, clientY: p.y, bubbles: true, cancelable: true }));
    fire("dragover");
    fire("drop");
  }, [p, name, type]);
  const drag = async (from, to, opt = {}) => {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    if (opt.alt) await page.keyboard.down("Alt");
    await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 3 });
    await page.mouse.move(to.x, to.y, { steps: 3 });
    if (opt.shot) await page.screenshot({ path: join(SHOTS, opt.shot) });
    if (opt.esc) await page.keyboard.press("Escape");
    await page.mouse.up();
    if (opt.alt) await page.keyboard.up("Alt");
    await sleep(600);
  };
  const mid = o => ({ x: o.x + o.w / 2, y: o.y + o.h / 2 });

  await dropFile(at(0, -220), "wall.png", "image/png");
  await sleep(1500);
  let o = await objs(), p0 = at(0, -220);
  check("free-media: an image dropped in empty space is placed there, 240 wide, and the tree is unchanged",
    o.length === 1 && Math.abs(mid(o[0]).x - p0.x) < 2 && Math.abs(mid(o[0]).y - p0.y) < 2 && Math.abs(o[0].w - 240) < 1 && Math.abs(o[0].h - 120) < 1 &&
    (await fm()).startsWith(FM_TEXT + "\n%%mindmap-objects\nm1: [[wall.png]]\n"), JSON.stringify({ o, p0, t: await fm() }));
  await drag(mid(o[0]), at(-201, -203), { alt: true });
  o = await objs();
  check("free-media: dragging with Alt moves it exactly", Math.abs(mid(o[0]).x - at(-201, 0).x) < 1.5 && Math.abs(mid(o[0]).y - at(0, -203).y) < 1.5, JSON.stringify(o));
  let before = await fm();
  await drag(mid(o[0]), at(100, 200), { esc: true });
  check("free-media: Esc cancels a drag", (await fm()) === before && Math.abs((await objs())[0].x - o[0].x) < 1, JSON.stringify(await objs()));

  // Resize by the right edge; nothing visible but the outline
  o = await objs();
  await drag({ x: o[0].x + o[0].w - 3, y: mid(o[0]).y }, { x: o[0].x + o[0].w + 57, y: mid(o[0]).y }, { alt: true });
  let o2 = await objs();
  check("free-media: dragging the right edge resizes with the ratio kept and the left edge in place",
    Math.abs(o2[0].w - 300) < 1.5 && Math.abs(o2[0].h - 150) < 1.5 && Math.abs(o2[0].x - o[0].x) < 1 && (await data()).m1.w === 300, JSON.stringify({ o, o2 }));
  check("free-media: a selected object has an outline", o2[0].cls.includes("is-selected"), o2[0].cls);

  // Snapping to a node's left edge
  const nb = await fmNode("牆角").evaluate(g => { const r = g.querySelector("rect").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  await drag(mid(o2[0]), { x: nb.x + 4 + o2[0].w / 2, y: mid(o2[0]).y }, { shot: "free-media-snap.png" });
  o = await objs();
  check("free-media: an edge near a node's edge snaps to it", Math.abs(o[0].x - nb.x) < 0.6, JSON.stringify({ o, nb }));

  // Undo, then Delete and undo
  await page.keyboard.press("ControlOrMeta+z");
  await sleep(600);
  check("free-media: undo puts it back", Math.abs((await objs())[0].x - o2[0].x) < 1, JSON.stringify(await objs()));
  await page.mouse.click(mid(o2[0]).x, mid(o2[0]).y);
  await page.keyboard.press("Delete");
  await sleep(600);
  check("free-media: Delete removes it and the empty block, keeping the file", (await objs()).length === 0 && (await fm()) === FM_TEXT &&
    (await page.evaluate(() => !!window.app.vault.getAbstractFileByPath("wall.png"))), await fm());
  await page.keyboard.press("ControlOrMeta+z");
  await sleep(600);
  check("free-media: undo brings it back", (await objs()).length === 1, await fm());

  // Zoomed out, the object still follows the pointer
  await page.evaluate(() => { const v = window.fmLeaf.view; v.zoom = 0.5; v.pan = { x: v.contentEl.clientWidth / 2, y: v.contentEl.clientHeight / 2 }; v.render(); });
  o = await objs();
  await drag(mid(o[0]), { x: mid(o[0]).x + 80, y: mid(o[0]).y - 40 }, { alt: true });
  o2 = await objs();
  check("free-media: at zoom 0.5 a dragged object follows the pointer", Math.abs(o2[0].x - o[0].x - 80) < 1 && Math.abs(o2[0].y - o[0].y + 40) < 1, JSON.stringify({ o, o2 }));
  await page.keyboard.press("ControlOrMeta+z");
  await sleep(500);
  await centre();

  // Attach to a node: menu, click, then fold, move and delete the node
  o = await objs();
  await page.mouse.click(mid(o[0]).x, mid(o[0]).y, { button: "right" });
  await menuItem("Attach to a node…").click();
  await fmNode("觀測").click();
  await sleep(700);
  o2 = await objs();
  check("free-media: attaching leaves it in place, gives the node an id and draws the line",
    Math.abs(o2[0].x - o[0].x) < 1 && Math.abs(o2[0].y - o[0].y) < 1 && (await fm()).includes("  - 觀測 %%mindmap: id=n1%%\n") && (await data()).m1.node === "n1" &&
    (await fmRoot.locator(".mindmap-studio-object-join").count()) === 1, JSON.stringify({ o, o2, t: await fm() }));
  await page.screenshot({ path: join(SHOTS, "free-media-attached.png") });
  await page.evaluate(() => { const v = window.fmLeaf.view; v.toggleFold(v.root.children[0]); });
  await sleep(300);
  const foldedCount = (await objs()).length;
  await page.evaluate(() => { const v = window.fmLeaf.view; v.toggleFold(v.root.children[0]); });
  await sleep(300);
  check("free-media: folded away with its node, and back", foldedCount === 0 && (await objs()).length === 1, String(foldedCount));
  const centreOf = text => fmNode(text).evaluate(g => { const r = g.querySelector("rect").getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  let c0 = await centreOf("觀測"), gap0 = { x: mid(o2[0]).x - c0.x, y: mid(o2[0]).y - c0.y };
  await page.evaluate(async () => { const v = window.fmLeaf.view; await v.apply({ type: "drop", path: [0, 0], expect: "觀測", target: [1], targetExpect: "狀態", position: "inside" }); });
  await sleep(600);
  o = await objs();
  const c1 = await centreOf("觀測");
  check("free-media: keeps its distance when the node moves", Math.hypot(c1.x - c0.x, c1.y - c0.y) > 20 && Math.abs(mid(o[0]).x - c1.x - gap0.x) < 1 && Math.abs(mid(o[0]).y - c1.y - gap0.y) < 1,
    JSON.stringify({ c0, c1, gap0, o }));
  await page.evaluate(() => { const v = window.fmLeaf.view; v.select(v.root.children[1]); });
  await page.keyboard.press("Delete");
  await sleep(600);
  check("free-media: deleting the branch removes the attached image", (await objs()).length === 0 && !(await fm()).includes("wall.png"), await fm());
  await page.keyboard.press("ControlOrMeta+z");
  await sleep(600);
  check("free-media: undo brings the node and the image back", (await objs()).length === 1 && (await fm()).includes("觀測 %%mindmap: id=n1%%"), await fm());

  // Detach keeps the place; undo attaches it again
  o = await objs();
  await page.mouse.click(mid(o[0]).x, mid(o[0]).y, { button: "right" });
  await menuItem("Detach").click();
  await sleep(600);
  o2 = await objs();
  check("free-media: Detach leaves it in place, without the line",
    Math.abs(o2[0].x - o[0].x) < 1 && Math.abs(o2[0].y - o[0].y) < 1 && !("node" in (await data()).m1) && (await fmRoot.locator(".mindmap-studio-object-join").count()) === 0,
    JSON.stringify({ o, o2, t: await fm() }));
  await page.keyboard.press("ControlOrMeta+z");
  await sleep(600);

  // Renamed and deleted files
  await page.evaluate(async () => { window.app.vault.setConfig("alwaysUpdateLinks", true); await window.app.fileManager.renameFile(window.app.vault.getAbstractFileByPath("wall.png"), "牆.png"); });
  await sleep(1800);
  check("free-media: renaming the file in Obsidian keeps the object", (await fm()).includes("m1: [[牆.png]]") && (await objs())[0]?.cls.includes("is-missing") === false, await fm());

  // A video: first frame, no playing by itself; double-click plays; a change to the tree does not restart it
  await dropFile(at(250, 230), "clip.webm", "video/webm");
  await sleep(2500);
  const vid = () => fmRoot.evaluate(el => { const v = el.querySelector(".mindmap-studio-object video"); return v && { paused: v.paused, t: v.currentTime, controls: v.controls, ready: v.readyState, same: v === (window.fmVideo ??= v) }; });
  let v0 = await vid();
  o = await objs();
  check("free-media: a dropped video is 320 wide and does not play by itself", !!v0 && v0.paused && !v0.controls && v0.ready >= 2 && Math.abs(o[1].w - 320) < 1 && Math.abs(o[1].h - 240) < 1, JSON.stringify({ v0, o }));
  await page.mouse.dblclick(mid(o[1]).x, mid(o[1]).y);
  await sleep(500);
  const v1 = await vid();
  await page.evaluate(async () => { const v = window.fmLeaf.view; await v.apply({ type: "addChild", path: [], expect: "", text: "新" }); });
  await sleep(500);
  const v2 = await vid();
  check("free-media: double-click plays it with controls, and a change to the tree does not restart it",
    !v1.paused && v1.controls && v1.t > 0.1 && !v2.paused && v2.same && v2.t > v1.t, JSON.stringify({ v1, v2 }));
  before = await fm();
  await drag({ x: o[1].x + 60, y: o[1].y + 60 }, { x: o[1].x + 110, y: o[1].y + 100 });
  check("free-media: the mouse goes to the player, not to dragging", (await fm()) === before, await fm());
  await page.mouse.click(at(-300, 280).x, at(-300, 280).y);
  await sleep(300);
  const v3 = await vid();
  check("free-media: clicking elsewhere pauses it", v3.paused && !v3.controls, JSON.stringify(v3));
  await page.screenshot({ path: join(SHOTS, "free-media.png") });

  // Paste with nothing selected goes to the pointer
  await page.mouse.move(at(-320, 200).x, at(-320, 200).y);
  await page.evaluate(async () => {
    const dt = new DataTransfer();
    dt.items.add(new File([await window.app.vault.adapter.readBinary("pic.png")], "image.png", { type: "image/png" }));
    window.fmLeaf.view.contentEl.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await sleep(1500);
  o = await objs();
  check("free-media: an image pasted with nothing selected appears at the pointer", o.length === 3 && Math.abs(mid(o[2]).x - at(-320, 0).x) < 2 && Math.abs(mid(o[2]).y - at(0, 200).y) < 2 &&
    /^m3: \[\[Pasted image /m.test(await fm()), JSON.stringify({ o, t: await fm() }));

  // Opening a map fits the objects too, not only the nodes
  await page.evaluate(() => { const v = window.fmLeaf.view; v.centered = false; v.render(); });
  await sleep(300);
  o = await objs();
  check("free-media: the first view of a map includes the objects",
    o.every(b => b.x >= area.x && b.y >= area.y && b.x + b.w <= area.x + area.width && b.y + b.h <= area.y + area.height), JSON.stringify({ o, area }));
  await centre();

  // From Obsidian's own file explorer, with the real mouse
  await page.evaluate(async () => { const ws = window.app.workspace; await ws.revealLeaf(ws.getLeavesOfType("file-explorer")[0]); ws.setActiveLeaf(window.fmLeaf, { focus: true }); });
  await sleep(700);
  await centre();
  const src = page.locator('.nav-file-title[data-path="pic.png"]');
  await src.scrollIntoViewIfNeeded();
  const sb = await src.boundingBox();
  await drag({ x: sb.x + 20, y: sb.y + sb.height / 2 }, at(-330, -60));
  await sleep(1500);
  o = await objs();
  check("free-media: a file dragged from the file explorer is placed, not opened",
    o.length === 4 && (await fm()).includes("m4: [[pic.png]]") && (await page.evaluate(() => window.fmLeaf.view.getViewType())) === "mindmap-studio-view", JSON.stringify({ o, t: await fm() }));

  // The menu in empty space
  await page.mouse.click(at(330, -250).x, at(330, -250).y, { button: "right" });
  await menuItem("Add image or video…").click();
  await sleep(500);
  await page.keyboard.type("corner");
  await sleep(400);
  await page.keyboard.press("Enter");
  await sleep(1500);
  check("free-media: Add image or video… places a file of the vault", (await fm()).includes("[[corner.svg]]"), await fm());

  // Deleted file, then broken data
  await page.evaluate(async () => { await window.app.vault.delete(window.app.vault.getAbstractFileByPath("pic.png")); });
  await sleep(1500);
  check("free-media: a deleted file leaves a placeholder with its name", (await objs()).some(x => x.cls.includes("is-missing") && x.text === "pic.png"), JSON.stringify(await objs()));
  await page.evaluate(async p => { await window.app.vault.process(window.app.vault.getAbstractFileByPath(p), t => t.replace('"w": 300', '"w": ')); }, FM);
  await sleep(800);
  before = await fm();
  await dropFile(at(-100, 260), "late.png", "image/png");
  await sleep(1200);
  check("free-media: unreadable data is never overwritten, and the nodes are still drawn",
    (await fm()) === before && (await objs()).length === 0 && (await fmNode("牆角").count()) === 1 && !(await page.evaluate(() => !!window.app.vault.getAbstractFileByPath("late.png"))), await fm());

  // The map of an ordinary note
  const PLAIN = "行程.md", plainText = await readF(PLAIN);
  await page.evaluate(async p => { await window.fmLeaf.setViewState({ type: "mindmap-studio-view", active: true, state: { file: p } }); }, PLAIN);
  await sleep(900);
  await page.evaluate(() => document.querySelectorAll(".notice").forEach(n => n.remove()));
  await dropFile(at(-330, 280), "no.png", "image/png");
  await sleep(900);
  check("free-media: on an ordinary note's map a drop only shows how to make a map file",
    (await readF(PLAIN)) === plainText && !(await page.evaluate(() => !!window.app.vault.getAbstractFileByPath("no.png"))) &&
    (await page.evaluate(() => [...document.querySelectorAll(".notice")].some(n => n.textContent.includes("Create mindmap from current note")))), await readF(PLAIN));

  // Turn a note into a map file from the editor, with text that is not saved yet
  const TURN = "轉換.md";
  await page.evaluate(async p => {
    const ws = window.app.workspace;
    const f = await window.app.vault.create(p, "---\ntags:   [a,b]\n---\n說明\n- 甲\n");
    await window.fmLeaf.setViewState({ type: "markdown", active: true, state: { file: f.path, mode: "source" } });
    ws.setActiveLeaf(window.fmLeaf, { focus: true });
    const ed = window.fmLeaf.view.editor;
    ed.replaceRange("- 乙\n", { line: ed.lastLine(), ch: 0 });
    window.app.commands.executeCommandById("mindmap-studio:turn-into-map");
  }, TURN);
  await sleep(1500);
  const turned = "---\ntags:   [a,b]\nmindmap-studio: map\n---\n說明\n- 甲\n- 乙\n";
  check("free-media: Turn current note into a map file adds one line, keeps unsaved text and shows the map",
    (await readF(TURN)) === turned && (await page.evaluate(() => window.fmLeaf.view.getViewType())) === "mindmap-studio-view" && (await fmNode("乙").count()) === 1, await readF(TURN));
  await page.evaluate(() => { const l = window.app.workspace; l.setActiveLeaf(window.fmLeaf, { focus: true }); });
  await dropFile(at(-330, 280), "yes.png", "image/png");
  await sleep(1500);
  check("free-media: an image can be placed on it right away", (await objs()).length === 1 && (await readF(TURN)).startsWith(turned + "\n%%mindmap-objects\n"), await readF(TURN));

  // ── map-arrows ──────────────────────────────────────────────────────────────
  const openMap = async (p, text) => {
    await page.evaluate(async ([p, t]) => {
      const f = await window.app.vault.create(p, t);
      await window.fmLeaf.setViewState({ type: "mindmap-studio-view", active: true, state: { file: f.path } });
      window.app.workspace.setActiveLeaf(window.fmLeaf, { focus: true });
    }, [p, text]);
    await sleep(1000);
    await centre();
    await sleep(300);
  };
  const dataOf = async p => { const m = /```json\n([\s\S]*?)\n```/.exec(await readF(p)); return m ? JSON.parse(m[1]) : null; };
  const AR = "箭頭.md", AR_TEXT = "---\nmindmap-studio: map\n---\n- 甲\n  - 甲一\n- 乙\n- 丙\n- 丁\n  - 丁一\n";
  await openMap(AR, AR_TEXT);
  const arrowInfo = () => fmRoot.evaluate(el => [...el.querySelectorAll(".mindmap-studio-arrow")].map(g => {
    const line = g.querySelector(".mm-arrow-hit"), m = line.getScreenCTM(), n = line.getTotalLength();
    const pt = k => { const q = line.getPointAtLength(n * k).matrixTransform(m); return { x: q.x, y: q.y }; };
    return { from: pt(0), mid: pt(0.5), side: pt(0.3), to: pt(1), cls: g.getAttribute("class"), heads: g.querySelectorAll(".mm-arrow-head").length, label: g.querySelector("text")?.textContent ?? "" };
  }));
  const nodeBox = text => fmNode(text).evaluate(g => { const q = g.querySelector("rect").getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; });
  const onEdge = (p, b) => p.x > b.x - 2 && p.x < b.x + b.w + 2 && p.y > b.y - 2 && p.y < b.y + b.h + 2;
  const link = async (from, to) => { await fmNode(from).click({ button: "right" }); await menuItem("Draw arrow to…").click(); await fmNode(to).click(); await sleep(700); };

  await link("甲一", "丁一");
  let a = await arrowInfo(), b1 = await nodeBox("甲一"), b2 = await nodeBox("丁一");
  check("map-arrows: the menu item and a click on another node draw an arrow between them",
    a.length === 1 && onEdge(a[0].from, b1) && onEdge(a[0].to, b2) && a[0].heads === 1 && a[0].cls.includes("is-selected") &&
    JSON.stringify(await dataOf(AR)) === '{"a1":{"from":"n1","to":"n2"}}' && (await readF(AR)).includes("  - 甲一 %%mindmap: id=n1%%\n"), JSON.stringify({ a, b1, b2, t: await readF(AR) }));
  check("map-arrows: arrows are behind the nodes and over the tree's lines", await fmRoot.evaluate(el => {
    const g = el.querySelector(".mindmap-studio-arrow"), before = (x, y) => !!(x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING);
    return before(el.querySelector(".mindmap-studio-edge"), g) && before(g, el.querySelector(".mindmap-studio-node"));
  }));
  await page.keyboard.press("Escape");
  check("map-arrows: Esc ends the selection", !(await arrowInfo())[0].cls.includes("is-selected"));
  await page.mouse.dblclick(a[0].mid.x, a[0].mid.y);
  await sleep(200);
  await page.keyboard.type("導致");
  await page.keyboard.press("Enter");
  await sleep(700);
  a = await arrowInfo();
  check("map-arrows: double-click on the line writes a label", a[0]?.label === "導致" && (await dataOf(AR)).a1.label === "導致", JSON.stringify(a));
  const arrowMenu = async title => { const q = (await arrowInfo())[0].side; await page.mouse.click(q.x, q.y, { button: "right" }); await menuItem(title).click(); await sleep(700); };
  await arrowMenu("Heads: both");
  await arrowMenu("Reverse direction");
  a = await arrowInfo();
  check("map-arrows: heads at both ends, and reversed", a[0].heads === 2 && onEdge(a[0].from, b2) && JSON.stringify((await dataOf(AR)).a1) === '{"from":"n2","to":"n1","label":"導致","heads":"both"}', await readF(AR));

  await link("乙", "丙");
  await fmNode("丙").click({ button: "right" });
  await menuItem("Draw arrow to…").click();
  await page.mouse.click(at(0, 320).x, at(0, 320).y);
  await sleep(300);
  check("map-arrows: a click in empty space makes no arrow", (await arrowInfo()).length === 2);

  // To an image, which is then dragged: the arrow follows before it is dropped
  await dropFile(at(0, -260), "pic.png", "image/png");
  await sleep(1500);
  o = await objs();
  await page.mouse.click(mid(o[0]).x, mid(o[0]).y, { button: "right" });
  await menuItem("Draw arrow to…").click();
  await fmRoot.locator(".mindmap-studio-node.is-root-tier").click();
  await sleep(700);
  check("map-arrows: from an image to the centre", JSON.stringify((await dataOf(AR)).a3) === '{"from":"m1","to":"root"}', await readF(AR));
  const s0 = (await arrowInfo()).at(-1).from;
  await page.mouse.move(mid(o[0]).x, mid(o[0]).y);
  await page.mouse.down();
  await page.mouse.move(mid(o[0]).x + 60, mid(o[0]).y + 20, { steps: 4 });
  const s1 = (await arrowInfo()).at(-1).from, held = (await objs())[0];
  await page.mouse.up();
  await sleep(600);
  check("map-arrows: the arrow follows the image while it is dragged", Math.abs(s1.x - s0.x) + Math.abs(s1.y - s0.y) > 15 && onEdge(s1, held), JSON.stringify({ s0, s1, held }));
  await page.mouse.click(at(0, 330).x, at(0, 330).y);
  await page.screenshot({ path: join(SHOTS, "map-arrows.png") });

  await page.evaluate(() => { const v = window.fmLeaf.view; v.toggleFold(v.root.children[0]); });
  await sleep(300);
  const whenFolded = (await arrowInfo()).length;
  await page.evaluate(() => { const v = window.fmLeaf.view; v.toggleFold(v.root.children[0]); });
  await sleep(300);
  check("map-arrows: not drawn while an end is folded away, and back", whenFolded === 2 && (await arrowInfo()).length === 3, String(whenFolded));

  before = await readF(AR);
  a = await arrowInfo();
  await page.mouse.click(a[1].mid.x, a[1].mid.y);
  await page.keyboard.press("Delete");
  await sleep(700);
  check("map-arrows: Delete removes the arrow, not a node, and ids only it used", (await arrowInfo()).length === 2 && !("a2" in await dataOf(AR)) && (await readF(AR)).includes("- 乙\n- 丙\n"), await readF(AR));
  await page.keyboard.press("ControlOrMeta+z");
  await sleep(700);
  check("map-arrows: undo brings it back", (await readF(AR)) === before && (await arrowInfo()).length === 3);
  await fmNode("甲").click();
  await page.keyboard.press("Delete");
  await sleep(700);
  check("map-arrows: deleting a branch removes the arrows of its nodes", !("a1" in await dataOf(AR)) && (await readF(AR)).includes("  - 丁一\n"), await readF(AR));
  await page.keyboard.press("ControlOrMeta+z");
  await sleep(700);
  check("map-arrows: one undo brings the branch and the arrow back", (await readF(AR)) === before, await readF(AR));

  // ── web-on-map ──────────────────────────────────────────────────────────────
  const asked = [];
  const site = createServer((req, res) => {
    asked.push(req.url);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(`<title>t</title><body style="margin:0;height:3000px;background:#eef"><h1>${req.url}</h1><button id="b" style="width:200px;height:60px" onclick="this.textContent=(+this.textContent||0)+1">0</button>
      <script>try { top.location.href = "http://127.0.0.1/stolen"; window.went = "yes"; } catch (e) { window.went = e.name; } window.hasNode = typeof require + typeof process;</script>`);
  });
  await new Promise(done => site.listen(0, "127.0.0.1", done));
  const base = `http://127.0.0.1:${site.address().port}`;
  const WB = "網頁.md", WB_TEXT = "---\nmindmap-studio: map\n---\n- 甲\n- 乙\n";
  await openMap(WB, WB_TEXT);
  const pasteText = t => page.evaluate(t => {
    const dt = new DataTransfer();
    dt.setData("text/plain", t);
    window.fmLeaf.view.contentEl.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
  }, t);
  const frameOf = path => page.frames().find(f => f.url() === base + path);
  await page.mouse.click(at(0, 330).x, at(0, 330).y);
  await page.mouse.move(at(-330, 0).x, at(-330, 0).y);
  await pasteText("see " + base + "/a");
  await pasteText(base + "/a?x=%2F(1)");
  await sleep(1800);
  o = await objs();
  check("web-on-map: a pasted address becomes a page at the pointer; other text does not", o.length === 1 && Math.abs(mid(o[0]).x - at(-330, 0).x) < 2 && Math.abs(o[0].w - 480) < 1 && Math.abs(o[0].h - 360) < 1 &&
    (await readF(WB)).includes(`](<${base}/a?x=%2F(1)>)`) && o[0].cls.includes("is-loaded"), JSON.stringify({ o, t: await readF(WB) }));
  const fr = frameOf("/a?x=%2F(1)");
  const inside = fr ? await fr.evaluate(() => ({ went: window.went, node: window.hasNode })) : null;
  check("web-on-map: the page runs, but cannot replace Obsidian's window or reach Node", inside?.went === "SecurityError" && inside.node === "undefinedundefined" && page.url().includes("index.html"), JSON.stringify(inside));

  const zoomNow = () => page.evaluate(() => window.fmLeaf.view.zoom);
  await page.mouse.move(mid(o[0]).x, mid(o[0]).y);
  await page.mouse.wheel(0, 100);
  await sleep(300);
  const z1 = await zoomNow();
  await centre();
  check("web-on-map: the wheel over a page zooms the map", z1 < 1, String(z1));
  await drag(mid(o[0]), { x: mid(o[0]).x - 40, y: mid(o[0]).y + 60 }, { alt: true });
  o2 = await objs();
  check("web-on-map: dragging moves it, without loading it again", Math.abs(o2[0].x - o[0].x + 40) < 1 && Math.abs(o2[0].y - o[0].y - 60) < 1 && asked.filter(u => u.startsWith("/a")).length === 1, JSON.stringify({ o, o2, asked }));
  await drag({ x: o2[0].x + o2[0].w - 3, y: mid(o2[0]).y }, { x: o2[0].x + o2[0].w - 83, y: mid(o2[0]).y }, { alt: true });
  o = await objs();
  check("web-on-map: the right edge changes only the width", Math.abs(o[0].w - 400) < 1.5 && Math.abs(o[0].h - 360) < 1 && Math.abs(o[0].x - o2[0].x) < 1, JSON.stringify(o));

  before = await readF(WB);
  await page.mouse.dblclick(mid(o[0]).x, mid(o[0]).y + 50);
  await sleep(300);
  const active = (await objs())[0].cls.includes("is-playing"), btn = await fr.locator("#b").boundingBox();
  await page.mouse.click(btn.x + 50, btn.y + 20);
  await page.mouse.wheel(0, 100);
  await sleep(400);
  const used = await fr.evaluate(() => ({ n: document.getElementById("b").textContent, y: window.scrollY }));
  await page.screenshot({ path: join(SHOTS, "web-on-map-active.png") });
  check("web-on-map: after a double-click the page takes clicks and the wheel", active && used.n === "1" && used.y > 0 && (await zoomNow()) === 1 && (await readF(WB)) === before, JSON.stringify({ active, used, btn }));
  await page.mouse.click(at(0, 330).x, at(0, 330).y);
  await sleep(200);
  const still = !(await objs())[0].cls.includes("is-playing");
  await page.mouse.click(btn.x + 50, btn.y + 20);
  check("web-on-map: a click elsewhere gives the mouse back to the map", still && (await fr.evaluate(() => document.getElementById("b").textContent)) === "1" && (await objs())[0].cls.includes("is-selected"));

  // The dialog
  await page.mouse.click(at(260, -280).x, at(260, -280).y, { button: "right" });
  await menuItem("Add web page…").click();
  await sleep(500);
  await page.keyboard.type("hello");
  await page.keyboard.press("Enter");
  const told = await page.locator(".mindmap-studio-modal-problem").textContent();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type(base + "/b");
  await page.keyboard.press("Enter");
  await sleep(1500);
  o = await objs();
  check("web-on-map: Add web page… refuses what is not an address, then places the page", told.includes("web address") && o.length === 2 && o[1].cls.includes("is-loaded") && (await page.locator(".modal").count()) === 0, JSON.stringify({ told, o }));
  await page.mouse.click(mid(o[1]).x, mid(o[1]).y, { button: "right" });
  const items = await page.locator(".menu-item-title").allTextContents();
  await page.keyboard.press("Escape");
  check("web-on-map: the menu of a page", ["Use page", "Open in browser", "Copy address", "Draw arrow to…", "Attach to a node…", "Remove from map"].every(t => items.includes(t)) && !items.includes("Open file"), items.join());

  // Out of view: not loaded until it comes into view
  await page.evaluate(async ([p, url]) => {
    await window.app.vault.process(window.app.vault.getAbstractFileByPath(p), t => t.replace("```json\n{\n", `m9: [far](<${url}>)\n$&"m9": { "x": 4000, "y": 0, "w": 480, "h": 360 },\n`));
  }, [WB, base + "/far"]);
  await sleep(1500);
  const early = asked.includes("/far"), card = (await objs()).find(x => x.text.includes("/far"));
  await page.evaluate(() => { const v = window.fmLeaf.view; v.pan = { ...v.pan, x: v.pan.x - 4000 }; v.applyTransform(); });
  await sleep(1200);
  check("web-on-map: a page out of view loads when it comes into view", !early && !!card && asked.includes("/far"), JSON.stringify({ early, card, asked }));
  await centre();

  // YouTube, dropped as a link from a browser; played only when the network is there
  await page.evaluate(async ([p, url]) => {
    const dt = new DataTransfer();
    dt.setData("text/uri-list", url);
    const el = document.elementFromPoint(p.x, p.y);
    const fire = t => el.dispatchEvent(new DragEvent(t, { dataTransfer: dt, clientX: p.x, clientY: p.y, bubbles: true, cancelable: true }));
    window.states = [];
    window.addEventListener("message", e => { const m = /"playerState":(-?\d)/.exec(String(e.data)); if (m && e.origin.includes("youtube")) window.states.push(+m[1]); });
    fire("dragover");
    fire("drop");
  }, [at(300, 270), "https://youtu.be/aqz-KE-bpKQ?t=30"]);
  await sleep(1000);
  o = await objs();
  const yt = await fmRoot.evaluate(el => [...el.querySelectorAll("iframe")].map(f => f.src).find(u => u.includes("youtube")));
  check("web-on-map: a dropped YouTube link becomes its player, and the block keeps the address", yt?.startsWith("https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?") && yt.includes("start=30") &&
    (await readF(WB)).includes("(<https://youtu.be/aqz-KE-bpKQ?t=30>)") && Math.abs(o.at(-1).w - 320) < 1 && Math.abs(o.at(-1).h - 180) < 1, JSON.stringify({ yt, o }));
  if (await fetch("https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ", { signal: AbortSignal.timeout(8000) }).then(x => x.ok, () => false)) {
    await sleep(3000);
    const quiet = await page.evaluate(() => window.states.length);
    await page.mouse.dblclick(mid(o.at(-1)).x, mid(o.at(-1)).y);
    await sleep(7000);
    const played = await page.evaluate(() => window.states.at(-1));
    await page.screenshot({ path: join(SHOTS, "web-on-map.png") });
    await page.mouse.click(at(0, 330).x, at(0, 330).y);
    await sleep(1500);
    const paused = await page.evaluate(() => window.states.at(-1));
    check("web-on-map: double-click plays the video, a click elsewhere pauses it", quiet === 0 && played === 1 && paused === 2, JSON.stringify({ quiet, played, paused, all: await page.evaluate(() => window.states) }));
  } else console.log("- web-on-map: YouTube cannot be reached, playing not checked");

  before = await readF(WB);
  await page.mouse.click(mid(o[0]).x, mid(o[0]).y);
  await page.keyboard.press("Delete");
  await sleep(700);
  check("web-on-map: Delete removes the page", (await objs()).length === 3 && !(await readF(WB)).includes("/a?x="), await readF(WB));
  await page.keyboard.press("ControlOrMeta+z");
  await sleep(700);
  check("web-on-map: undo brings it back", (await readF(WB)) === before);

  // The map of an ordinary note has neither
  await page.evaluate(async p => { await window.fmLeaf.setViewState({ type: "mindmap-studio-view", active: true, state: { file: p } }); }, PLAIN);
  await sleep(900);
  await fmNode("海邊").click({ button: "right" });
  const plainItems = await page.locator(".menu-item-title").allTextContents();
  await page.keyboard.press("Escape");
  await page.mouse.click(at(0, 330).x, at(0, 330).y);
  await page.evaluate(() => document.querySelectorAll(".notice").forEach(n => n.remove()));
  await pasteText(base + "/no");
  await sleep(700);
  check("an ordinary note's map: no arrows, and an address is not placed", !plainItems.includes("Draw arrow to…") && plainItems.includes("Show in editor") && (await readF(PLAIN)) === plainText &&
    (await page.evaluate(() => [...document.querySelectorAll(".notice")].some(n => n.textContent.includes("map file")))), plainItems.join());
  site.close();
  site.closeAllConnections();

  await page.evaluate(async () => { window.fmLeaf.detach(); window.app.workspace.setActiveLeaf(window.mapMain, { focus: true }); });
  await sleep(500);
  }

  // ── node-web-links and fold-all-commands: a map of its own tab ──
  {
  const WEB = "網址.md";
  const WEB_TEXT = "- Docs: [guide](https://example.com/guide)\n  - 子 1\n    - 孫 1\n- See https://example.com/a_b_c.\n  - 子 2\n" +
    "- [[行程]] 和 https://example.com/mix\n- `curl https://example.com/code`\n";
  const readW = () => page.evaluate(x => window.app.vault.adapter.read(x), WEB);
  await page.evaluate(async ([p, text]) => {
    const ws = window.app.workspace;
    const f = await window.app.vault.create(p, text);
    window.opened = [];
    window.open = u => { window.opened.push(u); return null; };
    window.webLeaf = ws.getLeaf("tab");
    await window.webLeaf.setViewState({ type: "mindmap-studio-view", active: true, state: { file: f.path } });
    ws.setActiveLeaf(window.webLeaf, { focus: true });
  }, [WEB, WEB_TEXT]);
  await sleep(1200);
  const wRoot = page.locator(".workspace-leaf.mod-active .mindmap-studio");
  const wNode = text => wRoot.locator(".mindmap-studio-node", { has: page.locator("text", { hasText: new RegExp(`^${text.replace(/[.?]/g, "\\$&")}$`) }) });
  const opened = () => page.evaluate(() => window.opened.splice(0));
  const look = await wRoot.evaluate(el => [...el.querySelectorAll(".mindmap-studio-node")].map(g => ({
    label: g.querySelector("text").textContent,
    links: [...g.querySelectorAll("tspan.mindmap-studio-link")].map(s => s.textContent + (s.classList.contains("is-unresolved") ? "?" : "")),
    badge: g.querySelectorAll(".mindmap-studio-link-badge").length,
  })));
  const by = l => look.find(x => x.label === l);
  check("node-web-links: a Markdown link shows its label, underlined, with ↗",
    JSON.stringify(by("Docs: guide")) === JSON.stringify({ label: "Docs: guide", links: ["guide"], badge: 1 }), JSON.stringify(look));
  check("node-web-links: a bare address keeps its underscores and leaves the full stop",
    JSON.stringify(by("See https://example.com/a_b_c.")?.links) === JSON.stringify(["https://example.com/a_b_c"]), JSON.stringify(look));
  check("node-web-links: an address in code is not a link", by("curl https://example.com/code")?.badge === 0 && by("curl https://example.com/code")?.links.length === 0, JSON.stringify(look));
  await wNode("Docs: guide").locator(".mindmap-studio-link-badge").click();
  await sleep(300);
  check("node-web-links: clicking ↗ opens the address in the browser", JSON.stringify(await opened()) === JSON.stringify(["https://example.com/guide"]));
  await wNode("See https://example.com/a_b_c.").click({ modifiers: ["ControlOrMeta"] });
  await sleep(300);
  check("node-web-links: Ctrl/Cmd+click opens it too", JSON.stringify(await opened()) === JSON.stringify(["https://example.com/a_b_c"]));
  await wNode("行程 和 https://example.com/mix").locator(".mindmap-studio-link-badge").click();
  await sleep(400);
  const mixItems = await page.locator(".menu .menu-item-title").allTextContents();
  await page.locator(".menu .menu-item", { hasText: "https://example.com/mix" }).click();
  await sleep(400);
  check("node-web-links: a note link and an address share the menu", mixItems.includes("行程") && mixItems.includes("https://example.com/mix") &&
    JSON.stringify(await opened()) === JSON.stringify(["https://example.com/mix"]) && (await mmFile()).includes(WEB), JSON.stringify(mixItems));

  // fold-all-commands
  const shown = () => wRoot.evaluate(el => el.querySelectorAll(".mindmap-studio-node").length);
  const header = page.locator(".workspace-leaf.mod-active .view-actions");
  const actions = await header.locator(".view-action").evaluateAll(els => els.map(e => e.getAttribute("aria-label")));
  check("fold-all-commands: the tab's header has Expand all and Collapse all", actions.includes("Expand all") && actions.includes("Collapse all"), JSON.stringify(actions));
  await wNode("孫 1").click();
  await header.locator('.view-action[aria-label="Collapse all"]').click();
  await sleep(500);
  const sel = await wRoot.evaluate(el => el.querySelector(".mindmap-studio-node.is-selected text")?.textContent);
  check("fold-all-commands: Collapse all leaves the root and the first level, the selection moves up", (await shown()) === 5 && sel === "Docs: guide", `${await shown()} ${sel}`);
  await header.locator('.view-action[aria-label="Expand all"]').click();
  await sleep(500);
  check("fold-all-commands: Expand all shows every node", (await shown()) === 8, String(await shown()));
  const cmd = id => page.evaluate(i => window.app.commands.executeCommandById(`mindmap-studio:${i}`), id);
  const viaCmd = [await cmd("collapse-all"), await shown()];
  await sleep(300);
  viaCmd.push(await cmd("expand-all"), await shown());
  check("fold-all-commands: the commands do the same", JSON.stringify(viaCmd) === JSON.stringify([true, 5, true, 8]), JSON.stringify(viaCmd));
  check("fold-all-commands: the note does not change", (await readW()) === WEB_TEXT, await readW());
  // executeCommandById reports true whatever the check says; ask the command itself, as the palette does
  const offered = () => page.evaluate(() => ["expand-all", "collapse-all"].map(i => window.app.commands.findCommand(`mindmap-studio:${i}`).checkCallback(true)));
  const onMapTab = await offered();
  await page.evaluate(async p => { await window.webLeaf.setViewState({ type: "markdown", active: true, state: { file: p } }); }, WEB);
  await sleep(500);
  const onText = await offered();
  check("fold-all-commands: offered for a mindmap, not for a note shown as text", JSON.stringify([onMapTab, onText]) === "[[true,true],[false,false]]", JSON.stringify([onMapTab, onText]));
  await page.evaluate(() => { window.webLeaf.detach(); window.app.workspace.setActiveLeaf(window.mapMain, { focus: true }); });
  await sleep(500);
  }

  // ── tag-colours: a map of its own tab ──
  {
  const TG = "標籤.md";
  const TG_TEXT = "- 甲 #idea\n  - 甲一\n- 乙\n  - 乙一 #idea\n  - 乙二 #topic/sub\n- 丙 issue #12\n- 丁 `#x`\n";
  const readT = () => page.evaluate(x => window.app.vault.adapter.read(x), TG);
  const plugin = () => "window.app.plugins.plugins['mindmap-studio']";
  await page.evaluate(async ([p, text]) => {
    const ws = window.app.workspace;
    const f = await window.app.vault.create(p, text);
    window.tagLeaf = ws.getLeaf("tab");
    await window.tagLeaf.setViewState({ type: "mindmap-studio-view", active: true, state: { file: f.path } });
    ws.setActiveLeaf(window.tagLeaf, { focus: true });
  }, [TG, TG_TEXT]);
  await sleep(1200);
  const tRoot = page.locator(".workspace-leaf.mod-active .mindmap-studio");
  const tNode = text => tRoot.locator(".mindmap-studio-node", { has: page.locator("text", { hasText: new RegExp(`^${text}$`) }) });
  const colours = () => tRoot.evaluate(el => Object.fromEntries([...el.querySelectorAll(".mindmap-studio-node")].map(g => [
    g.querySelector("text").textContent, g.classList.contains("has-tag") ? getComputedStyle(g.querySelector("rect")).stroke : null])));
  let c = await colours();
  check("tag-colours: the same tag gives the same colour in different branches", c["甲 #idea"] && c["甲 #idea"] === c["乙一 #idea"] && c["乙二 #topic/sub"] && c["乙二 #topic/sub"] !== c["甲 #idea"], JSON.stringify(c));
  check("tag-colours: untagged nodes, numbers and code are not coloured", c["甲一"] === null && c["丙 issue #12"] === null && c["丁 #x"] === null, JSON.stringify(c));
  const tagSpan = await tNode("甲 #idea").evaluate(g => { const s = g.querySelector("tspan.mindmap-studio-tag"); return s && `${s.textContent} ${getComputedStyle(s).fill}`; });
  check("tag-colours: the tag text has the tag's colour", tagSpan === `#idea ${c["甲 #idea"]}`, `${tagSpan} ${c["甲 #idea"]}`);
  await page.evaluate(async p => { await eval(p).updateSettings({ tagColourMap: { topic: "#ff0000" } }); }, plugin());
  await sleep(400);
  c = await colours();
  check("tag-colours: a colour set for #topic colours #topic/sub", c["乙二 #topic/sub"] === "rgb(255, 0, 0)", JSON.stringify(c));
  await page.evaluate(async p => { await eval(p).updateSettings({ tagColours: false }); }, plugin());
  await sleep(400);
  c = await colours();
  check("tag-colours: switched off, nothing is coloured", Object.values(c).every(x => x === null), JSON.stringify(c));
  await page.evaluate(async p => { await eval(p).updateSettings({ tagColours: true, tagColourMap: {} }); }, plugin());
  await sleep(400);

  // Colour from the node menu (decision 6)
  const ownIdea = (await colours())["甲 #idea"];
  await tNode("甲 #idea").click({ button: "right" });
  await page.locator(".menu .menu-item", { hasText: "Colour of #idea…" }).click();
  await sleep(300);
  await page.locator(".modal input[type=color]").fill("#00aa00");
  await page.locator(".modal button", { hasText: "Save" }).click();
  await sleep(500);
  // The node right-clicked is selected, and its selection outline covers the border: read the tag colour itself
  const tagVar = () => tRoot.evaluate(el => [...el.querySelectorAll(".mindmap-studio-node.has-tag")].map(g => `${g.querySelector("text").textContent}=${g.style.getPropertyValue("--mm-tag")}`).sort().join());
  const savedMap = await page.evaluate(p => JSON.stringify(eval(p).prefs.tagColourMap), plugin());
  const vars = await tagVar();
  check("tag-colours: Colour of #tag… in the menu colours every #idea node", vars.includes("甲 #idea=#00aa00") && vars.includes("乙一 #idea=#00aa00") && savedMap === '{"idea":"#00aa00"}', `${vars} ${savedMap}`);
  await tNode("乙一 #idea").click({ button: "right" });
  await page.locator(".menu .menu-item", { hasText: "Colour of #idea…" }).click();
  await sleep(300);
  await page.locator(".modal button", { hasText: "Use its own colour" }).click();
  await sleep(500);
  check("tag-colours: Use its own colour brings the first colour back", (await colours())["甲 #idea"] === ownIdea, String(ownIdea));

  // Picking and tagging
  await tNode("甲一").click();
  await tNode("丙 issue #12").click({ modifiers: ["Shift"] });
  await tNode("乙").click({ modifiers: ["Shift"] });
  const picked = () => tRoot.evaluate(el => [...el.querySelectorAll(".mindmap-studio-node.is-picked")].map(g => g.querySelector("text").textContent).sort());
  check("tag-colours: Shift + click picks nodes, with the one selected before", JSON.stringify(await picked()) === JSON.stringify(["丙 issue #12", "乙", "甲一"].sort()), JSON.stringify(await picked()));
  await tNode("乙").click({ button: "right" });
  const items = await page.locator(".menu .menu-item-title").allTextContents();
  await page.locator(".menu .menu-item", { hasText: "Add tag… (3 nodes)" }).click();
  await sleep(300);
  await page.locator(".modal input[type=text]").fill("想法");
  await page.keyboard.press("Enter");
  await sleep(800);
  check("tag-colours: Add tag… writes the tag on every picked node", (await readT()) === TG_TEXT.replace("  - 甲一\n", "  - 甲一 #想法\n").replace("- 乙\n", "- 乙 #想法\n").replace("- 丙 issue #12\n", "- 丙 issue #12 #想法\n"),
    `${items.join()} | ${await readT()}`);
  c = await colours();
  check("tag-colours: the newly tagged nodes share a colour", c["甲一 #想法"] && c["甲一 #想法"] === c["乙 #想法"] && c["乙 #想法"] === c["丙 issue #12 #想法"], JSON.stringify(c));
  check("tag-colours: the picks stay after the edit", (await picked()).length === 3, JSON.stringify(await picked()));
  await tNode("乙 #想法").click({ button: "right" });
  const removeItems = await page.locator(".menu .menu-item-title").allTextContents();
  await page.locator(".menu .menu-item", { hasText: "Remove #想法 (3 nodes)" }).click();
  await sleep(800);
  check("tag-colours: Remove tag takes it off every picked node", (await readT()) === TG_TEXT, `${removeItems.join()} | ${await readT()}`);
  await page.keyboard.press("ControlOrMeta+z");
  await sleep(800);
  const undone = await readT();
  await page.keyboard.press("Escape");
  await sleep(200);
  check("tag-colours: one undo brings all three back, and Esc drops the picks", undone.split("#想法").length === 4 && (await picked()).length === 0, undone);
  await page.evaluate(() => { window.tagLeaf.detach(); window.app.workspace.setActiveLeaf(window.mapMain, { focus: true }); });
  await sleep(500);
  }

  // non-Markdown target: opened with Obsidian's own viewer (last, it replaces the map)
  await node("地圖.pdf").click({ modifiers: ["ControlOrMeta"] });
  await sleep(1200);
  check("note-links：非筆記的目標用 Obsidian 的檢視器開啟",
    await page.evaluate(() => window.app.workspace.getLeavesOfType("pdf").length) === 1 && (await mmLeaves()) === 0);
} catch (e) {
  const last = browser?.contexts().flatMap(c => c.pages()).find(p => p.url().includes("index.html"));
  await last?.screenshot({ path: join(SHOTS, "error.png") }).catch(() => {});
  check("執行過程沒有例外", false, e.stack ?? String(e));
} finally {
  await browser?.close().catch(() => {});
  try { process.kill(-app.pid, "SIGTERM"); } catch {}
  const failed = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} 通過；截圖在 ${SHOTS}`);
  process.exit(failed ? 1 : 0);
}
