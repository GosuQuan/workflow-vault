#!/usr/bin/env python3
"""找到 Lucid 引擎的 template 目录。

用法：eval "$(python3 scripts/lucid-template.py)"   # 导出 LUCID_TEMPLATE
      python3 scripts/lucid-template.py             # 直接打印路径

插件缓存的目录名带内容哈希（sha256-tree-v1-<hash>），插件一升级就换名字，
硬编码在命令里迟早失效。这里按「有 skills/lucid/template 且里面有 tools/」的
特征去找最新的一个。
"""
import sys
from pathlib import Path
from typing import Optional

CACHE = Path.home() / ".minimax" / "v2" / "plugin-cache" / "official"


def find_template(cache: Path = CACHE) -> Optional[Path]:
    if not cache.exists():
        return None
    hits = []
    for p in cache.glob("*/skills/lucid/template"):
        if (p / "tools").is_dir() and (p / "web").is_dir():
            hits.append(p)
    if not hits:
        return None
    # 按目录修改时间取最新的
    hits.sort(key=lambda p: p.stat().st_mtime, reverse=True)
    return hits[0]


def main() -> int:
    p = find_template()
    if not p:
        print("找不到 Lucid template 目录，检查 %s" % CACHE, file=sys.stderr)
        return 1
    print(p)
    return 0


if __name__ == "__main__":
    sys.exit(main())
