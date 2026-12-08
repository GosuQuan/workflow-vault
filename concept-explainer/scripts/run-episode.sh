#!/bin/bash
# 单期渲染：草稿+体检 → 正式档 → 字幕。用法：run-episode.sh <episode 目录>
#
# 并发安全：渲染时不按名字杀进程，只按自己启动的 PID 收尾；
# 另用 workspace 锁保证同一台机器上只有一个概念片渲染在跑。
# 2026-12-08 出现过两个实例同时跑，一个的 pkill 杀掉了另一个的渲染，成片被写坏。
set -uo pipefail
# workspace 根目录：默认是本仓库的上两级，也可以用 WORKSPACE 环境变量覆盖
WS="${WORKSPACE:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
PY="$WS/concept-explainer/venv_shared/bin/python"
EP="${1:?用法：run-episode.sh <episode 目录>}"
LOCK="$WS/.render.lock"

if ! mkdir "$LOCK" 2>/dev/null; then
  echo "已有渲染在跑（锁：${LOCK}），本次不执行。"
  echo "确认没有渲染在跑之后：rm -rf ${LOCK}"
  exit 2
fi
echo "$$" > "$LOCK/pid"
trap 'rm -rf "$LOCK" 2>/dev/null' EXIT

kill_render() {
  local pid="${1:-}"
  [ -z "$pid" ] && return 0
  pkill -TERM -P "$pid" 2>/dev/null
  kill -TERM "$pid" 2>/dev/null
  sleep 1
  pkill -KILL -P "$pid" 2>/dev/null
  kill -KILL "$pid" 2>/dev/null
  return 0
}

cd "$EP" || exit 1
mkdir -p out
echo "== 草稿档 =="
"$PY" tools/render.py > out/_render_draft.log 2>&1 &
rp=$!; wait $rp
tail -25 out/_render_draft.log
kill_render $rp
echo "== 正式档 =="
"$PY" tools/render.py --final > out/_render_final.log 2>&1 &
rp=$!; wait $rp
tail -25 out/_render_final.log
kill_render $rp
echo "== 正式档补跑（复用分段）=="
"$PY" tools/render.py --final > out/_render_final2.log 2>&1 &
rp=$!; wait $rp
tail -25 out/_render_final2.log
kill_render $rp
echo "== 字幕 =="
"$PY" tools/srt.py 2>&1 | tail -5
ls -la out/*.mp4 out/*.srt 2>/dev/null
echo "EPISODE DONE"