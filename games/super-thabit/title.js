'use strict';
/* شاشة البداية المتحركة: «سوبر» تهوي ← «ثابت» تضرب ← الولد ينط من وراء الحروف ← العناصر تنفجر واحداً واحداً ← الشريط يُفرَد */
const TCV = document.getElementById('tcv'), TX2 = TCV.getContext('2d');
const TW = 1344, TH = 756; // مساحة الرسم الأصلية للشعار
// عرض اللوحة يتبع نسبة الشاشة (حتى ٢.٤) عشان الخلفية تملأ الشاشة والشعار يبقى بالنص
const TVA = Math.min(2.4, Math.max(16 / 9, (typeof isTouch !== 'undefined' && isTouch) ? SCR_A : innerWidth / innerHeight)), CW = Math.round(TH * TVA / 2) * 2, TOX = (CW - TW) / 2;
TCV.width = CW; document.getElementById('tw').style.setProperty('--ta', CW / TH);
const TIMG = {}; let tReady = false, tRun = false, tT = 0, tLast = 0, tFlash = 0, tShake = 0, tShakeAmp = 0, tParts = [], tRings = [], tDone = {}, tAmbient = 0;
const TL = { sup: .45, tha: 1.4, boy: 2.35, ex0: 3.05, exStep: .1, ban: 3.95, ready: 4.9 };
const TBG = [[0, 27, 64, 102], [.32, 27, 58, 92], [.52, 26, 44, 73], [.72, 23, 30, 58], [.92, 21, 23, 51], [1.17, 18, 19, 41], [1.45, 19, 20, 41]];
(function loadTitle() {
  const files = ['boy', 'super', 'thabet', 'banner', 'dust'].concat(TITLE_META.groups.map(g => g.f)); let n = 0;
  for (const f of files) { const im = new Image(); im.onload = im.onerror = () => { if (++n === files.length) { tReady = true; if (tRun) tLast = performance.now(); } }; im.src = 'assets/title/' + f + '.png?v=40'; TIMG[f] = im; }
})();
const eo = p => 1 - Math.pow(1 - Math.max(0, Math.min(1, p)), 3), ei = p => { p = Math.max(0, Math.min(1, p)); return p * p * p; };
const eob = p => { p = Math.max(0, Math.min(1, p)); const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
function tSnd(f, d, type, v, sl) { if (typeof AC !== 'undefined' && AC && AC.state === 'running') beep(f, d, type, v, sl); }
function tImpact(cx, cy, cols, big) {
  tFlash = Math.max(tFlash, big ? .55 : .4); tShake = big ? .55 : .4; tShakeAmp = big ? 20 : 14;
  tRings.push({ x: cx, y: cy, r: 20, v: 900, life: .6, max: .6, col: cols[0] }, { x: cx, y: cy, r: 10, v: 520, life: .7, max: .7, col: cols[1] });
  for (let i = 0; i < (big ? 90 : 64); i++) { const a = Math.random() * Math.PI * 2, s = 200 + Math.random() * 760; tParts.push({ x: cx + (Math.random() - .5) * 260, y: cy + (Math.random() - .3) * 70, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .8 - 160, life: .7 + Math.random() * .8, max: 1.5, s: 3 + Math.random() * 6, col: cols[i % cols.length], g: 900 }); }
  tSnd(70, .35, 'square', .14, -40); tSnd(150, .25, 'sawtooth', .08, -90); setTimeout(() => tSnd(980, .09, 'triangle', .05, 600), 40);
}
function tBurst(cx, cy, n, cols, sp = 260) {
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * sp; tParts.push({ x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: .5 + Math.random() * .6, max: 1.1, s: 2 + Math.random() * 4, col: cols[i % cols.length], g: 260 }); }
}
function titleStart() {
  tRun = true; tMenu = tMenuTo = 0; tT = 0; tFlash = 0; tShake = 0; tParts = []; tRings = []; tDone = {}; tLast = performance.now();
  if (typeof initAudio === 'function') try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { }
  requestAnimationFrame(tLoop);
}
function titleStop() { tRun = false; }
// وضع القائمة: الشعار يصغر ويطلع لفوق ويترك مكان للأزرار تحته
let tMenu = 0, tMenuTo = 0;
function titleMode(m) { tMenuTo = m === 'menu' ? 1 : 0; }
function tXform(c) {
  const p = eo(tMenu), sc = .92 + (.70 - .92) * p, ay = 39.2 + (8 - 39.2) * p;
  c.translate(672, ay); c.scale(sc, sc); c.translate(-672, -15);
}
function titleReady() { return tT >= TL.ready; }
function titleSkip() { if (tT < TL.ready) { tT = TL.ready + .1; for (const k of ['sup', 'tha', 'boy', 'ban']) tDone[k] = 1; for (const g of TITLE_META.groups) tDone['g' + g.n] = 1; tDone.dust = 1; } }
function tLoop(now) {
  if (!tRun) return; requestAnimationFrame(tLoop);
  if (!tReady) { TX2.fillStyle = '#131429'; TX2.fillRect(0, 0, CW, TH); return; }
  const dt = Math.min(.05, (now - tLast) / 1000); tLast = now; tT += dt; { const d = tMenuTo - tMenu, st = 1.7 * dt; tMenu = Math.abs(d) <= st ? tMenuTo : tMenu + Math.sign(d) * st; } tDraw(dt);
}
function tDrawImg(f, m, ox, oy, sx, sy, rot, alpha, pivX, pivY) {
  const im = TIMG[f]; if (!im || !im.complete || alpha <= 0) return;
  TX2.save(); TX2.globalAlpha = Math.min(1, alpha); const px = (pivX === undefined ? m.x + m.w / 2 : pivX), py = (pivY === undefined ? m.y + m.h / 2 : pivY);
  TX2.translate(px + ox, py + oy); if (rot) TX2.rotate(rot); TX2.scale(sx, sy); TX2.drawImage(im, m.x - px, m.y - py); TX2.restore();
}
// لمعة تمرّ على كلمة (تُرسم على لوحة مؤقتة وتُقصّ بشكل الحروف)
const tOff = document.createElement('canvas'); tOff.width = TW; tOff.height = TH; const tOx = tOff.getContext('2d');
function tShine(f, m, u, strength) {
  const im = TIMG[f]; if (!im.complete) return; tOx.clearRect(0, 0, TW, TH); tOx.globalCompositeOperation = 'source-over'; tOx.drawImage(im, m.x, m.y);
  tOx.globalCompositeOperation = 'source-atop'; const gx = m.x - 120 + (m.w + 240) * u, g = tOx.createLinearGradient(gx - 60, m.y, gx + 60, m.y + m.h * .5);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,' + strength + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); tOx.fillStyle = g; tOx.fillRect(m.x, m.y, m.w, m.h);
  TX2.drawImage(tOff, m.x, m.y, m.w, m.h, m.x, m.y, m.w, m.h);
}
function tBoyY(tau) { // قفزة: يبدأ مخفياً خلف الحروف، يقفز للأعلى ثم يستقر مع ارتداد صغير
  let y = 175, v = -1180, bounced = false; const step = 1 / 240;
  for (let t = 0; t < tau; t += step) { v += 3300 * step; y += v * step; if (y >= 0) { if (!bounced) { y = 0; v = -230; bounced = true; } else { y = 0; v = 0; } } }
  return y;
}
function tDraw(dt) {
  const c = TX2, t = tT, M = TITLE_META;
  // خلفية: تدرّج كحلي + أشعة دوّارة
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = '#131429'; c.fillRect(0, 0, CW, TH); c.save(); c.translate(TOX, 0);
  c.save(); c.translate(TW / 2, TH / 2); c.scale(1, TH / TW); const gr = c.createRadialGradient(0, 0, 0, 0, 0, TW / 2 * 1.45);
  for (const [s, r, g, b] of TBG) gr.addColorStop(Math.min(1, s / 1.45), 'rgb(' + r + ',' + g + ',' + b + ')'); c.fillStyle = gr; c.fillRect(-CW / 2, -CW / 2, CW, CW); c.restore();
  const rayA = Math.min(1, t / 1.2) * .055 + (t > TL.boy ? .035 : 0);
  c.save(); c.translate(672, 300); c.rotate(t * .08); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; c.fillStyle = 'rgba(255,214,120,' + (rayA * (i % 2 ? .55 : 1)) + ')'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 1100, a, a + .07); c.closePath(); c.fill(); } c.restore();
  // اهتزاز
  tShake = Math.max(0, tShake - dt); const sh = tShake > 0 ? tShakeAmp * Math.pow(tShake / .55, 1.2) : 0;
  c.save(); if (sh > .3) c.translate((Math.random() - .5) * sh, (Math.random() - .5) * sh);
  tXform(c);
  // ظلّ/وهج خلف الشعار
  const glow = Math.min(1, Math.max(0, (t - TL.sup) / 1.2)); c.globalCompositeOperation = 'lighter'; const rg = c.createRadialGradient(672, 330, 20, 672, 330, 520); rg.addColorStop(0, 'rgba(255,170,60,' + .16 * glow + ')'); rg.addColorStop(1, 'rgba(255,170,60,0)'); c.fillStyle = rg; c.fillRect(0, 0, TW, TH); c.globalCompositeOperation = 'source-over';

  // الغبار والعناصر الصغيرة
  if (t > TL.ex0 + .3) { const a = Math.min(1, (t - TL.ex0 - .3) / .8); if (!tDone.dust) { tDone.dust = 1; tBurst(672, 330, 40, ['#ffe27a', '#fff', '#7ad4ff'], 420); } c.globalAlpha = a * (.8 + .2 * Math.sin(t * 3)); c.drawImage(TIMG.dust, M.dust.x, M.dust.y); c.globalAlpha = 1; }
  // مجموعات العناصر
  M.groups.forEach((g, i) => {
    const t0 = TL.ex0 + i * TL.exStep, p = (t - t0) / .5; if (p <= 0) return;
    const cx = g.x + g.w / 2, cy = g.y + g.h / 2; if (!tDone['g' + g.n]) { tDone['g' + g.n] = 1; tBurst(cx, cy, 14, ['#ffe27a', '#fff', '#ffb347'], 240); tSnd(660 + i * 70, .1, 'triangle', .04, 300); }
    let s = eob(p), rot = (1 - eo(p)) * (i % 2 ? .6 : -.6), ox = 0, oy = 0, sx = 1, al = Math.min(1, p * 3), idle = Math.max(0, t - t0 - .5);
    const ph = i * 1.7, k = Math.min(1, idle);
    if (g.n === 'coinL' || g.n === 'swirl') { sx = Math.cos(t * 2.4 + ph) * .5 + .5; sx = .35 + sx * .65; if (g.n === 'swirl') { sx = 1; al *= .8 + .2 * Math.sin(t * 3 + ph); oy = Math.sin(t * 2 + ph) * 4 * k; } }
    else if (g.n === 'fish') { ox = Math.sin(t * 1.3 + ph) * 8 * k; oy = Math.sin(t * 2 + ph) * 5 * k; rot += Math.sin(t * 1.3 + ph) * .04 * k; }
    else if (g.n === 'bag') { rot += Math.sin(t * 1.7 + ph) * .07 * k; oy = Math.sin(t * 2.2) * 3 * k; }
    else if (g.n === 'shell') { s *= 1 + Math.sin(t * 2 + ph) * .025 * k; }
    else if (g.n === 'gem') { oy = Math.sin(t * 2.4 + ph) * 5 * k; rot += Math.sin(t * 1.5) * .08 * k; }
    else { s *= 1 + Math.sin(t * 4 + ph) * .13 * k; rot += (g.n.startsWith('star') || g.n.startsWith('spk')) ? t * .15 * k : 0; if (g.n.startsWith('trail')) al *= .75 + .25 * Math.sin(t * 5 + ph); }
    tDrawImg(g.f, g, ox, oy, s * sx, s, rot, al);
  });

  // الولد: ينط من ورا الحروف (يُرسم قبلها ويُقصّ فوق حدّ «ثابت»)
  const B = M.boy; if (t >= TL.boy) {
    const tau = t - TL.boy; if (!tDone.boy) { tDone.boy = 1; tFlash = Math.max(tFlash, .3); tShake = .3; tShakeAmp = 10; tBurst(700, 250, 46, ['#fff', '#ffe27a', '#7ad4ff'], 520); tRings.push({ x: 700, y: 240, r: 20, v: 700, life: .55, max: .55, col: '#fff3b0' }); tSnd(520, .18, 'square', .06, 520); setTimeout(() => tSnd(780, .22, 'triangle', .06, 400), 140); }
    const y = tBoyY(tau), stretch = 1 + Math.max(0, -y) * 0 + (y < -20 ? .07 : 0), idle = Math.max(0, tau - 1.0), bob = Math.sin(t * 2.3) * 3 * Math.min(1, idle), sway = Math.sin(t * 1.4) * .012 * Math.min(1, idle);
    c.save(); c.beginPath(); c.rect(0, 0, TW, 396); c.clip();
    tDrawImg('boy', B, 0, y + bob, 1 / stretch * (y > -2 && y < 6 && tau < 1 ? 1.04 : 1), stretch, sway, Math.min(1, tau * 8), B.x + B.w * .45, B.y + B.h);
    // وهج الشعلة
    const fx = 762, fy = 98 + y + bob, fl = .75 + .25 * Math.sin(t * 17) + .1 * Math.sin(t * 29), pop = Math.max(0, 1 - tau / .9);
    c.globalCompositeOperation = 'lighter'; const fg = c.createRadialGradient(fx, fy, 4, fx, fy, 120 + pop * 130); fg.addColorStop(0, 'rgba(255,200,90,' + (.5 * fl + pop * .4) + ')'); fg.addColorStop(1, 'rgba(255,120,20,0)'); c.fillStyle = fg; c.fillRect(fx - 260, fy - 260, 520, 520);
    c.save(); c.translate(fx, fy); c.rotate(t * .5); for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.fillStyle = 'rgba(255,230,160,' + (.10 + pop * .2) * fl + ')'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-7, -150 - pop * 120); c.lineTo(7, -150 - pop * 120); c.closePath(); c.fill(); } c.restore();
    c.globalCompositeOperation = 'source-over'; c.restore();
  }

  // «سوبر»: تهوي من فوق بعدة ظلال سرعة ثم تضرب
  const S = M.super, ps = (t - TL.sup) / .5;
  if (ps > 0) {
    let oy = 0, sy = 1, sxs = 1; if (ps < 1) { oy = -(1 - ei(ps)) * 760; for (let g = 3; g >= 1; g--) tDrawImg('super', S, 0, oy - g * 46, 1, 1.05, 0, .16 * (4 - g) * (1 - ps * .6)); }
    else { if (!tDone.sup) { tDone.sup = 1; tImpact(672, 300, ['#ffd24a', '#ff8a2a', '#fff'], false); } const q = t - TL.sup - .5; sy = 1 - .17 * Math.exp(-q * 12) * Math.cos(q * 24) * (q < .45 ? 1 : 0); sxs = 1 + .08 * Math.exp(-q * 12) * Math.cos(q * 24) * (q < .45 ? 1 : 0); }
    tDrawImg('super', S, 0, oy, sxs, sy, 0, Math.min(1, ps * 5), S.x + S.w / 2, S.y + S.h);
    if (ps >= 1) { const u = ((t - TL.ready) % 4.2) / 1.1; if (t > TL.ready && u < 1) tShine('super', S, u, .45); }
  }
  // «ثابت»: تقترب من الشاشة بسرعة وتضرب
  const H2 = M.thabet, pt = (t - TL.tha) / .5;
  if (pt > 0) {
    let sc = 1, al = Math.min(1, pt * 4), sy = 1;
    if (pt < 1) { sc = 1 + (1 - ei(pt)) * 3.4; } else { if (!tDone.tha) { tDone.tha = 1; tImpact(672, 450, ['#4ac8ff', '#2f7cff', '#ffd24a', '#fff'], true); } const q = t - TL.tha - .5; sy = 1 - .2 * Math.exp(-q * 11) * Math.cos(q * 22) * (q < .5 ? 1 : 0); sc = 1 + .08 * Math.exp(-q * 11) * Math.cos(q * 22) * (q < .5 ? 1 : 0); }
    tDrawImg('thabet', H2, 0, 0, sc, sc * sy, 0, al, 672, H2.y + H2.h);
    if (pt >= 1) { const u = (((t - TL.ready) + 1.3) % 4.2) / 1.1; if (t > TL.ready && u < 1) tShine('thabet', H2, u, .4);
      // لمعات على الجواهر
      for (const [gx, gy, ph] of [[868, 365, 0], [840, 392, 1.3], [885, 395, 2.4], [521, 405, .7], [558, 402, 1.9], [700, 522, 3.1]]) { const a = Math.max(0, Math.sin(t * 2.6 + ph * 2)); if (a > .6) { const k = (a - .6) / .4; c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,255,255,' + k + ')'; c.fillRect(gx - 14 * k, gy - 1.5, 28 * k, 3); c.fillRect(gx - 1.5, gy - 14 * k, 3, 28 * k); c.globalCompositeOperation = 'source-over'; } } }
  }
  // الشريط والعنوان الفرعي
  const R = M.banner, pb = (t - TL.ban) / .6;
  if (pb > 0) { if (!tDone.ban) { tDone.ban = 1; tFlash = Math.max(tFlash, .22); tBurst(672, 630, 50, ['#ffe27a', '#fff'], 520); tSnd(392, .12, 'triangle', .06, 200); setTimeout(() => tSnd(523, .12, 'triangle', .06, 200), 90); setTimeout(() => tSnd(784, .3, 'triangle', .06, 100), 190); }
    const sx = eob(pb), sy = Math.min(1, eo(pb * 1.4)); tDrawImg('banner', R, 0, (1 - eo(pb)) * 70, Math.max(.01, sx), .6 + .4 * sy, 0, Math.min(1, pb * 4), 672, R.y + R.h / 2);
    if (pb >= 1) { const u = (((t - TL.ready) + 2.6) % 4.2) / 1.1; if (t > TL.ready && u < 1) tShine('banner', R, u, .35); } }
  c.restore();

  // حلقات الصدمة والجسيمات
  c.save(); tXform(c); c.globalCompositeOperation = 'lighter';
  for (const r of tRings) { r.life -= dt; r.r += r.v * dt; r.v *= Math.pow(.02, dt); const a = Math.max(0, r.life / r.max); c.strokeStyle = r.col; c.globalAlpha = a * .9; c.lineWidth = 3 + 14 * a; c.beginPath(); c.ellipse(r.x, r.y, r.r * 1.35, r.r * .7, 0, 0, Math.PI * 2); c.stroke(); }
  tRings = tRings.filter(r => r.life > 0);
  // شرارات صاعدة هادئة
  tAmbient -= dt; if (t > 1 && tAmbient <= 0) { tAmbient = .05; tParts.push({ x: 380 + Math.random() * 600, y: 640 + Math.random() * 100, vx: (Math.random() - .5) * 30, vy: -50 - Math.random() * 80, life: 2.2 + Math.random() * 1.5, max: 3.5, s: 2 + Math.random() * 3, col: Math.random() < .5 ? '#ffd27a' : '#9fd8ff', g: -8 }); }
  for (const p of tParts) { p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const a = Math.max(0, Math.min(1, p.life / p.max * 1.6)); c.globalAlpha = a; c.fillStyle = p.col; c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
  tParts = tParts.filter(p => p.life > 0); if (tParts.length > 700) tParts.splice(0, tParts.length - 700);
  c.restore(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  // وميض أبيض
  if (tFlash > 0) { c.fillStyle = 'rgba(255,255,255,' + tFlash + ')'; c.fillRect(-TOX, 0, CW, TH); tFlash = Math.max(0, tFlash - dt * 2.2); }
  // اضغط للبدء
  if (t > TL.ready - .3) { const a = Math.min(1, (t - TL.ready + .3) / .5), pul = .5 + .5 * Math.sin(t * 4.2); c.globalAlpha = a * (.55 + .45 * pul) * (1 - Math.min(1, tMenu * 2.5)); c.font = '900 34px Cairo'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.lineWidth = 8; c.lineJoin = 'round'; c.strokeStyle = '#0c1630'; c.strokeText('اضغط للبدء', 672, 724); c.fillStyle = '#fff'; c.fillText('اضغط للبدء', 672, 724); c.globalAlpha = 1; }
  // قصّ الحواف الداكنة
  const vg = c.createRadialGradient(672, 378, 380, 672, 378, 900); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(5,8,20,.45)'); c.fillStyle = vg; c.fillRect(-TOX, 0, CW, TH); c.restore();
}
