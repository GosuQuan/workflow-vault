#!/bin/bash
# 一轮里所有概念先配音、再算时间轴。概念列表由参数传进来，不写死在脚本里，
# 免得和同一台机器上的另一个实例撞车。
# 用法：tts-batch.sh <概念 id> [...]
# 依赖：$WORKSPACE 下有 concept-explainer/venv_shared 和每个 ep_<id> 工程
set -uo pipefail
WS="${WORKSPACE:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
PY="$WS/concept-explainer/venv_shared/bin/python"
for id in "$@"; do
  echo "########## $id ##########"
  cd "$WS/ep_$id" || exit 1
  "$PY" tools/tts.py full v1 2>&1 | tail -12
  "$PY" tools/timeline.py 2>&1 | tail -8
done
echo "TTS+TIMELINE ALL DONE"
