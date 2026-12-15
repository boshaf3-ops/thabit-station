/* واجهة «تحدّي الزكاة»: دخلة «تشغيل النيون» (رقم ٩ من الجولة الثانية). الدخلات الباقية محفوظة هنا للرجوع لها.
 * دخول شعار «تحدّي الزكاة» (الجولة الثانية): موشن قوي بالشرار والهالات والصواعق.
 * مسرح داكن يدخل فيه الشعار بقوة، ثم يطلع الفجر ويتحول المسرح لسماء مشمسة، وتنكتب علامة الصح (بقلم شرار) ثم العنوان.
 * الاستعمال: Intro.mount(عنصر, {base, check, stars, text, full}) ثم ctx.play(رقم) و ctx.stop(). */
'use strict';
(function () {
const W = 530, H = 550;
const CC = [262, 208]; // مركز الشعار
const CHECK_PATH = 'M150 246 C185 250 222 320 253 388 C300 285 392 150 486 76';
const COL = { gold: [255, 200, 60], amber: [255, 169, 31], orange: [255, 122, 45], white: [255, 255, 255], cyan: [23, 184, 220], green: [18, 191, 134], blue: [80, 150, 255], pink: [255, 93, 143], ice: [170, 230, 255], violet: [150, 120, 255] };
const WARM = [COL.gold, COL.amber, COL.orange, COL.white, COL.gold];
const COOL = [COL.cyan, COL.ice, COL.white, COL.blue];
const MIX = [COL.gold, COL.orange, COL.cyan, COL.green, COL.white, COL.pink];
const r = (a, b) => a + Math.random() * (b - a);
const pick = (l) => l[Math.floor(Math.random() * l.length)];
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const easeOut = (k) => 1 - Math.pow(1 - k, 3);

const sprites = new Map();
function sprite(c) {
  const key = c.join();
  let s = sprites.get(key);
  if (!s) {
    s = document.createElement('canvas'); s.width = s.height = 64;
    const g = s.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.16, `rgba(${c},.95)`); gr.addColorStop(.5, `rgba(${c},.28)`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); sprites.set(key, s);
  }
  return s;
}
function lightning(x0, y0, x1, y1, disp, depth = 5) {
  let pts = [[x0, y0], [x1, y1]];
  for (let d = 0; d < depth; d++) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      const off = r(-disp, disp);
      out.push([mx - dy / len * off, my + dx / len * off], b);
    }
    pts = out; disp *= .55;
  }
  return pts;
}

const CSS = `
@property --p { syntax: '<percentage>'; inherits: false; initial-value: 0%; }
.iv2 { position: absolute; inset: 0; overflow: hidden; isolation: isolate; container-type: size; background: #0a1a3d; }
.iv2 * { box-sizing: border-box; }
.iv2 .sky { position: absolute; inset: 0; background: linear-gradient(180deg, #7fd3ff 0%, #bfeaff 55%, #fff7d8 100%); }
.iv2 .sun { position: absolute; width: 60cqw; aspect-ratio: 1; right: -14cqw; top: -14cqw; border-radius: 50%; background: radial-gradient(circle, #fff8cc 0 24%, rgba(255, 224, 120, .6) 44%, rgba(255, 224, 120, 0) 70%); animation: iv2sun 7s ease-in-out infinite alternate; }
@keyframes iv2sun { to { scale: 1.12; opacity: .85; } }
.iv2 .cl { position: absolute; background: #fff; border-radius: 99px; opacity: .9; }
.iv2 .cl::before, .iv2 .cl::after { content: ''; position: absolute; background: #fff; border-radius: 50%; }
.iv2 .cl::before { width: 46%; height: 150%; left: 14%; bottom: 25%; } .iv2 .cl::after { width: 34%; height: 120%; right: 14%; bottom: 25%; }
.iv2 .night { position: absolute; inset: 0; background: radial-gradient(circle at 50% 42%, #214a9a 0%, #0d2250 45%, #050d24 100%); }
.iv2 .shk { position: absolute; inset: 0; display: grid; place-items: center; }
.iv2 .lw { position: relative; width: min(84cqw, 78cqh * 530 / 550); aspect-ratio: ${W} / ${H}; }
.iv2 .halo { position: absolute; left: 50%; top: 40%; width: 190%; aspect-ratio: 1; translate: -50% -50%; border-radius: 50%; opacity: 0; mix-blend-mode: screen;
  background: radial-gradient(circle, rgba(255, 243, 190, .95) 0 12%, rgba(255, 190, 70, .6) 26%, rgba(40, 190, 230, .32) 46%, rgba(40, 190, 230, 0) 68%); pointer-events: none; }
.iv2 .rays { position: absolute; left: 50%; top: 40%; width: 230%; aspect-ratio: 1; translate: -50% -50%; opacity: 0; mix-blend-mode: screen; pointer-events: none; border-radius: 50%;
  background: repeating-conic-gradient(rgba(255, 236, 160, .55) 0 4deg, transparent 4deg 15deg); -webkit-mask: radial-gradient(circle, #000 8%, transparent 62%); mask: radial-gradient(circle, #000 8%, transparent 62%); }
.iv2 .ivl { position: absolute; inset: 0; transform-origin: 50% 45%; }
.iv2 .ivl > * { position: absolute; inset: 0; }
.iv2 .ivl img { width: 100%; height: 100%; display: block; user-select: none; -webkit-user-drag: none; }
.iv2 .wipeT { -webkit-mask-image: linear-gradient(to left, #000 calc(var(--p) - 14%), transparent var(--p)); mask-image: linear-gradient(to left, #000 calc(var(--p) - 14%), transparent var(--p)); }
.iv2 .wipeC { -webkit-mask-image: linear-gradient(to top right, #000 calc(var(--p) - 12%), transparent var(--p)); mask-image: linear-gradient(to top right, #000 calc(var(--p) - 12%), transparent var(--p)); }
.iv2 .chk { overflow: hidden; inset: auto; } .iv2 .chk img { position: absolute; max-width: none; }
.iv2 .shine { pointer-events: none; -webkit-mask: var(--m) center / 100% 100% no-repeat; mask: var(--m) center / 100% 100% no-repeat; overflow: hidden; }
.iv2 .band { position: absolute; top: -10%; bottom: -10%; width: 38%; left: -45%; background: linear-gradient(105deg, transparent 0%, rgba(255,255,255,0) 20%, rgba(255,255,255,.95) 50%, rgba(255,255,255,0) 80%, transparent 100%); }
.iv2 canvas.fx { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.iv2 .flash { position: absolute; inset: 0; background: #fff; opacity: 0; pointer-events: none; }
`;
let cssDone = false;

function mount(host, assets, opts = {}) {
  if (!cssDone) { const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); cssDone = true; }
  let token = 0, raf = 0, last = 0, g = null, cv = null, cw = 0, ch = 0, rect = { x: 0, y: 0, s: 1 };
  let parts = [], rings = [], bolts = [], flares = [];
  const ctx = { host };
  const alive = (t) => t === token;
  const wait = (ms, t) => new Promise((ok, no) => setTimeout(() => (alive(t) ? ok() : no('stop')), ms));
  const anim = (el, frames, opt) => { const a = el.animate(frames, { fill: 'forwards', ...opt }); return a.finished.catch(() => {}); };

  function build() {
    host.textContent = '';
    const iv = document.createElement('div'); iv.className = 'iv2';
    iv.innerHTML = `<div class="sky"><i class="sun"></i><i class="cl" style="width:22%;height:5%;left:8%;top:14%"></i><i class="cl" style="width:16%;height:4%;left:68%;top:31%;opacity:.75"></i></div>
      <div class="night"></div>
      <div class="shk"><div class="lw"><div class="halo"></div><div class="rays"></div>
        <div class="ivl"><img class="base" src="${assets.base}" alt="">
          <div class="chk wipeC"><img class="chkimg" src="${assets.check}" alt=""></div>
          <img class="stars" src="${assets.stars}" alt="">
          <div class="txt wipeT"><img src="${assets.text}" alt=""></div>
          <div class="shine" style="--m:url(${assets.full})"><i class="band"></i></div></div></div></div>
      <canvas class="fx"></canvas><div class="flash"></div>`;
    host.append(iv);
    if (opts.noSky) { iv.querySelector('.sky').remove(); iv.style.background = 'transparent'; }
    if (opts.anchor) { // الشعار يستقر بالضبط مكان شعار الصفحة
      const hr = host.getBoundingClientRect(), ar = opts.anchor.getBoundingClientRect(), shk = iv.querySelector('.shk'), lw = iv.querySelector('.lw');
      Object.assign(shk.style, { display: 'block', inset: 'auto', left: ar.left - hr.left + 'px', top: ar.top - hr.top + 'px', width: ar.width + 'px', height: ar.height + 'px' });
      lw.style.width = '100%';
    }
    const wx = 138 / W, wy = 62 / H, ww = 362 / W, wh = 340 / H, chk = iv.querySelector('.chk');
    Object.assign(chk.style, { left: wx * 100 + '%', top: wy * 100 + '%', width: ww * 100 + '%', height: wh * 100 + '%' });
    Object.assign(iv.querySelector('.chkimg').style, { width: 100 / ww + '%', height: 100 / wh + '%', left: -100 * wx / ww + '%', top: -100 * wy / wh + '%' });
    const q = (s) => iv.querySelector(s);
    Object.assign(ctx, { iv, night: q('.night'), shk: q('.shk'), lw: q('.lw'), halo: q('.halo'), rays: q('.rays'), logo: q('.ivl'), base: q('.base'), chk, stars: q('.stars'), txt: q('.txt'), band: q('.band'), shine: q('.shine'), flashEl: q('.flash') });
    ctx.base.style.opacity = 0; ctx.stars.style.opacity = 0;
    chk.style.setProperty('--p', '0%'); ctx.txt.style.setProperty('--p', '0%');
    cv = q('canvas.fx'); g = cv.getContext('2d'); measure();
    parts = []; rings = []; bolts = []; flares = [];
  }
  function measure() {
    const hr = host.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    cw = hr.width; ch = hr.height; cv.width = cw * dpr; cv.height = ch * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const lr = ctx.lw.getBoundingClientRect();
    rect = { x: lr.left - hr.left, y: lr.top - hr.top, s: lr.width / W };
  }
  const P = (x, y) => [rect.x + x * rect.s, rect.y + y * rect.s];

  /* ---------- المحرّك: شرار، حلقات، صواعق، وهج ---------- */
  ctx.sparks = (x, y, n, o = {}) => {
    const [px, py] = P(x, y), s = rect.s;
    for (let i = 0; i < n; i++) {
      const a = o.angle === undefined ? r(0, 6.283) : o.angle + r(-(o.spread || 0), o.spread || 0);
      const sp = r(...(o.speed || [100, 400])) * s;
      const life = r(...(o.life || [.5, 1.1]));
      const ox = o.spreadPos ? r(-o.spreadPos, o.spreadPos) * s : 0, oy = o.spreadPos ? r(-o.spreadPos, o.spreadPos) * s : 0;
      parts.push({ x: px + ox, y: py + oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: (o.g === undefined ? 500 : o.g) * s, drag: o.drag === undefined ? 1.1 : o.drag, life, max: life,
        size: r(...(o.size || [1.4, 3.4])) * Math.max(.7, s * 1.3), c: pick(o.colors || WARM), tl: o.tl === undefined ? .04 : o.tl, blend: o.blend || 'lighter', glow: o.glow === undefined ? 3 : o.glow, upd: o.upd, delay: o.delay || 0 });
    }
  };
  ctx.glowDot = (x, y, size, c = COL.white, life = .06) => {
    const [px, py] = P(x, y);
    parts.push({ x: px, y: py, vx: 0, vy: 0, g: 0, drag: 0, life, max: life, size: size * rect.s, c, tl: 0, blend: 'lighter', glow: 1, delay: 0 });
  };
  ctx.ring = (x, y, o = {}) => { const [px, py] = P(x, y); rings.push({ x: px, y: py, r0: (o.r0 || 8) * rect.s, r1: (o.r1 || 300) * rect.s, w: (o.w || 10) * rect.s, ry: o.ry || 1, life: o.dur || .8, max: o.dur || .8, c: o.c || COL.white }); };
  ctx.bolt = (x0, y0, x1, y1, o = {}) => {
    const a = P(x0, y0), b = P(x1, y1);
    bolts.push({ pts: lightning(a[0], a[1], b[0], b[1], (o.disp || 90) * rect.s), life: o.dur || .28, max: o.dur || .28, c: o.c || COL.ice, w: (o.w || 7) * rect.s });
    if (o.branches !== 0) for (let i = 0; i < (o.branches ?? 2); i++) {
      const k = Math.floor(r(.25, .8) * 20); const base = bolts[bolts.length - 1].pts; const p = base[Math.min(k, base.length - 1)];
      bolts.push({ pts: lightning(p[0], p[1], p[0] + r(-170, 170) * rect.s, p[1] + r(60, 190) * rect.s, 40 * rect.s, 4), life: (o.dur || .28) * .8, max: (o.dur || .28) * .8, c: o.c || COL.ice, w: (o.w || 7) * rect.s * .45 });
    }
  };
  ctx.flare = (x, y, o = {}) => { const [px, py] = P(x, y); flares.push({ x: px, y: py, len: (o.len || 420) * rect.s, th: (o.th || 18) * rect.s, life: o.dur || .7, max: o.dur || .7, c: o.c || COL.white }); };
  ctx.flash = (color = '#fff', peak = .85, dur = 420) => { ctx.flashEl.style.background = color; return anim(ctx.flashEl, [{ opacity: peak }, { opacity: 0 }], { duration: dur, easing: 'ease-out' }); };
  ctx.shake = (amp = 12, dur = 560) => {
    const k = [], n = 11;
    for (let i = 0; i < n; i++) { const f = 1 - i / n; k.push({ transform: `translate(${r(-amp, amp) * f}px, ${r(-amp, amp) * f}px) rotate(${r(-1, 1) * f * amp / 16}deg)` }); }
    k.push({ transform: 'none' });
    return anim(ctx.shk, k, { duration: dur, easing: 'linear' });
  };
  ctx.showBase = () => { ctx.base.style.opacity = 1; };
  ctx.haloTo = (op, dur = 500, sc = 1) => anim(ctx.halo, [{ opacity: ctx.halo.style.opacity || 0, scale: 1 }, { opacity: op, scale: sc }], { duration: dur, easing: 'ease-out' }).then(() => { ctx.halo.style.opacity = op; });
  ctx.raysTo = (op, dur = 600) => { anim(ctx.rays, [{ opacity: 0, rotate: '0deg', scale: .6 }, { opacity: op, rotate: '25deg', scale: 1 }], { duration: dur, easing: 'ease-out' }); anim(ctx.rays, [{ rotate: '0deg' }, { rotate: '360deg' }], { duration: 40000, iterations: Infinity, easing: 'linear', composite: 'replace' }); };
  ctx.glowLogo = (on) => { ctx.logo.style.filter = on ? 'drop-shadow(0 0 18px rgba(255,214,110,.85)) drop-shadow(0 0 46px rgba(40,190,230,.6))' : 'none'; };
  // دالة تدرّج بالإطارات (حركة مخصصة): fn(k من ٠ إلى ١)
  ctx.tween = (t, dur, fn) => new Promise((ok) => {
    const t0 = performance.now();
    const step = (now) => { if (!alive(t)) return ok(); const k = Math.min((now - t0) / dur, 1); fn(k); if (k < 1) requestAnimationFrame(step); else ok(); };
    requestAnimationFrame(step);
  });
  ctx.impact = (power = 1, c = COL.white) => {
    ctx.flash('#fff', Math.min(.95, .55 * power), 500);
    ctx.shake(18 * power, 650);
    ctx.ring(CC[0], CC[1], { r1: 330 * power, w: 22, c, dur: .75 }); ctx.ring(CC[0], CC[1], { r1: 230 * power, w: 10, c: COL.gold, dur: .6 }); ctx.ring(CC[0], CC[1], { r1: 440 * power, w: 5, c: COL.cyan, dur: 1 });
    ctx.sparks(CC[0], CC[1], 150 * power, { speed: [160, 900], life: [.6, 1.5], g: 420, colors: WARM, size: [1.4, 4] });
    ctx.sparks(CC[0], CC[1], 60 * power, { speed: [60, 300], life: [1, 2], g: 120, colors: COOL, size: [1.5, 3.5], tl: .02 });
    ctx.flare(CC[0], CC[1], { len: 700, th: 26, dur: .8 });
    ctx.haloTo(1, 300, 1.15); ctx.raysTo(.75, 900);
  };

  // الحلقة الرئيسية: ترسم كل الأنظمة فوق بعض بدمج «إضاءة»
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, .05); last = now;
    g.clearRect(0, 0, cw, ch);
    for (let i = rings.length - 1; i >= 0; i--) {
      const o = rings[i]; o.life -= dt; if (o.life <= 0) { rings.splice(i, 1); continue; }
      const k = 1 - o.life / o.max, rr = o.r0 + (o.r1 - o.r0) * easeOut(k);
      g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(${o.c},${(1 - k) * .95})`; g.lineWidth = Math.max(1, o.w * (1 - k)); g.shadowColor = `rgba(${o.c},1)`; g.shadowBlur = 22;
      g.beginPath(); g.ellipse(o.x, o.y, rr, rr * o.ry, 0, 0, 6.283); g.stroke(); g.shadowBlur = 0;
    }
    for (let i = bolts.length - 1; i >= 0; i--) {
      const o = bolts[i]; o.life -= dt; if (o.life <= 0) { bolts.splice(i, 1); continue; }
      const a = Math.min(1, o.life / o.max * 1.6) * (Math.random() < .25 ? .35 : 1);
      g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; g.beginPath(); o.pts.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.strokeStyle = `rgba(${o.c},${a * .35})`; g.lineWidth = o.w * 4; g.stroke();
      g.strokeStyle = `rgba(${o.c},${a * .8})`; g.lineWidth = o.w * 1.6; g.stroke();
      g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = o.w * .6; g.stroke();
    }
    for (let i = flares.length - 1; i >= 0; i--) {
      const o = flares[i]; o.life -= dt; if (o.life <= 0) { flares.splice(i, 1); continue; }
      const k = 1 - o.life / o.max, a = Math.sin(Math.PI * Math.min(1, k * 1.15)), len = o.len * (.4 + .6 * easeOut(k));
      g.globalCompositeOperation = 'lighter';
      const gr = g.createLinearGradient(o.x - len, 0, o.x + len, 0);
      gr.addColorStop(0, `rgba(${o.c},0)`); gr.addColorStop(.5, `rgba(${o.c},${a})`); gr.addColorStop(1, `rgba(${o.c},0)`);
      g.fillStyle = gr; g.fillRect(o.x - len, o.y - o.th * a / 2, len * 2, Math.max(1.5, o.th * a / 2) );
      const s = sprite(o.c), sz = o.th * 9 * a; g.globalAlpha = a; g.drawImage(s, o.x - sz / 2, o.y - sz / 2, sz, sz); g.globalAlpha = 1;
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; }
      if (p.upd) p.upd(p, dt);
      p.vx -= p.vx * p.drag * dt; p.vy -= p.vy * p.drag * dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const a = Math.min(1, p.life / p.max * 1.5);
      g.globalCompositeOperation = p.blend;
      if (p.tl > 0) { g.strokeStyle = `rgba(${p.c},${a})`; g.lineWidth = p.size * (.5 + .5 * a); g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x - p.vx * p.tl, p.y - p.vy * p.tl); g.lineTo(p.x, p.y); g.stroke(); }
      const gs = p.size * p.glow * 2; g.globalAlpha = a; g.drawImage(sprite(p.c), p.x - gs, p.y - gs, gs * 2, gs * 2); g.globalAlpha = 1;
    }
    g.globalCompositeOperation = 'source-over';
  }

  /* ---------- كتابة الصح بقلم شرار، ثم العنوان ---------- */
  ctx.writeCheck = async (t, dur = 950) => {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', CHECK_PATH); const len = path.getTotalLength();
    let pk = 0; const wipe = anim(ctx.chk, [{ '--p': '0%' }, { '--p': '118%' }], { duration: dur, easing: 'cubic-bezier(.5,0,.4,1)' });
    ctx.chk.style.opacity = 1;
    await ctx.tween(t, dur, (k) => {
      const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, p = path.getPointAtLength(len * e);
      ctx.glowDot(p.x, p.y, 26, COL.gold, .09); ctx.glowDot(p.x, p.y, 11, COL.white, .07);
      ctx.sparks(p.x, p.y, 3, { angle: 2.4, spread: 1.4, speed: [60, 320], life: [.3, .8], g: 650, colors: WARM, size: [1.2, 3] });
      pk = e;
    });
    await wipe;
    ctx.sparks(486, 76, 55, { speed: [80, 420], life: [.5, 1.1], g: 300, colors: WARM }); ctx.flare(486, 76, { len: 160, th: 10, dur: .5 }); ctx.ring(486, 76, { r1: 90, w: 6, c: COL.gold, dur: .55 });
  };
  ctx.twinkle = () => {
    anim(ctx.stars, [{ opacity: 0, transform: 'scale(.2) rotate(-90deg)' }, { opacity: 1, transform: 'scale(1.5) rotate(20deg)', offset: .6 }, { opacity: 1, transform: 'scale(1) rotate(0)' }], { duration: 700, easing: 'ease-out', transformOrigin: '70% 12%' });
    ctx.flare(315, 38, { len: 120, th: 8, dur: .6, c: COL.gold }); ctx.flare(365, 62, { len: 90, th: 7, dur: .5, c: COL.white });
    ctx.sparks(340, 50, 26, { speed: [40, 240], life: [.4, 1], g: 80, colors: [COL.gold, COL.white] });
  };
  ctx.writeTitle = async (t, dur = 1000) => {
    ctx.txt.style.opacity = 1;
    const wipe = anim(ctx.txt, [{ '--p': '0%' }, { '--p': '118%' }], { duration: dur, easing: 'cubic-bezier(.45,.05,.4,1)' });
    await ctx.tween(t, dur, (k) => {
      const x = 520 - 500 * (k < .5 ? 2 * k * k * .9 + 0 : k) ; const xx = 520 - 500 * k;
      for (let i = 0; i < 2; i++) { const y = r(415, 535); ctx.glowDot(xx, y, 8, COL.gold, .07); }
      ctx.glowDot(xx, 475, 22, COL.gold, .06);
      ctx.sparks(xx, r(420, 530), 3, { angle: 3.6, spread: .9, speed: [40, 260], life: [.3, .8], g: 350, colors: WARM, size: [1.2, 3] });
    });
    await wipe;
  };
  ctx.dawn = (dur = 1400) => anim(ctx.night, [{ opacity: 1 }, { opacity: 0 }], { duration: dur, easing: 'ease-in-out' });
  ctx.sweep = (dur = 1000, mask) => { ctx.shine.style.setProperty('--m', `url(${mask || assets.full})`); return anim(ctx.band, [{ left: '-45%' }, { left: '110%' }], { duration: dur, easing: 'ease-in-out' }); };
  ctx.finale = async (t) => {
    ctx.sweep(1100);
    ctx.ring(CC[0], CC[1], { r1: 360, w: 12, c: COL.gold, dur: 1 }); ctx.ring(CC[0], CC[1], { r1: 250, w: 6, c: COL.white, dur: .8 });
    ctx.sparks(CC[0], CC[1], 70, { speed: [100, 520], life: [.8, 1.6], g: 200, colors: MIX, size: [1.4, 3.4] });
    ctx.haloTo(.5, 900, 1);
    await wait(900, t);
  };
  ctx.idle = (t) => {
    if (reduce()) return;
    anim(ctx.shk, [{ transform: 'translateY(0)' }, { transform: 'translateY(-7px)' }, { transform: 'translateY(0)' }], { duration: 5200, iterations: Infinity, easing: 'ease-in-out' });
    anim(ctx.halo, [{ opacity: .45, scale: 1 }, { opacity: .8, scale: 1.08 }, { opacity: .45, scale: 1 }], { duration: 3600, iterations: Infinity, easing: 'ease-in-out' });
    (async () => {
      try {
        let n = 0;
        while (alive(t)) {
          await wait(110, t); n++;
          ctx.sparks(r(70, 470), r(250, 400), 1, { angle: -1.57, spread: .5, speed: [30, 80], g: -20, drag: .4, life: [1.6, 2.8], size: [1.4, 2.8], colors: [COL.gold, COL.amber, COL.orange], blend: 'source-over', tl: 0, glow: 2 });
          if (n % 26 === 0) { ctx.sweep(1000, n % 52 ? assets.check : assets.full); }
          if (n % 17 === 0) { ctx.sparks(486, 76, 24, { speed: [40, 220], life: [.5, 1.1], g: 220, colors: WARM }); ctx.flare(486, 76, { len: 110, th: 8, dur: .5, c: COL.gold }); }
          if (n % 31 === 0) ctx.ring(CC[0], CC[1], { r0: 120, r1: 300, w: 5, c: COL.gold, dur: 1.6 });
        }
      } catch { /* وقف */ }
    })();
  };

  /* ---------- الدخلات العشر ---------- */
  const SAMPLES = [
    { name: 'ضربة الصاعقة', note: 'ثلاث صواعق تضرب مركز الشعار مع وميض وهزّة وموجات صدمة', async run(t) {
      ctx.glowLogo(true);
      await wait(300, t);
      for (let i = 0; i < 3; i++) {
        ctx.bolt(CC[0] + r(-170, 170), -90, CC[0] + r(-12, 12), CC[1], { disp: 120, w: 8 }); ctx.flash('#bcd8ff', .5, 180); await wait(150 + i * 40, t);
      }
      ctx.showBase();
      anim(ctx.logo, [{ transform: 'scale(2.6)', opacity: 0, filter: 'brightness(4)' }, { transform: 'scale(.94)', opacity: 1, filter: 'brightness(1.5)', offset: .5 }, { transform: 'scale(1)', opacity: 1, filter: 'brightness(1)' }], { duration: 620, easing: 'cubic-bezier(.2,.9,.3,1)' });
      ctx.bolt(CC[0], -90, CC[0], CC[1], { disp: 60, w: 14, branches: 4, dur: .5, c: COL.white });
      ctx.impact(1.15, COL.ice);
      await wait(650, t);
    } },
    { name: 'الانفجار من الداخل', note: 'شرارات تنسحب للمركز ثم ينفجر الشعار منها بقوة', async run(t) {
      const [cx, cy] = P(CC[0], CC[1]); const dur = 1.05, R = Math.hypot(cw, ch) * .55;
      for (let i = 0; i < 260; i++) {
        const a = r(0, 6.283), rad = R * r(.5, 1.1), sx = cx + Math.cos(a) * rad, sy = cy + Math.sin(a) * rad, d = r(.55, dur);
        parts.push({ x: sx, y: sy, vx: (cx - sx) / d, vy: (cy - sy) / d, g: 0, drag: 0, life: d, max: d, size: r(1.4, 3.4) * Math.max(.7, rect.s * 1.3), c: pick(WARM.concat(COOL)), tl: .09, blend: 'lighter', glow: 3, delay: r(0, dur - d) });
      }
      ctx.haloTo(.6, 1000, .4);
      await ctx.tween(t, 1050, (k) => { const s = 26 + 90 * k * k; ctx.glowDot(CC[0], CC[1], s, COL.gold, .05); ctx.glowDot(CC[0], CC[1], s * .4, COL.white, .05); });
      ctx.showBase(); ctx.glowLogo(true);
      anim(ctx.logo, [{ transform: 'scale(0)', filter: 'brightness(5)' }, { transform: 'scale(1.3)', filter: 'brightness(1.8)', offset: .55 }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 640, easing: 'cubic-bezier(.2,.9,.3,1.1)' });
      ctx.impact(1.5, COL.gold);
      await wait(640, t);
    } },
    { name: 'هالة النور', note: 'هالة تتوسع وأشعة تدور والشعار يصعد منها متوهجًا', async run(t) {
      ctx.glowLogo(true); ctx.raysTo(.9, 1400); ctx.haloTo(1, 900, 1.1);
      for (let i = 0; i < 4; i++) { ctx.ring(CC[0], CC[1], { r0: 10, r1: 400 + i * 30, w: 26 - i * 4, c: [COL.gold, COL.cyan, COL.white, COL.gold][i], dur: .9 + i * .12 }); await wait(190, t); }
      ctx.showBase();
      anim(ctx.logo, [{ transform: 'translateY(26%) scale(.5)', opacity: 0, filter: 'brightness(3.5)' }, { transform: 'translateY(0) scale(1.06)', opacity: 1, filter: 'brightness(1.6)', offset: .65 }, { transform: 'none', opacity: 1, filter: 'brightness(1)' }], { duration: 900, easing: 'cubic-bezier(.2,.8,.3,1)' });
      for (let i = 0; i < 16; i++) { ctx.sparks(CC[0] + r(-140, 140), 420, 12, { angle: -1.57, spread: .45, speed: [260, 780], g: 360, life: [.7, 1.5], colors: WARM }); await wait(45, t); }
      ctx.flare(CC[0], CC[1] + 20, { len: 520, th: 20, dur: .9 }); ctx.shake(7, 400);
      await wait(350, t);
    } },
    { name: 'مطرقة الحدّاد', note: 'يسقط كالمطرقة على الأرض ويتطاير الشرار على الجانبين', async run(t) {
      ctx.glowLogo(true); ctx.showBase();
      const gy = 420;
      await anim(ctx.logo, [{ transform: 'translateY(-140%) scaleY(1.25)' }, { transform: 'translateY(0) scaleY(1.05)' }], { duration: 430, easing: 'cubic-bezier(.7,0,1,.6)' });
      anim(ctx.logo, [{ transform: 'scale(1.2,.78)', transformOrigin: '50% 92%' }, { transform: 'scale(.96,1.07)', transformOrigin: '50% 92%', offset: .5 }, { transform: 'none' }], { duration: 650, easing: 'ease-out' });
      ctx.flash('#ffe9b0', .75, 400); ctx.shake(30, 760);
      ctx.ring(CC[0], gy, { r1: 420, w: 20, ry: .22, c: COL.gold, dur: .7 }); ctx.ring(CC[0], gy, { r1: 300, w: 10, ry: .22, c: COL.white, dur: .55 });
      ctx.sparks(CC[0], gy, 170, { angle: -2.6, spread: .5, speed: [300, 1200], g: 1500, life: [.6, 1.4], colors: WARM, tl: .05 });
      ctx.sparks(CC[0], gy, 170, { angle: -.54, spread: .5, speed: [300, 1200], g: 1500, life: [.6, 1.4], colors: WARM, tl: .05 });
      ctx.sparks(CC[0], gy, 60, { angle: -1.57, spread: .9, speed: [200, 800], g: 900, life: [.5, 1.2], colors: [COL.white, COL.gold] });
      ctx.flare(CC[0], gy, { len: 640, th: 22, dur: .8 }); ctx.haloTo(1, 300, 1.1); ctx.raysTo(.6, 900);
      await wait(700, t);
    } },
    { name: 'دوّامة الشرار', note: 'مئات الشرارات تدور بدوّامة وتتجمع لتصنع الشعار', async run(t) {
      const [cx, cy] = P(CC[0], CC[1]); const R0 = Math.hypot(cw, ch) * .6, dur = 1.5;
      for (let i = 0; i < 320; i++) {
        const a0 = r(0, 6.283), turns = r(1.2, 2.4), d = r(.9, dur), dl = r(0, dur - d), R = R0 * r(.4, 1);
        const p = { x: cx, y: cy, vx: 0, vy: 0, g: 0, drag: 0, life: d, max: d, size: r(1.3, 3.2) * Math.max(.7, rect.s * 1.3), c: pick(i % 3 ? WARM : COOL), tl: 0, blend: 'lighter', glow: 3.2, delay: dl };
        p.upd = (q) => { const k = 1 - q.life / q.max, a = a0 + turns * 6.283 * k, rad = R * (1 - k) * (1 - k); q.x = cx + Math.cos(a) * rad; q.y = cy + Math.sin(a) * rad * .92; };
        parts.push(p);
      }
      ctx.haloTo(.7, 1300, .5);
      await ctx.tween(t, 1500, (k) => { if (k > .55) ctx.glowDot(CC[0], CC[1], 20 + 120 * (k - .55) * (k - .55) * 5, COL.white, .05); });
      ctx.showBase(); ctx.glowLogo(true);
      anim(ctx.logo, [{ transform: 'scale(.4) rotate(-25deg)', opacity: 0, filter: 'brightness(5)' }, { transform: 'scale(1.12) rotate(4deg)', opacity: 1, filter: 'brightness(1.8)', offset: .55 }, { transform: 'none', filter: 'brightness(1)' }], { duration: 700, easing: 'cubic-bezier(.2,.9,.3,1.1)' });
      ctx.impact(1.2, COL.gold);
      await wait(600, t);
    } },
    { name: 'نيزك ناري', note: 'كرة نار تهوي بذيل من الشرار وتصطدم بانفجار كبير', async run(t) {
      const from = [-190, -260], to = CC;
      await ctx.tween(t, 640, (k) => {
        const e = k * k, x = from[0] + (to[0] - from[0]) * e, y = from[1] + (to[1] - from[1]) * e;
        ctx.glowDot(x, y, 70, COL.orange, .07); ctx.glowDot(x, y, 34, COL.white, .07); ctx.glowDot(x, y, 100, COL.amber, .06);
        ctx.sparks(x, y, 9, { angle: Math.atan2(from[1] - to[1], from[0] - to[0]), spread: .5, speed: [80, 500], g: 80, life: [.3, .9], colors: [COL.orange, COL.gold, COL.white], size: [2, 5], tl: .05 });
      });
      ctx.showBase(); ctx.glowLogo(true);
      anim(ctx.logo, [{ transform: 'scale(1.7) rotate(-6deg)', opacity: 0, filter: 'brightness(5)' }, { transform: 'scale(.95)', opacity: 1, filter: 'brightness(1.5)', offset: .4 }, { transform: 'none', filter: 'brightness(1)' }], { duration: 640, easing: 'ease-out' });
      ctx.impact(1.7, COL.orange);
      ctx.sparks(CC[0], CC[1], 120, { speed: [200, 1100], life: [.8, 1.8], g: 1100, colors: [COL.orange, COL.gold], size: [2, 5], tl: .05 });
      await wait(750, t);
    } },
    { name: 'بوابة السرعة', note: 'عبور سريع بخطوط ضوء مندفعة وحلقات تدور ثم يرتطم الشعار', async run(t) {
      ctx.glowLogo(true);
      const [cx, cy] = P(CC[0], CC[1]), R = Math.hypot(cw, ch) * .6;
      for (let i = 0; i < 220; i++) {
        const a = r(0, 6.283), d = r(.45, .9), s0 = R * r(.05, .3), s1 = R * r(.9, 1.3);
        parts.push({ x: cx + Math.cos(a) * s0, y: cy + Math.sin(a) * s0, vx: Math.cos(a) * (s1 - s0) / d, vy: Math.sin(a) * (s1 - s0) / d, g: 0, drag: 0, life: d, max: d, size: r(1, 2.6) * Math.max(.7, rect.s * 1.2), c: pick([COL.white, COL.ice, COL.gold, COL.cyan]), tl: .28, blend: 'lighter', glow: 1.6, delay: r(0, .45) });
      }
      for (let i = 0; i < 5; i++) { ctx.ring(CC[0], CC[1], { r0: 400, r1: 40, w: 14 - i * 2, c: [COL.cyan, COL.white, COL.gold, COL.cyan, COL.white][i], dur: .7 }); await wait(90, t); }
      ctx.haloTo(.7, 500, .5);
      ctx.showBase();
      await anim(ctx.logo, [{ transform: 'scale(.02)', opacity: 0, filter: 'brightness(6)' }, { transform: 'scale(1.25)', opacity: 1, filter: 'brightness(2)', offset: .75 }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 560, easing: 'cubic-bezier(.1,.8,.2,1)' });
      ctx.impact(1.3, COL.cyan);
      await wait(500, t);
    } },
    { name: 'ألعاب نارية', note: 'ثلاث قذائف نارية تنفجر بالألوان ثم انفجار كبير يظهر الشعار', async run(t) {
      const shells = [[80, 130, COL.gold], [450, 100, COL.cyan], [262, 40, COL.pink]];
      let done = 0;
      shells.forEach(([sx, sy, c], idx) => {
        setTimeout(async () => {
          if (!alive(t)) return;
          const x0 = 262 + (sx - 262) * .3, y0 = 640;
          await ctx.tween(t, 520, (k) => { const x = x0 + (sx - x0) * k, y = y0 + (sy - y0) * easeOut(k); ctx.glowDot(x, y, 16, COL.white, .06); ctx.sparks(x, y, 3, { angle: 1.57, spread: .3, speed: [30, 160], g: 200, life: [.3, .7], colors: WARM }); });
          if (!alive(t)) return;
          ctx.flash('#fff', .22, 200); ctx.flare(sx, sy, { len: 200, th: 10, dur: .5, c });
          ctx.sparks(sx, sy, 150, { speed: [120, 420], g: 190, drag: 1.4, life: [1, 1.8], colors: [c, COL.white, c, COL.gold], size: [1.6, 3.4], tl: .035 });
          ctx.ring(sx, sy, { r1: 150, w: 8, c, dur: .6 }); ctx.shake(5, 300); done++;
        }, idx * 330);
      });
      await wait(1450, t);
      ctx.showBase(); ctx.glowLogo(true);
      anim(ctx.logo, [{ transform: 'scale(.2)', opacity: 0, filter: 'brightness(5)' }, { transform: 'scale(1.2)', opacity: 1, filter: 'brightness(1.8)', offset: .6 }, { transform: 'none', filter: 'brightness(1)' }], { duration: 600, easing: 'cubic-bezier(.2,.9,.3,1.1)' });
      ctx.impact(1.35, COL.gold);
      for (let i = 0; i < 5; i++) ctx.sparks(r(60, 470), -20, 22, { angle: 1.57, spread: .5, speed: [60, 240], g: 220, life: [1.4, 2.6], colors: MIX, size: [2, 4], tl: .02, delay: r(0, .6) });
      await wait(650, t);
    } },
    { name: 'تشغيل النيون', note: 'الشعار يومض كالنيون وتلتف حوله أقواس كهربائية ثم يشتعل', async run(t) {
      ctx.glowLogo(true); ctx.showBase();
      const seq = [0, 1, 0, .25, 1, 0, .6, 1, .2, 1];
      for (const o of seq) {
        ctx.logo.style.opacity = o; ctx.logo.style.filter = `drop-shadow(0 0 ${12 + o * 34}px rgba(255,214,110,${.4 + o * .5})) drop-shadow(0 0 ${20 + o * 50}px rgba(40,190,230,${.3 + o * .5})) brightness(${.7 + o * 1.1})`;
        if (o > .5) { const a = r(0, 6.283); ctx.bolt(CC[0] + Math.cos(a) * 130, CC[1] + Math.sin(a) * 130, CC[0] + Math.cos(a + .9) * 215, CC[1] + Math.sin(a + .9) * 215, { disp: 36, w: 5, branches: 0, dur: .2 }); ctx.sparks(CC[0] + Math.cos(a) * 200, CC[1] + Math.sin(a) * 200, 8, { speed: [60, 260], g: 100, life: [.3, .7], colors: COOL }); }
        await wait(r(70, 150), t);
      }
      ctx.logo.style.opacity = 1;
      anim(ctx.logo, [{ transform: 'scale(.98)', filter: 'brightness(2.4)' }, { transform: 'scale(1.08)', filter: 'brightness(1.6)', offset: .3 }, { transform: 'none', filter: 'brightness(1)' }], { duration: 700, easing: 'ease-out' });
      for (let i = 0; i < 6; i++) ctx.bolt(CC[0] + Math.cos(i * 1.047) * 120, CC[1] + Math.sin(i * 1.047) * 120, CC[0] + Math.cos(i * 1.047 + .3) * 280, CC[1] + Math.sin(i * 1.047 + .3) * 280, { disp: 50, w: 6, branches: 1, dur: .35 });
      ctx.impact(1.2, COL.cyan);
      await wait(600, t);
    } },
    { name: 'الطلقة', note: 'خطوط سرعة أفقية والشعار ينطلق من بعيد ويرتطم مع وميض عدسة', async run(t) {
      const [, cy] = P(CC[0], CC[1]);
      for (let i = 0; i < 150; i++) {
        const y = r(0, ch), d = r(.35, .7), sp = r(2200, 4200);
        parts.push({ x: cw + 60, y, vx: -sp, vy: 0, g: 0, drag: 0, life: d, max: d, size: r(.8, 2.4) * Math.max(.7, rect.s * 1.2), c: pick([COL.white, COL.ice, COL.gold]), tl: r(.06, .16), blend: 'lighter', glow: 1.4, delay: r(0, .5) });
      }
      ctx.haloTo(.5, 700, .6); ctx.glowLogo(true); ctx.showBase();
      anim(ctx.logo, [{ transform: 'scale(4.2) translateX(30%)', opacity: 0, filter: 'blur(16px) brightness(3)' }, { transform: 'scale(.92)', opacity: 1, filter: 'blur(0) brightness(1.6)', offset: .72 }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 760, easing: 'cubic-bezier(.15,.8,.25,1)', delay: 480 });
      await wait(1180, t);
      ctx.flare(CC[0], CC[1], { len: 1100, th: 34, dur: 1, c: COL.ice }); ctx.flare(CC[0], CC[1], { len: 520, th: 18, dur: .8, c: COL.gold });
      ctx.impact(1.3, COL.ice);
      await wait(520, t);
    } },
  ];
  ctx.samples = SAMPLES;

  ctx.stop = () => { token++; cancelAnimationFrame(raf); parts = []; rings = []; bolts = []; flares = []; };
  ctx.play = (i, cb = {}) => {
    ctx.stop(); const t = token; build();
    if (reduce()) { ctx.night.style.opacity = 0; ctx.base.style.opacity = 1; ctx.stars.style.opacity = 1; ctx.chk.style.setProperty('--p', '130%'); ctx.txt.style.setProperty('--p', '130%'); return; }
    last = performance.now(); raf = requestAnimationFrame(frame);
    (async () => {
      try {
        await SAMPLES[i].run(t);
        ctx.dawn(1500);
        await ctx.writeCheck(t); ctx.twinkle(); await wait(200, t);
        await ctx.writeTitle(t); ctx.glowLogo(false); if (cb.onTitle) cb.onTitle();
        await ctx.finale(t); ctx.idle(t);
      } catch { /* وقف */ }
    })();
  };
  ctx.resize = () => { if (cv) measure(); };
  return ctx;
}
globalThis.Intro = { mount };
})();
