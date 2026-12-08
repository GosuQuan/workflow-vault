#!/usr/bin/env python3
"""把这一轮做好的成片和 SRT 传到资料空间的 /财经概念讲解片/ 目录。

用法：python3 scripts/push-space.py <episode 目录名> [...]

资料空间的写入要走 space_upload 工具（在对话里调），这里是清单生成器：
打印要上传的文件清单，并写一份 space_upload_list.json，认证失效后可以照着重传。
认证失效时 space_upload 会返回 UNAUTHORIZED，这时不要反复重试，
等用户重新登录 MiniMax Code 再传。
"""
import json
import sys
from pathlib import Path

FOLDER = "/财经概念讲解片"


def files_for(ep):
    out = ep / "out"
    if not out.is_dir():
        return []
    mp4 = [p for p in sorted(out.glob("*.mp4")) if "draft" not in p.name]
    srt = sorted(out.glob("*.srt"))
    # 成片本体和 SRT 都传；封面的 _cover.jpg 是给飞书用的中间产物，不必入空间
    return mp4 + srt


def main():
    names = sys.argv[1:]
    if not names:
        print("用法：python3 scripts/push-space.py <episode 目录名> [...]")
        return 1
    todo = []
    for n in names:
        ep = Path(n).resolve()
        for f in files_for(ep):
            todo.append(str(f))
    if not todo:
        print("没有要传的文件")
        return 1
    print("目标目录：%s" % FOLDER)
    print("共 %d 个文件：" % len(todo))
    for f in todo:
        print("  %s" % f)
    Path("space_upload_list.json").write_text(
        json.dumps({"to_folder": FOLDER, "local_paths": todo}, ensure_ascii=False, indent=2),
        encoding="utf-8")
    print("清单已写到 space_upload_list.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())
