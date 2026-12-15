'use strict';
/* خلفية المرحلة ١ — المنامة (بيكسل بالكود) */
const BG = (function () {
  const W = 800, H = 360; // أعرض شاشة مدعومة
  function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }
  function rect(x, X, Y, w, h, col) { if (col === undefined) { col = h; h = 1; } x.fillStyle = col; x.fillRect(Math.round(X), Math.round(Y), Math.round(w), Math.round(h)); }
  function spans(pts) {
    let minY = Infinity, maxY = -Infinity; for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
    const out = [];
    for (let y = Math.floor(minY); y < Math.ceil(maxY); y++) {
      const yy = y + .5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= yy && b[1] > yy) || (b[1] <= yy && a[1] > yy)) xs.push(a[0] + (yy - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
      }
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) { const x0 = Math.round(xs[i]), x1 = Math.round(xs[i + 1]); if (x1 > x0) out.push([y, x0, x1]); }
    }
    return out;
  }
  function poly(x, pts, col) { x.fillStyle = col; for (const [y, a, b] of spans(pts)) x.fillRect(a, y, b - a, 1); }
  function disc(x, cx, cy, r, col) { x.fillStyle = col; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); x.fillRect(cx - w, cy + y, w * 2, 1); } }
  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function bahFlag(x, X, Y, w, h) {
    rect(x, X, Y, w, h, '#ce1126'); rect(x, X, Y, Math.round(w * .3), h, '#fff');
    const n = 5, th = h / n, tx = Math.round(w * .3);
    for (let i = 0; i < n; i++) poly(x, [[X + tx - Math.round(w * .16), Y + i * th], [X + tx + 1, Y + i * th + th / 2], [X + tx - Math.round(w * .16), Y + (i + 1) * th]].map(p => [p[0], p[1]]), '#fff');
    for (let i = 0; i < n; i++) poly(x, [[X + tx, Y + i * th], [X + tx + Math.max(2, Math.round(w * .18)), Y + i * th + th / 2], [X + tx, Y + (i + 1) * th]], '#fff');
  }

  /* ---------- السماء والغيوم ---------- */
  function buildSky() {
    const [c, x] = mk(W, H);
    const cols = ['#43a2ea', '#54b0f1', '#67bdf6', '#7cc9fa', '#92d4fc', '#a8defd', '#bde7fe', '#d1f0ff', '#e3f7ff'];
    const bh = Math.ceil(290 / cols.length);
    cols.forEach((col, i) => rect(x, 0, i * bh, W, bh + 1, col)); rect(x, 0, 288, W, H - 288, '#12365f'); rect(x, 0, 292, W, 3, '#1b4a7c');
    disc(x, 520, 70, 42, '#9fdcff'); disc(x, 520, 70, 34, '#cfeeff'); disc(x, 520, 70, 26, '#fff6c8'); disc(x, 520, 70, 21, '#ffe98a');
    return c;
  }
  function cloud(x, cx, cy, s) {
    rect(x, cx, cy, 70 * s, 14 * s, '#fff'); rect(x, cx + 10 * s, cy - 10 * s, 30 * s, 12 * s, '#fff'); rect(x, cx + 34 * s, cy - 6 * s, 26 * s, 9 * s, '#fff');
    rect(x, cx, cy + 12 * s, 70 * s, 3 * s, '#d4e9f8'); rect(x, cx + 6 * s, cy - 8 * s, 14 * s, 3 * s, '#eaf6ff');
  }
  function buildClouds(w) {
    const [c, x] = mk(w, H); const r = rng(7);
    for (let i = 0; i < w / 230; i++) cloud(x, 60 + i * 230 + r() * 80, 40 + r() * 90, .8 + r() * .8);
    return c;
  }

  /* ---------- طبقة بعيدة: خط المباني الضبابي + برجا التجارة + البحر ---------- */
  const TURB = [];
  function sails(x, X, base) {
    // برجان شراعيان
    for (const [dx, hh] of [[0, 150], [50, 150]]) {
      const pts = dx === 0 ? [[X + dx, base], [X + dx + 26, base], [X + dx + 17, base - hh], [X + dx + 11, base - hh]] : [[X + dx, base], [X + dx + 26, base], [X + dx + 15, base - hh], [X + dx + 9, base - hh]];
      for (const [y, a, b] of spans(pts)) { rect(x, a, y, b - a, '#bcd6ea'); rect(x, a, y, Math.max(1, Math.round((b - a) * .4)), '#d6e8f5'); rect(x, b - Math.max(1, Math.round((b - a) * .3)), y, Math.max(1, Math.round((b - a) * .3)), '#93b3cf'); }
    }
    // جسور + توربينات
    for (const yy of [base - 62, base - 94, base - 126]) { rect(x, X + 22, yy, 30, 3, '#8aa6bf'); TURB.push([X + 37, yy - 8]); }
    rect(x, X + 11, base - 156, 3, 8, '#8aa6bf'); rect(x, X + 59, base - 156, 3, 8, '#8aa6bf');
  }
  function dhow(x, X, base) {
    poly(x, [[X, base - 10], [X + 52, base - 10], [X + 46, base], [X + 6, base]], '#6b4423'); rect(x, X, base - 12, 52, 3, '#8a5a30'); rect(x, X + 10, base - 8, 30, 1, '#4a2e17');
    rect(x, X + 24, base - 46, 2, 36, '#4a2e17');
    poly(x, [[X + 25, base - 46], [X + 25, base - 14], [X + 2, base - 14]], '#f6edd2'); poly(x, [[X + 27, base - 40], [X + 27, base - 14], [X + 48, base - 14]], '#e6d9b4');
  }
  function buildFar(w) {
    const [c, x] = mk(w, H); const r = rng(11); const base = 272;
    let px = -10;
    while (px < w) { const bw = 14 + Math.floor(r() * 18), bh = 30 + Math.floor(r() * 80); rect(x, px, base - bh, bw, bh, '#a7c9e4'); rect(x, px, base - bh, 2, bh, '#bcd9ee'); for (let yy = base - bh + 6; yy < base - 6; yy += 9) if (r() > .4) rect(x, px + 4, yy, 3, 3, '#c9e1f3'); px += bw + Math.floor(r() * 4); }
    TURB.length = 0; sails(x, 150, base);
    // بحر
    rect(x, 0, 262, w, 30, '#3b98c9'); rect(x, 0, 262, w, 2, '#7fc6ea'); rect(x, 0, 266, w, 1, '#58b0dc'); rect(x, 0, 272, w, 1, '#2f86b8'); rect(x, 0, 278, w, 1, '#2f86b8');
    dhow(x, 330, 272); dhow(x, 900, 273);
    return c;
  }

  /* ---------- طبقة وسطى: بيوت قديمة + مسجد + المرفأ المالي ---------- */
  function house(x, X, base, w, h, r) {
    rect(x, X, base - h, w, h, '#dfc088'); rect(x, X, base - h, w, 3, '#f0dca8'); rect(x, X + w - 8, base - h + 3, 8, h - 3, '#c9a468'); rect(x, X, base - h, 1, h, '#b99456');
    for (let wy = base - h + 12; wy < base - 18; wy += 18) for (let wx = X + 8; wx < X + w - 16; wx += 18) { rect(x, wx, wy, 8, 11, '#6b4a2a'); rect(x, wx + 1, wy + 1, 6, 9, '#3a2a1a'); rect(x, wx - 1, wy - 2, 10, 2, '#f0dca8'); }
    rect(x, X + Math.floor(w / 2) - 5, base - 20, 10, 20, '#6b4a2a'); rect(x, X + Math.floor(w / 2) - 4, base - 19, 8, 19, '#8a5a30');
    if (r() > .45) { const tx = X + 8 + Math.floor(r() * (w - 28)); rect(x, tx, base - h - 22, 14, 22, '#dfc088'); rect(x, tx, base - h - 24, 14, 3, '#f0dca8'); rect(x, tx + 3, base - h - 18, 3, 11, '#3a2a1a'); rect(x, tx + 8, base - h - 18, 3, 11, '#3a2a1a'); rect(x, tx + 11, base - h - 22, 3, 22, '#c9a468'); }
  }
  function mosque(x, X, base) {
    rect(x, X, base - 44, 70, 44, '#f3ead2'); rect(x, X, base - 44, 70, 3, '#fff'); rect(x, X + 62, base - 44, 8, 44, '#d9cba5');
    for (let i = 0; i < 4; i++) { rect(x, X + 6 + i * 16, base - 30, 9, 22, '#1d6b6b'); disc(x, X + 10 + i * 16, base - 30, 4, '#1d6b6b'); }
    disc(x, X + 35, base - 46, 22, '#2f9a8a'); rect(x, X + 13, base - 46, 44, 3, '#2f9a8a'); disc(x, X + 35, base - 46, 22, '#2f9a8a');
    rect(x, X + 35, base - 80, 2, 10, '#d6a21e'); disc(x, X + 36, base - 82, 2, '#f4c430');
    rect(x, X + 22, base - 62, 4, 14, '#52c2b0');
    // مئذنة
    rect(x, X + 78, base - 92, 10, 92, '#f3ead2'); rect(x, X + 86, base - 92, 2, 92, '#d9cba5'); rect(x, X + 76, base - 80, 14, 4, '#d6a21e');
    poly(x, [[X + 76, base - 92], [X + 90, base - 92], [X + 83, base - 108]], '#2f9a8a'); rect(x, X + 82, base - 116, 2, 8, '#d6a21e');
  }
  function office(x, X, base, w, h, r) {
    const pal = [['#e9edf2', '#c8d0da', '#8aa0b8'], ['#e6d6b0', '#c9b588', '#a08a5c'], ['#7fb7c9', '#5a98ad', '#3a6f84']][Math.floor(r() * 3)];
    rect(x, X, base - h, w, h, pal[0]); rect(x, X + w - 7, base - h, 7, h, pal[1]); rect(x, X, base - h, w, 3, pal[1]);
    for (let wy = base - h + 8; wy < base - 8; wy += 10) for (let wx = X + 5; wx < X + w - 10; wx += 10) rect(x, wx, wy, 5, 5, pal[2]);
  }
  function bfh(x, X, base) {
    // المرفأ المالي: برجان زجاجيان بقمّتين مائلتين
    const colr = (c1, c2, c3) => ({ c1, c2, c3 });
    const glass = colr('#3aa5b8', '#7fd6df', '#1f7189');
    function tower(TX, w, h, slope, dir) {
      const T0 = base - h, k = slope / w;
      const pts = dir > 0 ? [[TX, base], [TX, T0], [TX + w, T0 - slope], [TX + w, base]] : [[TX, base], [TX, T0 - slope], [TX + w, T0], [TX + w, base]];
      for (const [y, a, b] of spans(pts)) {
        rect(x, a, y, b - a, glass.c1);
        rect(x, a, y, Math.min(9, b - a), glass.c2); rect(x, a + 9, y, Math.min(3, Math.max(0, b - a - 9)), '#5cc0cf');
        rect(x, Math.max(a, b - 11), y, Math.min(11, b - a), glass.c3);
        if ((base - y) % 8 === 0) rect(x, a, y, b - a, '#2b8aa3');
        if ((base - y) % 8 === 1) rect(x, a, y, b - a, '#56b8c8');
        rect(x, a, y, 1, '#14485a'); rect(x, b - 1, y, 1, '#14485a');
      }
      for (let i = 0; i < w; i++) { const ty = dir > 0 ? T0 - i * k : T0 - slope + i * k; rect(x, TX + i, Math.round(ty), 1, 2, '#14485a'); rect(x, TX + i, Math.round(ty) + 2, 1, 1, '#a8eaf0'); }
      const topx = dir > 0 ? TX + w - 3 : TX + 3; const topy = dir > 0 ? T0 - slope : T0 - slope + 0;
      rect(x, topx - 1, Math.round(dir > 0 ? T0 - slope - 18 : T0 - 18), 2, 18, '#3c566a');
    }
    tower(X, 64, 190, 30, 1);
    tower(X + 78, 56, 156, 26, -1);
    // قاعدة
    rect(x, X - 8, base - 26, 154, 26, '#efe3c6'); rect(x, X - 8, base - 26, 154, 3, '#fff8e2'); rect(x, X - 8, base - 3, 154, 3, '#cdbf9c');
    for (let i = 0; i < 9; i++) { rect(x, X - 2 + i * 16, base - 20, 9, 17, '#2b8aa3'); disc(x, X + 2 + i * 16, base - 20, 4, '#2b8aa3'); rect(x, X - 1 + i * 16, base - 19, 2, 16, '#56b8c8'); }
    bahFlag(x, X + 56, base - 226, 16, 10); rect(x, X + 55, base - 226, 1, 40, '#5a6b7a');
  }
  function buildMid(w) {
    const [c, x] = mk(w, H); const r = rng(23); const base = 272;
    // البداية: بيوت قديمة + مسجد
    let px = 18;
    for (let i = 0; i < 4; i++) { const bw = 54 + Math.floor(r() * 18), bh = 34 + Math.floor(r() * 22); house(x, px, base, bw, bh, r); px += bw + 4; }
    mosque(x, 270, base);
    bfh(x, 455, base);
    // بقية الطريق
    px = 700;
    while (px < w - 420) {
      const k = r();
      if (k < .34) { const bw = 56 + Math.floor(r() * 20); house(x, px, base, bw, 34 + Math.floor(r() * 24), r); px += bw + 8; }
      else if (k < .70) { const bw = 40 + Math.floor(r() * 30); office(x, px, base, bw, 70 + Math.floor(r() * 90), r); px += bw + 6; }
      else if (k < .82) { mosque(x, px, base); px += 100; }
      else px += 40 + Math.floor(r() * 40);
    }
    bfh(x, w - 470, base);
    return c;
  }

  /* ---------- طبقة قريبة: نخيل وأعمدة إنارة ---------- */
  function palm(x, X, base, h, lean, r) {
    const pts = [];
    for (let i = 0; i <= h; i += 3) { const t = i / h; const px = X + Math.round(lean * t * t); pts.push([px, base - i]); rect(x, px, base - i, 5, 3, ((i / 3) % 2) ? '#7a5230' : '#8e6339'); }
    const tx = X + Math.round(lean) + 2, ty = base - h;
    const fr = [[-1, -.35], [-.8, .05], [-.45, .35], [0, -.55], [.45, .35], [.8, .05], [1, -.35]];
    for (const [dx, dy] of fr) {
      const L = 30 + Math.floor(r() * 8);
      for (let s = 0; s <= 1.0001; s += .05) { const fx = tx + dx * L * s, fy = ty + dy * L * s + (s * s) * L * .55; const sz = Math.max(2, Math.round(5 - s * 3)); rect(x, fx - sz / 2, fy - sz / 2, sz, sz, s < .5 ? '#2c8a3a' : '#3fae47'); if (s < .8) rect(x, fx - sz / 2, fy - sz / 2 - 1, sz, 1, '#6fd06a'); }
    }
    disc(x, tx, ty + 2, 3, '#7a5230');
  }
  function lamp(x, X, base) { rect(x, X, base - 64, 3, 64, '#4d5b6a'); rect(x, X - 8, base - 66, 14, 3, '#4d5b6a'); rect(x, X - 9, base - 64, 6, 4, '#ffe38a'); rect(x, X - 3, base - 5, 9, 5, '#3a4654'); }
  function buildNear(w) {
    const [c, x] = mk(w, H); const r = rng(5); const base = 284;
    let px = 120;
    while (px < w - 40) { const k = r(); if (k < .65) palm(x, px, base, 86 + Math.floor(r() * 44), (r() - .5) * 14, r); else lamp(x, px, base); px += 150 + Math.floor(r() * 170); }
    return c;
  }

  /* ---------- مدخل المبنى في نهاية المرحلة (في عالم اللعبة) ---------- */
  function endBuilding(ctx, X, groundY, open, t) {
    const x = ctx, w = 230, h = 214, top = groundY - h;
    rect(x, X, top, w, h, '#efe3c6'); rect(x, X, top, w, 6, '#fff8e2'); rect(x, X + w - 14, top, 14, h, '#cdbf9c'); rect(x, X, top, 3, h, '#cdbf9c');
    rect(x, X + 10, top + 14, w - 20, 8, '#2b8aa3'); rect(x, X + 10, top + 22, w - 20, 2, '#14485a');
    for (let i = 0; i < 4; i++) { rect(x, X + 26 + i * 46, top + 40, 26, 46, '#3aa5b8'); rect(x, X + 28 + i * 46, top + 42, 8, 42, '#7fd6df'); rect(x, X + 26 + i * 46, top + 40, 26, 3, '#14485a'); }
    for (let i = 0; i < 4; i++) { rect(x, X + 26 + i * 46, top + 100, 26, 30, '#3aa5b8'); rect(x, X + 28 + i * 46, top + 102, 8, 26, '#7fd6df'); }
    // أعمدة وباب
    rect(x, X + 74, groundY - 74, 82, 74, '#c9b588'); rect(x, X + 70, groundY - 78, 90, 6, '#fff8e2');
    rect(x, X + 80, groundY - 66, 70, 66, open ? '#fff2b0' : '#3b2a1a');
    if (open) { rect(x, X + 90, groundY - 66, 50, 66, '#ffe27a'); rect(x, X + 100, groundY - 66, 30, 66, '#fff6c8'); }
    else { rect(x, X + 114, groundY - 66, 2, 66, '#1d1209'); rect(x, X + 108, groundY - 34, 4, 6, '#d6a21e'); rect(x, X + 119, groundY - 34, 4, 6, '#d6a21e'); }
    rect(x, X + 60, groundY - 80, 8, 80, '#fff8e2'); rect(x, X + 162, groundY - 80, 8, 80, '#fff8e2');
    rect(x, X + 114, top - 36, 3, 36, '#5a6b7a'); bahFlag(x, X + 117, top - 36, 34, 20);
  }

  /* ---------- الواجهة ---------- */
  let L = null; const custom = {};
  function register(name, fn) { custom[name] = fn; }
  function build(levelW, theme) {
    build0(levelW, theme); return L;
  }
  function use(l) { L = l; } function cur() { return L; }
  function build0(levelW, theme) {
    if (theme && custom[theme]) { L = custom[theme](levelW); return; }
    L = { sky: buildSky(), clouds: buildClouds(levelW * .1 + W + 80), far: buildFar(levelW * .2 + W + 80), mid: buildMid(levelW * .45 + W + 80), near: buildNear(levelW * .75 + W + 80) };
  }
  function layer(ctx, c, cam, f) { ctx.drawImage(c, -Math.round(cam * f), 0); }
  function draw(ctx, cam, t) {
    if (L.draw) { L.draw(ctx, cam, t); return; }
    ctx.drawImage(L.sky, 0, 0);
    layer(ctx, L.clouds, cam, .1 - 0 + 0 * t);
    layer(ctx, L.far, cam, .2);
    // لمعان البحر
    ctx.fillStyle = '#b4e0f5';
    for (let k = 0; k < 26; k++) { const sx = ((k * 97 - t * 7 - cam * .2) % (W + 60) + (W + 60)) % (W + 60) - 30, sy = 265 + (k * 7) % 13; ctx.fillRect(Math.round(sx), sy, 6 + (k % 3) * 3, 1); }
    // توربينات برج التجارة
    const ox = -Math.round(cam * .2);
    for (let i = 0; i < TURB.length; i++) {
      const [tx, ty] = TURB[i], a = t * 2.2 + i * 1.3;
      for (let b = 0; b < 3; b++) { const an = a + b * Math.PI * 2 / 3; for (let s = 2; s <= 13; s += 1) ctx.fillStyle = '#56708a', ctx.fillRect(ox + Math.round(tx + Math.cos(an) * s), Math.round(ty + Math.sin(an) * s), 2, 2); }
      ctx.fillStyle = '#3c566a'; ctx.fillRect(ox + tx - 1, ty - 1, 3, 3);
    }
    layer(ctx, L.mid, cam, .45);
    layer(ctx, L.near, cam, .75);
  }
  return { build, draw, endBuilding, bahFlag, rect, poly, disc, mk, rng, spans, layer, register, use, cur, palm, cloud, W, H };
})();
