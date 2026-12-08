#!/usr/bin/env python3
"""生成这一轮 5 个概念的数据（volume / moving-average / rsi / support-resistance / pe-ratio）。

价格序列只有一条，5 期讲的是同一段行情，所有数字都从这条序列算出来：
蜡烛、均线、RSI、成交量、支撑压力位、市盈率都对得上，不说"大概"。

镜头和短句的对齐：镜头里的每条标注/每一行数字都按短句序号出现，
所以这个脚本按引擎同样的规则切短句，并检查标注和短句是不是对得上。
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from candles import make_candles, simple_rsi, write_spec, check_spec

OUT = HERE.parent / "concepts" / "specs"
SPLIT = re.compile(r"(<#[\d.]+#>|[，。；：？！、]|……)")


def phrases(text):
    """和 tools/syl.py 一样按标点切短句。"""
    parts = SPLIT.split(text)
    out, cur = [], ""
    for p in parts:
        if not p:
            continue
        if re.fullmatch(r"<#[\d.]+#>|[，。；：？！、]|……", p):
            if cur.strip():
                out.append(cur.strip())
            cur = ""
        else:
            cur += p
    if cur.strip():
        out.append(cur.strip())
    return out


def align(spec):
    """检查每个镜头的标注/数字行和短句序号对不对得上。"""
    bad = 0
    for s in spec["shots"]:
        ps = phrases(s["say"])
        t = s["type"]
        if t == "chart":
            need = len(s.get("points") or []) + 2
            if len(ps) < need:
                print("  ❌ %s：%s 只有 %d 句，标注要 %d 句" % (s["head"], t, len(ps), need))
                bad += 1
            else:
                for i, p in enumerate(s.get("points") or []):
                    print("    标注%d「%s」← 第%d句「%s」" % (i + 1, p["t"], i + 2, ps[i + 1]))
                print("    字幕「%s」← 第%d句「%s」" % (s.get("caption", ""), len(s.get("points") or []) + 2,
                                                    ps[len(s.get("points") or []) + 1]))
        elif t == "numbers":
            need = len(s.get("rows") or []) + 1
            if len(ps) < need:
                print("  ❌ %s：numbers 只有 %d 句，要 %d 句" % (s["head"], len(ps), need))
                bad += 1
            else:
                for i, r in enumerate(s.get("rows") or []):
                    print("    第%d行「%s %s %s」← 第%d句「%s」" % (i + 1, r[0], r[1], r[2], i + 1, ps[i]))
                print("    脚注「%s」← 第%d句「%s」" % (s.get("note", ""), len(s.get("rows") or []) + 1,
                                                    ps[len(s.get("rows") or [])]))
        elif t == "example":
            need = len(s.get("items") or []) + 1
            if len(ps) < need:
                print("  ❌ %s：example 只有 %d 句，要 %d 句" % (s["head"], len(ps), need))
                bad += 1
            else:
                for i, it in enumerate(s.get("items") or []):
                    print("    第%d条「%s」← 第%d句「%s」" % (i + 1, it, i + 2, ps[i + 1]))
    return bad == 0


# ---------------------------------------------------------------- 公共行情
# 24 个交易日：先缩量跌到 11.22 附近筑底，再放量突破，最后冲到 13.22。
CLOSES = [
    12.00, 11.85, 11.70, 11.55, 11.42, 11.28, 11.22, 11.30, 11.45, 11.60,
    11.72, 11.65, 11.50, 11.40, 11.52, 11.78, 12.05, 12.32, 12.58, 12.86,
    12.95, 12.88, 13.05, 13.22,
]
VOLS = [
    120, 105, 98, 92, 88, 95, 130, 145, 160, 155,
    150, 140, 130, 135, 190, 260, 340, 420, 480, 560,
    520, 440, 610, 720,
]
# 每股收益：一年报一次，第 11 天年报后从 0.50 提到 0.62
EPS = [0.50] * 10 + [0.62] * 14
NDAY = len(CLOSES)


def ma(day, n):
    """第 day 天的 n 日均线（day 从 1 起）。"""
    return sum(CLOSES[day - n:day]) / n


DATA = make_candles(CLOSES, VOLS)
GOLD, RED, TEAL, BLUE = "#A2740E", "#D4482A", "#2C7A8C", "#4A6B8A"


def f(x, n=2):
    """去掉多余的尾零，12.30 -> 12.3"""
    s = ("%%.%df" % n) % x
    return s.rstrip("0").rstrip(".") if "." in s else s


# ---- 从序列里算出来的关键数字（讲稿里用到的每一个数都在这儿）
K = {
    "start": CLOSES[0], "end": CLOSES[-1],
    "pct": round((CLOSES[-1] / CLOSES[0] - 1) * 100, 1),
    "ma5": round(ma(NDAY, 5), 2),
    "ma10": round(ma(NDAY, 10), 2),
    "vol5": round(sum(VOLS[-5:]) / 5, 1),
    "vol_last": VOLS[-1], "vol_low": VOLS[4],
    "vol_x": round(VOLS[-1] / VOLS[4], 1),
    "vol_ratio": round(VOLS[-1] / (sum(VOLS[-5:]) / 5), 2),
    "pe0": round(CLOSES[0] / EPS[0], 1),
    "pe_before": round(CLOSES[9] / EPS[9], 1),
    "pe_after": round(CLOSES[10] / EPS[10], 1),
    "pe_end": round(CLOSES[-1] / EPS[-1], 1),
}
# 金叉：5 日线从下往上穿过 10 日线
gold_day = None
for d in range(10, NDAY + 1):
    if ma(d, 5) > ma(d, 10):
        gold_day = d
        break
K["gold_day"] = gold_day
K["gold_ma5"] = round(ma(gold_day, 5), 2)
K["gold_ma10"] = round(ma(gold_day, 10), 2)
# RSI(14)：跟引擎里 kchart 副图同一个算法（简单平均法）
RSIV = simple_rsi(CLOSES, 14)
K["rsi_end"] = round(RSIV[-1], 1)
ch = [CLOSES[i] - CLOSES[i - 1] for i in range(NDAY - 14, NDAY)]
K["rsi_g"] = round(sum(x for x in ch if x > 0), 2)
K["rsi_l"] = round(sum(-x for x in ch if x < 0), 2)
K["rsi_rs"] = round(K["rsi_g"] / K["rsi_l"], 2)
# 支撑位：前半段的最低收盘；压力位：反弹的高点收盘
K["support"] = min(CLOSES[:14])
K["resist"] = CLOSES[10]
# 第几天收盘站上压力位
K["break_day"] = next(d for d in range(11, NDAY + 1) if CLOSES[d - 1] > K["resist"])

print("关键数字：", json.dumps(K, ensure_ascii=False))
print()


def chart_shot(head, points, caption, say, **extra):
    d = {"type": "chart", "head": head, "data": DATA, "vol": VOLS, "points": points,
         "caption": caption, "say": say}
    d.update(extra)
    return d


# ================================================================ 写盘
import specs_round

CTX = {"DATA": DATA, "VOLS": VOLS, "EPS": EPS, "K": K,
       "C": {"GOLD": GOLD, "RED": RED, "TEAL": TEAL, "BLUE": BLUE}}

allok = True
for spec in specs_round.build(CTX):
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
