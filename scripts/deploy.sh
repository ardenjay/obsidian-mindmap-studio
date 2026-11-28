#!/usr/bin/env bash
# 把 build 產物複製進 vault 的外掛資料夾；搭配 Obsidian 的 Hot Reload 外掛會自動重載。
set -euo pipefail
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DST="${MINDMAP_STUDIO_DEST:-/data/SynologyDrive/obsidian_vault/.obsidian/plugins/mindmap-studio}"
mkdir -p "$DST"
cp "$SRC/main.js" "$SRC/manifest.json" "$SRC/styles.css" "$DST/"
echo "$(date '+%H:%M:%S') deployed -> $DST"
