#!/usr/bin/env python3
"""生成推飞书时那条文字说明：讲清这期讲了什么，以及验收是怎么做的。

用法：python3 scripts/note.py <episode 目录>

说明里的事实只写体检报告和成片探测里真有的东西：
检查方式是看静帧、总览图、波形、响度测量和转写核对，
没有整片播放、没有用耳朵听——这一点要如实写出来。
"""
import json, re, subprocess, sys
from pathlib import Path

ep = Path(sys.argv[1]).resolve()


def concept():
    p = ep / "web" / "shots_00c_concept_data.js"
    if not p.exists():
        return {}
    m = re.search(r"window\.CONCEPT\s*=\s*(\{.*\})\s*;", p.read_text(encoding="utf-8"), re.S)
    return json.loads(m.group(1)) if m else {}


def checkup():
    p = ep / "frames" / "_view" / "checkup" / "报告.md"
    if not p.exists():
        return None
    t = p.read_text(encoding="utf-8")
    m = re.search(r"硬伤\s*(\d+)\s*条（❌\s*(\d+)、⚠️\s*(\d+)）", t)
    if not m:
        return None
    out = {"hard": int(m.group(2)), "warn": int(m.group(3))}
    # 报告里也写了成片时长，ffmpeg 不可用时用它兜底
    d = re.search(r"(\d+)×(\d+)\s*·\s*(\d+(?:\.\d+)?)\s*秒", t)
    if d:
        out["dur"] = float(d.group(3))
        out["res"] = "%s×%s" % (d.group(1), d.group(2))
    return out


def ffmpeg_exe():
    """venv 里带的 ffmpeg；系统不一定装了 ffprobe，所以自己找。"""
    import shutil
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None

def film():
    mp4s = [p for p in (ep / "out").glob("*.mp4") if "draft" not in p.name]
    if not mp4s:
        return None
    mp4 = mp4s[0]
    dur = None
    mb = round(mp4.stat().st_size / 1e6, 1)
    exe = ffmpeg_exe()
    if exe:
        try:
            out = subprocess.run([exe, "-i", str(mp4)], capture_output=True, text=True, timeout=60).stderr
            m = re.search(r"Duration:\s*([0-9:.]+)", out)
            if m:
                parts = [float(x) for x in m.group(1).split(":")]
                sec = parts[-1] + (parts[-2] * 60 if len(parts) > 1 else 0) + (parts[-3] * 3600 if len(parts) > 2 else 0)
                dur = sec
        except Exception:
            pass
    return {"name": mp4.name, "dur": dur, "mb": mb}


c = concept()
shots = c.get("shots") or []
one_line = c.get("one_line", "")
example = next((s for s in shots if s.get("type") == "example"), None)
risk = next((s for s in shots if s.get("type") == "risk"), None)
f = film()
ck = checkup()

lines = []
lines.append(one_line)
if example:
    items = "、".join(example.get("items") or [])
    lines.append("生活里的例子：" + (example.get("lead") or "") +
                 (("——" + items) if items else ""))
if risk:
    tail = risk.get("sub") or ""
    lines.append("风险提示：" + (risk.get("text") or "") +
                 (("　" + tail) if tail else ""))
dur = (f or {}).get("dur") or (ck or {}).get("dur")
if dur:
    facts = "成片 %s 秒" % round(dur, 1)
    if (f or {}).get("mb"):
        facts += "、%s MB" % f["mb"]
    res = (ck or {}).get("res") or "1920×1080"
    facts += "、%s" % res
    lines.append(facts + "，中文字幕另有 SRT。")
if ck:
    lines.append("体检硬伤 %d 条、待看 %d 条。" % (ck["hard"], ck["warn"]))
lines.append("验收方式：看静帧、总览图、波形、响度测量和配音转写核对，没有整片播放，也没有用耳朵听。")
lines.append("内容仅作财经知识科普，不构成投资建议。")
print("\n".join(lines))
