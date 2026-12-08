#!/bin/bash
# 一轮里所有概念先配音、再算时间轴（渲染阶段另外跑，渲染要串行）
set -uo pipefail
WS="${WORKSPACE:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
PY="$WS/concept-explainer/venv_shared/bin/python"
for id in volume moving-average rsi support-resistance pe-ratio; do
  d="$WS/ep_$id"
  echo "########## $id ##########"
  cd "$d" || exit 1
  "$PY" tools/tts.py full v1 2>&1 | tail -12
  "$PY" tools/timeline.py 2>&1 | tail -8
done
echo "TTS+TIMELINE ALL DONE"
