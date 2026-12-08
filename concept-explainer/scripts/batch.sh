#!/bin/bash
# 批量把概念 spec 做成成片：生成工程 → 配音 → 时间轴 → 草稿+体检 → 正式档 → 字幕
# 用法：batch.sh <spec.json> [...]
#
# 并发安全（2026-12-08 修）：
# 原来用 pkill -f "tools/render.py" 收尾，会把**别的进程**一起杀掉——同一台机器上
# 另一个概念片任务、或同一期正在跑的渲染，都会被误杀，结果是对方的成片被截断写坏
# （表现为成片 mp4 出现两个 moov box、音频只剩开头几秒）。
# 现在只收尾自己启动的那个渲染进程（记下 PID 再按 PID 杀），不影响别人的任务。
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WS="$(cd "$HERE/.." && pwd)"
PY="$HERE/venv_shared/bin/python"
ENGINE="${LUCID_TEMPLATE:?请设置 LUCID_TEMPLATE}"
LOCK="$WS/.render.lock"

# 同一个 workspace 同时只允许一个渲染在跑。
# 两个实例一起跑时，一个的 new-concept.py 会 rmtree 掉另一个正在写的工程目录，
# 成片就写坏了（mp4 里出现两个 moov box、音频只剩开头几秒）。
# 抢不到锁就退出，不要硬跑。
if ! mkdir "$LOCK" 2>/dev/null; then
  echo "已有渲染在跑（锁：${LOCK}），本次不执行。"
  echo "确认没有渲染在跑之后：rm -rf ${LOCK}"
  exit 2
fi
echo "$$" > "$LOCK/pid"
trap 'rm -rf "$LOCK" 2>/dev/null' EXIT

# 只收尾自己这一期的渲染进程：传 PID 进去，杀它和它的子进程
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

# 同一台机器上只允许一个渲染在跑：定时任务和手动跑共用这把锁
LOCK="$WS/.render.lock"
if ! mkdir "$LOCK" 2>/dev/null; then
  echo "已有渲染在跑（锁 $LOCK），本次退出。确认没有渲染在跑之后：rm -rf $LOCK"
  exit 2
fi
trap 'rm -rf "$LOCK" 2>/dev/null' EXIT

for spec in "$@"; do
  id="$(basename "$spec" .json)"
  out="$WS/ep_$id"
  echo "========== $id =========="
  python3 "$HERE/scripts/new-concept.py" --spec "$spec" --out "$out" --engine "$ENGINE" --venv "$HERE/venv_shared" || continue
  cd "$out" || continue
  mkdir -p out
  echo "-- 配音 --"; "$PY" tools/tts.py full v1 2>&1 | tail -3 || continue
  echo "-- 时间轴 --"; "$PY" tools/timeline.py 2>&1 | tail -2 || continue
  echo "-- 草稿 --"
  "$PY" tools/render.py > out/_render_draft.log 2>&1 &
  rp=$!; wait $rp
  grep -E "硬伤|成片：" out/_render_draft.log | tail -2
  kill_render $rp
  echo "-- 正式档 --"
  "$PY" tools/render.py --final > out/_render_final.log 2>&1 &
  rp=$!; wait $rp
  grep -E "硬伤|成片：" out/_render_final.log | tail -2
  kill_render $rp
  echo "-- 正式档补跑（复用分段）--"
  "$PY" tools/render.py --final > out/_render_final2.log 2>&1 &
  rp=$!; wait $rp
  grep -E "硬伤|成片：" out/_render_final2.log | tail -2
  kill_render $rp
  echo "-- 字幕 --"; "$PY" tools/srt.py
  ls -la out/*.mp4 out/*.srt 2>/dev/null
  cd "$HERE"
done
echo "ALL DONE"
