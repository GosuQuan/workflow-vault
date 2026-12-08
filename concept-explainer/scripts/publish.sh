#!/bin/bash
# 发布做好的概念片：填交付核对 → 抽封面 → 推飞书私聊
# 用法：publish.sh <episode 目录名> [...]
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WS="$(cd "$HERE/.." && pwd)"
# 收件人 open_id 从环境变量传进来，不写死在仓库里
USER_ID="${FEISHU_USER_ID:?请设置 FEISHU_USER_ID 为收件人的 open_id}"
FF="$("$HERE/venv_shared/bin/python" -c "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())")"
for name in "$@"; do
  d="$WS/$name"
  [ -d "$d" ] || { echo "跳过 $name（没有目录）"; continue; }
  mp4="$(ls "$d"/out/*.mp4 2>/dev/null | grep -v draft | head -1)"
  if [ -z "$mp4" ]; then echo "跳过 $name（没有成片）"; continue; fi
  echo "========== $name =========="
  python3 "$HERE/scripts/fill-check.py" "$d"
  base="$(basename "$mp4" .mp4)"
  cover="$d/out/${base}_cover.jpg"
  [ -f "$cover" ] || "$FF" -y -loglevel error -ss 2 -i "$mp4" -frames:v 1 -vf "scale=640:-1" "$cover"
  up="$mp4"
  sz="$(wc -c < "$mp4" | tr -d " ")"
  if [ "$sz" -gt 28000000 ]; then
    up="$d/out/${base}_feishu.mp4"
    [ -f "$up" ] || "$FF" -y -loglevel error -i "$mp4" -vf scale=1280:720 -c:v libx264 -preset medium -crf 30 -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart "$up"
  fi
  title="$(python3 -c "import json;print(json.load(open('$d/project.json'))['title'])")"
  # 说明文字：从概念数据里取一句话主线、例子和风险提示，再加上体检与响度事实
  note="$(python3 "$HERE/scripts/note.py" "$d")"
  # lark-cli 只允许上传当前工作目录下的文件，所以切到工程目录里再发
  (cd "$d" && lark-cli im +messages-send --user-id "$USER_ID" --as bot --video "out/$(basename "$up")" --video-cover "out/$(basename "$cover")") || echo "飞书推送失败：$name"
  (cd "$d" && lark-cli im +messages-send --user-id "$USER_ID" --as bot --text "$title") || true
  if [ -n "$note" ]; then
    (cd "$d" && lark-cli im +messages-send --user-id "$USER_ID" --as bot --text "$note") || true
  fi
  echo "$mp4"
done
echo "PUBLISH DONE"
