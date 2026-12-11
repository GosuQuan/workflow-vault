#!/usr/bin/env python3
"""生成一轮的概念数据。用法：python3 scripts/gen-round10.py

轮次模块（round10.py）提供一个 build()，返回这一轮的 spec 列表；
这个脚本负责统一做检查（蜡烛四价关系、标注和短句的对应）再写盘。
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from align import align
from candles import check_spec, write_spec
from icon_text import for_spec
import round10

OUT = HERE.parent / "concepts" / "specs"


def main():
    allok = True
    for spec in map(for_spec, round10.build()):
        print("=== %s：%s" % (spec["id"], spec["title"]))
        if not check_spec(spec):
            allok = False
            continue
        if not align(spec):
            allok = False
            continue
        write_spec(OUT / ("%s.json" % spec["id"]), spec)
    print()
    print("全部对齐检查通过" if allok else "有对不上的地方，需要改稿")
    return 0 if allok else 1


if __name__ == "__main__":
    sys.exit(main())
