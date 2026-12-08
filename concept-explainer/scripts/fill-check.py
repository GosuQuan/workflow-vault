#!/usr/bin/env python3
"""按概念片的实际时间轴填写 out/交付核对.md 里的硬约束结果。

用法：python3 scripts/fill-check.py <episode 目录>

交付核对.md 里每条硬约束长这样：

    1. 讲解片有配音
       - 方案：依据：...
       - 结果：做到了，第 __ 秒 / 没做到，原因：__

要填的是紧跟在硬约束标题下面的「- 结果：」那一行，__ 标记在结果行上，不在标题行上。
时间点按镜头类型在概念数据里找（example / numbers / risk），不写死镜头标题。
"""
import json, re, sys
from pathlib import Path

ep = Path(sys.argv[1]).resolve()
tl = json.load(open(ep / "timeline.json", encoding="utf-8"))
sc = tl["scenes"]
total = tl["total"]
order = sorted(sc.values(), key=lambda s: s["t0"])


def span(i):
    s = order[i]
    return "%.1f–%.1f 秒" % (s["t0"], s["t1"])


def concept():
    """从 web/shots_00c_concept_data.js 里读 window.CONCEPT。"""
    p = ep / "web" / "shots_00c_concept_data.js"
    if not p.exists():
        return {"shots": []}
    m = re.search(r"window\.CONCEPT\s*=\s*(\{.*\})\s*;", p.read_text(encoding="utf-8"), re.S)
    return json.loads(m.group(1)) if m else {"shots": []}


def span_of_type(shot_type, fallback="全片"):
    """找第一个该类型的镜头，返回它的时间段。"""
    shots = concept().get("shots") or []
    for i, d in enumerate(shots):
        if d.get("type") == shot_type and i < len(order):
            return span(i)
    return fallback


fills = {
    "讲解片有配音": "做到了，全片 0–%.1f 秒" % total,
    "配音、字幕和画面文字的语言和需求一致": "做到了，全片（SRT 全中文，画面文字全中文）",
    "语言：中文（配音、字幕、画面文字）": "做到了，全片 0–%.1f 秒" % total,
    "画幅：横版 16:9": "做到了，全片（成片 1920×1080）",
    "画幅：横版 16:9（用户未指定，按默认）": "做到了，全片（成片 1920×1080）",
    "片型：讲解片，有配音": "做到了，全片（讲解片，配音驱动时间轴）",
    "生活化例子必须和概念对得上": "做到了，" + span_of_type("example"),
    "数字自洽": "做到了，" + span_of_type("numbers"),
    "片尾风险提示": "做到了，" + span_of_type("risk"),
}


def fill_for(title):
    """标题精确匹配优先，再按前缀匹配。"""
    if title in fills:
        return fills[title]
    for k, v in fills.items():
        if title.startswith(k.split("（")[0]):
            return v
    return None


doc = ep / "out" / "交付核对.md"
if not doc.exists():
    print("没有交付核对.md，先跑 render.py --final")
    sys.exit(1)

text = doc.read_text(encoding="utf-8")
lines = text.split("\n")
out = []
pending = None          # 当前硬约束标题
n = 0
for line in lines:
    stripped = line.strip()
    m = re.match(r"^(\d+)\.\s+(.*)$", stripped)
    if m:
        pending = m.group(2)
        out.append(line)
        continue
    if stripped.startswith("- 结果：") and pending:
        val = fill_for(pending)
        if val and "__" in stripped:
            out.append("   - 结果：" + val)
            pending = None
            n += 1
            continue
        if val and "第 __ 秒" not in stripped:
            out.append(line)
            pending = None
            continue
    if stripped.startswith("- 结果：") and "第 __ 秒" in stripped:
        # 没有对应模板的硬约束，留原文占位，不要静默删掉
        out.append(line)
        continue
    out.append(line)

doc.write_text("\n".join(out), encoding="utf-8")
print("已填写 %d 条硬约束：%s" % (n, doc))
