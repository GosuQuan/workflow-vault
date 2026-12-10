/* =========================================================
   shots_01_concept.js —— 概念讲解片通用镜头（数据驱动）
   window.CONCEPT = { id, title, output, shots: [{type, head, say, items, ...}] }
   镜头类型：title / example / compare / numbers / chart（K 线图）/ risk
   画面文字跟随 window.CONCEPT；时机跟随该镜头配音的短句
   ========================================================= */
'use strict';
(function () {
  const C = window.CONCEPT || { shots: [] };
  const N = id => ((window.TL.scenes[id] || {}).phrases || []).length || 1;
  const T = (id, i) => ph(id, Math.min(i, N(id) - 1));
  const ICON = { bag: 'bag', shop: 'shop', person: 'person', coin: 'coin', contract: 'contract', iou: 'iou', ratesign: 'ratesign', lever: 'lever', seesaw: 'seesaw', chart: 'chart' };
  const ICONS = ['bag', 'shop', 'person', 'coin', 'iou', 'ratesign', 'seesaw', 'lever'];
  const MINI_CANDLES = [{ o: 100, h: 103, l: 99, c: 101.5 }, { o: 101.5, h: 104, l: 100, c: 100.5 }, { o: 100.5, h: 106, l: 100, c: 105 }, { o: 105, h: 107, l: 104, c: 104.5 }, { o: 104.5, h: 110, l: 104, c: 109 }, { o: 109, h: 112, l: 108, c: 108.5 }];

  function head(ctx, t, box, d, id) {
    textBlock(ctx, d.head, box, { role: 'title', valign: 'middle', t, at: T(id, 0) - 0.5, style: 'fade' });
  }
  function panel(ctx, box, col, a) {
    ctx.save(); ctx.globalAlpha *= a;
    ctx.fillStyle = COL.card; rrect(ctx, box.x, box.y, box.w, box.h, 18 * U); ctx.fill();
    ctx.strokeStyle = col || COL.ink; ctx.lineWidth = 5 * U; ctx.stroke(); ctx.restore();
  }
  // iconText：道具上写什么字。默认「包子铺」「面粉」这类道具自带的字太重复，
  // 每个概念可以在 spec 里写自己的 iconText（比如「便利店」「存款」）。
  function icon(ctx, name, box, a, iconText) {
    const n = ICON[name] || ICONS[0];
    if (n === 'bag') prop(ctx, 'bag', box, { align: 'center', alpha: a, label: iconText || '面粉' });
    else if (n === 'shop') prop(ctx, 'shop', box, { align: 'center', alpha: a, label: iconText || '包子铺' });
    else if (n === 'person') prop(ctx, 'person', box, { align: 'center', color: COL.up, alpha: a });
    else if (n === 'coin') { CM.coin(ctx, box.x + box.w / 2, box.y + box.h / 2, Math.min(box.w, box.h) * 0.4, COL.money, a); }
    else if (n === 'contract') prop(ctx, 'contract', box, { align: 'center', alpha: a, stamp: 0, title: iconText });
    else if (n === 'iou') prop(ctx, 'iou', box, { align: 'center', alpha: a });
    else if (n === 'ratesign') prop(ctx, 'ratesign', box, { align: 'center', rate: '3%', alpha: a });
    else if (n === 'seesaw') prop(ctx, 'seesaw', box, { align: 'center', alpha: a, L: [1, 1], R: [1, 1] });
    else if (n === 'chart') prop(ctx, 'kchart', box, { align: 'center', alpha: a, data: MINI_CANDLES, ma: { n: 3, color: COL.money } });
    else prop(ctx, 'lever', box, { align: 'center', alpha: a, depA: 1, flour: 1 });
  }

  const TYPE = {
    // ---------------------------------------------------------------- 标题页
    title(ctx, t, S, d, id) {
      const [HEAD, BODY] = split(safeBox(), 'col', [0.9, 3.2], 26 * U);
      head(ctx, t, HEAD, d, id);
      const [TX, IC] = split(BODY, 'row', [1.25, 0.75], 40 * U);
      const a = clamp(prog(t, T(id, 0) - 0.5, 0.7));
      const [l1, l2] = split(inset(TX, [0, 20 * U, 0, 0]), 'col', [1, 0.55], 24 * U);
      textBlock(ctx, d.line, l1, { role: 'title', valign: 'middle', t, at: T(id, 0), sizeText: d.line, color: COL.ink, style: 'fade' });
      textBlock(ctx, d.tag || '', l2, { role: 'label', valign: 'middle', t, at: T(id, 1), color: COL.ink2, style: 'fade' });
      icon(ctx, d.icon, inset(IC, [10 * U, 30 * U, 10 * U, 30 * U]), a, d.iconText);
    },
    // ---------------------------------------------------------------- 生活里的例子
    example(ctx, t, S, d, id) {
      const [HEAD, BODY] = split(safeBox(), 'col', [0.85, 3.25], 26 * U);
      head(ctx, t, HEAD, d, id);
      const [CARD, IC] = split(BODY, 'row', [1.35, 0.65], 40 * U);
      const a = clamp(prog(t, T(id, 0), 0.6));
      const items = d.items || [];
      // 卡片按内容高度收缩：固定高度时，条目少的镜头下半张卡是空的。
      const LEAD_H = 132 * U;
      const ROW_H = 96 * U;
      const cardH = Math.min(CARD.h, 36 * U + LEAD_H + items.length * ROW_H + 36 * U);
      // 卡片在 body 区域垂直居中：贴着顶排会让画面下半空一大片。
      const card = { x: CARD.x, y: CARD.y + (CARD.h - cardH) / 2, w: CARD.w, h: cardH };
      panel(ctx, card, COL.money, a);
      // inset 参数顺序是 [上, 右, 下, 左]：lead 放在卡片左上。
      // 原来把 CARD.h - 200*U 写到了「左」这一位，文本框被挤到卡片右缘、折行并被右侧图标压住。
      textBlock(ctx, d.lead || '', inset(card, [36 * U, 34 * U, card.h - LEAD_H - 36 * U, 36 * U]), { role: 'title', valign: 'top', color: COL.money, alpha: a, sizeText: d.lead || '生活里的例子' });
      // 字号参照用最宽的那一条，不用第一条：第一条不是最宽时会溢出。
      const ref = items.slice().sort((x, y) => String(y).length - String(x).length)[0] || '';
      const startY = card.y + 36 * U + LEAD_H;         // items 紧跟 lead 往下排，不再贴着卡片底
      items.forEach((s, i) => {
        const at = T(id, i + 1);
        const y = startY + i * ROW_H;
        CM.dot(ctx, card.x + 52 * U, y + 34 * U, 11 * U, COL.ink2, clamp(prog(t, at, 0.4)));
        textBlock(ctx, s, { x: card.x + 84 * U, y: y, w: card.w - 130 * U, h: 72 * U }, { role: 'body', valign: 'middle', color: COL.ink, alpha: clamp(prog(t, at, 0.4)), sizeText: ref });
      });
      // 图标跟卡片同一水平中线
      const icBox = inset(inset(IC, [10 * U, 40 * U, 10 * U, 40 * U]), [0, 0, Math.max(0, (IC.h - cardH) / 2), 0]);
      icon(ctx, d.icon, icBox, clamp(prog(t, T(id, 0), 0.6)), d.iconText);
    },
    // ---------------------------------------------------------------- 两栏对比
    compare(ctx, t, S, d, id) {
      const [HEAD, BODY] = split(safeBox(), 'col', [0.85, 3.25], 26 * U);
      head(ctx, t, HEAD, d, id);
      const [L, R] = split(BODY, 'row', [1, 1], 46 * U);
      const sides = [{ b: L, c: d.leftColor || COL.up, t: d.leftTitle, ls: d.left || [] }, { b: R, c: d.rightColor || COL.down, t: d.rightTitle, ls: d.right || [] }];
      // 两侧标题必须同字号：原来按各自的字数选 role（≤5 字标题级、>5 字正文级），
      // 会出现左边 132px 大字、右边 54px 小字。改���统一用 title，字号按两侧较长的一条定。
      const ttlRef = [d.leftTitle || '', d.rightTitle || ''].sort((a, b) => b.length - a.length)[0];
      // 左栏从第 1 句起，右栏从第 2+len(left) 句起：两栏各有自己的句子区间，都能写多条。
      // 原来右标题固定在第 3 句，左栏只能 1 条（两条就会和右标题抢同一个时点）。
      const OFF = [0, 1 + (d.left || []).length];
      sides.forEach((sd, si) => {
        const a = clamp(prog(t, T(id, OFF[si]), 0.6));
        panel(ctx, sd.b, sd.c, a);
        const ttl = sd.t || '';
        textBlock(ctx, ttl, inset(sd.b, [30 * U, 24 * U, 30 * U, 30 * U]), { role: 'title', valign: 'top', color: sd.c, alpha: a, sizeText: ttlRef });
        const lsRef = sd.ls.slice().sort((x, y) => String(y).length - String(x).length)[0] || '';
        sd.ls.forEach((s, i) => {
          const at = T(id, OFF[si] + 1 + i);
          const y = sd.b.y + sd.b.h - (sd.ls.length - i) * 86 * U - 26 * U;
          CM.dot(ctx, sd.b.x + 48 * U, y - 12 * U, 10 * U, sd.c, clamp(prog(t, at, 0.4)));
          textBlock(ctx, s, { x: sd.b.x + 76 * U, y: y - 42 * U, w: sd.b.w - 116 * U, h: 66 * U }, { role: 'body', valign: 'middle', color: COL.ink, alpha: clamp(prog(t, at, 0.4)), sizeText: lsRef });
        });
      });
      const mid = { x: (L.x1 + R.x) / 2 - 46 * U, y: BODY.y + BODY.h / 2 - 46 * U, w: 92 * U, h: 92 * U };
      ctx.save(); ctx.globalAlpha *= clamp(prog(t, T(id, 1), 0.5));
      ctx.fillStyle = COL.bg; ctx.beginPath(); ctx.arc(mid.x + 46 * U, mid.y + 46 * U, 44 * U, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = COL.ink; ctx.lineWidth = 5 * U; ctx.stroke(); ctx.restore();
      textBlock(ctx, d.vs || '对比', mid, { role: 'label', align: 'center', valign: 'middle', color: COL.ink, alpha: clamp(prog(t, T(id, 1), 0.5)) });
    },
    // ---------------------------------------------------------------- 算一笔账
    numbers(ctx, t, S, d, id) {
      const [HEAD, BODY, FOOT] = split(safeBox(), 'col', [0.85, 2.6, 0.85], 26 * U);
      head(ctx, t, HEAD, d, id);
      const rows = d.rows || [];
      const cells = grid(inset(BODY, [0, 20 * U, 0, 20 * U]), 1, Math.max(1, rows.length), 24 * U);
      rows.forEach((r, i) => {
        const at = T(id, i);
        const a = clamp(prog(t, at, 0.6));
        panel(ctx, cells[i], r[3] || COL.ink, a);
        const [c1, c2, c3] = split(inset(cells[i], [26 * U, 24 * U, 26 * U, 26 * U]), 'row', [1, 0.42, 1.15], 24 * U);
        // 字号参照用本行较长的一条：原来左右两栏都参照 r[0]，右栏比 r[0] 长时会溢出格子。
        const ref = String(r[0]).length >= String(r[2]).length ? r[0] : r[2];
        textBlock(ctx, r[0], c1, { role: 'body', valign: 'middle', color: COL.ink, alpha: a, sizeText: ref });
        textBlock(ctx, r[1], c2, { role: 'title', align: 'center', valign: 'middle', color: COL.ink2, alpha: a });
        textBlock(ctx, r[2], c3, { role: 'body', align: 'right', valign: 'middle', color: r[3] || COL.up, alpha: a, sizeText: ref });
      });
      if (d.note) textBlock(ctx, d.note, inset(FOOT, [0, 40 * U, 0, 40 * U]), { role: 'body', align: 'center', valign: 'middle', color: COL.ink2, t, at: T(id, rows.length), style: 'fade' });
    },
    // ---------------------------------------------------------------- K 线图（蜡烛图）
    chart(ctx, t, S, d, id) {
      const [HEAD, BODY, FOOT] = split(safeBox(), 'col', [0.85, 3.2, 0.85], 26 * U);
      head(ctx, t, HEAD, d, id);
      const [CH, AN] = split(BODY, 'row', [1.5, 0.9], 40 * U);
      const all = d.data || [];
      const a = clamp(prog(t, T(id, 0) - 0.5, 0.5));
      const cnt = Math.max(1, Math.ceil(all.length * clamp(prog(t, T(id, 0) - 0.35, 1.3))));
      panel(ctx, CH, COL.ink, a);
      prop(ctx, 'kchart', inset(CH, [20 * U, 24 * U, 20 * U, 24 * U]), { align: 'center', alpha: a, data: all, count: cnt, vol: d.vol, ma: d.ma, mas: d.mas, rsi: d.rsi, pe: d.pe, levels: d.levels, up: d.up, down: d.down });
      const pts = d.points || [];
      pts.forEach((p, i) => {
        const at = T(id, i + 1);
        const aa = clamp(prog(t, at, 0.5));
        const y = AN.y + 24 * U + i * 94 * U;
        CM.dot(ctx, AN.x + 28 * U, y + 32 * U, 12 * U, p.color || COL.acc, aa);
        textBlock(ctx, p.t, { x: AN.x + 56 * U, y: y, w: AN.w - 76 * U, h: 64 * U }, { role: 'body', valign: 'middle', color: COL.ink, alpha: aa, sizeText: p.t });
      });
      if (d.caption) textBlock(ctx, d.caption, inset(FOOT, [0, 40 * U, 0, 40 * U]), { role: 'body', align: 'center', valign: 'middle', color: COL.ink2, t, at: T(id, pts.length + 1), style: 'fade' });
    },
    // ---------------------------------------------------------------- 风险提示
    risk(ctx, t, S, d, id) {
      const [HEAD, BODY] = split(safeBox(), 'col', [0.85, 3.25], 26 * U);
      head(ctx, t, HEAD, d, id);
      const a = clamp(prog(t, T(id, 0), 0.6));
      const b = inset(BODY, [40 * U, 60 * U, 40 * U, 60 * U]);
      ctx.save(); ctx.globalAlpha *= a;
      ctx.fillStyle = mixHex(COL.acc, COL.bg, 0.9); rrect(ctx, b.x, b.y, b.w, b.h, 20 * U); ctx.fill();
      ctx.strokeStyle = COL.acc; ctx.lineWidth = 6 * U; ctx.stroke(); ctx.restore();
      const tag = { x: b.x + 36 * U, y: b.y + 34 * U, w: 150 * U, h: 62 * U };
      ctx.save(); ctx.globalAlpha *= a;
      ctx.fillStyle = COL.acc; rrect(ctx, tag.x, tag.y, tag.w, tag.h, 12 * U); ctx.fill(); ctx.restore();
      textBlock(ctx, d.tag || '注意', tag, { role: 'label', align: 'center', valign: 'middle', color: COL.card, alpha: a, style: 'fade' });
      textBlock(ctx, d.text, inset(b, [40 * U, 130 * U, 40 * U, 40 * U]), { role: 'title', valign: 'middle', color: COL.ink, alpha: a, sizeText: d.text, style: 'fade' });
      if (d.sub) textBlock(ctx, d.sub, inset(b, [40 * U, 40 * U, 60 * U, 40 * U]), { role: 'body', align: 'center', valign: 'bottom', color: COL.ink2, alpha: a, style: 'fade' });
    }
  };

  C.shots.forEach((d, i) => {
    const id = 'S' + String(i + 1).padStart(2, '0');
    SHOT[id] = function (ctx, t, S) {
      const fn = TYPE[d.type] || TYPE.title;
      fn(ctx, t, S, d, id);
    };
    EV(ph(id, 0), 'pop');
  });
})();
