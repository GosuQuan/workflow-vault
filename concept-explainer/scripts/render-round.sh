#!/bin/bash
# 一轮里所有概念串行渲染（同一台机器一次只跑一个渲染，run-episode.sh 自带锁）
set -uo pipefail
WS="${WORKSPACE:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
for id in "$@"; do
  echo "########## RENDER $id ##########"
  "$WS/concept-explainer/scripts/run-episode.sh" "$WS/ep_$id" 2>&1 | tail -40
  echo "########## END $id ##########"
done
echo "RENDER ROUND DONE"
