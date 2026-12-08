#!/bin/bash
# 一键做完一个概念片：生成工程 → 配音 → 时间轴 → 静帧 → 草稿 → 正式档 → 字幕
# 用法：build-concept.sh <spec.json> <输出目录>
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SPEC="${1:?用法：build-concept.sh <spec.json> <输出目录>}"
OUT="${2:?缺少输出目录}"
ENGINE="${LUCID_TEMPLATE:?请设置 LUCID_TEMPLATE 指向 Lucid 技能的 template 目录}"
PY="$HERE/venv_shared/bin/python"
python3 "$HERE/scripts/new-concept.py" --spec "$SPEC" --out "$OUT" --engine "$ENGINE" --venv "$HERE/venv_shared"
cd "$OUT"
mkdir -p out
echo "== 配音 =="; "$PY" tools/tts.py full v1
echo "== 时间轴 =="; "$PY" tools/timeline.py
echo "== 静帧 =="; "$PY" tools/stills.py check --all 0.2,0.6,0.92
echo "== 草稿 =="; "$PY" tools/render.py
echo "== 正式档 =="; "$PY" tools/render.py --final
echo "== 字幕 =="; "$PY" tools/srt.py
echo "完成：$OUT"
