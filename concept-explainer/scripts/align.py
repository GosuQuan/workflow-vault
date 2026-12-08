#!/usr/bin/env python3
"""镜头和短句的对齐检查。

引擎里镜头里的每条标注、每一行数字都按**短句序号**出现（时间轴里每个镜头的 phrases 列表）：
- title：head 在第 1 句前 0.5 秒，line 第 1 句，tag 第 2 句
- example：lead 第 1 句，第 i 条 items 在第 i+1 句
- compare：左标题第 1 句，左条目第 2 句起，右标题第 3 句，右条目第 4 句起
- numbers：第 i 行在第 i 句，脚注在第 len(rows)+1 句
- chart：标注 i 在第 i+1 句，字幕在第 len(points)+1 句
- risk：正文第 1 句

短句按标点切（和 tools/syl.py 同一个规则）：，。；：？！、 和 <#停顿#>。

所以写稿子时，标注/数字行对应的短句要按顺序排在前面，中间不能插别的句子，
否则画面上的字和嘴里念的话就对不上了。这个模块把两种切法对齐检查一遍。
"""
import re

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


def align(spec, verbose=True):
    """检查每个镜头的标注/数字行和短句序号对不对得上。返回 True 表示全部对得上。"""
    bad = 0
    for s in spec["shots"]:
        ps = phrases(s["say"])
        t = s["type"]
        head = s.get("head", "")
        if t == "title":
            need = 2
            if len(ps) < need:
                print("  ❌ %s：title 只有 %d 句，要 %d 句" % (head, len(ps), need))
                bad += 1
        elif t == "chart":
            need = len(s.get("points") or []) + 2
            if len(ps) < need:
                print("  ❌ %s：chart 只有 %d 句，标注要 %d 句" % (head, len(ps), need))
                bad += 1
            else:
                for i, p in enumerate(s.get("points") or []):
                    print("    标注%d「%s」← 第%d句「%s」" % (i + 1, p["t"], i + 2, ps[i + 1]))
                print("    字幕「%s」← 第%d句「%s」"
                      % (s.get("caption", ""), len(s.get("points") or []) + 2,
                         ps[len(s.get("points") or []) + 1]))
        elif t == "numbers":
            need = len(s.get("rows") or []) + 1
            if len(ps) < need:
                print("  ❌ %s：numbers 只有 %d 句，要 %d 句" % (head, len(ps), need))
                bad += 1
            else:
                for i, r in enumerate(s.get("rows") or []):
                    print("    第%d行「%s %s %s」← 第%d句「%s」"
                          % (i + 1, r[0], r[1], r[2], i + 1, ps[i]))
                print("    脚注「%s」← 第%d句「%s」"
                      % (s.get("note", ""), len(s.get("rows") or []) + 1, ps[len(s.get("rows") or [])]))
        elif t == "example":
            need = len(s.get("items") or []) + 1
            if len(ps) < need:
                print("  ❌ %s：example 只有 %d 句，要 %d 句" % (head, len(ps), need))
                bad += 1
            else:
                for i, it in enumerate(s.get("items") or []):
                    print("    第%d条「%s」← 第%d句「%s」" % (i + 1, it, i + 2, ps[i + 1]))
        elif t == "compare":
            left = s.get("left") or []
            right = s.get("right") or []
            need = 3 + len(right)
            if len(ps) < need:
                print("  ❌ %s：compare 只有 %d 句，要 %d 句" % (head, len(ps), need))
                bad += 1
            else:
                # 引擎取句：左标题第1句，左条目第2句起，右标题第3句，右条目第4句起。
                # 所以左栏只能有 1 条（否则会撞上右标题的时点）。
                if len(left) > 1:
                    print("  ❌ %s：compare 左栏只能 1 条，%d 条会和右标题抢同一句" % (head, len(left)))
                    bad += 1
                seq = ([s.get("leftTitle", "")] + list(left)
                       + [s.get("rightTitle", "")] + list(right))
                for i, want in enumerate(seq):
                    got = ps[i]
                    if want and want not in got:
                        print("  ❌ %s：compare 第%d句应是「%s」，实际念的是「%s」" % (head, i + 1, want, got))
                        bad += 1
                    else:
                        print("    compare第%d句「%s」← 画面「%s」" % (i + 1, got, want))
    return bad == 0
