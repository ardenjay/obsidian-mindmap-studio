#!/usr/bin/env bash
# 把 build 產物複製進 vault 的外掛資料夾。
# 目的地：環境變數 MINDMAP_STUDIO_DEST，或 repo 根目錄的 .deploy-dest（不進版控）裡的一行路徑，
# 例如 /path/to/vault/.obsidian/plugins/mindmap-studio
set -euo pipefail
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DST="${MINDMAP_STUDIO_DEST:-$(cat "$SRC/.deploy-dest" 2>/dev/null || true)}"
[ -n "$DST" ] || { echo "請設定 MINDMAP_STUDIO_DEST，或在 .deploy-dest 寫入外掛資料夾路徑" >&2; exit 1; }
mkdir -p "$DST"
cp "$SRC/main.js" "$SRC/manifest.json" "$SRC/styles.css" "$DST/"
echo "$(date '+%H:%M:%S') deployed -> $DST"
