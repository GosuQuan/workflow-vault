#!/usr/bin/env python3
"""概念讲解片工程生成器：把一个概念 spec 变成一整期可渲染的工程。

用法：
  python3 scripts/new-concept.py --spec concepts/specs/macd.json --out ../ep-macd \
      --engine <Lucid 模板目录> [--venv <共享 venv>]

生成的工程结构与手工搭的一致：project.json / script/vo.json / storyboard.md /
web/concept.js（概念数据）/ web/shots_*.js（镜头代码），可以直接跑
tools/tts.py → tools/timeline.py → tools/render.py。
"""
import argparse, json, shutil, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
COLORS = {"bg": "#F2ECE1", "ink": "#2A2520", "acc": "#D4482A", "up": "#D4482A",
          "down": "#2C7A8C", "money": "#A2740E", "card": "#FBF8F2", "rule": "#D6CCBA"}


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def build(spec_path, out_dir, engine_tpl, venv):
    spec = json.loads(Path(spec_path).read_text(encoding="utf-8"))
    out = Path(out_dir)
    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(engine_tpl, out)
    shutil.rmtree(out / "examples", ignore_errors=True)

    for f in ("shots_00_common.js", "shots_00b_props.js"):
        shutil.copy(HERE / "assets" / f, out / "web" / f)
    shutil.copy(HERE / "templates" / "shots_01_concept.js", out / "web" / "shots_01_concept.js")
    # 数据文件必须以 shots_ 开头才会被页面加载（引擎只加载 shots_*.js）
    write(out / "web" / "shots_00c_concept_data.js", "window.CONCEPT = " + json.dumps(spec, ensure_ascii=False) + ";\n")

    shots = spec["shots"]
    vo = {"scenes": [{"id": "S%02d" % (i + 1), "text": d["say"]} for i, d in enumerate(shots)], "tts_fix": {}}
    write(out / "script" / "vo.json", json.dumps(vo, ensure_ascii=False, indent=2) + "\n")

    chapters = [{"id": "C%02d" % (i + 1), "scenes": "S%02d-S%02d" % (i + 1, i + 1)} for i in range(len(shots))]
    roles = {c["id"]: ("sparse" if i in (0, len(shots) - 1) else "groove") for i, c in enumerate(chapters)}
    project = {
        "title": spec["title"], "output": spec["output"], "genre": "explainer",
        "canvas": {"w": 1920, "h": 1080}, "fps": 30, "seed": 20261208,
        "chapters": chapters,
        "timeline": {"mode": "voice", "bpm": 80,
                     "shots": [{"id": "S%02d" % (i + 1), "label": d.get("head", "")} for i, d in enumerate(shots)]},
        "theme": {"colors": COLORS, "fonts": {}, "font_files": []},
        "modules": [], "assets": {"images": "auto"},
        "motion_blur": {"samples": 2, "shutter": 0.5, "max": 128},
        "transitions": {"default": "cut"},
        "post": {"grain": 0.04, "vignette": 0.22, "fadeOut": 0.4},
        "music": {"source": "synth", "style": "piano", "key": "C", "lufs": -16, "roles": roles,
                  "minor_span": ["S%02d" % max(1, len(shots) - 1), "S%02d" % len(shots)]},
        "background": None,
        "voice": {"provider": "mcode", "gap": 1.1, "voice_id": "Chinese (Mandarin)_Gentleman", "speed": 1.12,
                  "why": "中文讲解片默认音色；温润男声，概念类内容讲得平稳清楚"},
    }
    write(out / "project.json", json.dumps(project, ensure_ascii=False, indent=2) + "\n")

    lines = ["# %s · 分镜方案" % spec["title"], "", "## 一句话", "", spec["one_line"], "",
             "## 观众问题清单", "", "| # | 观众看完要能回答 | 镜头 |", "|---|---|---|"]
    for i, d in enumerate(shots):
        lines.append("| %d | %s | S%02d |" % (i + 1, d.get("head", ""), i + 1))
    lines += ["", "## 逐镜头表", "", "| 镜头 | 类型 | 画面 | 配音 |", "|---|---|---|---|"]
    for i, d in enumerate(shots):
        lines.append("| S%02d | %s | %s | %s |" % (i + 1, d["type"], d.get("head", ""), d["say"]))
    lines += ["", "## 硬约束清单", "",
              "- 语言：中文（配音、字幕、画面文字）",
              "- 画幅：横版 16:9",
              "- 片型：讲解片，有配音",
              "- 生活化例子必须和概念对得上",
              "- 数字自洽",
              "- 片尾风险提示",
              ""]
    write(out / "storyboard.md", "\n".join(lines))

    if venv:
        v = Path(venv)
        if v.exists():
            link = out / ".venv"
            if link.exists() or link.is_symlink():
                link.unlink()
            link.symlink_to(v)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--spec", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--engine", required=True, help="Lucid 模板目录（技能目录下的 template）")
    ap.add_argument("--venv", default=str(HERE / ".venv"))
    a = ap.parse_args()
    out = build(a.spec, a.out, a.engine, a.venv)
    print("工程已生成：", out)


if __name__ == "__main__":
    main()
