/* =========================================================
   shots_00b_props.js —— 第 2 期新增物件与工具
   借条 / 债券卡片 / 利率牌 / 三点路径 / 风险卡
   ========================================================= */
'use strict';
(function () {
  // ---------------------------------------------------------------- 借条 / 债券卡片（720 × 440）
  const IW = 720, IH = 440, IROW = 188;
  PROP.iou = function (ctx, t, o) {
    const rows = o.rows || [['借多少', '10 万元'], ['利息多少', '一年 6%'], ['什么时候还', '一年后']];
    const a = o.alpha ?? 1, hl = o.hl ?? -1, stamp = o.stamp ?? 0;
    ctx.save(); ctx.globalAlpha *= a;
    ctx.fillStyle = COL.card; rrect(ctx, 10, 10, IW - 20, IH - 20, 18); ctx.fill();
    ctx.strokeStyle = COL.ink; ctx.lineWidth = 5; ctx.stroke();
    txt(ctx, o.title || '借条', IW / 2, 84, { font: F.d(46, 700), align: 'center' });
    CM.seg(ctx, 48, 112, IW - 48, 112, COL.rule, 3);
    for (let i = 0; i < rows.length; i++) {
      const k = clamp((o.rowsN ?? rows.length) - i); if (k <= 0) continue;
      const y = IROW + i * 86;
      if (i === hl) { ctx.save(); ctx.globalAlpha *= 0.2; ctx.fillStyle = COL.acc; rrect(ctx, 42, y - 50, IW - 84, 74, 10); ctx.fill(); ctx.restore(); }
      txt(ctx, rows[i][0], 58, y, { font: F.b(30, 500), color: COL.ink2, alpha: k });
      txt(ctx, rows[i][1], 248, y, { font: F.b(38, 600), alpha: k });
    }
    if (stamp > 0) {
      const k = E.outBack(clamp(stamp)), sc = lerp(1.8, 1, k);
      ctx.save(); ctx.translate(524, 336); ctx.rotate(-0.18); ctx.scale(sc, sc); ctx.globalAlpha *= clamp(stamp * 3);
      ctx.strokeStyle = COL.acc; ctx.lineWidth = 7; rrect(ctx, -124, -54, 248, 108, 14); ctx.stroke();
      txt(ctx, o.stampText || '债券', 0, 20, { font: F.d(54, 700), color: COL.acc, align: 'center' });
      ctx.restore();
    }
    ctx.restore();
  };
  PROP.iou.size = [IW, IH];

  // ---------------------------------------------------------------- 利率牌（480 × 300）：o.rate 文字，o.sx 横向挤压做翻牌
  const RSW = 480, RSH = 300;
  PROP.ratesign = function (ctx, t, o) {
    const a = o.alpha ?? 1, sx = Math.max(0.02, o.sx ?? 1);
    ctx.save(); ctx.globalAlpha *= a;
    ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.moveTo(RSW / 2 - 70, RSH); ctx.lineTo(RSW / 2 + 70, RSH); ctx.lineTo(RSW / 2, RSH - 62); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(RSW / 2, RSH - 62); ctx.scale(sx, 1);
    ctx.fillStyle = COL.card; rrect(ctx, -220, -230, 440, 230, 14); ctx.fill();
    ctx.strokeStyle = COL.ink; ctx.lineWidth = 5; ctx.stroke();
    txt(ctx, o.cap || '市场利率', 0, -150, { font: F.b(34, 500), color: COL.ink2, align: 'center' });
    txt(ctx, o.rate || '5%', 0, -46, { font: F.d(96, 700), color: COL.acc, align: 'center' });
    ctx.restore(); ctx.restore();
  };
  PROP.ratesign.size = [RSW, RSH];

  // ---------------------------------------------------------------- 三点路径：起点 → 第 1 天 → 第 2 天
  // o = { box, xs, vals, color, names, vA, nA, sA, dA, min, max }
  function stepPath(ctx, o) {
    const B = o.box, min = o.min, max = o.max;
    const top = B.y + 68 * U, bot = B.y + B.h - 56 * U, range = Math.max(40 * U, bot - top);
    const y = v => bot - (v - min) / (max - min) * range;
    const ys = o.vals.map(y);
    for (let i = 0; i < o.xs.length - 1; i++) CM.seg(ctx, o.xs[i], ys[i], o.xs[i + 1], ys[i + 1], o.color, 7 * U, o.sA ? (o.sA[i + 1] ?? 1) : 1);
    for (let i = 0; i < o.xs.length; i++) {
      CM.dot(ctx, o.xs[i], ys[i], 12 * U, o.color, o.dA ? (o.dA[i] ?? 1) : 1);
      if (o.showVal !== false) textBlock(ctx, String(o.vals[i]), { x: o.xs[i] - 110 * U, y: ys[i] - 68 * U, w: 220 * U, h: 54 * U }, { role: 'label', align: 'center', valign: 'middle', color: o.color, alpha: o.vA ? (o.vA[i] ?? 1) : 1 });
      if (o.names) textBlock(ctx, o.names[i], { x: o.xs[i] - 120 * U, y: B.y + B.h - 52 * U, w: 240 * U, h: 48 * U }, { role: 'label', align: 'center', valign: 'middle', color: COL.ink2, alpha: o.nA ? (o.nA[i] ?? 1) : 1 });
    }
    return ys;
  }

  // ---------------------------------------------------------------- 风险卡：色点 + 标题 + 一句话
  function riskCard(ctx, box, o) {
    const a = o.alpha ?? 1;
    ctx.save(); ctx.globalAlpha *= a;
    ctx.fillStyle = COL.card; rrect(ctx, box.x, box.y, box.w, box.h, 16 * U); ctx.fill();
    ctx.strokeStyle = COL.ink; ctx.lineWidth = 4 * U; ctx.stroke();
    ctx.fillStyle = o.color; ctx.beginPath(); ctx.arc(box.x + 56 * U, box.y + 58 * U, 21 * U, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    textBlock(ctx, o.title, { x: box.x + 94 * U, y: box.y + 14 * U, w: box.w - 116 * U, h: 86 * U }, { role: 'title', valign: 'middle', color: o.color, alpha: a, sizeText: o.sizeText || o.title });
    textBlock(ctx, o.sub, { x: box.x + 26 * U, y: box.y + 114 * U, w: box.w - 52 * U, h: box.h - 136 * U }, { role: 'body', valign: 'top', color: COL.ink2, alpha: a });
  }

  window.CM = Object.assign(window.CM || {}, { stepPath, riskCard, IOU: { W: IW, H: IH } });
})();
