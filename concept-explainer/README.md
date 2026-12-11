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
| chart | K 线图（蜡烛图）+ 右侧标注 | head / data[{o 开盘, h 最高, l 最低, c 收盘}] / vol[] 成交量 / ma{n 均线周期} / mas[{n, color}] 多条均线 / rsi{n, color} RSI 副图 / pe{eps[], color} 市盈率副图 / levels[{v, color}] 支撑压力位横线 / points[{t 标注, color}] / caption |
| risk | 风险提示条 | head / tag / text / sub |

每个镜头都要写 say（这一镜的配音稿）。画面上出现几条 items，配音里就要有几句能对上的话。

icon 可选：bag / shop / person / coin / contract / iou / ratesign / seesaw / lever。

**讲价格走势的概念必须画蜡烛图。** K 线、均线、MACD、RSI、支撑压力位、成交量、趋势判断这一类，光用文字讲很干，屏幕上要有图：用 chart 类型，在 data 里给 15～25 根蜡烛的开高低收，vol 给成交量，ma 给均线周期，右侧 points 标注图上的关键位置（开盘、收盘、最高、最低、均线）。相邻蜡烛的价格区间要接得上，不能跳。

chart 还能叠更多东西：`mas` 画多条均线（均线概念用 `{n:5}` 金线 + `{n:10}` 蓝线讲金叉）；`rsi` 在价格区下面加一条 0–100 的 RSI 副图（自带 70/30 参考线）；`pe` 加一条市盈率副图（`eps` 传每股利润序列）；`levels` 在图上画支撑压力位虚线。副图和成交量条各占一条带，不会互相压。

**图上的数字要和讲稿对得上。** 写 spec 时用 `scripts/candles.py`（`make_candles` 生成蜡烛、`simple_rsi` 算 RSI）和 `scripts/gen-round.py`（算均线、量比、市盈率并检查标注和短句对不对得上）把数算出来，别手写。`check_spec` 会查：蜡烛 15～25 根、四价关系、成交量条数和蜡烛一样多、相邻蜡烛接得上、points 不超过 4 条。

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
- 同一台机器上**同时只跑一期**：`batch.sh` / `run-episode.sh` 用 `<workspace>/.render.lock` 抢锁，
  抢不到就退出。两个实例同时跑会互相删目录、互相杀渲染，成片会写坏（见 WORKFLOW.md 第七节）。
- 成片写完先验文件再下结论：mp4 只能有一份 moov，音频字节数要接近 48000×2×2×时长。
- 引擎约定和踩坑清单见 [WORKFLOW.md](WORKFLOW.md)。
- 概念合集与队列见 [concepts/合集.md](concepts/合集.md) 和 [concepts/queue.json](concepts/queue.json)。

## 脚本

| 脚本 | 用途 |
|---|---|
| `scripts/new-concept.py` | 按 spec 生成一期工程 |
| `scripts/batch.sh` | 批量出片（配音→时间轴→草稿→正式档→字幕），带并发锁 |
| `scripts/run-episode.sh` | 单期出片，带并发锁 |
| `scripts/build-concept.sh` | 一键出单期（配音到字幕） |
| `scripts/fill-check.py` | 按时间轴填 `out/交付核对.md` 的硬约束结果 |
| `scripts/note.py` | 生成推飞书那条文字说明（只写体检和探测里真有的事实） |
| `scripts/publish.sh` | 填交付核对→抽封面→推飞书私聊（视频+标题+说明） |
| `scripts/push-feishu.sh` | 只推飞书 |
| `scripts/push-space.py` | 生成资料空间上传清单 |
| `scripts/candles.py` | `make_candles` 生成蜡烛（支持 `opens` 指定开盘价、`high_low` 指定影线）、`simple_rsi`、`check_spec` 校验 spec |
| `scripts/align.py` | 镜头标注/数字行与配音短句序号的对齐检查（含 compare 双栏取句顺序） |
| `scripts/icon_text.py` | 每个概念在画面道具上写什么字（招牌、袋子、合同抬头），避免每期都是「包子铺」「面粉」 |
| `scripts/gen-round.py` / `scripts/gen-round2.py` | 一轮概念数据的统一检查与写盘 |
| `scripts/round2.py` | 第 14–18 期（换手率/做空/IPO/分红/涨跌停）的数据与讲稿 |
| `scripts/round3.py` / `scripts/gen-round3.py` | 第 19–23 期（解禁/北向/定投/ETF/财报）的数据与讲稿 |
| `scripts/round4.py` / `scripts/gen-round4.py` | 第 24–28 期（ST 股/注册制/大宗交易/股指期货/牛熊）的数据与讲稿 |
| `scripts/round5.py` / `scripts/gen-round5.py` | 第 29–33 期（市值/流通股本/配股/除息/蓝筹）的数据与讲稿 |
| `scripts/round6.py` / `scripts/gen-round6.py` | 第 34–38 期（成长股/价值股/周期股/指数基金/基金经理）的数据与讲稿 |
| `scripts/round7.py` / `scripts/gen-round7.py` | 第 39–43 期（基金费用/基金净值/止损/止盈/仓位）的数据与讲稿 |
| `scripts/round8.py` / `scripts/gen-round8.py` | 第 44–48 期（风险收益比/分散化/相关性/贝塔阿尔法/年化收益）的数据与讲稿 |
| `scripts/round9.py` / `scripts/gen-round9.py` | 第 49–53 期（波动率/最大回撤/夏普比率/市场中性/融资融券）的数据与讲稿 |
| `scripts/round10.py` / `scripts/gen-round10.py` | 第 54–58 期（PEG/股息率/可转债/龙虎榜/跳空缺口）的数据与讲稿 |
| `scripts/lucid-template.py` | 自动定位 Lucid 引擎的 template 目录（插件升级后路径会变，别写死） |
| `scripts/tts-batch.sh` | 一轮所有概念批量配音+时间轴，概念 id 走参数 |
| `scripts/render-round.sh` | 一轮所有概念串行渲染（内部用 run-episode.sh 抢锁） |

## 已归档

| 期 | 主题 | 时长 |
|---|---|---|
| 01 | 永续合约：没有到期日，价格凭什么不跑偏 | 2 分 14 秒 |
| 02 | 债券与二倍杠杆 ETF：写死的利息，翻倍的收益 | 3 分 28 秒 |
| 03 | MACD：两条均线在赛跑 | 42 秒 |
| 04 | 技术面：只看病，不看人 | 37.5 秒 |
| 05 | 政策面：上面想让这行往哪走 | 36 秒 |
| 06 | 消息面：计划外的新变量 | 33 秒 |
| 07 | 基本面：这家公司到底怎么样 | 36 秒 |
| 08 | K 线：把一天的价格压成一根蜡烛 | 45 秒 |
| 09 | 成交量：今天换了多少手 | 48 秒 |
| 10 | 均线：给价格算个平均 | 51 秒 |
| 11 | RSI：多空两边谁更有劲 | 55.5 秒 |
| 12 | 支撑压力位：价格翻不过去的地方 | 57 秒 |
| 13 | 市盈率：股价是利润的几倍 | 54 秒 |
| 14 | 换手率：一锅包子一天换了三遍人 | 60 秒 |
| 15 | 融券做空：先借来卖，跌了再买回 | 55.5 秒 |
| 16 | IPO：把公司切小块卖给公众 | 55.5 秒 |
| 17 | 分红除权：分掉一斤，每份就变小 | 58.5 秒 |
| 18 | 涨跌停：一天最多能涨多少 | 54 秒 |
| 19 | 限售股解禁：锁住的股份到期了 | 52.5 秒 |
| 20 | 北向资金：两条通道进来的钱 | 52.5 秒 |
| 21 | 定投：定期买一点，摊平成本 | 58.5 秒 |
| 22 | ETF：一次买一篮子股票 | 55.5 秒 |
| 23 | 财务报表：三本账要一起看 | 52.5 秒 |
| 24 | ST 股：被贴上黄牌 | 54 秒 |
| 25 | 注册制：上市从审批改成披露 | 54 秒 |
| 26 | 大宗交易：一次成交一大笔 | 51 秒 |
| 27 | 股指期货：给持仓买一份保险 | 51 秒 |
| 28 | 牛市熊市：趋势的两种样子 | 60 秒 |
| 29 | 市值：整家公司值多少钱 | 49.5 秒 |
| 30 | 流通股本：真正能买卖的那部分 | 52.5 秒 |
| 31 | 配股：老股东有优先权 | 54 秒 |
| 32 | 除息：分红的第二天 | 58.5 秒 |
| 33 | 蓝筹股：压舱石一样的大公司 | 52.5 秒 |
| 34 | 成长股：把赚的钱全投回去 | 55.5 秒 |
| 35 | 价值股：便宜才是硬道理 | 54 秒 |
| 36 | 周期股：跟着行业一起起落 | 54 秒 |
| 37 | 指数基金：抄指数的作业 | 54 秒 |
| 38 | 基金经理：替你挑股的那个人 | 54 秒 |
| 39 | 基金费用：看不见的扣款 | 54 秒 |
| 40 | 基金净值：每份基金值多少 | 54 秒 |
| 41 | 止损：认错的价钱 | 54 秒 |
| 42 | 止盈：赚到的落袋为安 | 54 秒 |
| 43 | 仓位：这一次买多少 | 54 秒 |
| 44 | 风险收益比：赚一块要冒多少险 | 55.5 秒 |
| 45 | 分散化：别把鸡蛋放一个篮子 | 60 秒 |
| 46 | 相关性：两个东西是不是一起动 | 49.5 秒 |
| 47 | 贝塔与阿尔法：跟了多少，多赚了多少 | 52.5 秒 |
| 48 | 年化收益：把短期换算成一年 | 55.5 秒 |
| 49 | 波动率：价格晃得有多厉害 | 51 秒 |
| 50 | 最大回撤：最惨那一次亏多少 | 57 秒 |
| 51 | 夏普比率：赚得值不值这个颠 | 52.5 秒 |
| 52 | 市场中性：把大盘那一层剥掉 | 58.5 秒 |
| 53 | 融资融券：借钱把杠杆放大 | 52.5 秒 |
| 54 | PEG：贵的估值要靠增长撑 | 60 秒 |
| 55 | 股息率：一年分回来多少 | 51 秒 |
| 56 | 可转债：能当债也能当股 | 57 秒 |
| 57 | 龙虎榜：公开谁在买谁在卖 | 60 秒 |
| 58 | 跳空缺口：中间那段没成交 | 49.5 秒 |
