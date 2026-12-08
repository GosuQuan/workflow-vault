/* =========================================================
   shots_00_common.js —— 共用物件与工具
   物件：合同卡片 / 面粉袋 / 押金袋 / 小人 / 跷跷板 / 撬杆
   颜色含义全片不变：红 = 涨·多头·永续价格；青 = 跌·空头；金 = 钱；墨 = 现货·中性
   ========================================================= */
'use strict';
(function () {
  const dot = (ctx, x, y, r, col, a = 1) => { if (a <= 0 || r <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore(); };
  const seg = (ctx, x0, y0, x1, y1, col, lw, a = 1) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore(); };
  const to = f => (x, y) => [f.x + x * f.s, f.y + y * f.s];

  // ---------------------------------------------------------------- 面粉袋（240 × 300 的自然尺寸，s 缩放，中心在 x,y）
  function flourBag(ctx, x, y, s, a = 1, fs = 40, label = '面粉') {  // fs：圆标里的字号，小袋子里放大才读得清
    if (a <= 0) return;
    const n = String(label).length;
    if (n > 2) fs = Math.min(fs, 108 / n);              // 字多了就缩，免得挤出圆圈
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= a;
    ctx.fillStyle = COL.card; ctx.strokeStyle = COL.ink; ctx.lineWidth = 5; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-62, -136); ctx.lineTo(62, -136); ctx.lineTo(80, -88); ctx.lineTo(-80, -88); ctx.closePath(); ctx.fill(); ctx.stroke();
    rrect(ctx, -102, -98, 204, 240, 30); ctx.fill(); ctx.stroke();
    ctx.fillStyle = mixHex(COL.money, COL.bg, 0.62); ctx.beginPath(); ctx.arc(0, 26, fs * 1.55, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COL.ink; ctx.lineWidth = 4; ctx.stroke();
    txt(ctx, label, 0, 26 + fs * 0.35, { font: F.d(fs, 700), align: 'center' });
    ctx.restore();
  }
  PROP.bag = function (ctx, t, o) { flourBag(ctx, 120, 150, 1, o.alpha ?? 1, 40, o.label || '面粉'); };
  PROP.bag.size = [240, 300];

  // ---------------------------------------------------------------- 押金袋（240 × 300）：level 0..1 是里面还剩多少钱
  function depositBag(ctx, x, y, s, level, col, a = 1, label = '押金') {
    if (a <= 0) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= a;
    const body = () => { ctx.beginPath(); ctx.moveTo(-36, -72); ctx.lineTo(36, -72); ctx.bezierCurveTo(116, -30, 116, 138, 0, 138); ctx.bezierCurveTo(-116, 138, -116, -30, -36, -72); ctx.closePath(); };
    ctx.fillStyle = COL.card; body(); ctx.fill();
    ctx.save(); body(); ctx.clip(); ctx.fillStyle = hexA(col, 0.55); ctx.fillRect(-130, 138 - 210 * clamp(level), 260, 210 * clamp(level) + 4); ctx.restore();
    ctx.strokeStyle = COL.ink; ctx.lineWidth = 5; ctx.lineJoin = 'round'; body(); ctx.stroke();
    ctx.fillStyle = COL.card; ctx.beginPath(); ctx.moveTo(-48, -120); ctx.lineTo(48, -120); ctx.lineTo(38, -68); ctx.lineTo(-38, -68); ctx.closePath(); ctx.fill(); ctx.stroke();
    seg(ctx, -42, -70, 42, -70, COL.ink, 7);
    txt(ctx, label, 0, 50, { font: F.d(44, 700), align: 'center' });
    ctx.restore();
  }
  PROP.deposit = function (ctx, t, o) { depositBag(ctx, 120, 150, 1, o.level ?? 1, o.color || COL.money, o.alpha ?? 1); };
  PROP.deposit.size = [240, 300];
  // 本金袋：押金袋换个标签（本金、借来的）
  PROP.pile = function (ctx, t, o) { depositBag(ctx, 120, 150, 1, o.level ?? 1, o.color || COL.money, o.alpha ?? 1, o.label || '本金'); };
  PROP.pile.size = [240, 300];

  // ---------------------------------------------------------------- 小人（90 × 170，原点在左上角，脚底在 y=170）
  function person(ctx, x, y, col, a = 1) {
    if (a <= 0) return;
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha *= a;
    ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(14, 58, 62, 112, [30, 30, 8, 8]); ctx.fill();
    ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.arc(45, 30, 27, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  PROP.person = function (ctx, t, o) { person(ctx, 0, 0, o.color || COL.up, o.alpha ?? 1); };
  PROP.person.size = [90, 170];

  // ---------------------------------------------------------------- 包子铺（420 × 360，中心在 x,y，s 缩放；o.sign 招牌亮起 0..1）
  function shop(ctx, x, y, s, a = 1, sign = 1, label = '包子铺') {
    if (a <= 0) return;
    const n = String(label).length;
    const fs = n > 3 ? Math.min(42, 236 / n) : 42;       // 招牌字多了就缩，别顶出招��
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= a;
    ctx.lineJoin = 'round'; ctx.strokeStyle = COL.ink; ctx.lineWidth = 5;
    ctx.fillStyle = COL.card; rrect(ctx, -190, -90, 380, 250, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = mixHex(COL.acc, COL.bg, 0.3);
    ctx.beginPath(); ctx.moveTo(-210, -172); ctx.lineTo(210, -172); ctx.lineTo(232, -84); ctx.lineTo(-232, -84); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (let i = 1; i < 6; i++) { const x0 = -210 + i * 70; seg(ctx, x0, -172, x0 + 11, -84, COL.card, 5, 0.85); }
    ctx.fillStyle = mixHex(COL.money, COL.bg, lerp(0.75, 0.35, clamp(sign))); rrect(ctx, -126, -162, 252, 66, 8); ctx.fill(); ctx.stroke();
    txt(ctx, label, 0, -116, { font: F.d(fs, 700), align: 'center' });
    ctx.fillStyle = mixHex(COL.ink, COL.bg, 0.82); rrect(ctx, -58, 18, 116, 142, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = mixHex(COL.down, COL.bg, 0.72);
    rrect(ctx, -166, 18, 82, 82, 6); ctx.fill(); ctx.stroke();
    rrect(ctx, 84, 18, 82, 82, 6); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // 店铺登记成物件：概念片要能把它当图标摆。
  // 原点用左上角（和其它道具一致）：原来以中心为原点，fit() 缩放后整张图会向左上溢出，压住卡片。
  PROP.shop = function (ctx, t, o) { shop(ctx, 232, 172, 1, o.alpha ?? 1, o.sign ?? 1, o.label || '包子铺'); };
  PROP.shop.size = [464, 344];

  // ---------------------------------------------------------------- 硬币
  function coin(ctx, x, y, r, col, a = 1) {
    if (a <= 0 || r <= 0) return;
    ctx.save(); ctx.globalAlpha *= a;
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COL.ink; ctx.lineWidth = Math.max(2, r * 0.15); ctx.stroke();
    txt(ctx, '¥', x, y + r * 0.38, { font: F.d(r * 1.15, 700), align: 'center', color: COL.card });
    ctx.restore();
  }

  // ---------------------------------------------------------------- 合同卡片（620 × 800）
  const CW = 620, CH = 800, ROW_Y0 = 200, ROW_H = 78;
  const ROWS = [['买方', '老王的包子铺'], ['卖方', '面粉厂'], ['数量', '100 袋'], ['单价', '100 元 / 袋']];
  // 概念片可以换掉合同上的字：o.title 标题、o.data 四行内容、o.dateText 到期日、o.stampText 印章。
  const CONTRACT_DEFAULT = { title: '面粉买卖合同', data: ROWS, dateText: '3 个月后' };
  const DATE_Y = ROW_Y0 + 4 * ROW_H;                    // 到期日那一行的基线
  PROP.contract = function (ctx, t, o) {
    const rows = o.rows ?? 5, dateA = o.date ?? 1, hl = o.hl ?? 0, strike = o.strike ?? 0, stamp = o.stamp ?? 0;
    const rowA = o.rowA || [1, 1, 1, 1, 1];           // 每一行（标签 + 内容）的透明度
    const sText = o.stampText || '期货', sCol = o.stampCol || COL.acc;
    ctx.save(); ctx.globalAlpha *= (o.alpha ?? 1);
    ctx.fillStyle = COL.card; rrect(ctx, 8, 8, CW - 16, CH - 16, 22); ctx.fill();
    ctx.strokeStyle = COL.ink; ctx.lineWidth = 5; ctx.stroke();
    txt(ctx, o.title || CONTRACT_DEFAULT.title, CW / 2, 96, { font: F.d(48, 700), align: 'center' });
    seg(ctx, 52, 128, CW - 52, 128, COL.rule, 3);
    for (let i = 0; i < 4; i++) {
      const k = clamp(rows - i) * (rowA[i] ?? 1); if (k <= 0) continue;
      const row = (o.data || CONTRACT_DEFAULT.data)[i] || ROWS[i];
      txt(ctx, row[0], 62, ROW_Y0 + i * ROW_H, { font: F.b(30, 500), color: COL.ink2, alpha: k });
      txt(ctx, row[1], 232, ROW_Y0 + i * ROW_H, { font: F.b(38, 600), alpha: k });
    }
    const dk = clamp(rows - 4) * (rowA[4] ?? 1);
    if (hl > 0) { ctx.save(); ctx.globalAlpha *= hl * 0.18; ctx.fillStyle = COL.acc; rrect(ctx, 44, DATE_Y - 52, CW - 88, 74, 12); ctx.fill(); ctx.restore(); }
    txt(ctx, '到期日', 62, DATE_Y, { font: F.b(30, 500), color: COL.ink2, alpha: dk });
    if (dateA > 0) txt(ctx, o.dateText || CONTRACT_DEFAULT.dateText, 232, DATE_Y, { font: F.b(38, 600), alpha: dateA * dk });
    if (strike > 0) {
      ctx.save(); ctx.globalAlpha *= clamp(strike * 4) * (rowA[4] ?? 1); ctx.strokeStyle = COL.acc; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(224, DATE_Y - 14); ctx.lineTo(224 + 216 * E.out3(strike), DATE_Y - 14); ctx.stroke(); ctx.restore();
    }
    seg(ctx, 62, 690, 280, 690, COL.rule, 3); seg(ctx, 340, 690, 558, 690, COL.rule, 3);
    txt(ctx, '买方签字', 62, 736, { font: F.b(26, 500), color: COL.ink2 });
    txt(ctx, '卖方签字', 340, 736, { font: F.b(26, 500), color: COL.ink2 });
    if (stamp > 0) {
      const k = E.outBack(clamp(stamp)), sc = lerp(1.8, 1, k);
      ctx.save(); ctx.translate(452, 612); ctx.rotate(-0.2); ctx.scale(sc, sc); ctx.globalAlpha *= clamp(stamp * 3);
      ctx.strokeStyle = sCol; ctx.lineWidth = 7; rrect(ctx, -90, -50, 180, 100, 14); ctx.stroke();
      txt(ctx, sText, 0, 19, { font: F.d(52, 700), color: sCol, align: 'center' });
      ctx.restore();
    }
    ctx.restore();
  };
  PROP.contract.size = [CW, CH];

  // ---------------------------------------------------------------- 跷跷板（1400 × 400）：左端多头、右端空头；tilt < 0 表示多头端下沉
  const SX = 700, SY = 240, SG = 366, SH = 600, ST = 28;
  PROP.seesaw = function (ctx, t, o) {
    const tilt = o.tilt || 0, L = o.L || [1, 1, 1, 1], R = o.R || [1, 1];
    ctx.save(); ctx.globalAlpha *= (o.alpha ?? 1);
    seg(ctx, 50, SG, 1350, SG, COL.rule, 6);
    ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.moveTo(SX - 84, SG); ctx.lineTo(SX + 84, SG); ctx.lineTo(SX, SY + 4); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(SX, SY); ctx.rotate(tilt);
    ctx.fillStyle = COL.ink; rrect(ctx, -SH, 0, SH * 2, ST, 10); ctx.fill();
    const group = (arr, cx, col, dy) => {
      for (let i = 0; i < arr.length; i++) { const k = arr[i]; if (k <= 0) continue; person(ctx, cx + (i - (arr.length - 1) / 2) * 127 - 45, -170 + (dy ? dy[i] || 0 : 0), col, k); }
    };
    group(L, -340, COL.up, o.Ldy); group(R, 340, COL.down, o.Rdy);
    ctx.restore();
    // 资金费：金币从多头端沿弧线流向空头端
    if (o.pay > 0) {
      const n = o.payN ?? 5;
      for (let i = 0; i < n; i++) {
        const u = clamp(o.pay * 1.7 - i * 0.14); if (u <= 0 || u >= 1) continue;
        coin(ctx, lerp(SX - 340, SX + 340, u), SY - 196 - Math.sin(Math.PI * u) * 34, 26, COL.money, clamp(Math.min(u, 1 - u) * 9));
      }
    }
    ctx.restore();
  };
  PROP.seesaw.size = [1400, 400];
  // 跷跷板两端的版面坐标（放进分区后用），给标签和标注用
  const seesawEnds = f => ({ left: to(f)(SX - 340, SG), right: to(f)(SX + 340, SG), pivot: to(f)(SX, SY), top: to(f)(SX, SY - 190) });

  // ---------------------------------------------------------------- 撬杆（1500 × 620）：左端押金袋，右端面粉堆
  const LX = 620, LY = 420, LG = 600, LB = 380;                        // LB：标签离杆的高度
  PROP.lever = function (ctx, t, o) {
    const tilt = o.tilt || 0, depA = o.depA ?? 1, fl = o.flour ?? 1, lv = o.level ?? 1;
    ctx.save(); ctx.globalAlpha *= (o.alpha ?? 1);
    seg(ctx, 40, LG, 1460, LG, COL.rule, 6);
    ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.moveTo(LX - 90, LG); ctx.lineTo(LX + 90, LG); ctx.lineTo(LX, LY + 6); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(LX, LY); ctx.rotate(tilt);
    ctx.fillStyle = COL.ink; rrect(ctx, -500, 0, 1260, 30, 10); ctx.fill();
    if (depA > 0) depositBag(ctx, -390, -150, 1, lv, COL.money, depA);
    if (fl > 0) {
      const n = 5, pitch = 148, sc = 0.56, bh = 168, x0 = 440 - (n - 1) * pitch / 2;
      for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) {
        const k = clamp(fl * 10 - (j * n + i)); if (k <= 0) continue;
        flourBag(ctx, x0 + i * pitch, -bh / 2 - j * bh, sc, k, 56);
      }
    }
    ctx.restore();
    if (o.depLabel) txt(ctx, o.depLabel, LX - 390, LY - LB, { font: F.d(48, 700), align: 'center', color: COL.money, alpha: o.depLabelA ?? 1 });
    if (o.flourLabel) txt(ctx, o.flourLabel, LX + 440, LY - LB, { font: F.d(48, 700), align: 'center', color: COL.ink, alpha: o.flourLabelA ?? 1 });
    if (o.tag) {                                             // 强制平仓标记：压在杆的上方
      const a = o.tagA ?? 1;
      ctx.save(); ctx.globalAlpha *= a; ctx.translate(LX + 440, LY - 200); ctx.rotate(-0.06);
      ctx.strokeStyle = COL.acc; ctx.lineWidth = 7; rrect(ctx, -150, -50, 300, 100, 14); ctx.stroke();
      txt(ctx, o.tag, 0, 19, { font: F.d(52, 700), color: COL.acc, align: 'center' });
      ctx.restore();
    }
    ctx.restore();
  };
  PROP.lever.size = [1500, 740];
  const leverEnds = f => ({ dep: to(f)(LX - 390, LY - 300), flour: to(f)(LX + 440, LY - 300), mid: to(f)(LX, LY), ground: to(f)(LX, LG) });

  // ---------------------------------------------------------------- 价格图：现货线（墨）+ 永续线（红）
  // o.u 现货线画出进度；o.pu 永续线画出进度；o.gap 永续线末端偏离现货的元数
  function priceChart(ctx, box, o = {}) {
    const N = 48, gap = o.gap ?? 0, u = o.u ?? 1, pu = o.pu ?? 0;
    const spot = new Array(N + 1).fill(100);
    const perp = spot.map((v, i) => v + gap * E.inOut2(clamp((i / N - 0.28) / 0.6)));
    const C = chartScale({ data: spot, box, min: o.min ?? 98, max: o.max ?? 107 });
    seg(ctx, box.x0, box.y1, box.x1, box.y1, COL.rule, 3 * U);
    if (u > 0) drawPath(ctx, spot.map((v, i) => [C.x(i), C.y(v)]), u, { color: COL.ink, lw: 8 * U });
    if (pu > 0) drawPath(ctx, perp.map((v, i) => [C.x(i), C.y(v)]), pu, { color: COL.up, lw: 6 * U });
    return { C, N, gap, tipSpot: [C.x(N), C.y(100)], tipPerp: [C.x(N), C.y(100 + gap)] };
  }
  // 两条线右端的标签
  function chartLabels(ctx, ch, o = {}) {
    const B = ch.C.box, x = B.x1 + 18 * U, w = 224 * U, h = 68 * U;
    let ys = ch.C.y(100), yp = ch.C.y(100 + ch.gap);
    const sep = 80 * U;                                   // 两条线靠近时标签也要错开，否则会叠在一起
    if (ys - yp < sep) { const m = (ys + yp) / 2; ys = m + sep / 2; yp = m - sep / 2; }
    if (o.spot) textBlock(ctx, o.spot, { x, y: ys - h / 2, w, h }, { role: 'label', valign: 'middle', color: COL.ink, alpha: o.spotA ?? 1 });
    if (o.perp) textBlock(ctx, o.perp, { x, y: yp - h / 2, w, h }, { role: 'label', valign: 'middle', color: COL.up, alpha: o.perpA ?? 1 });
  }
  // 两条线之间的溢价括号
  function premiumMark(ctx, ch, label, p, col = COL.up) {
    if (p <= 0) return;
    const x = ch.C.box.x1 - 6 * U, y0 = ch.C.y(100), y1 = ch.C.y(100 + ch.gap);
    ctx.save(); ctx.globalAlpha *= clamp(p * 3); ctx.strokeStyle = col; ctx.lineWidth = 4 * U; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 16 * U, y0); ctx.lineTo(x, y0); ctx.lineTo(x, lerp(y0, y1, E.out3(p))); ctx.lineTo(x - 16 * U, lerp(y0, y1, E.out3(p))); ctx.stroke(); ctx.restore();
    if (label) textBlock(ctx, label, { x: x - 240 * U, y: (y0 + y1) / 2 - 34 * U, w: 216 * U, h: 68 * U }, { role: 'label', align: 'right', valign: 'middle', color: col, alpha: clamp(p * 2 - 0.6) });
  }

  // ---------------------------------------------------------------- K 线图（蜡烛图）
  // o.data = [{o 开盘, h 最高, l 最低, c 收盘}]，o.vol = [成交量]，o.ma = {n 均线周期, color}，
  // o.mas = [{n, color}, ...] 多条均线；o.rsi = {n, color} RSI 副图（0-100，上下限带参考线）；
  // o.pe = {eps: [...], color} 市盈率副图（股价/每股收益）；o.levels = [{v, color, label}] 支撑压力位横线；
  // o.count = 只画前几根（让蜡烛一根根长出来），o.min / o.max = 纵轴范围
  const KCW = 1000, KCH = 660;
  PROP.kchart = function (ctx, t, o) {
    const all = o.data || [];
    const n = Math.max(0, Math.min(all.length, o.count || all.length));
    if (!n) return;
    const data = all.slice(0, n);
    const up = o.up || COL.up, down = o.down || COL.down;
    const vol = o.vol ? o.vol.slice(0, n) : null;
    // 纵向分层：价格区在上，副图（成交量/RSI/市盈率）在下，互不重叠
    const hasInd = !!(o.rsi && o.rsi.n > 1) || !!(o.pe && o.pe.eps && o.pe.eps.length);
    const volH = vol ? (hasInd ? KCH * 0.14 : KCH * 0.2) : 0;
    const indH = hasInd ? KCH * 0.24 : 0;
    const priceH = KCH - volH - indH;
    let lo = o.min, hi = o.max;
    if (lo === undefined || hi === undefined) {
      lo = Infinity; hi = -Infinity;
      for (const d of data) { if (d.l < lo) lo = d.l; if (d.h > hi) hi = d.h; }
      const pad = (hi - lo) * 0.08 || 1; lo -= pad; hi += pad;
    }
    const X = i => 46 + (i + 0.5) * (KCW - 92) / n;
    const Y = v => priceH - 14 - (v - lo) / (hi - lo) * (priceH - 34);
    const bw = Math.max(5, (KCW - 92) / n * 0.56);
    for (let g = 0; g <= 4; g++) { const y = 12 + (priceH - 34) * g / 4; seg(ctx, 46, y, KCW - 46, y, COL.rule, 2); }
    data.forEach((d, i) => {
      const x = X(i), rise = d.c >= d.o, col = rise ? up : down;
      seg(ctx, x, Y(d.h), x, Y(d.l), col, 3);
      const y1 = Y(Math.max(d.o, d.c)), y2 = Y(Math.min(d.o, d.c));
      ctx.save();
      ctx.fillStyle = rise ? mixHex(col, COL.bg, 0.62) : col;
      ctx.strokeStyle = col; ctx.lineWidth = 2.5;
      ctx.fillRect(x - bw / 2, y1, bw, Math.max(3, y2 - y1));
      ctx.strokeRect(x - bw / 2, y1, bw, Math.max(3, y2 - y1));
      ctx.restore();
    });
    // 多条均线：o.mas 优先，没有就用 o.ma
    const mas = (o.mas && o.mas.length) ? o.mas : (o.ma && o.ma.n > 1 ? [o.ma] : []);
    for (const m of mas) {
      const k = m.n, col = m.color || COL.money, pts = [];
      if (!(k > 1)) continue;
      for (let i = k - 1; i < n; i++) {
        let s = 0; for (let j = i - k + 1; j <= i; j++) s += data[j].c;
        pts.push([X(i), Y(s / k)]);
      }
      for (let i = 0; i < pts.length - 1; i++) seg(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], col, 4);
      for (const p of pts) dot(ctx, p[0], p[1], 5, col);
    }
    // 支撑压力位：画横线，标出价格
    for (const L of (o.levels || [])) {
      if (L.v < lo || L.v > hi) continue;
      const y = Y(L.v);
      ctx.save(); ctx.globalAlpha *= 0.9; ctx.setLineDash([14, 10]);
      seg(ctx, 46, y, KCW - 46, y, L.color || COL.money, 3);
      ctx.restore();
      // 价位文字放在镜头右侧的标注栏里（points），不在图里画字
    }
    // 成交量柱：最底下一条
    if (vol) {
      let vmax = 0; for (const v of vol) if (v > vmax) vmax = v; vmax = vmax || 1;
      const base = KCH - 8;
      for (let i = 0; i < n; i++) {
        const h = vol[i] / vmax * (volH - 26);
        const x = X(i);
        ctx.save(); ctx.globalAlpha *= 0.4;
        ctx.fillStyle = data[i].c >= data[i].o ? up : down;
        ctx.fillRect(x - bw / 2, base - h, bw, h); ctx.restore();
      }
      seg(ctx, 46, base, KCW - 46, base, COL.rule, 2);
    }
    // RSI 副图：画在价格区和成交量之间的那一条，0-100，70/30 两条参考线
    if (o.rsi && o.rsi.n > 1) {
      const k = o.rsi.n, col = o.rsi.color || COL.acc;
      const top = priceH + 6, bot = priceH + indH - 6;
      const RY = v => bot - (v / 100) * (bot - top);
      for (const g of [30, 70]) {
        ctx.save(); ctx.globalAlpha *= 0.8; ctx.setLineDash([10, 8]);
        seg(ctx, 46, RY(g), KCW - 46, RY(g), COL.dim, 2);
        ctx.restore();
      }
      const pts = [];
      for (let i = k; i < n; i++) {
        let g = 0, l = 0;
        for (let j = i - k + 1; j <= i; j++) { const dd = data[j].c - data[j - 1].c; if (dd >= 0) g += dd; else l -= dd; }
        const ag = g / k, al = l / k;
        pts.push([X(i), RY(al === 0 ? 100 : 100 - 100 / (1 + ag / al))]);
      }
      for (let i = 0; i < pts.length - 1; i++) seg(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], col, 4);
      for (const p of pts) dot(ctx, p[0], p[1], 5, col);
    }
    // 市盈率副图：市盈率 = 股价 / 每股收益，画在价格区下方
    if (o.pe && o.pe.eps && o.pe.eps.length) {
      const eps = o.pe.eps, col = o.pe.color || COL.money;
      const top = priceH + 6, bot = priceH + indH - 6;
      const pv = [];
      let pmin = Infinity, pmax = -Infinity;
      for (let i = 0; i < n; i++) {
        const e = eps[i];
        if (!e) continue;
        const v = data[i].c / e;
        pv.push([X(i), v]);
        if (v < pmin) pmin = v; if (v > pmax) pmax = v;
      }
      const pad = (pmax - pmin) * 0.12 || 1; pmin -= pad; pmax += pad;
      const PY = v => bot - (v - pmin) / (pmax - pmin) * (bot - top);
      for (let i = 0; i < pv.length - 1; i++) seg(ctx, pv[i][0], PY(pv[i][1]), pv[i + 1][0], PY(pv[i + 1][1]), col, 4);
      for (const p of pv) dot(ctx, p[0], PY(p[1]), 5, col);
    }
  };
  PROP.kchart.size = [KCW, KCH];

  // 镜头原地放大 p 这一点：放大后 p 仍在画面原来的位置（cam 默认把 (cx,cy) 放到画面正中）
  const stay = (p, z) => [p[0] - (p[0] - W / 2) / z, p[1] - (p[1] - H / 2) / z, z];

  window.CM = { dot, seg, to, stay, flourBag, depositBag, person, shop, coin, priceChart, chartLabels, premiumMark, seesawEnds, leverEnds, kchart: PROP.kchart,
                CONTRACT: { W: CW, H: CH, DATE_Y, ROW_Y0, ROW_H }, SEESAW: { SX, SY, SG }, LEVER: { LX, LY, LG } };
})();
