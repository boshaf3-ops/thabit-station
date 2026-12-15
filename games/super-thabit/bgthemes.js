'use strict';
/* خلفيات المراحل ٢–٧ والغرف — كلها مرسومة بالكود (بيكسل) */
(function () {
  const { mk, rect, poly, disc, rng, layer, bahFlag, palm, W, H } = BG;
  const F = { clouds: .1, far: .2, mid: .45, near: .75 };

  function skyC(cols, deep) {
    const [c, x] = mk(W, H), bh = Math.ceil(290 / cols.length);
    cols.forEach((col, i) => rect(x, 0, i * bh, W, bh + 1, col)); rect(x, 0, 288, W, H - 288, deep); return [c, x];
  }
  function ridge(x, w, base, hMin, hMax, col, r, step) {
    const pts = []; for (let px = -step; px <= w + step; px += step) pts.push([px, base - hMin - r() * (hMax - hMin)]);
    pts.push([w + step, base + 2], [-step, base + 2]); poly(x, pts, col);
  }
  function softCloud(x, cx, cy, s, c1, c2) {
    rect(x, cx, cy, 70 * s, 12 * s, c1); rect(x, cx + 10 * s, cy - 9 * s, 30 * s, 11 * s, c1); rect(x, cx + 34 * s, cy - 5 * s, 24 * s, 8 * s, c1); rect(x, cx, cy + 10 * s, 70 * s, 3 * s, c2);
  }
  function cloudLayer(w, seed, c1, c2, yMin = 30, yRange = 90) {
    const [c, x] = mk(w, H), r = rng(seed); for (let i = 0; i < w / 230; i++) softCloud(x, 60 + i * 230 + r() * 80, yMin + r() * yRange, .8 + r() * .8, c1, c2); return c;
  }
  function pine(x, X, base, h, w, c1, c2, snow) {
    rect(x, X + w / 2 - 3, base - 12, 6, 12, '#4a3320'); const n = 4;
    for (let i = 0; i < n; i++) {
      const y0 = base - 8 - i * h / n * .78, tw = w * (1 - i * .2);
      poly(x, [[X + w / 2 - tw / 2, y0], [X + w / 2 + tw / 2, y0], [X + w / 2, y0 - h / n * 1.25]], i % 2 ? c2 : c1);
      if (snow) poly(x, [[X + w / 2 - tw * .3, y0 - h / n * .85], [X + w / 2 + tw * .3, y0 - h / n * .85], [X + w / 2, y0 - h / n * 1.25]], '#f4fbff');
    }
  }
  function roundTree(x, X, base, h, trunk, tr2, c1, c2, c3, k = 1) {
    rect(x, X - 7 * k, base - h, 14 * k, h, trunk); rect(x, X + 2 * k, base - h, 5 * k, h, tr2);
    disc(x, X, base - h - 6 * k, 38 * k, c1); disc(x, X - 28 * k, base - h + 8 * k, 28 * k, c1); disc(x, X + 30 * k, base - h + 6 * k, 30 * k, c1);
    disc(x, X - 10 * k, base - h - 14 * k, 26 * k, c2); disc(x, X - 28 * k, base - h + 2 * k, 16 * k, c2); disc(x, X - 14 * k, base - h - 20 * k, 12 * k, c3);
  }
  function crenel(x, X, Y, w, col, mw = 10, mh = 7, gap = 8) { for (let i = X; i + mw <= X + w; i += mw + gap) rect(x, i, Y - mh, mw, mh, col); }
  function brickLines(x, X, Y, w, h, col, r) {
    for (let yy = Y + 8; yy < Y + h; yy += 9) rect(x, X, yy, w, 1, col);
    for (let yy = Y; yy < Y + h; yy += 9) for (let xx = X + ((yy - Y) / 9 % 2 ? 7 : 0); xx < X + w; xx += 16) rect(x, xx, yy, 1, 9, col);
  }
  function arch(x, X, base, w, h, col) { rect(x, X, base - h + w / 2, w, h - w / 2, col); disc(x, X + w / 2, base - h + w / 2, w / 2, col); }

  /* ================= ٢: قلعة البحرين ================= */
  function fort(x, X, base) {
    poly(x, [[X - 50, base], [X + 10, base - 24], [X + 330, base - 24], [X + 390, base]], '#c1a064'); poly(x, [[X - 50, base], [X + 10, base - 24], [X + 40, base - 24], [X + 10, base]], '#d3b57a');
    const wall = '#d2b078', sh = '#b08c52', lt = '#e8cf98', bl = '#bf9d62', yb = base - 24;
    rect(x, X + 20, yb - 56, 300, 56, wall); rect(x, X + 20, yb - 56, 300, 4, lt); rect(x, X + 300, yb - 56, 20, 56, sh); brickLines(x, X + 20, yb - 52, 300, 52, bl); crenel(x, X + 20, yb - 56, 300, wall);
    for (const [tx, th, tw] of [[X + 4, 104, 46], [X + 296, 104, 46], [X + 96, 84, 40], [X + 206, 84, 40]]) {
      rect(x, tx, yb - th, tw, th, wall); rect(x, tx, yb - th, tw, 4, lt); rect(x, tx + tw - 9, yb - th, 9, th, sh); rect(x, tx, yb - th, 3, th, lt); brickLines(x, tx, yb - th + 4, tw, th - 4, bl); crenel(x, tx, yb - th, tw, wall, 9, 8, 6);
      rect(x, tx + tw / 2 - 2, yb - th + 24, 4, 14, '#3b2a18'); rect(x, tx + tw / 2 - 2, yb - th + 54, 4, 14, '#3b2a18');
    }
    rect(x, X + 140, yb - 128, 66, 128, wall); rect(x, X + 140, yb - 128, 66, 4, lt); rect(x, X + 197, yb - 128, 9, 128, sh); brickLines(x, X + 140, yb - 124, 66, 124, bl); crenel(x, X + 140, yb - 128, 66, wall, 10, 9, 6);
    arch(x, X + 155, yb, 36, 48, '#2b1d10'); arch(x, X + 160, yb, 26, 40, '#4a3320');
    rect(x, X + 169, yb - 150, 2, 22, '#5a4a38'); bahFlag(x, X + 171, yb - 150, 22, 13);
  }
  BG.register('qalat', function (levelW) {
    const [sky, sx] = skyC(['#6fb7ee', '#86c5f2', '#9dd1f5', '#b4dcf6', '#cce6f4', '#e1eeeb', '#f3efd8', '#f8e9c4', '#fbe2b2'], '#3d2c18');
    disc(sx, 120, 64, 44, '#fbe9b8'); disc(sx, 120, 64, 34, '#fff1c8'); disc(sx, 120, 64, 26, '#fff8dc');
    const clouds = cloudLayer(levelW * F.clouds + W + 80, 9, '#fff', '#f0e6d2');
    const fw = levelW * F.far + W + 80, [far, fx] = mk(fw, H), fr = rng(31);
    ridge(fx, fw, 266, 30, 70, '#d9c6a0', fr, 40); ridge(fx, fw, 268, 14, 36, '#cdb589', fr, 26);
    rect(fx, 0, 262, fw, 30, '#3f9fc9'); rect(fx, 0, 262, fw, 2, '#86cdea'); rect(fx, 0, 270, fw, 1, '#2f86b8');
    const mw = levelW * F.mid + W + 80, [mid, mx] = mk(mw, H), mr = rng(77);
    fort(mx, 240, 272);
    let px = 40; while (px < mw - 60) { if (px > 220 && px < 640) { px = 650; continue; } const k = mr(); if (k < .55) { palm(mx, px, 272, 70 + Math.floor(mr() * 30), (mr() - .5) * 12, mr); px += 38 + Math.floor(mr() * 40); } else if (k < .8) { const rw = 30 + Math.floor(mr() * 40); rect(mx, px, 246, rw, 26, '#c9a66b'); rect(mx, px + rw - 7, 246, 7, 26, '#a9884f'); crenel(mx, px, 246, rw, '#c9a66b', 8, 6, 6); px += rw + 20; } else { px += 60 + Math.floor(mr() * 80); if (mr() < .4) fort(mx, px, 272), px += 420; } }
    const nw = levelW * F.near + W + 80, [near, nx] = mk(nw, H), nr = rng(13); let qx = 100;
    while (qx < nw - 40) { const k = nr(); if (k < .5) palm(nx, qx, 284, 90 + Math.floor(nr() * 40), (nr() - .5) * 16, nr); else if (k < .8) { rect(nx, qx, 252, 12, 32, '#caa56a'); rect(nx, qx - 3, 248, 18, 6, '#dcbd84'); rect(nx, qx + 9, 252, 3, 32, '#a9884f'); } else { disc(nx, qx, 284, 10, '#6a8a3a'); disc(nx, qx + 12, 284, 7, '#7da048'); } qx += 140 + Math.floor(nr() * 160); }
    return { draw(ctx, cam, t) { ctx.drawImage(sky, 0, 0); layer(ctx, clouds, cam, F.clouds); layer(ctx, far, cam, F.far); ctx.fillStyle = '#c8ecf8'; for (let k = 0; k < 20; k++) { const sx = ((k * 97 - t * 7 - cam * .2) % (W + 60) + (W + 60)) % (W + 60) - 30; ctx.fillRect(Math.round(sx), 265 + (k * 7) % 12, 6 + (k % 3) * 3, 1); } layer(ctx, mid, cam, F.mid); layer(ctx, near, cam, F.near); } };
  });

  /* ================= ٣: الرفاع + الصخير ================= */
  function clockTower(x, X, base) {
    rect(x, X, base - 150, 38, 150, '#f4ead2'); rect(x, X + 30, base - 150, 8, 150, '#d6c8a6'); rect(x, X, base - 150, 3, 150, '#fff');
    for (const yy of [base - 40, base - 80, base - 118]) { arch(x, X + 10, yy + 22, 18, 26, '#8a5a30'); arch(x, X + 12, yy + 22, 14, 22, '#3a2a1a'); }
    rect(x, X - 6, base - 170, 50, 22, '#f4ead2'); rect(x, X - 6, base - 170, 50, 3, '#fff'); rect(x, X - 6, base - 152, 50, 3, '#c9b88e');
    disc(x, X + 19, base - 188, 22, '#d6c8a6'); disc(x, X + 19, base - 188, 19, '#fff'); disc(x, X + 19, base - 188, 17, '#fffdf4');
    rect(x, X + 18, base - 202, 2, 14, '#17304f'); rect(x, X + 19, base - 188, 11, 2, '#17304f'); for (const [dx, dy] of [[0, -16], [0, 16], [-16, 0], [16, 0]]) rect(x, X + 19 + dx - 1, base - 188 + dy - 1, 3, 3, '#17304f');
    poly(x, [[X - 4, base - 210], [X + 42, base - 210], [X + 19, base - 240]], '#2f9a8a'); rect(x, X + 18, base - 252, 2, 12, '#d6a21e'); disc(x, X + 19, base - 254, 3, '#f4c430');
  }
  function stands(x, X, base) {
    rect(x, X, base - 46, 240, 46, '#d8dce6'); rect(x, X, base - 46, 240, 3, '#fff'); rect(x, X + 220, base - 46, 20, 46, '#aab0c0');
    for (let i = 0; i < 4; i++) { rect(x, X + 6, base - 40 + i * 10, 228, 7, i % 2 ? '#d8202f' : '#fff'); }
    for (let i = 0; i < 40; i++) rect(x, X + 8 + i * 5.6, base - 40 + (i % 4) * 10, 3, 3, ['#2a6fc2', '#ffd24a', '#e8503a', '#3cb371'][i % 4]);
    poly(x, [[X - 14, base - 50], [X + 254, base - 50], [X + 240, base - 70], [X + 0, base - 80]], '#f4f4f8'); poly(x, [[X - 14, base - 50], [X + 254, base - 50], [X + 252, base - 54], [X - 12, base - 54]], '#d8202f');
    for (let i = 0; i < 6; i++) rect(x, X + 4 + i * 42, base - 50, 3, 50, '#9aa3b8');
  }
  function bicTower(x, X, base) {
    poly(x, [[X, base], [X + 70, base], [X + 70, base - 100], [X + 14, base - 134], [X, base - 120]], '#cfd6e2'); poly(x, [[X + 50, base], [X + 70, base], [X + 70, base - 100], [X + 50, base - 112]], '#9aa6bb');
    for (let i = 0; i < 6; i++) rect(x, X + 6, base - 100 + i * 14, 52, 7, '#2a6fc2'), rect(x, X + 6, base - 100 + i * 14, 52, 2, '#6fb0f0');
    poly(x, [[X + 14, base - 134], [X + 70, base - 100], [X + 70, base - 104], [X + 14, base - 140]], '#d8202f'); rect(x, X + 22, base - 160, 2, 24, '#5a6b7a');
  }
  function mast(x, X, base, h) { rect(x, X, base - h, 4, h, '#7d8798'); rect(x, X - 14, base - h - 10, 32, 12, '#e8ecf4'); for (let i = 0; i < 4; i++) rect(x, X - 12 + i * 8, base - h - 8, 5, 6, '#fff7b0'); }
  BG.register('riffa', function (levelW) {
    const [sky, sx] = skyC(['#3f9de6', '#52aeee', '#67bdf4', '#7ccaf9', '#93d6fc', '#a9e0fd', '#bfe8fe', '#d3f0ff', '#e6f7ff'], '#143a63');
    disc(sx, 540, 66, 40, '#c9ecff'); disc(sx, 540, 66, 30, '#fff6c8'); disc(sx, 540, 66, 24, '#ffe98a');
    const clouds = cloudLayer(levelW * F.clouds + W + 80, 21, '#fff', '#d4e9f8');
    const fw = levelW * F.far + W + 80, [far, fx] = mk(fw, H), fr = rng(5);
    ridge(fx, fw, 268, 8, 20, '#c9d8bf', fr, 60); let px = -10; while (px < fw) { const bw = 12 + Math.floor(fr() * 16), bh = 22 + Math.floor(fr() * 60); rect(fx, px, 270 - bh, bw, bh, '#b5cde2'); rect(fx, px, 270 - bh, 2, bh, '#c9ddee'); px += bw + Math.floor(fr() * 4); }
    rect(fx, 0, 268, fw, 24, '#9bbf86');
    const mw = levelW * F.mid + W + 80, [mid, mx] = mk(mw, H), mr = rng(44), split = mw * .5;
    px = 30; while (px < split - 60) { const k = mr(); if (k < .32) { const bw = 56 + Math.floor(mr() * 20); const bh = 34 + Math.floor(mr() * 22); rect(mx, px, 272 - bh, bw, bh, '#dfc088'); rect(mx, px, 272 - bh, bw, 3, '#f0dca8'); rect(mx, px + bw - 8, 275 - bh, 8, bh - 3, '#c9a468'); for (let wx = px + 8; wx < px + bw - 14; wx += 16) rect(mx, wx, 272 - bh + 12, 8, 11, '#3a2a1a'); px += bw + 10; } else if (k < .6) { clockTower(mx, px, 272); px += 110; } else if (k < .78) { palm(mx, px, 272, 80, (mr() - .5) * 10, mr); px += 50; } else px += 50 + Math.floor(mr() * 60); }
    rect(mx, split - 20, 262, mw, 10, '#9a9faa'); for (let i = split - 20; i < mw; i += 28) { rect(mx, i, 262, 14, 10, '#d8202f'); rect(mx, i + 14, 262, 14, 10, '#fff'); }
    px = split + 20; let kk = 0; while (px < mw - 100) { if (kk % 3 === 0) { stands(mx, px, 262); px += 270; } else if (kk % 3 === 1) { mast(mx, px, 262, 150); mast(mx, px + 60, 262, 170); px += 130; } else { bicTower(mx, px, 262); px += 110; } kk++; }
    const nw = levelW * F.near + W + 80, [near, nx] = mk(nw, H), nr = rng(15); px = 100; const nsplit = nw * .5;
    while (px < nw - 40) { if (px < nsplit) { if (nr() < .65) palm(nx, px, 284, 86 + Math.floor(nr() * 44), (nr() - .5) * 14, nr); else { rect(nx, px, 220, 3, 64, '#4d5b6a'); rect(nx, px - 8, 218, 14, 3, '#4d5b6a'); rect(nx, px - 9, 220, 6, 4, '#ffe38a'); } } else { rect(nx, px, 258, 3, 26, '#7d8798'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) rect(nx, px + 3 + i * 4, 258 + j * 4, 4, 4, (i + j) % 2 ? '#111' : '#fff'); } px += 150 + Math.floor(nr() * 150); }
    return { draw(ctx, cam, t) { ctx.drawImage(sky, 0, 0); layer(ctx, clouds, cam, F.clouds); layer(ctx, far, cam, F.far); layer(ctx, mid, cam, F.mid); layer(ctx, near, cam, F.near); } };
  });

  /* ================= ٤: جسر الملك فهد ================= */
  BG.register('causeway', function (levelW) {
    const [sky, sx] = skyC(['#3f58b4', '#5663c0', '#7570c6', '#9a7cc6', '#c488c0', '#ee94b0', '#fba49a', '#fdb98a', '#ffd290'], '#1c2a4f');
    disc(sx, 470, 262, 74, '#ffb070'); disc(sx, 470, 262, 56, '#ffc888'); disc(sx, 470, 262, 40, '#ffe0a0'); disc(sx, 470, 262, 30, '#fff0c4');
    const clouds = cloudLayer(levelW * F.clouds + W + 80, 3, '#ffd2c0', '#e9a8a8', 40, 110);
    const fw = levelW * F.far + W + 80, [far, fx] = mk(fw, H), fr = rng(8);
    rect(fx, 0, 246, fw, 50, '#4a5aa0'); ridge(fx, fw, 250, 4, 12, '#3a3a6a', fr, 18); let px = 0; while (px < fw) { const bw = 10 + Math.floor(fr() * 14), bh = 14 + Math.floor(fr() * 36); rect(fx, px, 250 - bh, bw, bh, '#33345e'); if (fr() > .5) rect(fx, px + 3, 250 - bh + 4, 3, 3, '#ffd870'); px += bw + 3; }
    rect(fx, 0, 252, fw, 40, '#5870b8'); rect(fx, 0, 252, fw, 2, '#ffb07a'); for (let i = 0; i < fw; i += 24) { rect(fx, i, 262 + (i / 24 % 3) * 6, 14, 2, '#ffbe90'); rect(fx, i + 8, 258 + (i / 24 % 2) * 14, 10, 1, '#9aa8e0'); }
    const mw = levelW * F.mid + W + 80, [mid, mx] = mk(mw, H), mr = rng(51);
    // سياج الجسر وأعمدة الإنارة
    rect(mx, 0, 246, mw, 3, '#d9dbe4'); for (let i = 0; i < mw; i += 14) rect(mx, i, 246, 3, 26, '#bfc2ce'); rect(mx, 0, 262, mw, 3, '#d9dbe4');
    px = 80; while (px < mw - 80) { rect(mx, px, 188, 4, 84, '#6b7385'); rect(mx, px - 14, 186, 34, 4, '#6b7385'); rect(mx, px - 16, 190, 10, 5, '#ffe9a0'); rect(mx, px + 16, 190, 10, 5, '#ffe9a0'); px += 120; }
    function bridgeTower(X) { rect(mx, X, 60, 34, 212, '#c9cbd4'); rect(mx, X + 26, 60, 8, 212, '#a2a6b4'); rect(mx, X, 60, 3, 212, '#e6e8ee'); disc(mx, X + 17, 52, 34, '#d6d8e0'); disc(mx, X + 17, 52, 26, '#7fa8d8'); rect(mx, X + 4, 52, 26, 3, '#5a82b8'); rect(mx, X + 16, 4, 2, 20, '#5a6070'); bahFlag(mx, X + 18, 4, 22, 13); for (let i = 0; i < 5; i++) rect(mx, X + 6, 96 + i * 36, 22, 8, '#8fa8c8'); }
    bridgeTower(mw * .3); bridgeTower(mw * .66);
    const nw = levelW * F.near + W + 80, [near, nx] = mk(nw, H), nr = rng(4); px = 60; while (px < nw - 40) { rect(nx, px, 262, 8, 22, '#e8503a'); rect(nx, px, 262, 8, 6, '#fff'); rect(nx, px - 2, 284, 12, 2, '#444'); px += 170 + Math.floor(nr() * 140); }
    return { draw(ctx, cam, t) { ctx.drawImage(sky, 0, 0); layer(ctx, clouds, cam, F.clouds); layer(ctx, far, cam, F.far); layer(ctx, mid, cam, F.mid); layer(ctx, near, cam, F.near); ctx.fillStyle = 'rgba(255,214,150,.5)'; for (let k = 0; k < 16; k++) { const sx2 = ((k * 61 - t * 12 - cam * .2) % (W + 60) + (W + 60)) % (W + 60) - 30; ctx.fillRect(Math.round(sx2), 256 + (k * 5) % 18, 8 + (k % 3) * 4, 1); } } };
  });

  /* ================= ٥: الغابة ================= */
  BG.register('forest', function (levelW) {
    const [sky, sx] = skyC(['#1b4a56', '#215a5e', '#2a6c66', '#357e70', '#43907a', '#56a284', '#6cb48c', '#86c694', '#a3d8a0'], '#0d2a1c');
    disc(sx, 500, 70, 36, '#bfe9c8'); disc(sx, 500, 70, 28, '#e8fbd8');
    const clouds = cloudLayer(levelW * F.clouds + W + 80, 17, '#9fd2b4', '#7fb898', 40, 80);
    const fw = levelW * F.far + W + 80, [far, fx] = mk(fw, H), fr = rng(2);
    ridge(fx, fw, 270, 40, 90, '#2d6b52', fr, 22); ridge(fx, fw, 272, 24, 60, '#245a45', fr, 18);
    const mw = levelW * F.mid + W + 80, [mid, mx] = mk(mw, H), mr = rng(66); let px = 30;
    while (px < mw - 40) { roundTree(mx, px, 272, 90 + Math.floor(mr() * 70), '#5a3a22', '#3e2616', '#1f6a3a', '#2c8a48', '#4fb060', 1); if (mr() < .3) { rect(mx, px + 46, 262, 4, 10, '#e8e0cf'); disc(mx, px + 48, 262, 8, '#d8442c'); disc(mx, px + 46, 260, 3, '#fff'); } px += 70 + Math.floor(mr() * 80); }
    const nw = levelW * F.near + W + 80, [near, nx] = mk(nw, H), nr = rng(9); px = 80;
    while (px < nw - 40) { const k = nr(); if (k < .6) { for (let a = -3; a <= 3; a++) { const L = 26 + Math.floor(nr() * 12); for (let s = 0; s <= 1; s += .08) { const fx2 = px + a * 7 * s * 2.2, fy = 284 - L * s * 1.2 + (s * s) * 8 * Math.abs(a); rect(nx, fx2 - 2, fy, 4, 4, s < .5 ? '#1c7a32' : '#3fae47'); } } } else { rect(nx, px, 262, 10, 24, '#4a3320'); disc(nx, px + 5, 262, 16, '#2c8a48'); disc(nx, px + 2, 258, 8, '#4fb060'); } px += 120 + Math.floor(nr() * 160); }
    // لحاء وأوراق متدلية من الأعلى
    const [top, tx] = mk(W, H); for (let i = 0; i < W; i += 22) { const L = 12 + (i * 7) % 26; rect(tx, i, 0, 3, L, '#1c5a2c'); disc(tx, i + 1, L, 3, '#2c8a48'); }
    return { draw(ctx, cam, t) { ctx.drawImage(sky, 0, 0); layer(ctx, clouds, cam, F.clouds); layer(ctx, far, cam, F.far); layer(ctx, mid, cam, F.mid); ctx.fillStyle = 'rgba(160,240,190,.08)'; ctx.fillRect(0, 150, W, 140); layer(ctx, near, cam, F.near); ctx.drawImage(top, 0, 0); for (let k = 0; k < 18; k++) { const fx2 = ((k * 83 + Math.sin(t * .6 + k) * 20 - cam * .5) % (W + 40) + W + 40) % (W + 40) - 20, fy = 150 + (k * 37) % 120 + Math.sin(t * 1.3 + k * 2) * 12, a = .5 + .5 * Math.sin(t * 3 + k); ctx.fillStyle = `rgba(255,240,130,${a * .9})`; ctx.fillRect(Math.round(fx2), Math.round(fy), 3, 3); ctx.fillStyle = `rgba(255,240,130,${a * .3})`; ctx.fillRect(Math.round(fx2) - 1, Math.round(fy) - 1, 5, 5); } } };
  });

  /* ================= ٦: الثلج والقلعة المظلمة ================= */
  function darkCastle(x, X, base) {
    const wall = '#2c2744', sh = '#1d1930', lt = '#3c3660';
    rect(x, X, base - 70, 280, 70, wall); rect(x, X + 250, base - 70, 30, 70, sh); crenel(x, X, base - 70, 280, wall, 12, 9, 8); brickLines(x, X, base - 66, 280, 66, sh, null);
    for (const [tx, th, tw] of [[X - 10, 150, 50], [X + 240, 150, 50], [X + 110, 190, 60]]) {
      rect(x, tx, base - th, tw, th, wall); rect(x, tx + tw - 10, base - th, 10, th, sh); rect(x, tx, base - th, 3, th, lt); poly(x, [[tx - 5, base - th], [tx + tw + 5, base - th], [tx + tw / 2, base - th - 46]], '#14102a');
      for (let yy = base - th + 24; yy < base - 20; yy += 36) { arch(x, tx + tw / 2 - 5, yy + 20, 10, 20, '#ffd870'); arch(x, tx + tw / 2 - 3, yy + 20, 6, 14, '#ffef9a'); }
      rect(x, tx + tw / 2 - 1, base - th - 62, 2, 18, '#6b5a8a'); poly(x, [[tx + tw / 2 + 1, base - th - 62], [tx + tw / 2 + 16, base - th - 56], [tx + tw / 2 + 1, base - th - 50]], '#7d2a8a');
    }
    arch(x, X + 120, base, 40, 50, '#0c0a18'); arch(x, X + 126, base, 28, 42, '#241d40');
  }
  BG.register('snow', function (levelW) {
    const [sky, sx] = skyC(['#101a3f', '#16245a', '#1d3070', '#25407f', '#2f5290', '#3d66a0', '#5b84b4', '#8aa9c8', '#b6c8dc'], '#0a1230');
    const sr = rng(3); for (let i = 0; i < 80; i++) rect(sx, sr() * W, sr() * 170, 2, 2, i % 5 ? '#cfe0ff' : '#fff'); disc(sx, 120, 70, 30, '#dfeaff'); disc(sx, 120, 70, 24, '#f4f8ff'); disc(sx, 130, 66, 22, '#16245a');
    const fw = levelW * F.far + W + 80, [far, fx] = mk(fw, H), fr = rng(6); let px = -20;
    while (px < fw) { const mw2 = 90 + Math.floor(fr() * 90), mh = 70 + Math.floor(fr() * 90); poly(fx, [[px, 272], [px + mw2 / 2, 272 - mh], [px + mw2, 272]], '#4a6a9c'); poly(fx, [[px + mw2 * .5, 272 - mh], [px + mw2, 272], [px + mw2 * .62, 272]], '#3a5684'); poly(fx, [[px + mw2 * .5 - mw2 * .17, 272 - mh * .66], [px + mw2 / 2, 272 - mh], [px + mw2 * .5 + mw2 * .17, 272 - mh * .66], [px + mw2 * .5 + mw2 * .06, 272 - mh * .72], [px + mw2 * .5, 272 - mh * .6], [px + mw2 * .5 - mw2 * .06, 272 - mh * .72]], '#f1f7ff'); px += mw2 * .7; }
    rect(fx, 0, 268, fw, 24, '#dfe9f4');
    const mw = levelW * F.mid + W + 80, [mid, mx] = mk(mw, H), mr = rng(14), split = mw * .55; px = 20;
    while (px < split) { pine(mx, px, 272, 80 + Math.floor(mr() * 60), 44, '#1f5a55', '#2a6e62', true); px += 36 + Math.floor(mr() * 50); }
    px = split + 40; while (px < mw - 120) { darkCastle(mx, px, 272); px += 330 + Math.floor(mr() * 120); }
    rect(mx, 0, 270, mw, 10, '#f4fbff');
    const nw = levelW * F.near + W + 80, [near, nx] = mk(nw, H), nr = rng(19); px = 90;
    while (px < nw - 40) { const k = nr(); if (k < .5) { for (let i = 0; i < 3; i++) { const ih = 22 + Math.floor(nr() * 30); poly(nx, [[px + i * 9, 284], [px + i * 9 + 5, 284 - ih], [px + i * 9 + 10, 284]], i % 2 ? '#8fd0f0' : '#b6e6ff'); } } else { disc(nx, px, 286, 16, '#dfeaf6'); disc(nx, px + 14, 286, 11, '#f4fbff'); } px += 130 + Math.floor(nr() * 170); }
    return { draw(ctx, cam, t) { ctx.drawImage(sky, 0, 0); layer(ctx, far, cam, F.far); layer(ctx, mid, cam, F.mid); layer(ctx, near, cam, F.near); ctx.fillStyle = '#fff'; for (let k = 0; k < 70; k++) { const f = .5 + (k % 4) * .35, fx2 = ((k * 53 + t * 18 * f + Math.sin(t + k) * 10 - cam * .3 * f) % (W + 20) + W + 20) % (W + 20) - 10, fy = ((k * 41 + t * (40 + (k % 5) * 14)) % (H + 20)) - 10; ctx.fillRect(Math.round(fx2), Math.round(fy), f > 1 ? 3 : 2, f > 1 ? 3 : 2); } } };
  });

  /* ================= ٧: البركان / عرين جهلان ================= */
  BG.register('volcano', function (levelW) {
    const [sky, sx] = skyC(['#1c0612', '#2e0a18', '#44101c', '#5e1820', '#7c2420', '#a03422', '#c8512a', '#e8742c', '#f8a038'], '#120408');
    const clouds = cloudLayer(levelW * F.clouds + W + 80, 12, '#4a2a30', '#2e1820', 30, 80);
    const fw = levelW * F.far + W + 80, [far, fx] = mk(fw, H), fr = rng(23);
    // البركان الكبير
    function volcano(X) { poly(fx, [[X, 272], [X + 120, 120], [X + 220, 120], [X + 340, 272]], '#2b1418'); poly(fx, [[X + 120, 120], [X + 220, 120], [X + 250, 150], [X + 90, 150]], '#3a1c1e'); rect(fx, X + 120, 116, 100, 6, '#ff7a1a'); rect(fx, X + 130, 112, 80, 6, '#ffd24a'); poly(fx, [[X + 150, 122], [X + 170, 122], [X + 160, 200], [X + 130, 272], [X + 118, 272], [X + 148, 190]], '#ff6a14'); poly(fx, [[X + 190, 122], [X + 206, 122], [X + 230, 220], [X + 250, 272], [X + 232, 272], [X + 204, 210]], '#ff8a24'); }
    ridge(fx, fw, 272, 30, 80, '#3a1820', fr, 34); let px = 60; while (px < fw - 340) { volcano(px); px += 700 + Math.floor(fr() * 300); }
    rect(fx, 0, 268, fw, 24, '#2a1016');
    const mw = levelW * F.mid + W + 80, [mid, mx] = mk(mw, H), mr = rng(88); px = 20;
    while (px < mw - 20) { const ph = 40 + Math.floor(mr() * 90), pw = 24 + Math.floor(mr() * 30); poly(mx, [[px, 272], [px + pw * .3, 272 - ph], [px + pw * .6, 272 - ph * .8], [px + pw, 272]], '#2a1218'); poly(mx, [[px + pw * .6, 272 - ph * .8], [px + pw, 272], [px + pw * .7, 272]], '#1a0a10'); if (mr() < .6) rect(mx, px + pw * .3, 272 - ph * .6, 2, ph * .4, '#ff7a1a'); px += pw + 6 + Math.floor(mr() * 30); }
    // القاعة الأخيرة: بوابة العرين
    const hx = mw - 520; rect(mx, hx, 110, 480, 162, '#1a0a16'); rect(mx, hx, 110, 480, 6, '#3a1830'); for (let i = 0; i < 6; i++) { rect(mx, hx + 20 + i * 78, 110, 20, 162, '#2a1226'); rect(mx, hx + 20 + i * 78, 110, 3, 162, '#4a2040'); }
    for (let i = 0; i < 5; i++) { rect(mx, hx + 50 + i * 78, 140, 12, 30, '#e8742c'); rect(mx, hx + 53 + i * 78, 144, 6, 22, '#ffd24a'); poly(mx, [[hx + 40 + i * 78, 94], [hx + 72 + i * 78, 94], [hx + 56 + i * 78, 70]], '#7d2a8a'); }
    for (let i = 0; i < 5; i++) { poly(mx, [[hx + 24 + i * 100, 40], [hx + 60 + i * 100, 40], [hx + 42 + i * 100, 100]], '#5a1830'); rect(mx, hx + 40 + i * 100, 100, 4, 8, '#ffd24a'); }
    const nw = levelW * F.near + W + 80, [near, nx] = mk(nw, H), nr = rng(33); px = 70;
    while (px < nw - 40) { const k = nr(); for (let i = 0; i < 3; i++) { const ih = 20 + Math.floor(nr() * 36); poly(nx, [[px + i * 10, 288], [px + i * 10 + 5, 288 - ih], [px + i * 10 + 10, 288]], '#14080c'); } if (k < .4) { rect(nx, px + 36, 284, 14, 6, '#ff7a1a'); } px += 110 + Math.floor(nr() * 150); }
    return { draw(ctx, cam, t) { ctx.drawImage(sky, 0, 0); layer(ctx, clouds, cam, F.clouds); layer(ctx, far, cam, F.far); const g = .12 + .06 * Math.sin(t * 3); ctx.fillStyle = `rgba(255,120,30,${g})`; ctx.fillRect(0, 100, W, 190); layer(ctx, mid, cam, F.mid); layer(ctx, near, cam, F.near); for (let k = 0; k < 50; k++) { const f = .5 + (k % 3) * .4, ex = ((k * 59 + Math.sin(t * .8 + k) * 18 - cam * .35 * f) % (W + 20) + W + 20) % (W + 20) - 10, ey = H - (((k * 37) + t * (30 + (k % 4) * 14)) % (H + 20)); ctx.fillStyle = k % 3 ? '#ff9a2a' : '#ffd24a'; ctx.fillRect(Math.round(ex), Math.round(ey), 2, 2); } } };
  });

  /* ================= غرف: صف مدرسي + كهف ================= */
  BG.register('class', function () {
    const [c, x] = mk(W, H);
    rect(x, 0, 0, W, 290, '#f1e3c0'); rect(x, 0, 190, W, 100, '#cfa86a'); rect(x, 0, 188, W, 4, '#8a5a30'); for (let i = 0; i < W; i += 40) rect(x, i, 192, 1, 98, '#b98e54');
    for (let i = 0; i < 4; i++) { const wx = 30 + i * 160; rect(x, wx - 4, 38, 78, 110, '#8a5a30'); rect(x, wx, 42, 70, 102, '#9fd6f6'); rect(x, wx, 42, 70, 40, '#b8e2fa'); rect(x, wx + 33, 42, 4, 102, '#8a5a30'); rect(x, wx, 90, 70, 4, '#8a5a30'); disc(x, wx + 50, 62, 10, '#fff'); }
    rect(x, 215, 52, 210, 110, '#6a4423'); rect(x, 221, 58, 198, 98, '#1f4a3a'); rect(x, 221, 58, 198, 4, '#2a6a52'); rect(x, 215, 160, 210, 7, '#8a5a30');
    const chalk = '#e8f0e8'; for (let i = 0; i < 5; i++) rect(x, 236 + i * 34, 80 + (i % 2) * 6, 22, 3, chalk); rect(x, 236, 112, 150, 3, chalk); rect(x, 236, 128, 90, 3, chalk);
    rect(x, 40, 232, 90, 8, '#6a4423'); rect(x, 44, 240, 6, 46, '#4a2e17'); rect(x, 120, 240, 6, 46, '#4a2e17'); rect(x, 520, 232, 90, 8, '#6a4423'); rect(x, 524, 240, 6, 46, '#4a2e17'); rect(x, 600, 240, 6, 46, '#4a2e17');
    disc(x, 592, 40, 18, '#8a5a30'); disc(x, 592, 40, 15, '#fff8e8'); rect(x, 591, 28, 2, 12, '#17304f'); rect(x, 592, 40, 8, 2, '#17304f');
    rect(x, 0, 288, W, 72, '#6e4421');
    return { draw(ctx, cam) { ctx.drawImage(c, -Math.round(cam * .3) % W, 0); ctx.drawImage(c, W - Math.round(cam * .3) % W, 0); } };
  });
  BG.register('cave', function (levelW) {
    const [c, x] = mk(W, H); const r = rng(5);
    for (let i = 0; i < 9; i++) rect(x, 0, i * 36, W, 37, ['#120a2a', '#170d34', '#1c1040', '#211450', '#26185c', '#2b1c66', '#301f70', '#35237a', '#3a2784'][i]);
    for (let i = 0; i < W; i += 30) { const h = 20 + (i * 13) % 50; poly(x, [[i, 0], [i + 30, 0], [i + 15, h]], '#0d0620'); }
    for (let i = 0; i < 10; i++) { const cx = 20 + r() * (W - 40), cy = 200 + r() * 70, h = 24 + r() * 26; poly(x, [[cx - 7, 288], [cx, 288 - h], [cx + 7, 288]], i % 2 ? '#7a5ad8' : '#5ad8c8'); poly(x, [[cx, 288 - h], [cx + 7, 288], [cx + 2, 288]], i % 2 ? '#5a3ab0' : '#32a898'); }
    rect(x, 0, 288, W, 72, '#0d0620');
    return { draw(ctx, cam, t) { ctx.drawImage(c, -Math.round(cam * .3) % W, 0); ctx.drawImage(c, W - Math.round(cam * .3) % W, 0); ctx.fillStyle = '#c9b8ff'; for (let k = 0; k < 20; k++) { const a = .4 + .6 * Math.abs(Math.sin(t * 1.5 + k)); ctx.globalAlpha = a; ctx.fillRect((k * 71) % W, 60 + (k * 43) % 200, 2, 2); } ctx.globalAlpha = 1; } };
  });

  /* ================= غرف إضافية: قبو + ممر مظلم + مكتبة ================= */
  BG.register('basement', function () {
    const [c, x] = mk(W, H), r = rng(21);
    rect(x, 0, 0, W, 290, '#242029'); for (let yy = 0; yy < 290; yy += 18) { rect(x, 0, yy, W, 1, '#17141c'); for (let xx = ((yy / 18) % 2) * 20; xx < W; xx += 40) rect(x, xx, yy, 1, 18, '#17141c'); }
    for (let i = 0; i < 70; i++) rect(x, (r() * W) | 0, (r() * 280) | 0, 8 + (r() * 14 | 0), 6, r() > .5 ? '#2c2832' : '#1d1a22');
    rect(x, 0, 18, W, 12, '#4a4750'); rect(x, 0, 18, W, 3, '#7a7782'); rect(x, 0, 28, W, 2, '#26232a'); for (let i = 30; i < W; i += 120) { rect(x, i, 14, 8, 20, '#5a5760'); rect(x, i, 14, 8, 3, '#8a8792'); }
    rect(x, 0, 60, 8, 230, '#4a4750'); rect(x, 2, 60, 2, 230, '#7a7782'); rect(x, W - 10, 40, 8, 250, '#4a4750');
    poly(x, [[0, 0], [70, 0], [0, 70]], 'rgba(200,200,210,.18)'); poly(x, [[W, 0], [W - 60, 0], [W, 60]], 'rgba(200,200,210,.18)');
    for (const bx of [70, 360, 560]) { rect(x, bx, 232, 44, 58, '#6a4a2a'); rect(x, bx, 232, 44, 4, '#8a6a3a'); rect(x, bx, 250, 44, 3, '#3a2a16'); rect(x, bx, 272, 44, 3, '#3a2a16'); rect(x, bx + 4, 236, 6, 52, '#8a6a3a'); }
    rect(x, 200, 244, 54, 46, '#8a6a3a'); rect(x, 200, 244, 54, 3, '#a8843e'); rect(x, 226, 244, 3, 46, '#5a421e'); rect(x, 200, 266, 54, 3, '#5a421e');
    rect(x, 430, 120, 64, 110, '#3a2a18'); rect(x, 434, 124, 56, 102, '#2a1c0e'); rect(x, 458, 124, 4, 102, '#4a3820'); disc(x, 482, 178, 4, '#c8a050');
    rect(x, 0, 288, W, 72, '#17141c');
    return { draw(ctx, cam, t) {
      ctx.drawImage(c, -Math.round(cam * .3) % W, 0); ctx.drawImage(c, W - Math.round(cam * .3) % W, 0);
      for (const lx of [120, 330, 560]) { const sx = ((lx - cam * .3) % (W * 2) + W * 2) % (W * 2) - 60; const fl = .75 + .25 * Math.sin(t * 7 + lx), fz = Math.sin(t * 2.3 + lx) > .93 ? .4 : 1; ctx.fillStyle = '#2a2a2a'; ctx.fillRect(sx + 8, 30, 2, 36); ctx.fillStyle = 'rgba(255,214,120,' + (.16 * fl * fz) + ')'; ctx.beginPath(); ctx.arc(sx + 9, 72, 62, 0, 7); ctx.fill(); ctx.fillStyle = fz < 1 ? '#8a7a4a' : '#ffe6a0'; ctx.fillRect(sx + 4, 66, 10, 10); }
      ctx.fillStyle = '#b8b0a0'; for (let k = 0; k < 24; k++) { ctx.globalAlpha = .25 + .3 * Math.abs(Math.sin(t * .8 + k)); ctx.fillRect(((k * 53 + t * 6) % W), 40 + (k * 37) % 230, 1, 1); } ctx.globalAlpha = 1;
    } };
  });
  BG.register('dark', function () {
    const [c, x] = mk(W, H), r = rng(33);
    rect(x, 0, 0, W, 290, '#06060f'); for (let i = 0; i < 6; i++) rect(x, 0, 150 + i * 23, W, 24, ['#080814', '#0a0a18', '#0c0c1c', '#0e0e20', '#101024', '#121228'][i]);
    for (let i = 0; i < W; i += 26) { const h = 16 + (i * 17) % 60; poly(x, [[i, 0], [i + 26, 0], [i + 13, h]], '#030308'); }
    for (let i = 0; i < 12; i++) { const cx = 10 + r() * (W - 20), h = 14 + r() * 24; poly(x, [[cx - 6, 288], [cx, 288 - h], [cx + 6, 288]], '#14243a'); }
    rect(x, 0, 288, W, 72, '#030308');
    const eyes = []; for (let i = 0; i < 9; i++) eyes.push([30 + r() * (W - 60), 150 + r() * 120, r() * 6, r() > .5 ? '#ffd24a' : '#ff5a4a']);
    const shr = []; for (let i = 0; i < 8; i++) shr.push([20 + r() * (W - 40), 282 - (r() * 10 | 0)]);
    return { draw(ctx, cam, t) {
      ctx.drawImage(c, -Math.round(cam * .3) % W, 0); ctx.drawImage(c, W - Math.round(cam * .3) % W, 0);
      for (const [ex, ey, ph, col] of eyes) { const bl = Math.sin(t * .9 + ph); if (bl < .85) { const sx = ((ex - cam * .3) % W + W) % W; ctx.fillStyle = col; ctx.fillRect(sx, ey, 4, 3); ctx.fillRect(sx + 9, ey, 4, 3); } }
      for (const [mx, my] of shr) { const sx = ((mx - cam * .3) % W + W) % W, g = .5 + .5 * Math.sin(t * 2 + mx); ctx.fillStyle = 'rgba(90,240,220,' + (.18 + .15 * g) + ')'; ctx.beginPath(); ctx.arc(sx + 5, my - 6, 20, 0, 7); ctx.fill(); ctx.fillStyle = '#5af0dc'; ctx.fillRect(sx, my - 8, 10, 5); ctx.fillStyle = '#a8fff0'; ctx.fillRect(sx + 1, my - 8, 4, 2); ctx.fillStyle = '#2a5a70'; ctx.fillRect(sx + 4, my - 3, 3, 6); }
    } };
  });
  BG.register('library', function () {
    const [c, x] = mk(W, H), r = rng(44);
    rect(x, 0, 0, W, 290, '#5a3a22'); for (let i = 0; i < W; i += 40) rect(x, i, 0, 2, 290, '#4a2e18'); rect(x, 0, 0, W, 14, '#3a2412'); rect(x, 0, 14, W, 3, '#8a5a30');
    const cols = ['#c0392b', '#2a6fc2', '#e8b83a', '#2f9e44', '#8a5ad8', '#e8e0c8', '#d8702a', '#1f7a7a'];
    for (const sx of [14, 220, 430]) {
      rect(x, sx, 40, 176, 250, '#3a2412'); rect(x, sx + 6, 46, 164, 238, '#2a190c');
      for (let row = 0; row < 5; row++) { const sy = 50 + row * 46; let bx = sx + 8; while (bx < sx + 164) { const w = 6 + (r() * 7 | 0), h = 28 + (r() * 14 | 0); rect(x, bx, sy + 40 - h, w, h, cols[(r() * 8) | 0]); rect(x, bx, sy + 40 - h, 1, h, 'rgba(255,255,255,.25)'); bx += w + 1; if (r() < .08) bx += 10; } rect(x, sx + 6, sy + 40, 164, 6, '#6a4628'); }
    }
    rect(x, 398, 40, 16, 250, '#6a4628'); rect(x, 402, 40, 3, 250, '#8a5a30'); for (let i = 0; i < 9; i++) rect(x, 396, 60 + i * 26, 20, 3, '#8a5a30');
    disc(x, 124, 262, 0, '#000'); rect(x, 600, 200, 30, 4, '#c8a050'); disc(x, 615, 188, 14, '#2a6fc2'); disc(x, 612, 184, 6, '#3a8ae0'); rect(x, 614, 202, 3, 18, '#c8a050'); rect(x, 606, 220, 20, 4, '#c8a050');
    rect(x, 0, 288, W, 72, '#3a2412');
    return { draw(ctx, cam, t) {
      ctx.drawImage(c, -Math.round(cam * .3) % W, 0); ctx.drawImage(c, W - Math.round(cam * .3) % W, 0);
      ctx.fillStyle = '#fff6d0'; for (let k = 0; k < 18; k++) { ctx.globalAlpha = .2 + .3 * Math.abs(Math.sin(t * .7 + k)); ctx.fillRect(((k * 61 + t * 5) % W), 30 + (k * 41) % 250, 1, 1); } ctx.globalAlpha = 1;
      for (const lx of [200, 410]) { const sx = ((lx - cam * .3) % W + W) % W, fl = .8 + .2 * Math.sin(t * 8 + lx); ctx.fillStyle = 'rgba(255,220,130,' + (.14 * fl) + ')'; ctx.beginPath(); ctx.arc(sx, 40, 70, 0, 7); ctx.fill(); }
    } };
  });

  /* ================= قاع البحر ================= */
  BG.register('sea', function (levelW) {
    const [c, x] = mk(W, H), r = rng(55);
    const bands = ['#2a8fd0', '#2784c6', '#2479bb', '#216eb0', '#1e63a5', '#1b589a', '#184e8f', '#154484', '#123a79']; bands.forEach((col, i) => rect(x, 0, i * 40, W, 41, col));
    ridge(x, W, 290, 20, 60, '#17508a', r, 40); ridge(x, W, 290, 10, 34, '#1a5f9c', r, 28);
    for (let i = 0; i < 8; i++) { const wx = 20 + i * 85 + r() * 30, wh = 40 + r() * 50; for (let k = 0; k < wh; k += 6) rect(x, wx + Math.round(Math.sin(k * .2 + i) * 4), 290 - k, 4, 7, i % 2 ? '#2a9a6a' : '#32b07a'); }
    for (let i = 0; i < 6; i++) { const cx = 30 + i * 110 + r() * 40, cy = 290; poly(x, [[cx - 14, cy], [cx - 8, cy - 26], [cx - 2, cy - 12], [cx + 4, cy - 34], [cx + 10, cy - 14], [cx + 16, cy]], i % 2 ? '#d8586a' : '#e8805a'); }
    rect(x, 0, 288, W, 72, '#1a3a68');
    const fish = []; for (let i = 0; i < 7; i++) fish.push([r() * W, 40 + r() * 200, .3 + r() * .5, 14 + (r() * 10 | 0), ['#ffd24a', '#ff8a4a', '#9ae0ff'][i % 3]]);
    return { draw(ctx, cam, t) {
      ctx.drawImage(c, -Math.round(cam * .25) % W, 0); ctx.drawImage(c, W - Math.round(cam * .25) % W, 0);
      for (const [fx, fy, sp, sz, col] of fish) { const px = ((fx + t * 30 * sp - cam * .35) % (W + 80) + W + 80) % (W + 80) - 40, py = fy + Math.sin(t * 2 + fx) * 6; ctx.fillStyle = col; ctx.fillRect(px, py, sz, sz * .5); ctx.fillRect(px - 5, py + 2, 6, sz * .3); ctx.fillStyle = '#10213a'; ctx.fillRect(px + sz - 4, py + 2, 2, 2); }
    } };
  });

  /* ================= مبانٍ نهاية المراحل ================= */
  const GATES = {
    fort: { wall: '#d2b078', sh: '#b08c52', trim: '#f2dfaa', glass: '#4a3320', glassL: '#7a5a38', roof: 'crenel', door: '#2b1d10', col: '#e8cf98' },
    stadium: { wall: '#f0f0f4', sh: '#c9ccd6', trim: '#d8202f', glass: '#2a6fc2', glassL: '#7fb8f0', roof: 'flat', door: '#1f2a44', col: '#fff' },
    border: { wall: '#e8e8ee', sh: '#b9bdc9', trim: '#2a6fc2', glass: '#3a7fc8', glassL: '#9fd0f8', roof: 'flat', door: '#1f2a44', col: '#fff' },
    hut: { wall: '#8a5a30', sh: '#6a4020', trim: '#c9a05a', glass: '#e8b83a', glassL: '#fff0a0', roof: 'pointed', door: '#2a1808', col: '#a8723c' },
    ice: { wall: '#9ab8e0', sh: '#7090c0', trim: '#e6f4ff', glass: '#6ab0e8', glassL: '#d8f4ff', roof: 'pointed', door: '#16224a', col: '#c4daf4' }
  };
  function gate(ctx, X, gy, open, kind) {
    const g = GATES[kind] || GATES.fort, x = ctx, w = 230, h = 214, top = gy - h, R = rect;
    R(x, X, top, w, h, g.wall); R(x, X, top, w, 6, g.col); R(x, X + w - 14, top, 14, h, g.sh); R(x, X, top, 3, h, g.sh);
    if (kind === 'fort' || kind === 'hut' || kind === 'ice') for (let yy = top + 12; yy < gy - 10; yy += 14) R(x, X + 4, yy, w - 8, 1, g.sh);
    if (g.roof === 'crenel') { for (let i = X; i < X + w - 14; i += 26) R(x, i, top - 12, 16, 12, g.wall), R(x, i, top - 12, 16, 3, g.col); }
    if (g.roof === 'pointed') poly(x, [[X - 10, top], [X + w + 10, top], [X + w / 2, top - 70]], kind === 'ice' ? '#5a7ab0' : '#4a2e17');
    if (g.roof === 'flat') { R(x, X - 8, top - 8, w + 16, 12, g.trim); R(x, X - 8, top + 4, w + 16, 3, g.sh); }
    for (let i = 0; i < 4; i++) { R(x, X + 26 + i * 46, top + 40, 26, 46, g.glass); R(x, X + 28 + i * 46, top + 42, 8, 42, g.glassL); R(x, X + 26 + i * 46, top + 40, 26, 3, g.trim); }
    for (let i = 0; i < 4; i++) { R(x, X + 26 + i * 46, top + 100, 26, 30, g.glass); R(x, X + 28 + i * 46, top + 102, 8, 26, g.glassL); }
    R(x, X + 74, gy - 74, 82, 74, g.sh); R(x, X + 70, gy - 78, 90, 6, g.trim);
    R(x, X + 80, gy - 66, 70, 66, open ? '#fff2b0' : g.door);
    if (open) { R(x, X + 90, gy - 66, 50, 66, '#ffe27a'); R(x, X + 100, gy - 66, 30, 66, '#fff6c8'); } else { R(x, X + 114, gy - 66, 2, 66, '#000'); R(x, X + 108, gy - 34, 4, 6, '#d6a21e'); R(x, X + 119, gy - 34, 4, 6, '#d6a21e'); }
    R(x, X + 60, gy - 80, 8, 80, g.trim); R(x, X + 162, gy - 80, 8, 80, g.trim);
    const fy = g.roof === 'pointed' ? top - 106 : g.roof === 'crenel' ? top - 48 : top - 44; R(x, X + 114, fy, 3, g.roof === 'pointed' ? 40 : 36, '#5a6b7a'); BG.bahFlag(x, X + 117, fy, 34, 20);
  }
  /* ===== مصعد زجاجي (نهاية مرحلة البحر) ===== */
  function liftBack(ctx, X, gy, open) {
    const R = (x, y, w, h, c) => rect(ctx, x, y, w, h, c), L = BG.lift || { rise: 0, door: 0 }, steel = '#a9b8cc', dk = '#56677d';
    ctx.globalAlpha = .2; R(X + 58, -60, 112, gy + 60, '#cfeeff'); ctx.globalAlpha = 1;
    for (let yy = gy - 70; yy > -60; yy -= 70) R(X + 58, yy, 112, 3, 'rgba(210,235,255,.55)');
    R(X + 42, -60, 14, gy + 60, steel); R(X + 42, -60, 3, gy + 60, '#d8e4f2'); R(X + 53, -60, 3, gy + 60, dk);
    R(X + 172, -60, 14, gy + 60, steel); R(X + 172, -60, 3, gy + 60, '#d8e4f2'); R(X + 183, -60, 3, gy + 60, dk);
    R(X + 30, gy - 8, 168, 8, dk); R(X + 30, gy - 8, 168, 2, '#8ea0b6');
    const ry = -Math.round(L.rise);
    R(X + 112, -60, 3, gy - 108 + ry + 60, '#3a4a5e');
    const top = gy - 104 + ry;
    for (let i = 0; i < 94; i += 2) R(X + 62, top + 6 + i, 104, 2, i < 50 ? '#fff6c8' : '#ffe9a0');
    R(X + 62, top + 94, 104, 4, '#c9a05a'); R(X + 66, top + 54, 96, 3, steel);
    R(X + 56, top - 4, 116, 10, steel); R(X + 56, top - 4, 116, 2, '#e4edf7'); R(X + 56, top + 4, 116, 2, dk);
    R(X + 56, top + 6, 7, 94, steel); R(X + 165, top + 6, 7, 94, steel);
    R(X + 94, top - 2, 40, 7, '#10213a'); R(X + 106, top - 1, 16, 5, open ? '#52e06a' : '#e05252');
  }
  function liftFront(ctx, X, gy) {
    const R = (x, y, w, h, c) => rect(ctx, x, y, w, h, c), L = BG.lift || { rise: 0, door: 0 }, ry = -Math.round(L.rise), top = gy - 104 + ry, d = Math.round(L.door * 44);
    for (let s = 0; s < 2; s++) {
      const x = s ? X + 114 + d : X + 64 - d, w = 50; ctx.globalAlpha = .5; R(x, top + 8, w, 90, '#bfe6ff'); ctx.globalAlpha = 1;
      R(x, top + 8, w, 3, '#c5d2e2'); R(x, top + 95, w, 3, '#56677d'); R(x + (s ? 0 : w - 3), top + 8, 3, 90, '#8ea0b6'); R(x + 6, top + 20, 5, 60, 'rgba(255,255,255,.55)');
    }
    R(X + 56, top + 98, 116, 6, '#56677d');
  }
  BG.liftFront = liftFront;
  const oldEnd = BG.endBuilding;
  BG.endBuilding = function (ctx, X, gy, open, t, kind) { if (kind === 'lift') liftBack(ctx, X, gy, open); else if (kind && GATES[kind]) gate(ctx, X, gy, open, kind); else oldEnd(ctx, X, gy, open, t); };
})();
