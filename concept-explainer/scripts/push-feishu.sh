#!/bin/bash
# 推送成片到飞书（私聊发给本人；飞书单文件上限 30MB，超了自动压一份 720p 副本）
# 用法：push-feishu.sh <视频.mp4> "<标题>" ["<说明>"]
set -euo pipefail
# 收件人 open_id 从环境变量传进来，不写死在仓库里
USER_ID="${FEISHU_USER_ID:?请设置 FEISHU_USER_ID 为收件人的 open_id}"
VIDEO="${1:?用法：push-feishu.sh <视频> <标题> [说明]}"
TITLE="${2:?缺少标题}"
NOTE="${3:-}"
[ -f "$VIDEO" ] || { echo "找不到视频：$VIDEO"; exit 1; }
BASE="$(basename "$VIDEO" .mp4)"
DIR="$(dirname "$VIDEO")"
COVER="$DIR/${BASE}_cover.jpg"
[ -f "$COVER" ] || ffmpeg -y -loglevel error -ss 2 -i "$VIDEO" -frames:v 1 -vf "scale=640:-1" "$COVER"
# 超过 28MB 就压一份 720p 副本（成片本体保留全画质不动）
SZ="$(wc -c < "$VIDEO" | tr -d ' ')"
UPLOAD="$VIDEO"
if [ "$SZ" -gt 28000000 ]; then
  UPLOAD="$DIR/${BASE}_feishu.mp4"
  [ -f "$UPLOAD" ] || ffmpeg -y -loglevel error -i "$VIDEO" -vf scale=1280:720 -c:v libx264 -preset medium -crf 30 -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart "$UPLOAD"
  echo "体积超过飞书上限，改传压缩副本：$UPLOAD"
fi
echo "→ 飞书私聊 $USER_ID：$TITLE"
lark-cli im +messages-send --user-id "$USER_ID" --as bot --video "$UPLOAD" --video-cover "$COVER"
lark-cli im +messages-send --user-id "$USER_ID" --as bot --text "$TITLE"
[ -n "$NOTE" ] && lark-cli im +messages-send --user-id "$USER_ID" --as bot --text "$NOTE"
echo "完成"
