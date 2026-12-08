#!/bin/bash
# 批量把概念 spec 做成成片：生成工程 → 配音 → 时间轴 → 草稿+体检 → 正式档 → 字幕
# 用法：batch.sh <spec.json> [...]
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WS="$(cd "$HERE/.." && pwd)"
PY="$HERE/venv_shared/bin/python"
ENGINE="${LUCID_TEMPLATE:?请设置 LUCID_TEMPLATE}"
for spec in "$@"; do
  id="$(basename "$spec" .json)"
  out="$WS/ep_$id"
  echo "========== $id =========="
  python3 "$HERE/scripts/new-concept.py" --spec "$spec" --out "$out" --engine "$ENGINE" --venv "$HERE/venv_shared" || continue
  cd "$out" || continue
  mkdir -p out
  echo "-- 配音 --"; "$PY" tools/tts.py full v1 2>&1 | tail -3 || continue
  echo "-- 时间轴 --"; "$PY" tools/timeline.py 2>&1 | tail -2 || continue
  echo "-- 草稿 --"; "$PY" tools/render.py > out/_render_draft.log 2>&1
  grep -E "硬伤|成片：" out/_render_draft.log | tail -2
  pkill -f "tools/render.py" 2>/dev/null; sleep 1
  echo "-- 正式档 --"; "$PY" tools/render.py --final > out/_render_final.log 2>&1
  grep -E "硬伤|成片：" out/_render_final.log | tail -2
  pkill -f "tools/render.py" 2>/dev/null; sleep 1
  "$PY" tools/render.py --final > out/_render_final2.log 2>&1
  grep -E "硬伤|成片：" out/_render_final2.log | tail -2
  echo "-- 字幕 --"; "$PY" tools/srt.py
  ls -la out/*.mp4 out/*.srt 2>/dev/null
  cd "$HERE"
done
echo "ALL DONE"
