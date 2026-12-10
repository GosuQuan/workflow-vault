# 详细流程与引擎约定

## 一、选题与文字讲解

1. 先列**观众问题清单**：观众看完要能回答哪几个问题。
2. 写一段文字讲解，用生活里的例子，**数字必须自洽**：讲到的每个数都要能算通。
3. 比喻之后要**回到真实机制**，观众不能只记住比喻。
4. 结尾给风险提示。
5. 每一句拆成**短句**（一个标点一短句）。每期 100～120 句、700～1000 字比较合适。

## 二、工程骨架

    <episode>/
      project.json          画幅、章节、配色、音乐、配音
      script/vo.json        配音稿（每个镜头一段）
      storyboard.md         分镜方案：主线、问题清单、逐镜头表、硬约束清单
      web/concept.js        概念数据（window.CONCEPT）
      web/shots_00_common.js 共用物件
      web/shots_00b_props.js 借条、利率牌、路径图等新增物件
      web/shots_01_concept.js 通用镜头（数据驱动，五种类型）

## 三、镜头代码约定（踩过的坑）

引擎约定：

1. 镜头只依赖时间 t。**不用** Math.random() / Date.now() / 计时器；随机数用 rng(seed)。
2. 变换只用 screen(ctx) / cam(ctx, …)，**不要** setTransform(1,0,0,1,0,0)。
3. EV(t, name, o) 写在镜头文件**顶层**，不写在绘制函数里。
4. 衰减用 decay(t, t0, tau)，**不要**写 Math.exp(-(t - t0) / tau)（t 小于 t0 时会变成几十倍）。
5. 局部变量**不要命名为 E**——会 TDZ 遮蔽全局缓动对象，报错很难找。
6. **贴近画面底边的字必须用 style: fade**。rise 的初始位移约是字号乘 1.1，会把字顶出画面，
   版面门禁会直接报「文字出框」。画面最下面一行（FOOT）的文字一律 fade。
7. **同一个框内换句时，前一段必须给 out**，否则体检报「文字互相压住」。
   前一段的 out 要留够时间（至少 0.3 秒）让后一段进场，否则两段会叠在一起。
8. inset(box, m) 的参数顺序是 **[上, 右, 下, 左]**，写反会得到负高度。
9. sizeText 会把字号钉死在参照串上。参照串**比原字窄就会溢出**（报「文字块放不下」）。
   要么把参照串写得比原字长，要么直接不用。
10. **切点那一帧必须有画面**：第一个动作用 lead: 0.7，标题用 at: k[0] - 0.5，
    否则体检报「拍点空画面」。
11. 音效名必须在 audio/synth.py 的有效名里。常见有效名：paper / pen / stamp / tick / pop /
    bell / chime_up / heavy / pin / rise / slide_down / tick_drop / thunk / swish / whoosh / wood。
    没有 coin 和 creak，也没有 flip 和 coin_run。
12. 文字和线条要互相避开：路径图的最低点不能落在横轴名字标签上；同一栏的原值标签和新值标签要横向错开。

流程约定：

13. tools/timeline.py **不加** --estimate 才是真实时间轴（按配音切镜头）。
14. tools/timeline.py 缺 chapters 键会 KeyError。
15. 渲染**必须后台跑**（前台 900 秒会超时）。渲染前同步是自动的：project.json / vo.json /
    narration.wav 变了会重跑时间轴，页面代码变了会重跑音效导出。
16. 分段按镜头切并带指纹，只改了某个镜头文件时只重渲那一段。
17. Playwright 收尾偶尔会卡住（进程停在 kevent）。所有分段都落盘后直接重跑 render.py，
    它会复用分段继续走，不要等。
18. 体检报告在 frames/_view/checkup/报告.md，配 总览.jpg（编号对应）、对齐.jpg、空帧.jpg。

## 四、读音核对

tools/tts.py full 合成完会自动转写核对，报三类差异：英文词读错、数字读错、其他（多音字、同音字）。

判定方法：转写把「一百」写成「100」这类**数字归一化**不算读错；只有把「涨」听成「长」这种真读错才算。

读不准的处理顺序：先 tools/tts.py once 短句试读几种写法；仍读不准就用 tts_fix 换同音字
（画面文字不变），或者改成中文指代。

## 五、验收口径

体检通过只说明**没有观众看得见的硬伤**。片子好不好要看成片：讲没讲清楚、节奏、主角、
动作好不好看，这些检查量不出来。

交付说明里要如实写检查方式：看的是静帧、总览图、洋葱皮、波形、响度测量和转写，
**没有**整片播放、**没有**用耳朵听。

24. **讲价格走势的概念，画面上要有蜡烛图。** K 线、均线、MACD、RSI、支撑压力位、成交量、趋势判断这一类，用 chart 类型 + PROP.kchart（数据驱动：一根蜡烛 = 开高低收四价），不要只让文字讲。data 里的价格区间要接得上，vol 给成交量，ma 给均线周期，右侧 points 标注关键位置。`concepts/specs/candlestick.json` 是现成的范例。
    chart 还能叠：`mas` 多条均线、`rsi` RSI 副图（自带 70/30 参考线）、`pe` 市盈率副图（传 eps 序列）、`levels` 支撑压力位虚线。副图和成交量各占一条带，不互相压。
25. **图上的数要和讲稿对得上，别手写。** 用 `scripts/candles.py`（`make_candles` 生成蜡烛、`simple_rsi` 算 RSI）和 `scripts/gen-round.py`（算均线、量比、市盈率，并检查标注跟短句对不对得上）把数算出来。
    一轮一个模块：`scripts/round2.py` 放这一轮的概念数据，`scripts/gen-round2.py` 统一检查后写盘。
    `make_candles` 支持 `opens`（指定开盘价，做除权跳空、上市首日、涨停开盘）和 `high_low`（指定影线偏移，做一字涨停）。
    故意跳空的那几根，在 chart 镜头里用 `"gaps": [下标]` 声明，检查时会跳过接不上的判断。
    `check_spec` 会查：蜡烛 15～25 根、四价关系（最高 ≥ 开收盘、最低 ≤ 开收盘）、成交量条数和蜡烛一样多、相邻蜡烛接得上、points 不超过 4 条。
    标注和短句的对应关系：chart 的第 i 条标注在第 i+1 句出现，字幕在第 len(points)+1 句；numbers 的第 i 行在第 i 句、脚注在第 len(rows)+1 句；example 的第 i 条在第 i+1 句。
    compare 镜头的取句顺序：左标题第 1 句、左条目第 2 句起、右标题第 3 句、右条目第 4 句起。
    左栏从第 2 句起写 len(left) 条，右标题排在第 2+len(left) 句，右条目再往后——两栏都能写多条。
    原来右标题固定在第 3 句，左栏只能有 1 条，成长股/价值股这类对比讲不完整；现在两栏各占自己的句子区间。
    align.py 会逐句核对。
26. **inset 的参数顺序是 [上, 右, 下, 左]**。写反了不会报错，只会让文字悄悄跑到框外。
    example 镜头的 lead 文本框原来写成 inset(CARD, [36*U, 34*U, 36*U, CARD.h - 200*U])，
    把「底部留白」误当成了「左内缩」，标题被挤到卡片右缘、折行后又被右侧图标压住。
    正确写法：inset(CARD, [36*U, 34*U, CARD.h - 200*U, 36*U])。
27. **道具的原点要统一用左上角**。fit() 缩放后按左上角定位道具，PROP.shop 原来以中心为原点，
    缩放后整张图向左上溢出，压在卡片和标题上。改法：绘制时先平移到道具尺寸的一半。
28. **道具上的字不要写死**。shop 招牌、面粉袋、合同抬头原本分别写死「包子铺」「面粉」
    「老王的包子铺」，每期片子摆出来都是这几个字。现在道具接受 label/title 参数，
    由 `scripts/icon_text.py` 的 ICON_TEXT 表给每个概念分一个（餐馆、典当行、大米、交易所……）。
    新增概念时记得在这张表里登记，别让道具和讲稿对不上。
29. **同一画面里的字要同字号**。compare 两栏标题原来按各自字数选 role（≤5 字标题级、>5 字正文级），
    会出现左边 132px、右边 54px；现在统一按较长的那条定字号。
    同理 numbers 的左右两栏、compare 各栏的条目，sizeText 参照都用「本行/本栏最长的一条」，
    否则参照串比原字窄就会溢出格子。
30. **example 卡片的排版**：卡片高度按内容收缩（条目少时下半张卡是空的），
    在 body 区域垂直居中；items 紧跟 lead 往下排，不再贴着卡片底。字号参照用最宽的一条。

## 六、推送与归档

19. 音乐配置里的 minor_span 必须给**两个**镜头（只给一个，score_piano 会报 IndexError）。
20. 飞书单文件上限 30MB。超过就先压一份 720p 副本（CRF 30、96k 音轨）再发，成片本体保持全画质不动。
21. 飞书用**私聊**发给本人最省事：lark-cli im +messages-send --user-id <open_id> --as bot --video <mp4> --video-cover <jpg>。
    bot 不在某个群里会报 Bot/User can NOT be out of the chat；用 --as user 则需要 im:message.send_as_user 授权。
    视频消息必须带封面，先用 ffmpeg 抽一帧当封面。
22. 资料空间：space_upload 用 local_paths 一次传多个文件到同一个 to_folder，单文件上限看 space_quota 的 max_file_bytes。
23. GitHub 归档按 workflow-vault 的 docs/daily-distill.md 走：脱敏检查 → 精确 git add → 检查 diff --cached → 中文提交信息 → push main。
    成片、字体、二进制素材不入库，只提交源码和文档。
24. lark-cli 只收**当前工作目录下的相对路径**，绝对路径和 `..` 会被拒。
    推片要先 `cd` 到工程目录，再给 `out/xxx.mp4`、`out/xxx_cover.jpg`。

## 七、并发安全（2026-12-08 踩过）

同一台机器上同时跑两期概念片（两个定时任务撞在一起），会互相把成片写坏。两种伤法：

- `new-concept.py` 开头的 `shutil.rmtree(out)`：一个实例重建工程时，把另一个实例正在写的
  目录整个删掉，那一期的成片和分段全丢。
- `pkill -f "tools/render.py"`：按名字杀进程，会把**别人**的渲染也杀掉。
  被杀到一半的 ffmpeg 会写出**两个 moov box** 的坏 mp4——视频解不开、音频只剩开头几秒，
  但体检可能只报一条「重影」，看不出是文件坏了。

做法：

- `batch.sh` 和 `run-episode.sh` 都用 `<workspace>/.render.lock` 目录抢锁（mkdir 是原子的）。
  抢不到就退出，不要硬跑；确认没有渲染在跑之后 `rm -rf` 锁目录再跑。
- 收尾渲染只按**自己启动的那个 PID** 杀（`kill_render`），不用按进程名杀。
- 成片写完先验一遍再看体检结论：mp4 的 box 结构要只有一份 moov，`ffmpeg -v error -i x.mp4 -f null -`
  不报错，解出来的音频字节数要接近 48000×2×2×时长。体检报「重影」时先排除文件损坏。
