#!/bin/bash
# 推送成片到飞书（默认：李权的工作群）
# 用法：push-feishu.sh <视频.mp4> "<标题>" ["<补充说明>"]
set -euo pipefail
CHAT_ID="${FEISHU_CHAT_ID:-oc_668be68216176b563b7c99aae0e23955}"
VIDEO="${1:?用法：push-feishu.sh <视频> <标题> [说明]}"
TITLE="${2:?缺少标题}"
NOTE="${3:-}"
[ -f "$VIDEO" ] || { echo "找不到视频：$VIDEO"; exit 1; }
BASE="$(basename "$VIDEO" .mp4)"
COVER="$(dirname "$VIDEO")/${BASE}_cover.jpg"
# 抽一帧当封面（飞书发视频必须带封面）
if [ ! -f "$COVER" ]; then
  ffmpeg -y -loglevel error -ss 2 -i "$VIDEO" -frames:v 1 -vf "scale=640:-1" "$COVER"
fi
echo "→ 飞书 $CHAT_ID：$TITLE"
lark-cli im +messages-send --chat-id "$CHAT_ID" --as bot --video "$VIDEO" --video-cover "$COVER"
if [ -n "$NOTE" ]; then
  lark-cli im +messages-send --chat-id "$CHAT_ID" --as bot --text "$TITLE"
  lark-cli im +messages-send --chat-id "$CHAT_ID" --as bot --text "$NOTE"
else
  lark-cli im +messages-send --chat-id "$CHAT_ID" --as bot --text "$TITLE"
fi
echo "完成"
