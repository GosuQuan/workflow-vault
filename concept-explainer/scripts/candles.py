#!/usr/bin/env python3
"""蜡烛图数据工具：给概念片的 chart 镜头生成开高低收和成交量。

用法：
    from candles import make_candles, write_spec, check_spec

    data = make_candles(closes=[...], vols=[...])
    write_spec("concepts/specs/rsi.json", {... "shots": [...]})

约定：
- 默认开盘价 = 前一根收盘价 - 一个小缺口（小幅低开），价格区间接得上，不会凭空跳空。
- 需要真实跳空（除权除息、上市首日）就用 opens 显式指定开盘价。
- 涨停/跌停这种没有上下影线的日子用 high_low 指定 (上影, 下影) 的偏移。
- 最高价 >= max(开盘, 收盘)，最低价 <= min(开盘, 收盘)，且 最低 < 最高。
- 影线长度按收盘涨跌给：涨得多上影长，跌得多下影长。
- 成交量条数必须和蜡烛条数一样多。
"""
import json
from pathlib import Path


def make_candles(closes, vols, gap=0.3, opens=None, high_low=None):
    """closes: 收盘价序列；vols: 成交量序列（同长度）。

    opens:   可选，dict {下标: 开盘价}，显式指定那几根的开盘价（除权跳空、上市首日）。
    high_low: 可选，dict {下标: (上影偏移, 下影偏移)}，用于涨停/跌停这类没有影线的日子。
    返回 K 线数据列表。
    """
    if len(closes) != len(vols):
        raise ValueError("收盘价 %d 条、成交量 %d 条，长度不一致" % (len(closes), len(vols)))
    if len(closes) < 15 or len(closes) > 25:
        raise ValueError("蜡烛要 15～25 根，现在 %d 根" % len(closes))
    opens = opens or {}
    high_low = high_low or {}
    out = []
    prev = None
    for i, c in enumerate(closes):
        c = round(float(c), 2)
        if i in opens:
            o = round(float(opens[i]), 2)
        elif prev is not None:
            o = round(prev - gap, 2)
        else:
            o = round(c - gap, 2)
        hi = round(max(o, c), 2)
        lo = round(min(o, c), 2)
        if i in high_low:
            h_off, l_off = high_low[i]
            hi = round(hi + h_off, 2)
            lo = round(lo - l_off, 2)
        else:
            # 影线：实体越大影线越长，实体太小时给固定一小截
            body = abs(c - o)
            wick = round(max(0.2, min(1.2, body * 0.6)), 2)
            hi = round(hi + wick, 2)
            lo = round(lo - wick, 2)
        if lo >= hi:                       # 影线给负偏移也不许让最低价 >= 最高价
            lo = round(hi - 0.01, 2)
        out.append({"o": o, "h": hi, "l": lo, "c": c})
        prev = c
    return out


def simple_rsi(closes, n=14):
    """简单平均法 RSI：最近 n 根的平均涨幅 / 平均跌幅。
    返回每个可用位置的 RSI 值（列表，长度 = len(closes) - n）。"""
    out = []
    for i in range(n, len(closes)):
        ch = [closes[j] - closes[j - 1] for j in range(i - n + 1, i + 1)]
        g = sum(x for x in ch if x > 0) / n
        l = sum(-x for x in ch if x < 0) / n
        out.append(100.0 if l == 0 else 100 - 100 / (1 + g / l))
    return out


def ma_series(closes, n):
    """第 n 日均线序列（下标 i 对应第 i+1 天）。"""
    return [round(sum(closes[i - n + 1:i + 1]) / n, 2) for i in range(n - 1, len(closes))]


def write_spec(path, spec):
    p = Path(path)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(spec, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("已写", p)


def check_spec(spec, max_points=4):
    """写盘前的自查：蜡烛条数、四价关系、成交量长度、points 数量。

    chart 镜头可以带 "gaps": [下标, ...]，声明这些根是**故意的跳空**
    （除权除息、上市首日、涨跌停开盘），相邻蜡烛接不上的检查会跳过它们。
    """
    ok = True
    for s in spec.get("shots", []):
        if s.get("type") != "chart":
            continue
        data = s.get("data") or []
        if not (15 <= len(data) <= 25):
            print("  ❌ %s：蜡烛 %d 根，要 15～25 根" % (s.get("head"), len(data)))
            ok = False
        vol = s.get("vol") or []
        if len(vol) != len(data):
            print("  ❌ %s：成交量 %d 条，蜡烛 %d 根" % (s.get("head"), len(vol), len(data)))
            ok = False
        for i, d in enumerate(data):
            if not (d["h"] >= max(d["o"], d["c"]) and d["l"] <= min(d["o"], d["c"]) and d["l"] < d["h"]):
                print("  ❌ %s：第 %d 根四价不合理 %s" % (s.get("head"), i + 1, d))
                ok = False
            gaps = set(s.get("gaps") or [])
            if i and i not in gaps and abs(d["o"] - data[i - 1]["c"]) > 0.35:
                print("  ❌ %s：第 %d 根开盘 %s 接不上前一根收盘 %s" % (s.get("head"), i + 1, d["o"], data[i - 1]["c"]))
                ok = False
        pts = s.get("points") or []
        if len(pts) > max_points:
            print("  ❌ %s：points %d 条，最多 %d 条（标注栏放不下）" % (s.get("head"), len(pts), max_points))
            ok = False
    return ok
