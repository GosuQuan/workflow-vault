# concept-explainer · 概念讲解片工作流

把一个概念做成**中文横版讲解片**：先用生活里的例子写清楚，再交给 MiniMax Video 的 Lucid 引擎逐帧渲染成片，最后体检、核对、推送。

## 流水线

| 阶段 | 做什么 | 产出 |
|---|---|---|
| 1 选题 | 定观众的问题清单，定主线一句话 | 观众问题清单 |
| 2 写讲解 | 用生活里的例子讲一遍，数字要能算通，结尾给风险提示 | 讲解稿 |
| 3 生成工程 | 用 scripts/new-concept.py 把概念数据变成一整期工程 | 工程目录 |
| 4 配音 | tools/tts.py full 合成中文配音，自动转写核对读音 | audio/narration.wav |
| 5 时间轴 | tools/timeline.py（不加 --estimate）按配音切镜头 | timeline.json |
| 6 静帧 | tools/stills.py 出总览帧，先看版面再渲染 | frames/_view/ |
| 7 草稿 | tools/render.py 出草稿档并体检，修到没有 ❌ | out/xxx_draft.mp4 |
| 8 正式档 | tools/render.py --final，自动跑 deliver.py | out/xxx.mp4、out/交付核对.md |
| 9 字幕 | tools/srt.py 出 SRT（默认不烧录到画面） | out/xxx.srt |
| 10 推送 | scripts/push-feishu.sh 推飞书、scripts/push-space.sh 传资料空间 | 飞书消息 / 空间文件 |

## 用法：做一个新概念

    # 1. 写一份概念数据（concepts/specs/xxx.json）
    # 2. 生成工程
    python3 scripts/new-concept.py --spec concepts/specs/xxx.json --out ../ep_xxx \
        --engine <Lucid 技能目录>/template --venv ./venv_shared
    # 3. 配音、时间轴、静帧
    cd ../ep_xxx
    ../concept-explainer/venv_shared/bin/python tools/tts.py full v1
    ../concept-explainer/venv_shared/bin/python tools/timeline.py
    ../concept-explainer/venv_shared/bin/python tools/stills.py check --all 0.2,0.6,0.92
    # 4. 草稿 + 体检
    ../concept-explainer/venv_shared/bin/python tools/render.py
    # 5. 正式档 + 交付核对 + 字幕
    ../concept-explainer/venv_shared/bin/python tools/render.py --final
    ../concept-explainer/venv_shared/bin/python tools/srt.py

一站式脚本：

    scripts/build-concept.sh concepts/specs/macd.json ../ep_macd

## 概念数据格式

每期一个 JSON，放在 concepts/specs/ 下。镜头类型有五种：

| type | 画什么 | 字段 |
|---|---|---|
| title | 大标题 + 一句话 | head / line / tag / icon |
| example | 生活里的例子卡 | head / lead / items[] / icon |
| compare | 两栏对比 | head / leftTitle / left[] / rightTitle / right[] / vs |
| numbers | 算一笔账 | head / rows[[左, 符号, 右]] / note |
| risk | 风险提示条 | head / tag / text / sub |

每个镜头都要写 say（这一镜的配音稿）。画面上出现几条 items，配音里就要有几句能对上的话。

icon 可选：bag / shop / person / coin / contract / iou / ratesign / seesaw / lever。

## 依赖

- Python 3.9+（venv_shared 里：numpy / scipy / Pillow / playwright / imageio-ffmpeg / psutil）
- Google Chrome（渲染用无头浏览器）
- mcode-tools 在 PATH 且已登录（配音与读音核对）
- 渲染必须**后台跑**，前台会超时

## 注意

- 只在**本期工程目录**里改代码，不要改 Lucid 技能目录；下一期重新生成。
- project.json 的 chapters 顺序必须和 vo.json 的镜头顺序一致（生成器保证）。
- timeline.mode 用 voice 时不要写 target_sec：时长由配音决定。
- 成片、字体、素材都不入库；只留源码和文档。
- 引擎约定和踩坑清单见 [WORKFLOW.md](WORKFLOW.md)。
- 概念合集与队列见 [concepts/合集.md](concepts/合集.md) 和 [concepts/queue.json](concepts/queue.json)。

## 已归档

| 期 | 主题 | 时长 |
|---|---|---|
| 01 | 永续合约：没有到期日，价格凭什么不跑偏 | 2 分 14 秒 |
| 02 | 债券与二倍杠杆 ETF：写死的利息，翻倍的收益 | 3 分 28 秒 |
