'use strict';
/* سوبر ثابت — تجربة المرحلة ١ (المنامة). كل شي محلي، شخصيات بيكسل من الصور المعتمدة. */
// اللمس = شاشة اللمس هي المؤشر الأساسي (جوال/آيباد). الكمبيوتر (حتى لو شاشته تلمس) بدون أزرار. ?touch=1 للتجربة.
const isTouch = matchMedia('(pointer:coarse)').matches || /[?&]touch/.test(location.search);
// عرض المشهد يتكيّف مع شاشة الجهاز (٦٤٠ إلى ٨٠٠) عشان تتعبّى الشاشة بدون تمطيط؛ الكمبيوتر ٦٤٠ دائماً
const SCR_A = Math.max(innerWidth, innerHeight) / Math.max(1, Math.min(innerWidth, innerHeight));
let W = isTouch ? Math.max(640, Math.min(800, Math.floor(360 * SCR_A / 8) * 8)) : 640;
const H = 360, T = 40, ROWS = 9, GY = 280, ARENA_COLS = Math.ceil((W + 20) / 40);
const cv = document.getElementById('g'); cv.width = W; const ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
const $ = id => document.getElementById(id);

/* ---------- الحجم ---------- */
if (isTouch) { $('touch').hidden = false; document.documentElement.classList.add('touch'); }
/* تخطيط التحكم الشخصي (مكان وحجم كل مجموعة) لكل وضع: p = واقف، l = بالعرض. المكان نسبة من الشاشة */
const LAY_KEY = 'super-thabit-lay';
const layDef = () => ({ L: { x: 0, y: 0, s: 1 }, R: { x: 0, y: 0, s: 1 } });
let LAY = (() => { try { const o = JSON.parse(localStorage.getItem(LAY_KEY) || '{}'); return { p: Object.assign(layDef(), o.p || {}), l: Object.assign(layDef(), o.l || {}) }; } catch (e) { return { p: layDef(), l: layDef() }; } })();
let layOr = 'l', layEditing = false, layFrom = '';
const saveLay = () => { try { localStorage.setItem(LAY_KEY, JSON.stringify(LAY)); } catch (e) { } };
function applyLay(tc, sw, sh, u) {
  const o = LAY[layOr], L = o.L, R = o.R;
  tc.style.setProperty('--ul', u * L.s + 'px'); tc.style.setProperty('--ur', u * R.s + 'px');
  tc.style.setProperty('--lx', L.x * sw + 'px'); tc.style.setProperty('--ly', L.y * sh + 'px');
  tc.style.setProperty('--rx', R.x * sw + 'px'); tc.style.setProperty('--ry', R.y * sh + 'px');
}
function fit() {
  const st = $('stage'), tc = $('touch'), sw = st.clientWidth || innerWidth, sh = st.clientHeight || innerHeight;
  let s = Math.min(sw / W, sh / H);
  if (s >= 2 && !isTouch) s = Math.floor(s);
  const gw = Math.floor(W * s), gh = Math.floor(H * s);
  cv.style.width = gw + 'px'; cv.style.height = gh + 'px';
  const stk = isTouch && sh - gh >= 150; // واقف أو آيباد: اللعبة فوق والتحكم تحت
  st.classList.toggle('top', stk);
  let u, bm;
  if (stk) { // وضع الطول: اللعبة بنص المساحة فوق التحكم، والتحكم ثابت تحت
    u = Math.max(40, Math.min(sw / 8.3, (sh - gh) * .3, 112)); bm = u * .8;
    cv.style.setProperty('--gt', Math.max(8, (sh - (u * .8 * 3.5 + bm * .8 + 24) - gh) / 2) + 'px');
  } else { // وضع العرض: التحكم شفاف فوق اللعبة
    u = Math.max(40, Math.min(sh * .15, sw * .075, 100)); bm = u * .3; cv.style.removeProperty('--gt');
  }
  u *= .8; bm *= .8; layOr = stk ? 'p' : 'l'; /* الحجم الافتراضي أصغر بـ٢٠٪ */
  tc.style.setProperty('--u', u + 'px'); tc.style.setProperty('--bm', bm + 'px'); applyLay(tc, sw, sh, u);
  if (typeof layFit === 'function') layFit();
}
ARENA_W = ARENA_COLS * T - 20; addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 120)); fit();

/* ---------- مدخلات ---------- */
const atkBtn = document.querySelector('[data-k=atk]');
const keys = { left: false, right: false, jump: false, run: false, atk: false, down: false };
let jumpPressed = false, atkPressed = false, giftDoneLv = -1;
const KMAP = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', ' ': 'jump', arrowup: 'jump', w: 'jump', z: 'jump', shift: 'run', x: 'run', c: 'atk', v: 'atk', k: 'atk', arrowdown: 'down', s: 'down' };
function setKey(k, v) { if (v && !keys[k]) { if (k === 'jump') jumpPressed = true; if (k === 'atk') atkPressed = true; } keys[k] = v; }
// نقرأ مكان المفتاح (code) أولاً فيشتغل مع الكيبورد العربي أيضاً، ثم الحرف كاحتياط
const CMAP = { KeyA: 'left', KeyD: 'right', KeyW: 'jump', KeyZ: 'jump', KeyX: 'run', KeyC: 'atk', KeyV: 'atk', KeyK: 'atk', KeyS: 'down', Space: 'jump', ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ArrowDown: 'down', ShiftLeft: 'run', ShiftRight: 'run' };
const keyOf = e => CMAP[e.code] || KMAP[(e.key || '').toLowerCase()];
addEventListener('keydown', e => { const k = keyOf(e); if (k) { setKey(k, true); e.preventDefault(); } });
addEventListener('keyup', e => { const k = keyOf(e); if (k) { setKey(k, false); e.preventDefault(); } });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
/* حماية من ضياع حدث رفع الإصبع (آيباد/سفاري أحياناً ما يرسله): نتتبع عدد الأصابع الفعلي بأحداث اللمس، وكل تفريغ طارئ يمر من هنا */
const TCTL = []; let tcount = 0, hasTouchEv = false;
function releaseAllTouch() { for (const f of TCTL) f(); }
for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) addEventListener(ev, e => { hasTouchEv = true; tcount = e.touches.length; if (tcount === 0 && ev !== 'touchstart') releaseAllTouch(); }, { capture: true, passive: true });
setInterval(() => { if (hasTouchEv && tcount === 0) releaseAllTouch(); }, 200); // حارس: ما فيه أصبع على الشاشة = ما فيه اتجاه ضاغط
addEventListener('blur', releaseAllTouch); addEventListener('pagehide', releaseAllTouch); addEventListener('orientationchange', releaseAllTouch);
document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAllTouch(); });
// أزرار اليمين على شكل أزرار البلايستيشن: ✕ قفز · ◻ الهلال · ○ جري · △ إيقاف: تتبع الإصبع لو سحبته من زر لزر بدون ما ترفعه (من الجري للقفز يقفز على طول)، والجري يبقى طالما إصبعك بدأ عليه
(function () {
  const btns = [...document.querySelectorAll('#apad button, #dpad2 button')], pts = new Map();
  const groups = [...document.querySelectorAll('#apad, #dpad2')].map(p => [...p.querySelectorAll('button')].filter(b => b.dataset.k !== 'pause'));
  function apply() {
    const onB = new Set(), onK = {};
    for (const [, p] of pts) {
      for (const gr of groups) { // بكل مجموعة نختار أقرب زر للإصبع (ما يضغط زرين بالغلط لو لمس الفراغ بينهم)
        let best = null, bd = 1e9;
        for (const b of gr) { const r = b.getBoundingClientRect(), m = 5; if (p.x >= r.left - m && p.x <= r.right + m && p.y >= r.top - m && p.y <= r.bottom + m) { const d = Math.hypot(p.x - (r.left + r.right) / 2, p.y - (r.top + r.bottom) / 2); if (d < bd) { bd = d; best = b; } } }
        if (best) { onB.add(best); onK[best.dataset.k] = 1; }
      }
      if (p.start === 'run') onK.run = 1;
    }
    for (const gr of groups) for (const b of gr) { b.classList.toggle('on', onB.has(b)); const k = b.dataset.k; if (keys[k] !== !!onK[k]) setKey(k, !!onK[k]); }
  }
  for (const b of btns) {
    if (b.dataset.k === 'pause') { b.addEventListener('pointerdown', e => { e.preventDefault(); if (hambOn() && !paused) { initAudio(); setPause(true); } }); b.addEventListener('contextmenu', e => e.preventDefault()); continue; }
    b.addEventListener('pointerdown', e => { e.preventDefault(); pts.set(e.pointerId, { x: e.clientX, y: e.clientY, start: b.dataset.k }); apply(); });
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (p) { p.x = e.clientX; p.y = e.clientY; apply(); } });
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { if (pts.delete(e.pointerId)) apply(); });
  addEventListener('blur', () => { pts.clear(); apply(); });
  TCTL.push(() => { pts.clear(); apply(); }); // تفريغ طارئ لو ضاع حدث الرفع
})();
// عصا اليسار: شريط سهمين ◀ ▶ (و▼ للانحناء). حط إصبعك بأي مكان بمنطقتها وحرّكه: يمين = يمشي يمين، يسار = يرجع، تحت = ينحني. القياس من نقطة لمستك، وإذا بدّلت الاتجاه يستجيب على طول
// الاستقبال بأحداث اللمس (الأضمن على آيباد) مع أحداث المؤشر احتياطاً. أي لمسة جديدة تكسر العالقة بدل ما تنتجاهل
(function () {
  const zone = $('dzone'), base = $('sbase'), knob = $('sknob'); let src = null, srcT = 0, ax = 0, ay = 0, U = 56;
  const rest = () => { base.classList.remove('act'); knob.style.transform = 'translate(-50%,-50%)'; };
  function move(x, y) {
    const mx = U * 1.0, my = U * .55; let dx = x - ax, dy = y - ay;
    if (dx > mx) { ax = x - mx; dx = mx; } else if (dx < -mx) { ax = x + mx; dx = -mx; } // المرجع يلحق الإصبع فالرجوع للاتجاه الثاني فوري
    if (dy > my) { ay = y - my; dy = my; } else if (dy < 0) { ay = y; dy = 0; }
    knob.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy * .8 + 'px))';
    const L = dx < -.3 * U, R = dx > .3 * U, D = dy > .32 * U;
    for (const [k, v] of [['left', L], ['right', R], ['down', D]]) if (keys[k] !== v) setKey(k, v);
  }
  function endStick() { src = null; for (const k of ['left', 'right', 'down']) if (keys[k]) setKey(k, false); rest(); }
  function begin(s, x, y) {
    if (src !== null) endStick(); // لمسة جديدة تكسر أي لمسة عالقة
    if (state === 'gift' || state === 'monIntro' || state === 'card') cv.dispatchEvent(new PointerEvent('pointerdown', { bubbles: false })); // البطاقات والمشاهد تكمل بلمسة
    src = s; srcT = performance.now(); U = parseFloat(getComputedStyle($('touch')).getPropertyValue('--ul')) || 45; ax = x; ay = y; base.classList.add('act'); move(x, y);
  }
  // مؤشر (كمبيوتر وأندرويد)
  zone.addEventListener('pointerdown', e => { e.preventDefault(); try { zone.setPointerCapture(e.pointerId); } catch (x) { } begin('p' + e.pointerId, e.clientX, e.clientY); });
  addEventListener('pointermove', e => { if (src === 'p' + e.pointerId) move(e.clientX, e.clientY); });
  const pend = e => { if (src === 'p' + e.pointerId) endStick(); };
  addEventListener('pointerup', pend); addEventListener('pointercancel', pend);
  // لمس (آيفون/آيباد): هو المالك لو وصل مع نفس الإصبع
  zone.addEventListener('touchstart', e => {
    e.preventDefault(); const t = e.changedTouches[0]; if (!t) return;
    if (src !== null && src[0] === 'p' && performance.now() - srcT < 120) { src = 't' + t.identifier; return; } // نفس الإصبع اللي بدأ بالمؤشر: ننقل الملكية له
    begin('t' + t.identifier, t.clientX, t.clientY);
  }, { passive: false });
  addEventListener('touchmove', e => { if (src && src[0] === 't') for (const t of e.changedTouches) if (src === 't' + t.identifier) move(t.clientX, t.clientY); }, { passive: true });
  const tend = e => { if (src && src[0] === 't') for (const t of e.changedTouches) if (src === 't' + t.identifier) endStick(); };
  addEventListener('touchend', tend, true); addEventListener('touchcancel', tend, true);
  zone.addEventListener('contextmenu', e => e.preventDefault());
  TCTL.push(endStick);
})();
/* طريقة التحريك يختارها اللاعب: سحب بالإصبع (شريط) أو أزرار ◀ ▶ منفصلة */
const CTL_KEY = 'super-thabit-ctl';
function getCtl() { try { return localStorage.getItem(CTL_KEY) === 'btn' ? 'btn' : 'slide'; } catch (e) { return 'slide'; } }
function setCtl(m) {
  try { localStorage.setItem(CTL_KEY, m); } catch (e) { }
  document.documentElement.classList.toggle('ctl-btn', m === 'btn'); releaseAllTouch();
  const s = $('ctlSel'); if (s) s.value = m; const b = $('pctl'); if (b) b.textContent = 'طريقة التحريك: ' + (m === 'btn' ? 'أزرار ◀ ▶' : 'سحب بالإصبع');
}
setCtl(getCtl());
/* ---------- محرّر مكان وحجم التحكم ---------- */
const layGroup = w => w === 'L' ? [...document.querySelectorAll(getCtl() === 'btn' ? '#dpad2' : '#sbase')] : [$('apad')];
function layRect(w) { const r = layGroup(w)[0].getBoundingClientRect(); return r; }
function layPlace() {
  for (const w of ['L', 'R']) { const r = layRect(w), f = $('f' + w), pad = 8; f.style.left = r.left - pad + 'px'; f.style.top = r.top - pad + 'px'; f.style.width = r.width + 2 * pad + 'px'; f.style.height = r.height + 2 * pad + 'px'; }
}
function layClamp(w) { // يرجع المجموعة داخل الشاشة لو طلعت برا
  const st = $('stage'), sw = st.clientWidth, sh = st.clientHeight, r = layRect(w), o = LAY[layOr][w]; let dx = 0, dy = 0;
  if (r.left < 4) dx = 4 - r.left; else if (r.right > sw - 4) dx = sw - 4 - r.right; if (r.top < 4) dy = 4 - r.top; else if (r.bottom > sh - 4) dy = sh - 4 - r.bottom;
  if (dx || dy) { o.x += dx / sw; o.y += dy / sh; fit(); }
}
function layFit() { if (layEditing) layPlace(); }
function layOpen(from) {
  layFrom = from; layEditing = true; releaseAllTouch(); document.documentElement.classList.add('ledit'); $('ledit').hidden = false;
  if (from === 'opts') $('title').style.display = 'none'; else $('pause').hidden = true;
  $('touch').style.visibility = 'visible'; touchVis = true; fit(); layPlace(); laySync();
}
function layClose() {
  layEditing = false; saveLay(); document.documentElement.classList.remove('ledit'); $('ledit').hidden = true;
  if (layFrom === 'opts') $('title').style.display = ''; else $('pause').hidden = false;
}
function laySync() { $('sL').value = Math.round(LAY[layOr].L.s * 100); $('sR').value = Math.round(LAY[layOr].R.s * 100); }
(function () {
  for (const w of ['L', 'R']) {
    const f = $('f' + w); let id = null, sx = 0, sy = 0, ox = 0, oy = 0;
    f.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; try { f.setPointerCapture(id); } catch (x) { } sx = e.clientX; sy = e.clientY; ox = LAY[layOr][w].x; oy = LAY[layOr][w].y; });
    f.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const st = $('stage'), o = LAY[layOr][w]; o.x = ox + (e.clientX - sx) / st.clientWidth; o.y = oy + (e.clientY - sy) / st.clientHeight; fit(); layClamp(w); layPlace(); });
    const end = e => { if (e.pointerId === id) id = null; }; f.addEventListener('pointerup', end); f.addEventListener('pointercancel', end);
  }
  for (const w of ['L', 'R']) $('s' + w).addEventListener('input', e => { LAY[layOr][w].s = e.target.value / 100; fit(); layClamp(w); layPlace(); });
  $('lreset').addEventListener('click', () => { LAY[layOr] = layDef(); fit(); layPlace(); laySync(); });
  $('ldone').addEventListener('click', layClose);
})();

/* ---------- صوت ---------- */
let AC = null;
function beep(f, d, type = 'square', v = .045, slide = 0) {
  if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.linearRampToValueAtTime(Math.max(40, f + slide), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + .02);
}
const sfx = {
  jump: () => beep(300, .2, 'square', .04, 380), pen: () => { beep(988, .07); setTimeout(() => beep(1319, .13), 55); },
  stomp: () => beep(220, .12, 'square', .06, -120), bump: () => beep(140, .09, 'square', .06), swim: () => beep(300, .08, 'sine', .05, 160), power: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => beep(f, .12), i * 70)); },
  hurt: () => beep(300, .3, 'sawtooth', .05, -220), moon: () => { [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => beep(f, .1, 'triangle'), i * 60)); },
  wave: () => beep(660, .18, 'triangle', .05, 500), ok: () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, .15, 'triangle'), i * 90)); }, no: () => { beep(220, .18, 'square', .05, -60); setTimeout(() => beep(170, .25, 'square', .05, -60), 150); },
  lose: () => { beep(170, .14, 'square', .08, -90); [392, 370, 349].forEach((f, i) => setTimeout(() => beep(f, .2, 'sawtooth', .06, -22), 220 + i * 240)); setTimeout(() => beep(294, 1.0, 'sawtooth', .06, -100), 960); },
  life: () => { [660, 880, 1320].forEach((f, i) => setTimeout(() => beep(f, .15, 'triangle'), i * 100)); }, pop: () => beep(900, .1, 'triangle', .05, 600)
};

/* ---------- الصور ---------- */
let atlas = null, A = null;
const tintCache = {};
function load() {
  return Promise.all([
    new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'assets/atlas.png'; }),
    fetch('assets/atlas.json').then(r => r.json()),
    document.fonts.load('800 20px Cairo')
  ]).then(([img, json]) => { atlas = img; A = json; });
}
function blit(name, dx, dy, flip, sx = 0, sy = 0, sw = 0, sh = 0, dw = 0, dh = 0) {
  const a = A[name]; if (!a) return;
  sw = sw || a[2]; sh = sh || a[3]; dw = dw || sw; dh = dh || sh;
  if (flip) { ctx.save(); ctx.translate(Math.round(dx + dw), Math.round(dy)); ctx.scale(-1, 1); ctx.drawImage(atlas, a[0] + sx, a[1] + sy, sw, sh, 0, 0, dw, dh); ctx.restore(); }
  else ctx.drawImage(atlas, a[0] + sx, a[1] + sy, sw, sh, Math.round(dx), Math.round(dy), dw, dh);
}
function tint(name, col, alpha) {
  const k = name + col + alpha; if (tintCache[k]) return tintCache[k];
  const a = A[name], c = document.createElement('canvas'); c.width = a[2]; c.height = a[3]; const x = c.getContext('2d');
  x.drawImage(atlas, a[0], a[1], a[2], a[3], 0, 0, a[2], a[3]); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = alpha; x.fillStyle = col; x.fillRect(0, 0, a[2], a[3]);
  return (tintCache[k] = c);
}
function sprBottom(name, cx, bottom, flip, tintCol) {
  const a = A[name]; if (!a) return; const x = Math.round(cx - a[2] / 2), y = Math.round(bottom - a[3]);
  if (tintCol) { const c = tint(name, tintCol, .75); if (flip) { ctx.save(); ctx.translate(x + a[2], y); ctx.scale(-1, 1); ctx.drawImage(c, 0, 0); ctx.restore(); } else ctx.drawImage(c, x, y); }
  else blit(name, x, y, flip);
}

/* ---------- المستوى ---------- */
const T_AIR = 0, T_GRASS = 1, T_DIRT = 2, T_BRICK = 3, T_Q = 4, T_USED = 5, T_STONE = 6, T_PIPE = 7, T_TOP2 = 8, T_FILL2 = 9, T_MAGIC = 10, T_HIDE = 11, T_RAMP = 12;
let RAMP = {}, RAMPN = 0; // أرض منحنية: مفتاح (صف*1000+عمود) ← [ارتفاع الحافة اليسرى، اليمنى، بديل]
const T_TOP = T_GRASS;
let COLS = 120, BOSS_A0 = 0;
let poofs = [], tiles, qinfo, pipes, bumps, pens, powerups, enemies, particles, floaters, waves, flags, bubbles, movers = [], SURF = [], cam, time = 0;
let curLv = 0, LV = null, QS = null, BLD_X = 0, boss = null, roomStack = [], inRoom = false, lock = false, warpT = 0, warpPipe = null, warpCool = 0, trans = null, cardT = 0, shakeT = 0, TX = null;
let diff = 0, liftT = 0, liftRise = 0, liftDoor = 0, swimCd = 0, chaseT = 3, hasHoop = false, rescue = null, dyT = 0, dyPit = false, lsT = 0, lsLives = 0, lsLv = 0, lsOver = false, P, lives, penCount, msg = { t: '', k: 0 }, doorOpen, state = 'menu', cp, lastSafe, easy = false, wrongT = 0, winT = 0;
const SINK = 2;

function setT(c, r, t) { if (c >= 0 && c < COLS && r >= 0 && r < ROWS) tiles[r][c] = t; }
function arcPens(x0, x1, y, hgt, n, col) { for (let i = 0; i < n; i++) { const u = n === 1 ? .5 : i / (n - 1); pens.push({ x: x0 + (x1 - x0) * u, y: y - Math.sin(u * Math.PI) * hgt, col, got: false }); } }
const ET = {
  blob:   { pre: 'm',  w: 34, h: 34, sp: 48, def: -1 },
  deefan: { pre: 'ud', w: 38, h: 70, sp: 38, def: 1 },
  sinnor: { pre: 'sn', w: 54, h: 42, sp: 80, def: 1 },
  saaf:   { pre: 'us', w: 52, h: 104, sp: 34, def: 1 },
  himar:  { pre: 'uh', w: 38, h: 70, sp: 46, def: 1 },
  darya:  { pre: 'bd', w: 44, h: 86, sp: 48, def: 1 },
  bashir: { pre: 'bb', w: 44, h: 40, sp: 0, def: -1, fly: true },
  howhow: { pre: 'hw', w: 96, h: 124, sp: 26, def: 1, immortal: true },
  hamoor: { pre: 'hm', w: 56, h: 32, sp: 42, def: 1, fly: true, poof: 'hm_poof' },
  danah:  { pre: 'dn', w: 50, h: 30, sp: 0, def: 1 }
};
for (const [k, pre] of [['hamoorG', 'hg'], ['hamoorO', 'ho'], ['hamoorR', 'hr']]) ET[k] = Object.assign({}, ET.hamoor, { pre, ai: 'hamoor' });
// النسخ المتحوّلة (المرحلة الأخيرة): نفس السلوك بسرعة أكبر
for (const [k, base, pre, f] of [['xdarya', 'darya', 'xbd', 1.2], ['xsaaf', 'saaf', 'xus', 1.15], ['xhimar', 'himar', 'xuh', 1.2], ['xdeefan', 'deefan', 'xud', 1.25], ['xsinnor', 'sinnor', 'xsn', 1.15], ['xbashir', 'bashir', 'xbb', 1.0], ['xhowhow', 'howhow', 'xhw', 1.15]])
  ET[k] = Object.assign({}, ET[base], { pre, ai: base, sp: Math.round(ET[base].sp * f), dark: true });
for (const k in ET) if (!ET[k].ai) ET[k].ai = k;
function addEnemy(type, c, row) {
  const k = ET[type], gy = (row !== undefined ? row : (SURF[c] > 8 ? 7 : SURF[c])) * T, y = k.fly ? Math.max(30, gy - 150) : gy - k.h;
  const e = { type, x: c * T + (T - k.w) / 2, y, gy, w: k.w, h: k.h, vx: 0, vy: 0, on: false, st: 'walk', stunT: 0, face: -1, t: Math.random() * 3, ph: 'walk', pt: 0, cd: 1 + Math.random(), mode: 1, bx: c * T + (T - k.w) / 2, by: y, beam: null, hit: false, mt: 0 };
  if (!k.fly) e.vx = k.sp * e.face; enemies.push(e);
}

function resetLevelState() {
  tiles = Array.from({ length: ROWS }, () => new Array(900).fill(0));
  RAMP = {}; RAMPN = 0; qinfo = {}; pipes = []; bumps = []; pens = []; powerups = []; enemies = []; particles = []; floaters = []; waves = []; poofs = []; movers = []; flags = []; bubbles = [];
  SURF = new Array(900).fill(99); QS = null; doorOpen = false; boss = null; COLS = 900; bossProg = newBossProg(); bossBanner = null;
}
// مستوى الصعوبة: وسط/صعب يزيدان الوحوش (والملاحقة في الغابة والعرين)
function addDiffFoes(def) {
  if (def.chase) { if (!def._ch0) def._ch0 = Object.assign({}, def.chase); const k = [1, .8, .62][diff]; def.chase = Object.assign({}, def._ch0, { every: def._ch0.every * k, max: def._ch0.max + diff }); }
  if (!diff) return;
  let want = Math.round(enemies.length * (diff === 1 ? .35 : .75)); if (!want) return;
  const types = def.water ? ['danah', 'hamoor', 'hamoorG', 'hamoorO', 'hamoorR'] : (def.pool && def.pool.length ? def.pool.map(p => p[0]).filter(t => ET[t] && !ET[t].immortal) : ['saaf']);
  const lim = Math.floor((def.boss ? BOSS_A0 : BLD_X / T) - 8); let tries = 0;
  while (want > 0 && tries++ < 600) {
    const c = 14 + Math.floor(Math.random() * Math.max(1, lim - 14)), t = types[Math.floor(Math.random() * types.length)], fish = ET[t].ai === 'hamoor';
    if (def.boss && (BOSS_Z[0] || BOSS_Z[1]) && BOSS_Z.slice(0, 2).some(z => c >= z - 6 && c < z + BOSS_YARD + 8)) continue;
    if (!fish) {
      if (SURF[c] > 7 || SURF[c] !== SURF[c - 1] || SURF[c] !== SURF[c + 1]) continue;
      const r = SURF[c]; if (tiles[r - 1][c] || tiles[r - 2][c]) continue;
    }
    if (enemies.some(e => Math.abs(e.x / T - c) < 4)) continue;
    if (pipes.some(p => Math.abs(p.c - c) < 3) || flags.some(f => Math.abs(f.c - c) < 3)) continue;
    if (movers.some(m => c * T > m.x - 70 && c * T < m.x + m.w + 70)) continue;
    if (QS && Math.abs(QS.x0 / T - c) < 10) continue;
    addEnemy(t, c);
    if (fish) { const e = enemies[enemies.length - 1], y = 70 + Math.floor(Math.random() * 140); e.y = y; e.by = y; }
    want--;
  }
}
function buildLevel(def) {
  LV = def; resetLevelState();
  const b = mkBuilder(def); def.make(b); b.finish();
  for (const r of tiles) r.length = COLS;
  addDiffFoes(def);
  setupTheme(def.theme);
  def.bgL = BG.build(COLS * T, def.theme); BG.use(def.bgL);
  if (!flags.length) flags.push({ c: 2, on: true }); flags[0].on = true;
  cp = { x: 3 * T, y: SURF[3] * T - 52 }; lastSafe = { x: cp.x, y: cp.y };
}

function newPlayer() {
  return { x: cp.x, y: cp.y, w: 24, h: 52, duck: false, hintT: 0, vx: 0, vy: 0, face: 1, big: false, on: false, coyote: 0, buf: 0, inv: 0, moon: 0, hurtT: 0, trans: 0, atkT: 0, atkCd: 0, anim: 0, skid: false, jumpHeld: false, djUsed: false, slam: null, dnReady: true, chg: 0 };
}
// بداية لعبة جديدة من مرحلة معيّنة
function startGame(i) { lives = 3; penCount = 0; hasHoop = false; P = null; goLevel(i, true); }
function reset() { startGame(0); }
function goLevel(i, fresh) {
  curLv = i; slamCD = 0; giftDoneLv = -1; buildLevel(LEVELS[i]); liftT = 0; liftRise = 0; liftDoor = 0; inRoom = false; roomStack = []; wrongT = 0; winT = 0; lock = false; warpCool = 0;
  const wasBig = P && P.big && !fresh; P = newPlayer(); if (wasBig) P.big = true;
  camX = 0; snapCam(); msg = { t: '', k: 0 }; state = 'card'; cardT = 3.4;
  if (!fresh && ARRIVE[i]) startGift(ARRIVE[i]);
  if (window.__save && typeof saveProgress === 'function') saveProgress();
}

/* ---------- الغرف الجانبية (أنابيب الانتقال) ---------- */
const SAVE_KEYS = ['tiles', 'COLS', 'qinfo', 'pipes', 'bumps', 'pens', 'powerups', 'enemies', 'particles', 'floaters', 'waves', 'poofs', 'flags', 'bubbles', 'movers', 'SURF', 'QS', 'doorOpen', 'LV', 'BLD_X', 'boss', 'TX', 'RAMP', 'RAMPN'];
function saveWorld(fromPipe) {
  const s = { fromPipe, camX, bg: BG.cur() };
  for (const k of SAVE_KEYS) s[k] = eval(k);
  return s;
}
function loadWorld(s) {
  tiles = s.tiles; COLS = s.COLS; qinfo = s.qinfo; pipes = s.pipes; bumps = s.bumps; pens = s.pens; powerups = s.powerups; enemies = s.enemies; particles = s.particles; floaters = s.floaters; waves = s.waves; poofs = s.poofs;
  flags = s.flags; bubbles = s.bubbles; movers = s.movers; SURF = s.SURF; QS = s.QS; doorOpen = s.doorOpen; LV = s.LV; BLD_X = s.BLD_X; boss = s.boss; TX = s.TX; RAMP = s.RAMP; RAMPN = s.RAMPN; BG.use(s.bg);
}
function enterRoom(id, fromPipe) {
  roomStack.push(saveWorld(fromPipe)); inRoom = true;
  const def = ROOMS[id]; const keep = cp; resetLevelState(); LV = def;
  const b = mkBuilder(def); def.make(b); if (b.x * T < W + T) b.flat(Math.ceil(W / T) + 1 - b.x); b.finish(); for (const r of tiles) r.length = COLS;
  setupTheme(def.theme); def.bgL = def.bgL || BG.build(COLS * T, def.theme); BG.use(def.bgL);
  cp = keep; lastSafe = { x: 3 * T, y: SURF[3] * T - 52 }; P.x = 3 * T; P.y = SURF[3] * T - P.h; P.vx = P.vy = 0; P.inv = 0; if (P.duck) { P.duck = false; P.h = 52; } camX = 0; snapCam();
  say(def.hello || 'غرفة سرية! اجمع الأقلام ثم اخرج من الأنبوب (▼)', 3.4);
}
function leaveRoom() {
  const s = roomStack.pop(); const keepQS = QS; loadWorld(s); inRoom = false;
  const rp = pipes.find(q => q.id === s.fromPipe.ret) || s.fromPipe;
  P.x = rp.c * T + T - P.w / 2; P.y = rp.topRow * T - P.h; lastSafe = { x: P.x, y: P.y }; P.vx = P.vy = 0; P.inv = .8; if (P.duck) { P.duck = false; P.h = 52; } camX = 0; snapCam();
  if (rp !== s.fromPipe) say('اختصرت الطريق!', 2);
}
function startTrans(cb, dur = .28) { trans = { t: 0, ph: 0, dur, cb }; }
function tryWarp() {
  for (const p of pipes) {
    if (!(p.warp || p.exit)) continue;
    if (Math.abs(P.y + P.h - p.topRow * T) < 6 && P.x + P.w / 2 > p.c * T + 8 && P.x + P.w / 2 < p.c * T + 72) {
      state = 'warp'; warpT = 0; warpPipe = p; P.x = p.c * T + T - P.w / 2; P.vx = 0; P.vy = 0; if (P.duck) { P.duck = false; P.h = 52; P.y -= 12; }
      beep(260, .4, 'square', .05, -200); return true;
    }
  }
  return false;
}


/* ---------- تصادم ---------- */
function solidAt(c, r) { if (c < 0 || c >= COLS) return true; if (r < 0 || r >= ROWS) return false; return tiles[r][c] !== 0 && tiles[r][c] !== T_HIDE; }
// سطح المنحدر عند الإحداثي x داخل عمود c (صف r)
function rampSurf(c, r, x) { const o = RAMP[r * 1000 + c]; return r * T + o[0] + (o[1] - o[0]) * Math.max(0, Math.min(1, (x - c * T) / T)); }
// أول سطح صلب عند x ابتداءً من ارتفاع y0: {y, ramp}
function groundSurf(x, y0) {
  const c = Math.floor(x / T); if (c < 0 || c >= COLS) return null;
  for (let r = Math.max(0, Math.floor(y0 / T)); r < ROWS; r++) { const t = tiles[r][c]; if (t === T_RAMP) return { y: rampSurf(c, r, x), ramp: true }; if (solidAt(c, r)) return { y: r * T, ramp: false }; }
  return null;
}
function rampFix(e, prevOn) {
  const feet = e.y + e.h; let best = null;
  for (const x of [e.x + 3, e.x + e.w / 2, e.x + e.w - 3]) { const g = groundSurf(x, feet - 46); if (g && g.ramp && feet > g.y + .01 && feet - g.y <= 46 && (best === null || g.y < best)) best = g.y; }
  if (best !== null) { e.y = best - e.h; if (e.vy >= 0) { e.vy = 0; e.on = true; } return; }
  if (!e.on && prevOn && e.vy >= 0) { const g = groundSurf(e.x + e.w / 2, feet - 2); if (g && g.ramp && g.y - feet >= 0 && g.y - feet <= 14) { e.y = g.y - e.h; e.vy = 0; e.on = true; } }
}
function moveBox(e, dt, onBump) {
  const prevOn = e.on; e.on = false;
  const sl = RAMPN ? (c, r) => solidAt(c, r) && tiles[r][c] !== T_RAMP : solidAt;
  e.x += e.vx * dt;
  let r0 = Math.floor(e.y / T), r1 = Math.floor((e.y + e.h - .01 - (RAMPN && e.on0 !== false ? 12 : 0)) / T);
  if (e.vx > 0) { const c = Math.floor((e.x + e.w) / T); for (let r = r0; r <= r1; r++) if (sl(c, r)) { e.x = c * T - e.w; e.vx = 0; e.hitW = true; break; } }
  else if (e.vx < 0) { const c = Math.floor(e.x / T); for (let r = r0; r <= r1; r++) if (sl(c, r)) { e.x = (c + 1) * T; e.vx = 0; e.hitW = true; break; } }
  e.y += e.vy * dt;
  const c0 = Math.floor(e.x / T), c1 = Math.floor((e.x + e.w - .01) / T);
  if (e.vy > 0) { const r = Math.floor((e.y + e.h) / T); for (let c = c0; c <= c1; c++) if (sl(c, r)) { e.y = r * T - e.h; e.vy = 0; e.on = true; break; } }
  else if (e.vy < 0) {
    const r = Math.floor(e.y / T); let hit = -1;
    for (let c = c0; c <= c1; c++) if (sl(c, r)) { if (hit < 0 || Math.abs(c * T + T / 2 - (e.x + e.w / 2)) < Math.abs(hit * T + T / 2 - (e.x + e.w / 2))) hit = c; }
    if (hit < 0 && onBump && r >= 0 && r < ROWS) for (let c = c0; c <= c1; c++) if (tiles[r][c] === T_HIDE) { hit = c; break; }
    if (hit >= 0) { e.y = (r + 1) * T; e.vy = 0; if (onBump) onBump(hit, r); }
  }
  if (RAMPN) rampFix(e, prevOn);
}

/* ---------- مؤثرات ---------- */
function puff(x, y, n = 8, col = '#f2f2f6') { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; particles.push({ x, y, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70 - 20, life: .45, max: .45, s: 7, col, g: 0 }); } }
function sparkle(x, y, n = 8) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 60 + Math.random() * 120; particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: .6, max: .6, s: 4, col: i % 2 ? '#ffe27a' : '#fff6c8', g: 400 }); } }
function say(t, k = 2.4) { msg = { t, k }; }
function floatText(x, y, t, col = '#fff') { floaters.push({ x, y, t, col, life: .9 }); }
function addPens(n, x, y) { penCount += n; floatText(x, y, '+' + n); if (penCount >= 100) { penCount -= 100; lives++; sfx.life(); say('١٠٠ قلم! حصلت على محاولة جديدة'); } }

/* ---------- المكعبات ---------- */
function hitBlock(c, r) {
  const t = tiles[r][c];
  if (t === T_BRICK) {
    if (P.big) { setT(c, r, 0); for (let i = 0; i < 4; i++) particles.push({ x: c * T + 10 + (i % 2) * 20, y: r * T + 10 + (i >> 1) * 20, vx: (i % 2 ? 1 : -1) * 90, vy: -260 - (i >> 1) * 60, life: .9, max: .9, s: 10, col: '#c8501e', g: 900 }); sfx.bump(); fx.brick(); }
    else { bumps.push({ c, r, t: 0 }); sfx.bump(); }
  } else if (t === T_HIDE) {
    const what = qinfo[r * QW + c] || 'hoop'; setT(c, r, T_USED); bumps.push({ c, r, t: 0 }); sfx.bump();
    if (what === 'pen') { addPens(1, c * T + 14, r * T - 6); sfx.pen(); sparkle(c * T + 20, r * T, 4); }
    else powerups.push({ kind: 'hoop', x: c * T + 5, y: r * T, w: 30, h: 30, vx: 0, vy: 0, st: 'emerge', t: 0, y0: r * T, dir: 1 });
  } else if (t === T_Q) {
    const what = qinfo[r * QW + c]; setT(c, r, T_USED); bumps.push({ c, r, t: 0 }); sfx.bump();
    if (what === 'pen') { addPens(1, c * T + 14, r * T - 6); sfx.pen(); sparkle(c * T + 20, r * T, 4); }
    else powerups.push({ kind: what === 'moon' ? 'moon' : 'book', x: c * T + (T - 30) / 2, y: r * T, w: 30, h: 26, vx: 0, vy: 0, st: 'emerge', t: 0, y0: r * T, dir: 1 });
  }
}

/* ---------- اللاعب ---------- */
function becomeBig() { P.big = true; P.hintT = 7; }
function shrink() { P.big = false; }
function headBlocked() { const c0 = Math.floor(P.x / T), c1 = Math.floor((P.x + P.w - .01) / T), r0 = Math.floor((P.y - 12) / T), r1 = Math.floor((P.y - 1) / T); for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) if (solidAt(c, r)) return true; return false; }
function standUp() { if (!P.duck) return true; if (headBlocked()) return false; P.duck = false; P.y -= 12; P.h = 52; P.duckT = 0; return true; }
function respawnAt(x, y) { P.slam = null; P.djUsed = false; P.chg = 0; if (P.duck) { P.duck = false; P.h = 52; } P.x = x; P.y = y; P.vx = P.vy = 0; P.inv = 1.6; P.hurtT = 0; snapCam(); }
const DEATH_FALL_MS = 2000, LIFE_SCREEN_S = 5;
function startRescue(pit) {
  hasHoop = false; state = 'rescue'; waves.length = 0; msg.k = 0;
  if (P.duck) { P.duck = false; P.h = 52; }
  P.vx = P.vy = 0; P.hurtT = 0; P.moon = 0; P.dead = false; if (P.y > H - 64) P.y = H - 64;
  rescue = { t: 0, sx: P.x, sy: P.y, tx: lastSafe.x, ty: lastSafe.y, hx: 0, hy: 0 };
  say('الهدهد أنقذك!', 2.6); sfx.power();
}
function stepRescue(dt) {
  const R = rescue; R.t += dt;
  const e = k => k * k * (3 - 2 * k);
  if (R.t < .55) { const k = e(R.t / .55); R.hx = P.x + P.w / 2 + (1 - k) * 170; R.hy = -50 + k * (P.y - 14 + 50); R.face = true; }
  else if (R.t < 1.7) {
    const k = e((R.t - .55) / 1.15); P.x = R.sx + (R.tx - R.sx) * k; P.y = R.sy + (R.ty - R.sy) * k - Math.sin(k * Math.PI) * 90;
    R.hx = P.x + P.w / 2; R.hy = P.y - 24; R.face = R.tx < R.sx;
    if (Math.random() < .5) particles.push({ x: R.hx + (Math.random() - .5) * 20, y: R.hy + 10, vx: 0, vy: 30, life: .5, max: .5, s: 3, col: '#fff6c8', g: 0 });
  } else {
    P.x = R.tx; P.y = R.ty; P.vx = P.vy = 0; P.inv = 2.6; P.hurtT = 0; snapCam(); state = 'play'; rescue = null; sparkle(P.x + 12, P.y + 20, 14); puff(P.x + 12, P.y + 20, 6, '#fff6c8');
  }
}
function startDeath(pit) {
  if (state !== 'play') return;
  if (hasHoop) { startRescue(pit); return; }
  state = 'dying'; dyT = pit ? .5 : 0; dyPit = !!pit; P.dead = true; P.launched = !!pit;
  if (P.duck) { P.duck = false; P.h = 52; }
  P.inv = 0; P.moon = 0; P.vx = 0; P.hurtT = 0; waves.length = 0; msg.k = 0; P.slam = null; P.chg = 0;
  lsLv = curLv; if (lives > 0) { lsLives = lives - 1; lsOver = false; } else { lsLives = 3; lsOver = true; }
  sfx.lose();
}
function loseLife() { startDeath(false); }
function restartAfterDeath() {
  if (lsOver) { // خلصت المحاولات: نعيد نفس المرحلة من بدايتها بـ٣ محاولات جديدة (مو من المرحلة الأولى)
    const lv = lsLv; lives = 3; penCount = 0; hasHoop = false; goLevel(lv, true); cardT = 1.8; say('٣ محاولات جديدة! نعيد المرحلة ' + ar(lv + 1) + ' من البداية', 3.2); return;
  }
  lives = lsLives; P = newPlayer(); P.inv = 2; msg = { t: '', k: 0 };
  wrongT = 0; winT = 0; lock = false; if (LV.boss) resetBoss(); snapCam(); state = 'play';
}
function hurtPlayer() {
  if (P.inv > 0 || P.moon > 0 || P.trans > 0) return;
  if (P.big) { shrink(); P.inv = 1.6; P.hurtT = .35; P.vy = -300; sfx.hurt(); say('رجعت لشكلك الأول!'); }
  else loseLife();
}
function stepPlayer(dt) {
  if (state === 'dying') {
    dyT += dt;
    if (dyT >= .5) { if (!P.launched) { P.launched = true; P.vy = -560; } P.vy += 1700 * dt; P.y += P.vy * dt; }
    if ((dyT * 1000 >= (dyPit ? 1000 : DEATH_FALL_MS) && P.y > H + 40) || dyT > 3.2) { state = 'lifeScreen'; lsT = LIFE_SCREEN_S; }
    return;
  }
  if (P.trans > 0) { P.trans -= dt; if (P.trans <= 0) { becomeBig(); P.inv = .6; } return; }
  P.hintT = Math.max(0, P.hintT - dt); P.inv = Math.max(0, P.inv - dt); P.hurtT = Math.max(0, P.hurtT - dt); P.moon = Math.max(0, P.moon - dt); P.atkT = Math.max(0, P.atkT - dt); P.atkCd = Math.max(0, P.atkCd - dt);
  warpCool = Math.max(0, warpCool - dt);
  if (state === 'play' && !lock && keys.down && P.on && warpCool <= 0 && tryWarp()) return;
  if (P.rideM) { P.x += P.rideM.dx; P.y += P.rideM.dy || 0; }
  let dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  if (easy && !keys.left) dir = 1;
  if (state !== 'play' || wrongT > 0 || lock || P.slam) dir = 0;
  const wantDuck = keys.down && state === 'play' && wrongT <= 0 && !lock && !LV.water;
  if (wantDuck && P.on && !P.duck) { P.duck = true; P.y += 12; P.h = 40; P.duckT = 0; } else if (P.duck && (!wantDuck || !P.on)) standUp();
  if (P.duck) P.duckT = (P.duckT || 0) + dt;
  const run = keys.run || (easy && false);
  if (run && (keys.left || keys.right)) { window.__ranOnce = (window.__ranOnce || 0) + dt; } else if (!window.__ranOnce && (keys.left || keys.right) && P.on) { window.__walkT = (window.__walkT || 0) + dt; if (window.__walkT > 7 && !window.__runHint) { window.__runHint = 1; say(isTouch ? 'للجري السريع: اضغط زر «جري» مع الحركة' : 'للجري السريع: اضغط Shift مع ← →', 4.5); } }
  const mm = P.moon > 0 ? 1.35 : 1, max = LV.water ? 150 : P.duck ? 90 : (run ? 270 : 175) * mm;
  const ground = P.on;
  P.skid = false;
  if (dir !== 0) {
    if (ground && P.vx * dir < -40) { P.vx += dir * 3400 * dt; P.skid = true; if (Math.random() < .5) particles.push({ x: P.x + P.w / 2, y: P.y + P.h, vx: -dir * 20, vy: -20, life: .3, max: .3, s: 4, col: '#e8e0cf', g: 0 }); }
    else if (Math.abs(P.vx) < max || P.vx * dir < 0) P.vx += dir * (ground ? (run ? 1500 : 1300) : 850) * dt;
    if (Math.abs(P.vx) > max) P.vx -= Math.sign(P.vx) * Math.min(Math.abs(P.vx) - max, 1400 * dt);
    if (!P.skid) P.face = dir;
  } else {
    const f = (ground ? (P.duck ? 650 : 1500) : 160) * dt; if (Math.abs(P.vx) <= f) P.vx = 0; else P.vx -= Math.sign(P.vx) * f;
  }
  // قفز
  if (jumpPressed && state === 'play' && wrongT <= 0 && !lock) P.buf = .12; else P.buf = Math.max(0, P.buf - dt);
  P.coyote = ground ? .1 : Math.max(0, P.coyote - dt);
  if (LV.water) {
    swimCd = Math.max(0, swimCd - dt);
    if ((jumpPressed || keys.jump) && state === 'play' && wrongT <= 0 && !lock && swimCd <= 0) { P.vy = -250; swimCd = .26; P.on = false; sfx.swim(); if (Math.random() < .8) particles.push({ x: P.x + P.w / 2, y: P.y + 10, vx: (Math.random() - .5) * 30, vy: -40, life: .8, max: .8, s: 5, col: 'rgba(220,245,255,.8)', g: -30 }); }
    P.buf = 0; P.coyote = 0;
  }
  if (P.on || LV.water) P.djUsed = false;
  if (P.buf > 0 && P.coyote > 0) { P.vy = -(690 + Math.abs(P.vx) * .12); P.on = false; P.coyote = 0; P.buf = 0; P.jumpHeld = true; P.jt = 0; P.jtMin = Math.abs(P.vx) > 60 ? .27 : .16; /* وأنت تمشي أو تركض: القفزة أعلى حتى بضغطة خفيفة */ sfx.jump(); }
  else if (P.buf > 0 && !P.on && P.coyote <= 0 && !P.djUsed && !P.slam && hasDJ() && !LV.water && state === 'play' && !lock && wrongT <= 0) airJump();
  if (!keys.down) P.dnReady = true;
  if (P.slam && P.vy < 0) P.slam = null;
  if (hasSlam() && !P.on && P.coyote <= 0 && keys.down && P.dnReady && !P.slam && state === 'play' && !lock && wrongT <= 0 && !LV.water) slamStart();
  if (!keys.jump) P.jumpHeld = false;
  if (LV.water) { const dn = keys.down && state === 'play' && !lock; P.vy = Math.max(-260, Math.min(dn ? 230 : 150, P.vy + (dn ? 900 : 420) * dt)); if (P.on && state === 'play' && Math.random() < dt * 2.2) particles.push({ x: P.x + P.w / 2 + P.face * 7, y: P.y + 9, vx: P.face * 10, vy: -34, life: 1.1, max: 1.1, s: 5, col: 'rgba(225,246,255,.85)', g: -18 }); if (P.y < 6) { P.y = 6; P.vy = Math.max(P.vy, 0); } } else {
  P.jt = (P.jt || 0) + dt; const g = P.vy < 0 ? ((P.jumpHeld || P.jt < (P.jtMin || .16)) ? 1350 : 4600) : 2700; // الضغطة القصيرة ترتفع حد أدنى، والإمساك يعطي قفزة طويلة
  if (!P.slam) P.vy = Math.min(900, P.vy + g * dt); }
  // ضربة النور
  if (hasCharge()) stepCharge(dt);
  else if (atkPressed && P.big && P.atkCd <= 0 && state === 'play' && wrongT <= 0 && !lock) { P.atkT = .28; P.atkCd = .5; waves.push({ x: P.x + P.w / 2 + P.face * 22, y: P.y + 26, vx: P.face * 430, life: 1.1, f: P.face }); sfx.wave(); }
  const wasOn = ground, vyBefore = P.vy;
  const prevB = P.y + P.h;
  moveBox(P, dt, hitBlock);
  slamTick(dt);
  let ride = null;
  for (const m of movers) {
    if (P.x + P.w > m.x + 2 && P.x < m.x + m.w - 2) {
      if (!m.noLand && P.vy >= 0 && prevB <= m.y + 8 + Math.max(0, m.dy || 0) && P.y + P.h >= m.y) { P.y = m.y - P.h; P.vy = 0; P.on = true; ride = m; }
      else if (m.hurt && state === 'play' && rectHit(P, m)) { hurtPlayer(); P.vx = (P.x + P.w / 2 < m.x + m.w / 2 ? -1 : 1) * 220; P.vy = Math.min(P.vy, -200); }
    }
  }
  P.rideM = ride;
  if (P.on && !wasOn && vyBefore > 200) puff(P.x + P.w / 2, P.y + P.h - 2, 4, '#e8e0cf');
  P.anim += Math.abs(P.vx) * dt * .045;
  // آمن؟
  if (P.on) { const c0 = Math.floor(P.x / T), c1 = Math.floor((P.x + P.w - .01) / T), r = Math.floor((P.y + P.h + 1) / T); if (solidAt(c0, r) && solidAt(c1, r) && P.x > 20) lastSafe = { x: P.x, y: P.y }; }
  // سقوط
  if (P.y > H + 90) startDeath(true);
}

/* ---------- الأعداء ---------- */
function rectHit(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
function killEnemy(e) {
  e.st = 'dead'; e.beam = null; sfx.pop(); floatText(e.x, e.y - 8, '+', '#ffe27a');
  const n = ET[e.type].poof || (ET[e.type].pre + '_poof');
  if (A[n]) poofs.push({ n, x: e.x + e.w / 2, y: e.y + e.h + SINK, t: 0 }); else puff(e.x + e.w / 2, e.y + e.h / 2, 10);
  sparkle(e.x + e.w / 2, e.y + e.h / 2, 5);
}
function isAura(e) { return ET[e.type].ai === 'himar' && e.st === 'walk' && e.ph === 'swing'; }
function meltIt(e) { if (e.st === 'melt') return; e.st = 'melt'; e.mt = 0; e.vx = 0; e.beam = null; sfx.stomp(); floatText(e.x, e.y - 8, 'ذاب!', '#fff'); }
function onStomp(e) {
  const k = ET[e.type];
  if (k.immortal) { meltIt(e); return; }
  if (k.ai === 'danah') { killEnemy(e); return; }
  if (k.ai === 'hamoor') { if (e.st === 'walk') { e.st = 'stun'; e.stunT = 3.5; e.vx = 0; e.ph = 'walk'; e.cd = 1.5; sfx.stomp(); floatText(e.x, e.y - 6, 'ضربة!', '#fff'); } else killEnemy(e); return; }
  if (k.fly) { if (e.st === 'walk') { e.st = 'fall'; e.vy = 0; e.vx = 0; e.ph = 'fall'; sfx.stomp(); floatText(e.x, e.y - 6, 'ضربة!', '#fff'); } return; }
  if (e.st === 'walk') { e.st = 'stun'; e.stunT = 3.5; e.vx = 0; e.ph = 'walk'; e.beam = null; sfx.stomp(); floatText(e.x, e.y - 6, 'ضربة!', '#fff'); } else killEnemy(e);
}
function waveHit(e) { const k = ET[e.type]; if (k.immortal) meltIt(e); else if (k.ai === 'danah') killEnemy(e); else if (k.fly) onStomp(e); else killEnemy(e); }
function turnAtEdge(e) {
  if (e.hitW) e.face *= -1;
  if (e.on) { const fx = e.face > 0 ? e.x + e.w + 2 : e.x - 2; if (!solidAt(Math.floor(fx / T), Math.floor((e.y + e.h + 2) / T))) e.face *= -1; }
}
function stepEnemy(e, dt) {
  const k = ET[e.type]; e.t += dt; e.cd -= dt;
  const pdx = (P.x + P.w / 2) - (e.x + e.w / 2), pdy = (P.y + P.h) - (e.y + e.h);
  let walker = false;
  if (e.st === 'stun') { if (k.ai === 'hamoor') { e.y += 36 * dt; e.by = e.y; } e.stunT -= dt; e.vx = 0; if (e.stunT <= 0) { e.st = 'walk'; e.ph = 'walk'; e.pt = 0; } }
  else if (e.st === 'melt') { e.mt += dt; e.vx = 0; if (e.mt > 3.3) { e.st = 'walk'; e.ph = 'walk'; } }
  else if (e.st === 'fall') { e.vx = 0; if (e.on) { e.st = 'crash'; e.mt = 0; } }
  else if (e.st === 'crash') { e.mt += dt; e.vx = 0; if (e.mt > .55) killEnemy(e); }
  else if (e.st === 'walk') {
    switch (k.ai) {
      case 'blob': e.vx = k.sp * e.face; walker = true; break;
      case 'howhow': e.vx = k.sp * e.face; walker = true; break;
      case 'deefan':
        e.pt -= dt; if (e.pt <= 0) { if (Math.random() < .3) { e.mode = 0; e.pt = .9 + Math.random(); } else { e.mode = 1; e.face = Math.random() < .5 ? -1 : 1; e.pt = 1 + Math.random() * 1.6; } }
        e.vx = e.mode ? k.sp * e.face : 0; walker = !!e.mode; break;
      case 'sinnor':
        if (e.ph === 'walk') { e.vx = k.sp * e.face; e.pt += dt; walker = true; if (e.pt > .5) { e.ph = 'crouch'; e.pt = 0; } }
        else if (e.ph === 'crouch') { e.vx = 0; e.pt += dt; if (e.pt > .22) { e.face = pdx > 0 ? 1 : -1; e.vx = e.face * 260; e.vy = -540; e.ph = 'air'; e.pt = 0; } }
        else if (e.ph === 'air') { e.pt += dt; if (e.on && e.pt > .1) { e.ph = 'land'; e.pt = 0; e.vx = 0; } else if (!e.hitW) e.vx = e.face * 260; }
        else { e.vx = 0; e.pt += dt; if (e.pt > .35) { e.face = pdx > 0 ? 1 : -1; e.ph = 'walk'; e.pt = 0; } }
        break;
      case 'saaf':
        if (e.ph === 'walk') { e.vx = k.sp * e.face; walker = true; if (e.cd <= 0 && Math.abs(pdx) < 170 && Math.abs(pdy) < 80 && pdx * e.face > 0) { e.ph = 'wind'; e.pt = 0; e.vx = 0; } }
        else if (e.ph === 'wind') { e.vx = 0; e.pt += dt; if (e.pt > .5) { e.ph = 'strike'; e.pt = 0; e.hit = false; } }
        else { e.vx = 0; e.pt += dt; const bx = e.face > 0 ? e.x + e.w - 4 : e.x - 100; if (!e.hit && state === 'play' && rectHit(P, { x: bx, y: e.y + 30, w: 104, h: e.h - 34 })) { e.hit = true; hurtPlayer(); } if (e.pt > .34) { e.ph = 'walk'; e.cd = 1.5; } }
        break;
      case 'himar':
        if (e.ph === 'walk') { e.vx = k.sp * e.face; walker = true; if (e.cd <= 0 && Math.abs(pdx) < 150 && pdy > -150 && pdy < 40 && pdx * e.face > 0) { e.ph = 'swing'; sfx.wave(); if (!window.__auraHint) { window.__auraHint = 1; say('الهالة الذهبية! لا تدوس عليها'); } e.pt = 0; e.vx = 0; e.hit = false; } }
        else { e.vx = 0; e.pt += dt; const bx = e.face > 0 ? e.x + e.w - 4 : e.x - 56; if (e.pt > .22 && !e.hit && state === 'play' && rectHit(P, { x: bx, y: e.y + 4, w: 60, h: e.h - 6 })) { e.hit = true; hurtPlayer(); } if (e.pt > .95) { e.ph = 'walk'; e.cd = 1.6; } }
        break;
      case 'darya':
        if (e.ph === 'walk') {
          e.vx = k.sp * e.face; walker = true; e.wd = (e.wd || 0) + Math.abs(e.vx) * dt;
          if (e.wd >= 80 && Math.abs(pdx) < 520) { e.face = pdx > 0 ? 1 : -1; e.ph = 'charge'; e.pt = 0; e.vx = 0; e.wd = 0; fx.laserCharge(1.8, Math.max(.2, 1 - Math.abs(pdx) / 900)); }
        }
        else if (e.ph === 'charge') { e.vx = 0; e.pt += dt; if (e.pt > 1.8) { e.ph = 'laser'; e.pt = 0; e.hit = false; e.len = 0; fx.laserShot(Math.max(.2, 1 - Math.abs(pdx) / 900)); } }
        else {
          e.vx = 0; e.pt += dt; const dir = e.face, x0 = dir > 0 ? e.x + e.w + 14 : e.x - 14; let mx = 0; while (mx < 470 && !solidAt(Math.floor((x0 + dir * mx) / T), Math.floor((e.y + e.h - 20) / T))) mx += 8;
          e.len = Math.min(mx, (e.len || 0) + 240 * dt); const len = e.len; // الشعاع يمتد بالتدريج (٢٤٠ بكسل/ث) ليمديك تنزل
          e.beam = { x: dir > 0 ? x0 : x0 - len, w: len, y: e.y + e.h - 70, h: 26, dir };
          if (state === 'play' && rectHit(P, e.beam) && (!e.hit || e.pt % .4 < dt)) { e.hit = true; hurtPlayer(); }
          if (e.pt > mx / 240 + .6) { e.ph = 'walk'; e.beam = null; e.wd = 0; }
        }
        break;
      case 'hamoor': {
        if (e.x - camX > W + 80) break;
        if (e.x + e.w < camX - 260) { e.st = 'dead'; break; }
        e.face = -1;
        if (e.ph === 'dash') { e.pt += dt; e.by += (P.y + P.h / 2 - 16 - e.by) * Math.min(1, dt * 1.6); }
        const spd = e.ph === 'dash' ? 300 : e.ph === 'wind' ? 0 : k.sp;
        if (e.ph === 'wind') { e.pt += dt; if (e.pt > .38) { e.ph = 'dash'; e.pt = 0; sfx.swim(); } }
        else if (e.ph === 'dash' && e.pt > .8) { e.ph = 'walk'; e.cd = 2.8; e.pt = 0; }
        else if (e.ph === 'walk' && e.cd <= 0 && state === 'play' && pdx < 0 && pdx > -300 && Math.abs(pdy) < 140) { e.ph = 'wind'; e.pt = 0; }
        const fx = e.x - 4, fy = e.y + e.h / 2;
        if (solidAt(Math.floor(fx / T), Math.floor(fy / T)) || solidAt(Math.floor(fx / T), Math.floor((e.y + 4) / T)) || solidAt(Math.floor(fx / T), Math.floor((e.y + e.h - 4) / T))) { e.by += (e.by > 150 ? -70 : 70) * dt; if (e.ph === 'dash') e.ph = 'walk'; }
        else e.x -= spd * dt;
        e.y = e.by + (e.ph === 'walk' ? Math.sin(e.t * 1.6) * 6 : 0);
        break; }
      case 'danah':
        e.vx = 0;
        if (e.ph === 'walk') { e.face = pdx > 0 ? 1 : -1; if (e.cd <= 0 && state === 'play' && Math.abs(pdx) < 230 && pdy > -430) { e.ph = 'open'; e.pt = 0; } }
        else if (e.ph === 'open') { e.pt += dt; if (e.pt > .22) { e.ph = 'charge'; e.pt = 0; } }
        else if (e.ph === 'charge') { e.pt += dt; if (e.pt > .38) { e.ph = 'laser'; e.pt = 0; e.hit = false; sfx.wave(); } }
        else if (e.ph === 'laser') {
          e.pt += dt; const cx = e.x + e.w / 2; let y0 = e.y; while (y0 > 0 && !solidAt(Math.floor(cx / T), Math.floor((y0 - 4) / T))) y0 -= 8; y0 = Math.max(0, y0);
          e.beam = { x: cx - 11, w: 22, y: y0, h: e.y - y0 + 6, vert: true };
          if (state === 'play' && rectHit(P, e.beam) && (!e.hit || e.pt % .4 < dt)) { e.hit = true; hurtPlayer(); }
          if (e.pt > .65) { e.ph = 'tired'; e.pt = 0; e.beam = null; }
        }
        else { e.pt += dt; if (e.pt > 2) { e.ph = 'walk'; e.cd = 0; } }
        break;
      case 'bashir':
        if (e.ph === 'walk' || e.ph === 'back') {
          // يحوم بتأخر على ارتفاع شبه ثابت: لا يلصق بك ولا يتبع كل قفزة
          if (e.chase) { e.bx = P.x - 130 + Math.sin(e.t * 1.3) * 70; e.by = Math.max(50, Math.min(180, e.gy - 150 + Math.sin(e.t * .9) * 24)); }
          const tx = e.bx + Math.sin(e.t * .8) * 70, ty = e.by + Math.sin(e.t * 2.4) * 8, fxh = Math.min(1, dt * (e.ph === 'back' ? 2.4 : 2)), fyv = Math.min(1, dt * 1.5);
          e.x += (tx - e.x) * fxh; e.y += (ty - e.y) * fyv; e.face = Math.cos(e.t * .8) > 0 ? 1 : -1;
          if (e.ph === 'back') { e.pt += dt; if (e.pt > 1.3) e.ph = 'walk'; }
          else if (e.cd <= 0 && Math.abs(pdx) < (e.chase ? 260 : 220) && P.y > e.y - 20 && state === 'play') { e.ph = 'wind'; e.pt = 0; e.face = pdx > 0 ? 1 : -1; fx.wing(); }
        } else if (e.ph === 'wind') { // يتوقف في الهواء ويرتفع قليلاً قبل الانقضاض: وقت لتتحرك
          e.pt += dt; e.y -= 34 * dt; e.x += Math.sin(e.pt * 50) * 22 * dt; e.face = pdx > 0 ? 1 : -1;
          if (e.pt > .55) { const tx = P.x + P.w / 2, ty = P.y + P.h / 2, dx = tx - (e.x + e.w / 2), dy = ty - (e.y + e.h / 2), d = Math.hypot(dx, dy) || 1; e.dv = { x: dx / d, y: dy / d }; e.ph = 'dive'; e.pt = 0; fx.wave(); }
        } else if (e.ph === 'dive') { // خط مستقيم ثابت (لا يعدّل مساره): إن قفزت أو تحركت يعدي من تحتك أو جنبك
          e.pt += dt; e.face = e.dv.x > 0 ? 1 : -1; e.x += e.dv.x * 300 * dt; e.y += e.dv.y * 300 * dt;
          if (e.y + e.h > e.gy - 4) { e.y = e.gy - 4 - e.h; e.ph = 'land'; e.pt = 0; }
          else if (e.pt > 1.4) { e.ph = 'back'; e.pt = 0; e.cd = 3; }
        } else if (e.ph === 'land') { // يلامس الأرض ويتمهّل ثم يرتفع
          e.pt += dt; e.x += e.dv.x * 70 * Math.max(0, 1 - e.pt / .45) * dt * 2; if (e.pt > .5) { e.ph = 'back'; e.pt = 0; e.cd = 3; }
        }
        break;
    }
  }
  if (!k.fly || e.st === 'fall' || e.st === 'crash') { e.vy = Math.min(900, e.vy + 2400 * dt); e.hitW = false; moveBox(e, dt); }
  if (walker && e.st === 'walk') { turnAtEdge(e); if (k.ai !== 'deefan' && k.ai !== 'sinnor') e.vx = k.sp * e.face; }
  if (e.y > H + 100) e.st = 'dead';
}
function stepChase(dt) {
  const C = LV.chase; if (!C || inRoom || state !== 'play' || P.x < (C.from || 10) * T) return;
  chaseT -= dt; if (chaseT > 0) return;
  const alive = enemies.filter(e => e.chase && e.st !== 'dead' && e.st !== 'fall' && e.st !== 'crash').length;
  chaseT = C.every || 3.5; if (alive >= (C.max || 2)) return;
  addEnemy(C.type || 'bashir', Math.max(0, Math.floor((camX - 50) / T)), 7); const e = enemies[enemies.length - 1];
  e.chase = true; e.x = camX - 60; e.y = 70 + Math.random() * 60; e.bx = e.x; e.by = e.y; e.cd = .5; e.gy = 280;
}
function stepEnemies(dt) {
  stepChase(dt);
  for (const e of enemies) {
    if (e.st === 'dead') continue;
    stepEnemy(e, dt);
    if (e.st === 'dead' || P.trans > 0 || state !== 'play' || e.st === 'fall' || e.st === 'crash' || e.st === 'melt') continue;
    if (rectHit(P, e)) {
      if (P.moon > 0) { if (ET[e.type].immortal) meltIt(e); else killEnemy(e); }
      else if (P.vy > 40 && P.y + P.h - e.y < 26 + P.vy * dt * 2 && isAura(e)) { floatText(P.x, P.y - 10, 'الهالة!', '#ffe27a'); P.inv = 0; loseLife(); }
      else if (P.vy > 40 && P.y + P.h - e.y < 26 + P.vy * dt * 2) { onStomp(e); P.vy = keys.jump ? -640 : -420; P.jumpHeld = !!keys.jump; P.y = e.y - P.h - 1; }
      else if (e.st === 'stun') killEnemy(e);
      else hurtPlayer();
    }
  }
  enemies = enemies.filter(e => e.st !== 'dead');
  for (const o of poofs) o.t += dt; poofs = poofs.filter(o => o.t < .55);
}

/* ---------- عناصر القوة ---------- */
function stepPowerups(dt) {
  for (const p of powerups) {
    if (p.st === 'emerge') { p.t += dt; p.y = p.y0 - Math.min(1, p.t / .45) * (T - 4) + 0; if (p.t >= .45) { p.st = 'go'; p.vx = p.kind === 'moon' ? 140 : 95; p.vy = p.kind === 'moon' ? -360 : 0; if (p.kind === 'hoop') { p.vx = 0; p.hy = p.y; } } if (p.st === 'emerge') continue; }
    if (p.kind === 'hoop') p.y = p.hy + Math.sin(time * 4) * 4;
    else {
    p.vy = Math.min(900, p.vy + 2000 * dt); p.hitW = false; moveBox(p, dt);
    if (p.hitW) p.vx = -p.vx;
    if (p.kind === 'moon' && p.on) p.vy = -400;
    }
    if (p.kind === 'book' && p.on) { const fx = p.vx > 0 ? p.x + p.w + 2 : p.x - 2; if (!solidAt(Math.floor(fx / T), Math.floor((p.y + p.h + 2) / T))) p.vx = -p.vx; }
    if (p.y > H + 80) p.dead = true;
    if (!p.dead && state === 'play' && P.trans <= 0 && rectHit(P, p)) {
      p.dead = true;
      if (p.kind === 'book') {
        if (!P.big) { P.trans = .9; P.vx = 0; sfx.power(); say(isTouch ? 'أخذت الكتاب! اضغط زر «نور» لضربة الهلال' : 'أخذت الكتاب! اضغط C لضربة الهلال', 5); sparkle(P.x + 10, P.y + 20, 14); } else { addPens(10, P.x, P.y - 10); sfx.pen(); }
      } else if (p.kind === 'hoop') {
        if (hasHoop) { addPens(10, P.x, P.y - 10); sfx.pen(); } else { hasHoop = true; sfx.power(); say('فقاعة الهدهد! تنقذك مرة وحدة لو سقطت أو انتهيت', 4); }
        sparkle(P.x + 10, P.y + 20, 18);
      } else { P.moon = 9; sfx.moon(); say('الهلال! أسرع ولا أحد يوقفك', 2.2); sparkle(P.x + 10, P.y + 20, 16); }
    }
  }
  powerups = powerups.filter(p => !p.dead);
}
function stepWaves(dt) {
  for (const w of waves) {
    w.x += w.vx * dt; w.y += (w.vy || 0) * dt; w.life -= dt;
    if (solidAt(Math.floor(w.x / T), Math.floor(w.y / T))) w.life = 0;
    const hs = w.hs || 14, hh = w.hh || hs, box = { x: w.x - hs, y: w.y - hh, w: hs * 2, h: hh * 2 };
    for (const e of enemies) if (e.st !== 'dead' && e.st !== 'fall' && e.st !== 'crash' && e.st !== 'melt' && rectHit(box, e)) {
      if (w.kill) { if (ET[e.type].immortal) meltIt(e); else killEnemy(e); sparkle(e.x + e.w / 2, e.y + e.h / 2, 8); continue; }
      waveHit(e); w.life = 0; sparkle(w.x, w.y, 8); sfx.stomp(); break;
    }
  }
  waves = waves.filter(w => w.life > 0);
}

/* ---------- الفقاعات والسؤال ---------- */
function qStartY() { return SURF[Math.max(0, Math.floor(QS.x0 / T) + 1)] * T - 52; }
function stepBubbles(dt) {
  if (!QS) return;
  if (P.x < QS.x0 - 60 && QS.kind !== 'boss') return;
  for (const b of bubbles) {
    b.t += dt; b.cy = b.base + Math.sin(b.t * 2 + b.ph) * 7;
    if (b.st === 'away') { b.cy -= (b.t - b.t0) * 140; if (b.t - b.t0 > 2.2) { b.st = 'idle'; b.gone = true; } }
    if (b.gone || b.st !== 'idle' || QS.done || QS.hold) continue;
    const dx = Math.max(P.x - (b.x + b.hw), 0, (b.x - b.hw) - (P.x + P.w)), dy = Math.max(P.y - b.cy, 0, b.cy - (P.y + P.h));
    if (dx * dx + dy * dy < 23 * 23 && wrongT <= 0 && state === 'play' && !lock) {
      if (b.ok) {
        b.st = 'pop'; QS.done = true; sfx.ok(); sparkle(b.x, b.cy, 18); for (const o of bubbles) if (o !== b) { o.st = 'away'; o.t0 = o.t; }
        if (QS.kind === 'door') { doorOpen = true; say('إجابة صحيحة! ادخل المبنى', 5); }
        else if (QS.kind === 'room') { say('إجابة صحيحة! خذ القلم الذهبي', 4); pens.push({ x: b.x, y: GY - 70, col: 'gold', got: false, gold: true }); for (let i = 0; i < 6; i++) pens.push({ x: b.x - 60 + i * 24, y: GY - 120 + Math.abs(i - 2.5) * 8, col: 'yellow', got: false }); }
        else if (QS.kind === 'boss') bossRight();
      } else {
        b.st = 'away'; b.t0 = b.t; sfx.no(); P.vy = -280; P.vx = -P.face * 140; P.hurtT = .9;
        if (QS.kind === 'door') { wrongT = .9; say('ليس هذا الجواب.. فكّر وحاول', 2.6); }
        else if (QS.kind === 'room') { QS.done = true; for (const o of bubbles) if (o !== b) { o.st = 'away'; o.t0 = o.t; } say('ليس هذا الجواب.. خذ الأقلام واخرج', 3); }
        else if (QS.kind === 'boss') bossWrong();
      }
    }
  }
  if (wrongT > 0) { wrongT -= dt; if (wrongT <= 0 && QS.kind === 'door') respawnAt(QS.x0 + 20, qStartY()); }
}

/* ---------- الأقلام والأعلام والجسيمات ---------- */
function stepMisc(dt) {
  for (const p of pens) if (!p.got && Math.abs(p.x - (P.x + P.w / 2)) < 22 + P.w / 2 && Math.abs(p.y - (P.y + P.h / 2)) < 22 + P.h / 2) { p.got = true; addPens(p.gold ? 10 : 1, p.x, p.y - 10); sfx.pen(); sparkle(p.x, p.y, 3); }
  for (const f of flags) if (!f.on && Math.abs(f.c * T + 20 - (P.x + P.w / 2)) < 30) { f.on = true; cp = { x: f.c * T + 8, y: SURF[f.c] * T - 52 }; sfx.ok(); say('علم الحفظ! ترجع هنا لو غلطت', 2); }
  for (const b of bumps) b.t += dt; bumps = bumps.filter(b => b.t < .2);
  for (const p of particles) { p.life -= dt; p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; } particles = particles.filter(p => p.life > 0);
  for (const f of floaters) { f.life -= dt; f.y -= 40 * dt; } floaters = floaters.filter(f => f.life > 0);
  if (msg.k > 0) msg.k -= dt;
  if (P.moon > 0 && Math.random() < .4) particles.push({ x: P.x + Math.random() * P.w, y: P.y + Math.random() * P.h, vx: 0, vy: -30, life: .4, max: .4, s: 4, col: '#fff6c8', g: 0 });
  // الباب
  if (state === 'play' && doorOpen && P.on && !LV.boss && P.x + P.w / 2 > BLD_X + 80 && P.x + P.w / 2 < BLD_X + 170 && GIFTS[curLv] && giftDoneLv !== curLv) { giftDoneLv = curLv; startGift(GIFTS[curLv]); }
  if (state === 'play' && doorOpen && P.on && !LV.boss && P.x + P.w / 2 > BLD_X + 80 && P.x + P.w / 2 < BLD_X + 170) { state = 'win'; winT = LV.end === 'lift' ? 3.2 : 1.2; liftT = 0; sfx.ok(); fx.door(); if (LV.end === 'lift') { sparkle(P.x + 12, P.y + 10, 16); say('وصلنا! هيا نصعد إلى الغابة', 3); } }
  liftDoor += ((doorOpen && !(state === 'win' && liftT > .9) ? 1 : 0) - liftDoor) * Math.min(1, dt * 5);
  if (state === 'win') {
    winT -= dt;
    if (LV.end === 'lift') { liftT += dt; P.vx = 0; P.x += (BLD_X + 115 - P.w / 2 - P.x) * Math.min(1, dt * 5); if (liftT > 1.5) liftRise += (liftT - 1.5) * 260 * dt; if (Math.random() < dt * 9) sparkle(P.x + 6 + Math.random() * 14, P.y + 8 - liftRise, 1); }
    else P.vx *= .9;
    if (winT <= 0) levelDone();
  }
}
function levelDone() {
  state = 'transit'; startTrans(() => goLevel(curLv + 1, false), .5);
}

/* ---------- الكاميرا والمتحركات ---------- */
let camX = 0;
function camClamp(v) { return Math.max(0, Math.min(COLS * T - W, v)); }
function camTarget() { if (boss && boss.locked) return boss.camX; return camClamp(P.x + P.w / 2 - W * .4); }
function snapCam() { camX = boss && boss.locked ? boss.camX : camClamp(P.x + P.w / 2 - W * .4); }
function stepCam(dt) { const tg = boss && boss.locked ? boss.camX : camClamp(P.x + P.w / 2 - W * .4 + P.face * 40); camX += (tg - camX) * Math.min(1, dt * (boss && boss.locked ? 3 : 5)); }
function stepMovers(dt) {
  for (const m of movers) {
    m.px = m.x; m.dy = 0;
    if (m.kind === 'firebar') {
      m.ang += m.sp * dt;
      if (state === 'play' && P.trans <= 0) for (let i = 1; i <= m.n; i++) { const bx = m.cx + Math.cos(m.ang) * i * 15, by = m.cy + Math.sin(m.ang) * i * 15, qx = Math.max(P.x, Math.min(bx, P.x + P.w)), qy = Math.max(P.y, Math.min(by, P.y + P.h)); if ((bx - qx) ** 2 + (by - qy) ** 2 < 49) { hurtPlayer(); break; } }
      continue;
    }
    if (m.y0 !== undefined) { // مصعد عمودي: يقف قليلاً عند الطرفين
      if (m.wait > 0) { m.wait -= dt; m.dx = 0; continue; }
      const py = m.y; m.y += m.vy * dt;
      if (m.y <= m.y0) { m.y = m.y0; m.vy = Math.abs(m.vy); m.wait = m.pause || .7; }
      if (m.y >= m.y1) { m.y = m.y1; m.vy = -Math.abs(m.vy); m.wait = m.pause || .7; }
      m.dy = m.y - py; m.dx = 0; continue;
    }
    m.x += m.vx * dt; if (m.x < m.x0) { m.x = m.x0; m.vx = Math.abs(m.vx); } if (m.x > m.x1) { m.x = m.x1; m.vx = -Math.abs(m.vx); } m.dx = m.x - m.px;
  }
}

/* ---------- تحديث ---------- */
function update(dt) {
  time += dt;
  if (trans) {
    trans.t += dt;
    if (trans.ph === 0 && trans.t >= trans.dur) { trans.cb(); if (trans) { trans.ph = 1; trans.t = 0; } }
    else if (trans.ph === 1 && trans.t >= trans.dur) trans = null;
    jumpPressed = atkPressed = false;
    if (trans && trans.ph === 0) return;
  }
  if (state === 'menu') { jumpPressed = atkPressed = false; return; }
  if (state === 'monIntro') { stepMonIntro(dt); return; }
  if (state === 'story') { stepStory(dt); jumpPressed = atkPressed = false; return; }
  if (state === 'card') { cardT -= dt; if (cardT <= 0 || (jumpPressed && cardT < 2.6)) { state = 'play'; levelHint(); } jumpPressed = atkPressed = false; stepCam(dt); return; }
  if (state === 'gift') { stepGift(dt); jumpPressed = atkPressed = false; stepCam(dt); return; }
  if (state === 'transit') { jumpPressed = atkPressed = false; return; }
  if (state === 'warp') { warpT += dt; P.y += 85 * dt; if (warpT >= .55 && !trans) startTrans(() => { if (inRoom) leaveRoom(); else enterRoom(warpPipe.warp, warpPipe); state = 'play'; warpCool = .8; }); jumpPressed = atkPressed = false; return; }
  if (state === 'rescue') { stepRescue(dt); stepCam(dt); jumpPressed = atkPressed = false; return; }
  if (state === 'dying') { stepPlayer(dt); jumpPressed = atkPressed = false; return; }
  if (state === 'lifeScreen') { lsT -= dt; if (lsT <= 0) restartAfterDeath(); jumpPressed = atkPressed = false; return; }
  if (state === 'ending') { stepEnding(dt); jumpPressed = atkPressed = false; return; }
  if (state === 'finale' || state === 'credits' || state === 'success') { stepFinale(dt); jumpPressed = atkPressed = false; return; }
  stepMovers(dt); stepPlayer(dt); stepEnemies(dt); stepPowerups(dt); stepWaves(dt); stepBubbles(dt); if (boss || LV.boss) stepBoss(dt); stepMisc(dt); stepCam(dt); checkMonIntro(); stepPowers(dt);
  if (shakeT > 0) shakeT -= dt;
  jumpPressed = false; atkPressed = false;
  if (isTouch) atkBtn.classList.toggle('dim', !P.big);
}


/* ---------- رسم ---------- */

/* ---------- بلاطات مرسومة بالكود: قطعة واحدة بدون فواصل، لكل عالم ألوانه ---------- */
const TEXS = {};
const TSTYLE = {
  manama: { top: 'grass', fill: ['#96622e', '#7c4f22', '#ab7640', '#6f4620'], brick: 'red', stone: 'grey' },
  qalat: { top: 'sand', fill: ['#c9a46a', '#b08c52', '#d8b87c', '#a07c44'], brick: 'sand', stone: 'fort' },
  riffa: { top: 'grass2', fill: ['#96622e', '#7c4f22', '#ab7640', '#6f4620'], top2: 'asphalt', fill2: ['#3a3d46', '#2e3038', '#464a54', '#25272e'], brick: 'red', stone: 'grey' },
  causeway: { top: 'deck', fill: ['#8a8d98', '#767984', '#9a9daa', '#656873'], brick: 'conc', stone: 'conc' },
  forest: { top: 'moss', fill: ['#4a3520', '#3a2816', '#5a4228', '#2e1f10'], brick: 'wood', stone: 'moss' },
  snow: { top: 'snow', fill: ['#6a86b8', '#5874a8', '#7c98c8', '#4a6498'], top2: 'darkpath', fill2: ['#3a3458', '#2e2848', '#484068', '#241e3c'], brick: 'dark', stone: 'icestone' },
  volcano: { top: 'ash', fill: ['#3a2024', '#2a1418', '#4a2a2c', '#1e0e12'], brick: 'lava', stone: 'basalt' },
  class: { top: 'floor', fill: ['#8a5a30', '#7a4c26', '#9a6a3c', '#6a4020'], brick: 'wood', stone: 'grey' },
  cave: { top: 'rock', fill: ['#2a1f5a', '#221850', '#33276a', '#1a1244'], brick: 'dark', stone: 'icestone' },
  basement: { top: 'cellar', fill: ['#4a4650', '#3c3842', '#58545e', '#2e2a34'], brick: 'dark', stone: 'grey' },
  dark: { top: 'rock', fill: ['#14122a', '#0e0c20', '#1c1a38', '#0a081a'], brick: 'dark', stone: 'icestone' },
  sea: { top: 'sand', fill: ['#d0bc84', '#bca870', '#dccb96', '#a89460'], brick: 'sand', stone: 'coral' },
  library: { top: 'carpet', fill: ['#5a3a22', '#4a2e18', '#6a4628', '#3a2412'], brick: 'wood', stone: 'grey' }
};
function setupTheme(n) { TX = TEXS[n] || (TEXS[n] = makeTheme(n)); }
function hsh(a, b) { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0); }
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }
function dirtFill(x, y0, y1, seed, pal) {
  x.fillStyle = pal[0]; x.fillRect(0, y0, 40, y1 - y0);
  for (let i = 0; i < 16; i++) {
    const h = hsh(seed, i), px = 1 + h % 36, py = y0 + 1 + (h >>> 8) % Math.max(1, y1 - y0 - 3), w = 2 + (h >>> 16) % 3, k = (h >>> 20) % 3;
    x.fillStyle = k === 0 ? pal[1] : k === 1 ? pal[2] : pal[3]; x.fillRect(px, py, w, 2);
  }
}
const GRASS = { grass: ['#2f8a3a', '#46b04a', '#7ad45a', '#5fc24e', '#7ad45a'], grass2: ['#3a8a2e', '#5aae3e', '#98d44a', '#6ac040', '#98d44a'], moss: ['#1c5a2c', '#2f7a3a', '#58b060', '#3f9a4c', '#58b060'] };
function topTex(style, pal, v) {
  const [c, x] = mkCanvas(40, 46); dirtFill(x, 6, 46, 11 + v * 7, pal);
  const G = GRASS[style];
  if (G) {
    for (let i = 0; i < 40; i++) { const d = 9 + hsh(i, v + 3) % 4; x.fillStyle = G[0]; x.fillRect(i, 6, 1, d); x.fillStyle = G[1]; x.fillRect(i, 6, 1, d - 3); x.fillStyle = G[2]; x.fillRect(i, 6, 1, 2); }
    for (let i = 0; i < 9; i++) { const h = hsh(i * 3 + v, 5), bx = 1 + (i * 4 + h % 3) % 37, bh = 2 + (h >>> 4) % 4; x.fillStyle = (h >>> 9) % 2 ? G[3] : G[4]; x.fillRect(bx, 6 - bh, 1, bh + 1); if (bh > 3) x.fillRect(bx + 1, 6 - bh + 1, 1, 2); }
    return c;
  }
  const band = (h, base, topc, lowc) => { x.fillStyle = base; x.fillRect(0, 6, 40, h); x.fillStyle = topc; x.fillRect(0, 6, 40, 2); x.fillStyle = lowc; x.fillRect(0, 6 + h - 2, 40, 2); };
  switch (style) {
    case 'sand': band(11, '#e8cc8c', '#f6e2a8', '#c9a468');
      for (let i = 0; i < 40; i++) { const b = 1 + hsh(i >> 2, v + 9) % 3; x.fillStyle = '#f0d89c'; x.fillRect(i, 6 - b, 1, b); }
      for (let i = 0; i < 6; i++) { const h = hsh(i, v + 2); x.fillStyle = '#b08c52'; x.fillRect(2 + h % 36, 9 + (h >>> 8) % 6, 2, 1); } break;
    case 'snow': band(12, '#f4fbff', '#ffffff', '#cfe4f6');
      for (let i = 0; i < 40; i++) { const b = 2 + hsh(i >> 3, v + 4) % 4; x.fillStyle = '#f4fbff'; x.fillRect(i, 6 - b, 1, b); }
      for (let i = 0; i < 5; i++) { const h = hsh(i, v + 7); x.fillStyle = '#b4d4ee'; x.fillRect(3 + h % 34, 11 + (h >>> 8) % 5, 3, 1); } break;
    case 'asphalt': band(12, '#4a4d56', '#7a7e8a', '#2e3038');
      for (let i = 0; i < 40; i += 10) { x.fillStyle = (i / 10) % 2 ? '#fff' : '#d8202f'; x.fillRect(i, 6, 10, 3); }
      x.fillStyle = '#e8e8f0'; x.fillRect(8, 13, 18, 2); break;
    case 'deck': band(10, '#9a9eab', '#c8ccd8', '#767a88'); x.fillStyle = '#fff'; x.fillRect(8, 11, 18, 2); for (let i = 0; i < 40; i += 8) { x.fillStyle = '#767a88'; x.fillRect(i, 14, 1, 2); } break;
    case 'darkpath': band(12, '#3a3458', '#8a78c8', '#241e3c'); for (let i = 0; i < 4; i++) { const h = hsh(i, v + 1); x.fillStyle = '#b48cff'; x.fillRect(3 + h % 34, 10 + (h >>> 8) % 4, 2, 2); } break;
    case 'ash': band(10, '#4a2a2c', '#7a4a38', '#2a1418'); for (let i = 0; i < 3; i++) { const h = hsh(i, v + 5), px = 3 + h % 34; x.fillStyle = '#ff7a1a'; x.fillRect(px, 8, 1, 3 + (h >>> 8) % 4); x.fillStyle = '#ffd24a'; x.fillRect(px, 8, 1, 1); } break;
    case 'floor': band(12, '#c8955a', '#e8b878', '#9a6a3c'); for (let i = 0; i < 40; i += 20) { x.fillStyle = '#9a6a3c'; x.fillRect(i + (v % 2) * 6, 8, 1, 10); } break;
    case 'cellar': band(11, '#6a6672', '#9a96a2', '#38343e'); for (let i = 0; i < 4; i++) { const h = hsh(i, v + 8); x.fillStyle = '#2e2a34'; x.fillRect(2 + h % 34, 9 + (h >>> 8) % 6, 5, 1); x.fillRect(5 + h % 30, 8 + (h >>> 9) % 6, 1, 3); } break;
    case 'carpet': band(12, '#8a2a2e', '#c04a4a', '#5a1a1e'); x.fillStyle = '#e8c85a'; x.fillRect(0, 8, 40, 1); x.fillRect(0, 16, 40, 1); for (let i = 3; i < 40; i += 10) { x.fillStyle = '#e8c85a'; x.fillRect(i, 11, 3, 3); } break;
    case 'rock': band(11, '#4a3a7a', '#8a78d0', '#2a1f5a'); for (let i = 0; i < 4; i++) { const h = hsh(i, v + 6); x.fillStyle = '#c9b8ff'; x.fillRect(3 + h % 34, 9 + (h >>> 8) % 4, 2, 2); } break;
  }
  return c;
}
function fillTex(pal, v) { const [c, x] = mkCanvas(40, 40); dirtFill(x, 0, 40, 31 + v * 5, pal); return c; }
const BRK = { red: ['#5a2216', '#d4532c', '#ee7a48', '#b0381f'], sand: ['#7a5a30', '#d2b078', '#ecd29c', '#b08c52'], conc: ['#6a6e78', '#b4b8c4', '#d0d4de', '#9094a0'], dark: ['#14102a', '#3c3660', '#5a5090', '#2c2648'], lava: ['#1e0a0a', '#6a2a22', '#ff7a1a', '#4a1a18'] };
function brickTex(style, v) {
  const [c, x] = mkCanvas(40, 40);
  if (style === 'wood') {
    x.fillStyle = '#3e2410'; x.fillRect(0, 0, 40, 40);
    for (let row = 0; row < 4; row++) { const y = row * 10, sm = 8 + hsh(row, v) % 24; x.fillStyle = '#a8723c'; x.fillRect(0, y, 40, 9); x.fillStyle = '#c8924c'; x.fillRect(0, y, 40, 2); x.fillStyle = '#7a4c24'; x.fillRect(0, y + 7, 40, 2); x.fillStyle = '#3e2410'; x.fillRect(sm, y, 1, 9); x.fillStyle = '#5a3818'; x.fillRect(sm + 3, y + 4, 2, 2); x.fillRect(sm - 6 < 0 ? 30 : sm - 6, y + 4, 2, 2); }
    return c;
  }
  const P = BRK[style] || BRK.red; x.fillStyle = P[0]; x.fillRect(0, 0, 40, 40);
  for (let row = 0; row < 4; row++) { const y = row * 10, off = row % 2 ? 10 : 0; for (let bx = off - 20; bx < 40; bx += 20) { const x0 = Math.max(0, bx + 1), x1 = Math.min(40, bx + 19); if (x1 <= x0) continue; x.fillStyle = P[1]; x.fillRect(x0, y, x1 - x0, 9); x.fillStyle = P[2]; x.fillRect(x0, y, x1 - x0, 2); x.fillStyle = P[3]; x.fillRect(x0, y + 7, x1 - x0, 2); } }
  return c;
}
const STN = { coral: ['#a8404a', ['#e8707a', '#dc6470', '#f08088'], '#ffa8ae', '#7a2a34'], grey: ['#6a6a74', ['#a2a2ab', '#9696a0', '#aaaab3'], '#c0c0c8', '#82828c'], fort: ['#5a4a32', ['#b09a74', '#a48e68', '#bca680'], '#d0bc94', '#8a7452'], moss: ['#3a4a3a', ['#7a8a7a', '#6e7e6e', '#86967f'], '#9eae9a', '#4a6a4a'], icestone: ['#5a7a9a', ['#b8d4ee', '#a8c8e6', '#c8e0f4'], '#e6f4ff', '#7a9ac0'], basalt: ['#14101a', ['#3a3440', '#2e2a36', '#443e4c'], '#5a5260', '#1e1a24'], conc: ['#6a6e78', ['#b4b8c4', '#a8acb8', '#c0c4d0'], '#d8dce8', '#8a8e9a'] };
function stoneTex(style, v) {
  const P = STN[style] || STN.grey, [c, x] = mkCanvas(40, 40); x.fillStyle = P[0]; x.fillRect(0, 0, 40, 40);
  const course = (y, off) => { for (let bx = off - 20; bx < 40; bx += 20) { const x0 = Math.max(0, bx + 1), x1 = Math.min(40, bx + 19), tone = hsh(bx + off, y + v) % 3; if (x1 <= x0) continue; x.fillStyle = P[1][tone]; x.fillRect(x0, y, x1 - x0, 18); x.fillStyle = P[2]; x.fillRect(x0, y, x1 - x0, 2); x.fillStyle = P[3]; x.fillRect(x0, y + 15, x1 - x0, 3); } };
  course(0, 10); course(20, 0); return c;
}
function makeTheme(name) {
  const st = TSTYLE[name] || TSTYLE.manama, tx = {};
  for (let v = 0; v < 4; v++) {
    tx['top' + v] = topTex(st.top, st.fill, v); tx['fill' + v] = fillTex(st.fill, v);
    tx['top2' + v] = topTex(st.top2 || st.top, st.fill2 || st.fill, v); tx['fill2' + v] = fillTex(st.fill2 || st.fill, v);
    tx['brick' + v] = brickTex(st.brick, v); tx['stone' + v] = stoneTex(st.stone, v);
  }
  return tx;
}
function pipeCol(x, w) { // يرجع لون العمود داخل الأنبوب (من اليسار لليمين)
  const u = x / w; if (x < 2 || x >= w - 2) return '#0f3d16';
  if (u < .12) return '#2f9e44'; if (u < .26) return '#9be88f'; if (u < .36) return '#cdf7b4'; if (u < .46) return '#5fcf63';
  if (u < .7) return '#2f9e44'; if (u < .86) return '#23813a'; return '#1a6b2e';
}
function drawPipe(x, top, bot) {
  const cw = 88, cx = x - 4;
  for (let i = 0; i < cw; i++) { ctx.fillStyle = pipeCol(i, cw); ctx.fillRect(cx + i, top, 1, 28); }
  ctx.fillStyle = '#0f3d16'; ctx.fillRect(cx, top, cw, 2); ctx.fillRect(cx, top + 26, cw, 2); ctx.fillRect(cx, top, 1, 1); ctx.fillRect(cx + cw - 1, top, 1, 1);
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(cx + 2, top + 2, cw - 4, 2);
  const bw = 72, bx = x + 4, bt = top + 28, bh = bot - bt;
  for (let i = 0; i < bw; i++) { ctx.fillStyle = pipeCol(i, bw); ctx.fillRect(bx + i, bt, 1, bh); }
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(bx + 2, bt, bw - 4, 4); ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(bx + 2, bt + 4, bw - 4, 3);
}
function drawPipes() {
  for (const p of pipes) {
    drawPipe(p.c * T, p.topRow * T, p.baseRow * T + 4);
    if ((p.warp || p.exit) && state === 'play' && Math.abs(P.x + P.w / 2 - (p.c * T + 40)) < 150) {
      const cx = p.c * T + 40, by = p.topRow * T - 26 + Math.sin(time * 6) * 3;
      for (let i = 0; i < 9; i++) { ctx.fillStyle = '#17304f'; ctx.fillRect(cx - 10 + i, by + i * 1.5 - 1, 20 - 2 * i, 4); }
      for (let i = 0; i < 8; i++) { ctx.fillStyle = '#ffe27a'; ctx.fillRect(cx - 8 + i, by + i * 1.5, 16 - 2 * i, 3); }
    }
  }
}
function drawTiles(c0, c1) {
  const bumpOf = (c, r) => { for (const b of bumps) if (b.c === c && b.r === r) return -Math.sin(b.t / .2 * Math.PI) * 9; return 0; };
  for (let r = 0; r < ROWS; r++) for (let c = c0; c <= c1; c++) {
    const t = tiles[r][c]; if (!t || t === T_PIPE) continue; const x = c * T, y = r * T + bumpOf(c, r);
    const vv = hsh(c, r) % 4;
    if (t === T_GRASS) ctx.drawImage(TX['top' + vv], x, y - 6);
    else if (t === T_TOP2) ctx.drawImage(TX['top2' + vv], x, y - 6);
    else if (t === T_RAMP) { const o = RAMP[r * 1000 + c], img = TX[(o[2] ? 'top2' : 'top') + vv], ih = img.height; for (let sx = 0; sx < T; sx += 4) { const sy = r * T + o[0] + (o[1] - o[0]) * ((sx + 2) / T); ctx.drawImage(img, sx, 0, 4, ih, x + sx, sy - 6, 4, ih); } }
    else if (t === T_DIRT) ctx.drawImage(TX['fill' + vv], x, y);
    else if (t === T_FILL2) ctx.drawImage(TX['fill2' + vv], x, y);
    else if (t === T_STONE) ctx.drawImage(TX['stone' + vv], x, y);
    else if (t === T_BRICK) ctx.drawImage(TX['brick' + vv], x, y);
    else if (t === T_Q) blit('q' + [0, 1, 2, 1][Math.floor(time * 5) % 4], x, y, false, 0, 0, 0, 0, T, T);
    else if (t === T_USED) blit('ublock', x, y, false, 0, 0, 0, 0, T, T);
    else if (t === T_MAGIC) { ctx.fillStyle = 'rgba(150,70,255,.30)'; ctx.fillRect(x + 8, y, 24, T); ctx.fillStyle = 'rgba(220,180,255,.85)'; ctx.fillRect(x + 18, y + ((time * 90 + r * 23) % T), 4, 12); ctx.fillRect(x + 12, y + ((time * 60 + r * 11 + 20) % T), 3, 8); ctx.fillStyle = 'rgba(190,120,255,.7)'; ctx.fillRect(x + 8, y, 3, T); ctx.fillRect(x + 29, y, 3, T); }
  }
}
function drawPitFill(c0, c1) {
  if (!LV || !LV.pit) return;
  for (let c = c0; c <= c1; c++) if (SURF[c] > 8) {
    const x = c * T;
    if (LV.pit === 'water') {
      ctx.fillStyle = '#2b78c2'; ctx.fillRect(x, 304, T, H - 304); ctx.fillStyle = '#4a98e0'; ctx.fillRect(x, 304, T, 6); ctx.fillStyle = '#1d5a9a'; ctx.fillRect(x, 330, T, H - 330);
      const wv = Math.floor(Math.sin(time * 3 + c * 1.3) * 2); ctx.fillStyle = '#bfe4ff'; ctx.fillRect(x + 6, 304 + wv, 14, 2); ctx.fillRect(x + 24, 306 - wv, 10, 2);
    } else {
      ctx.fillStyle = 'rgba(255,120,30,.22)'; ctx.fillRect(x, 262, T, 42); ctx.fillStyle = '#d8420e'; ctx.fillRect(x, 304, T, H - 304); ctx.fillStyle = '#ff7a1a'; ctx.fillRect(x, 304, T, 8); ctx.fillStyle = '#ffd24a'; ctx.fillRect(x + ((time * 25 + c * 13) % 32), 306, 6, 3); ctx.fillRect(x + ((time * 18 + c * 29) % 30), 322, 8, 3);
    }
  }
}
const VAN = ['#e8503a', '#2a6fc2', '#ffd24a', '#3cb371', '#f4f4f8', '#8a5ad8'];
function drawMover(m) {
  const x = Math.round(m.x), y = Math.round(m.y), w = m.w, h = m.h, dir = m.vx >= 0 ? 1 : -1;
  if (m.kind === 'van') {
    const col = VAN[m.col % 6];
    ctx.fillStyle = '#1a1d28'; ctx.fillRect(x - 1, y - 1, w + 2, h - 6);
    ctx.fillStyle = col; ctx.fillRect(x, y, w, h - 8); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x + 2, y, w - 4, 3); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x, y + h - 16, w, 8);
    for (let i = 0; i < 3; i++) { const wx = x + (dir > 0 ? 8 + i * 22 : w - 8 - 16 - i * 22); ctx.fillStyle = '#17304f'; ctx.fillRect(wx, y + 6, 17, 13); ctx.fillStyle = '#8fd0f4'; ctx.fillRect(wx + 1, y + 7, 15, 11); ctx.fillStyle = '#d0eeff'; ctx.fillRect(wx + 2, y + 8, 5, 3); }
    ctx.fillStyle = '#ffe9a0'; ctx.fillRect(dir > 0 ? x + w - 6 : x, y + h - 20, 6, 6); ctx.fillStyle = '#d8202f'; ctx.fillRect(dir > 0 ? x : x + w - 4, y + h - 20, 4, 5);
    for (const wx of [x + 20, x + w - 20]) { BG.disc(ctx, wx, y + h - 6, 9, '#0c0e14'); BG.disc(ctx, wx, y + h - 6, 5, '#9aa0aa'); BG.disc(ctx, wx, y + h - 6, 2, '#5a606a'); }
    if (m.hurt) { ctx.fillStyle = '#ffd24a'; ctx.fillRect(x + w / 2 - 5, y - 5, 10, 5); ctx.fillStyle = Math.floor(time * 6) % 2 ? '#ff3a3a' : '#7a1a1a'; ctx.fillRect(x + w / 2 - 3, y - 7, 6, 3); }
  } else if (m.kind === 'lift') {
    const pal = LV.theme === 'volcano' ? ['#2a1418', '#5a3a3c', '#ff7a1a'] : LV.theme === 'snow' ? ['#5a7ab0', '#cfeaff', '#fff'] : LV.theme === 'qalat' ? ['#8a6a38', '#d2b078', '#f2dfaa'] : ['#4a4e5c', '#9aa0b0', '#d0d6e4'];
    ctx.fillStyle = 'rgba(30,30,40,.55)'; ctx.fillRect(x + 8, 0, 2, y); ctx.fillRect(x + w - 10, 0, 2, y);
    ctx.fillStyle = pal[0]; ctx.fillRect(x, y + 2, w, h - 2); ctx.fillStyle = pal[1]; ctx.fillRect(x + 1, y, w - 2, h - 5); ctx.fillStyle = pal[2]; ctx.fillRect(x + 2, y, w - 4, 3);
    ctx.fillStyle = pal[0]; for (let i = 8; i < w - 6; i += 16) ctx.fillRect(x + i, y + 6, 3, 3);
    ctx.fillStyle = m.wait > 0 ? '#ff6a4a' : '#6aff8a'; ctx.fillRect(x + w / 2 - 3, y + 6, 6, 4);
  } else if (m.kind === 'firebar') {
    ctx.fillStyle = 'rgba(255,120,30,.18)'; BG.disc(ctx, m.cx, m.cy, 9 + m.n * 15, 'rgba(255,120,30,.07)');
    for (let i = m.n; i >= 1; i--) { const bx = m.cx + Math.cos(m.ang) * i * 15, by = m.cy + Math.sin(m.ang) * i * 15; BG.disc(ctx, bx, by, 8, '#ff5a1a'); BG.disc(ctx, bx, by, 5.5, '#ffb42a'); BG.disc(ctx, bx - 1, by - 1, 2.5, '#fff2b0'); }
  } else if (m.kind === 'podoboo') {
    if (m.y > 300) return; const cx = x + w / 2, up = m.vy < 0, fl = Math.floor(time * 12) % 2;
    ctx.fillStyle = 'rgba(255,90,20,.55)'; ctx.fillRect(cx - 6, y + (up ? 18 : -10), 12, 22 + fl * 4);
    BG.disc(ctx, cx, y + 14, 14, '#e8420e'); BG.disc(ctx, cx, y + 14, 10, '#ff8a22'); BG.disc(ctx, cx, y + 15, 5.5, '#ffe27a'); ctx.fillStyle = '#2a0a06'; ctx.fillRect(cx - 7, y + 8, 4, 4); ctx.fillRect(cx + 3, y + 8, 4, 4);
  } else if (m.kind === 'crusher') {
    const cx = x + w / 2; ctx.fillStyle = 'rgba(30,30,40,.6)'; ctx.fillRect(cx - 1, 0, 3, y);
    ctx.fillStyle = '#2a2d3a'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); ctx.fillStyle = '#7a8094'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#a8aec4'; ctx.fillRect(x + 2, y + 2, w - 4, 4); ctx.fillStyle = '#5a6074'; ctx.fillRect(x + 3, y + 8, w - 6, h - 22);
    const mad = m.vy > 0; ctx.fillStyle = '#fff'; ctx.fillRect(x + 8, y + 18, 10, 9); ctx.fillRect(x + w - 18, y + 18, 10, 9); ctx.fillStyle = mad ? '#d02020' : '#222'; ctx.fillRect(x + 12, y + 21, 5, 6); ctx.fillRect(x + w - 17, y + 21, 5, 6);
    ctx.fillStyle = '#222'; ctx.fillRect(x + 8, y + 15, 10, 3); ctx.fillRect(x + w - 18, y + 15, 10, 3); ctx.fillRect(x + 12, y + 36, w - 24, 4);
    ctx.fillStyle = '#d6dae8'; for (let i = 0; i < 5; i++) { ctx.fillRect(x + 4 + i * 9, y + h - 8, 5, 8); }
  } else if (m.kind === 'urchin') {
    const cx = x + w / 2, cy = y + h / 2, r = w / 2 - 4, sp = Math.floor(time * 2) % 2;
    ctx.fillStyle = '#2a1840'; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + (sp ? .1 : 0); ctx.fillRect(Math.round(cx + Math.cos(a) * (r + 7)) - 1, Math.round(cy + Math.sin(a) * (r + 7)) - 1, 3, 3); for (let k = 3; k < r + 7; k += 3) ctx.fillRect(Math.round(cx + Math.cos(a) * k) - 1, Math.round(cy + Math.sin(a) * k) - 1, 3, 3); }
    BG.disc(ctx, cx, cy, r, '#5a2a8a'); BG.disc(ctx, cx - 2, cy - 2, r - 4, '#8a48c8'); BG.disc(ctx, cx - 4, cy - 4, 3, '#d8a8ff');
  } else if (m.kind === 'jelly') {
    const cx = x + w / 2, bob = Math.sin(time * 6 + m.ph) * 2;
    BG.disc(ctx, cx, y + 12 + bob, w / 2, 'rgba(255,150,210,.85)'); BG.disc(ctx, cx - 3, y + 8 + bob, w / 2 - 6, 'rgba(255,200,235,.7)'); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(cx - 8, y + 4 + bob, 5, 3);
    ctx.fillStyle = 'rgba(255,130,190,.8)'; for (let i = 0; i < 5; i++) { const tx = x + 4 + i * (w - 8) / 4, sw = Math.sin(time * 5 + i + m.ph) * 3; ctx.fillRect(Math.round(tx + sw), y + 18 + bob, 2, 9); ctx.fillRect(Math.round(tx - sw), y + 27 + bob, 2, 7); }
  } else if (m.kind === 'log') {
    ctx.fillStyle = '#6a4020'; ctx.fillRect(x, y + 2, w, h - 2); ctx.fillStyle = '#8a5a30'; ctx.fillRect(x + 2, y, w - 4, h - 2); ctx.fillStyle = '#b8803c'; ctx.fillRect(x + 4, y, w - 8, 4);
    for (let i = 16; i < w - 10; i += 26) { ctx.fillStyle = '#6a4020'; ctx.fillRect(x + i, y + 6, 8, 2); ctx.fillRect(x + i + 8, y + 12, 6, 2); }
    BG.disc(ctx, x + 3, y + h / 2, h / 2 - 1, '#c89858'); BG.disc(ctx, x + 3, y + h / 2, h / 4, '#8a5a30'); BG.disc(ctx, x + w - 3, y + h / 2, h / 2 - 1, '#c89858'); BG.disc(ctx, x + w - 3, y + h / 2, h / 4, '#8a5a30');
  } else if (m.kind === 'ice') {
    ctx.fillStyle = '#6aa8e0'; ctx.fillRect(x, y + 4, w, h - 4); ctx.fillStyle = '#cfeaff'; ctx.fillRect(x + 2, y + 2, w - 4, h - 6); ctx.fillStyle = '#fff'; ctx.fillRect(x + 2, y, w - 4, 5); ctx.fillStyle = '#9ccaf0'; ctx.fillRect(x + 12, y + 8, 2, 8); ctx.fillRect(x + w - 22, y + 6, 2, 10); ctx.fillRect(x + 30, y + 11, 8, 2);
  } else {
    ctx.fillStyle = '#14080c'; ctx.fillRect(x, y + 2, w, h - 2); ctx.fillStyle = '#3a2428'; ctx.fillRect(x + 1, y, w - 2, h - 4); ctx.fillStyle = '#6a4a48'; ctx.fillRect(x + 2, y, w - 4, 3); ctx.fillStyle = '#ff7a1a'; ctx.fillRect(x + 6, y + h - 5, w - 12, 3); ctx.fillRect(x + 20, y + 6, 2, 8); ctx.fillRect(x + w - 26, y + 7, 2, 7); ctx.fillStyle = '#ffd24a'; ctx.fillRect(x + 20, y + 6, 2, 2);
  }
}
function pFrame() {
  const p = P.big ? 'b_' : 's_';
  if (P.trans > 0) return (Math.floor(time * 12) % 2) ? 'b_idle' : 's_idle';
  if (state === 'win' || state === 'over' || (state === 'gift' && giftS && giftS.ph >= 3 && giftS.ph <= 4)) return p + 'win' + (Math.floor(time * 6) % 2);
  if (P.hurtT > 0) return P.big ? 'b_skid' : 's_hurt';
  if (P.atkT > 0 && P.big && !P.duck) return 'b_atk' + (P.atkT > .14 ? 0 : 1);
  if (!P.on) return p + 'jump';
  if (P.skid) return p + 'skid';
  if (Math.abs(P.vx) > 14) { const run = Math.abs(P.vx) > 215; return p + (run ? 'run' : 'walk') + [0, 1, 2, 1][Math.floor(P.anim) % 4]; }
  return p + 'idle';
}
function drawSwimmer(tintC) {
  const p = P.big ? 'b_' : 's_', cx = P.x + P.w / 2;
  if (P.on) { // على القاع: يمشي مشية عادية، وإذا وقف يسدّ خشمه
    const mv = Math.abs(P.vx) > 14, nm0 = mv ? p + 'walk' + [0, 1, 2, 1][Math.floor(P.anim) % 4] : p + 'sk' + (Math.floor(time * 3.2) % 3);
    sprBottom(nm0, cx, P.y + P.h + SINK, P.face < 0, tintC); return; }
  const nm = p + 'sw' + (Math.floor(time * (swimCd > 0 ? 9 : 5)) % 4), a = A[nm]; if (!a) return;
  const ang = Math.max(-1, Math.min(.7, P.vy / 260)) * .5, src = tintC ? tint(nm, tintC, .75) : null;
  ctx.save(); ctx.translate(Math.round(cx), Math.round(P.y + P.h / 2)); ctx.scale(P.face < 0 ? -1 : 1, 1); ctx.rotate(ang);
  if (src) ctx.drawImage(src, -Math.round(a[2] / 2), -Math.round(a[3] / 2)); else ctx.drawImage(atlas, a[0], a[1], a[2], a[3], -Math.round(a[2] / 2), -Math.round(a[3] / 2), a[2], a[3]);
  ctx.restore();
}
function drawPlayer() {
  if (state === 'rescue') { sprBottom('s_hurt', P.x + P.w / 2, P.y + P.h + SINK, P.face < 0, null); return; }
  if (state === 'dying') { sprBottom('s_hurt', P.x + P.w / 2, P.y + P.h + SINK, P.face < 0, null); return; }
  if (P.inv > 0 && Math.floor(time * 20) % 2 === 0 && P.moon <= 0) return;
  let name = pFrame(), tintC = null;
  if (P.moon > 0 && P.trans <= 0) { const k = Math.floor(time * 16) % 3; if (P.big) { if (k === 1) name = 'b_flashY'; else if (k === 2) name = 'b_flashW'; } else if (k) tintC = k === 1 ? '#ffe27a' : '#ffffff'; }
  if (P.trans > 0 && Math.floor(time * 12) % 4 >= 2) tintC = '#fff6c8';
  if (LV.water && state === 'play' && P.hurtT <= 0 && P.trans <= 0) { drawSwimmer(tintC); return; }
  if (P.duck) {
    const p2 = P.big ? 'b_' : 's_', mv = Math.abs(P.vx) > 12;
    const nm = (P.duckT || 0) < .08 ? p2 + 'cr1' : mv ? p2 + 'cw' + (Math.floor(P.anim * 1.7) % 4) : p2 + 'cr2';
    sprBottom(nm, P.x + P.w / 2, P.y + P.h + SINK, P.face < 0, tintC);
  }
  else sprBottom(name, P.x + P.w / 2, P.y + P.h + SINK, P.face < 0, tintC);
  if (P.moon > 0) { ctx.fillStyle = 'rgba(255,240,150,.22)'; const cx = P.x + P.w / 2, cy = P.y + P.h / 2, r = P.h * .62 + Math.sin(time * 12) * 2; for (let y = -r; y <= r; y += 2) { const w = Math.sqrt(r * r - y * y); ctx.fillRect(Math.round(cx - w), Math.round(cy + y), Math.round(w * 2), 2); } }
}
function stunStars(e) { for (let i = 0; i < 3; i++) { const an = time * 5 + i * 2.1; const sx = e.x + e.w / 2 + Math.cos(an) * 14, sy = e.y - 6 + Math.sin(an) * 4; ctx.fillStyle = '#ffe27a'; ctx.fillRect(Math.round(sx) - 2, Math.round(sy) - 2, 5, 5); ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(sx), Math.round(sy) - 1, 1, 3); } }
function eFrame(e) {
  const t = e.t;
  if (e.st === 'stun') return 'squash';
  switch (ET[e.type].ai) {
    case 'deefan': return e.mode ? ['walk1', 'walk2', 'walk3', 'walk2'][Math.floor(t * 6) % 4] : 'idle';
    case 'sinnor': return e.ph === 'walk' ? ['walk1', 'walk2'][Math.floor(t * 5) % 2] : e.ph === 'crouch' ? 'walk2' : e.ph === 'air' ? 'leap' : 'land';
    case 'saaf': return e.ph === 'wind' ? 'wind' : e.ph === 'strike' ? 'strike' : ['idle', 'walk'][Math.floor(t * 3) % 2];
    case 'himar': return e.ph === 'swing' ? 'atk' : ['walk1', 'walk2'][Math.floor(t * 4) % 2];
    case 'darya': return e.ph === 'charge' ? 'charge' : e.ph === 'laser' ? 'laser' : ['idle', 'walk'][Math.floor((e.wd || 0) / 16) % 2];
    case 'hamoor': return e.ph === 'dash' ? 'atk' : e.ph === 'wind' ? 'walk2' : ['idle', 'walk1'][Math.floor(t * 2.5) % 2];
    case 'danah': return e.ph === 'open' || e.ph === 'laser' ? 'open' : e.ph === 'charge' ? 'charge' : e.ph === 'tired' ? 'tired' : 'idle';
    case 'bashir': return e.st === 'fall' ? 'tumble' : e.st === 'crash' ? 'crash' : e.ph === 'dive' || e.ph === 'land' ? 'swoop' : ['idle', 'fly1'][Math.floor(t * 10) % 2];
    case 'howhow': if (e.st === 'melt') return e.mt < .5 ? 'sink' : e.mt < 2.7 ? 'puddle' : e.mt < 3.1 ? 'rise' : 're'; return ['idle', 'walk'][Math.floor(t * 2) % 2];
  }
  return 'idle';
}
function drawEnemy(e) {
  const k = ET[e.type], cx = e.x + e.w / 2, gy = e.y + e.h + SINK;
  if (e.type === 'blob') {
    const nm = 'm_walk' + (Math.floor(e.t * 4) % 2), a = A[nm];
    if (e.st === 'stun') { ctx.save(); ctx.translate(Math.round(cx), Math.round(gy)); ctx.scale(1.12, .62); ctx.drawImage(atlas, a[0], a[1], a[2], a[3], -a[2] / 2, -a[3], a[2], a[3]); ctx.restore(); stunStars(e); return; }
    const mv = Math.abs(e.vx) > 1, ph = e.t * 7, f = mv ? Math.floor(ph) % 2 : 0, nm2 = 'm_walk' + f, a2 = A[nm2];
    const hop = mv ? Math.abs(Math.sin(ph * Math.PI)) : 0, sq = mv ? 1 - .07 * (1 - hop) : 1;
    const dw = Math.round(a2[2] * (2 - sq) ), dh = Math.round(a2[3] * sq);
    blit(nm2, cx - dw / 2, gy - 3 - Math.round(hop * 3) - dh, e.face > 0, 0, 0, 0, 0, dw, dh);
  }
  const n = k.pre + '_' + eFrame(e), flip = k.def > 0 ? e.face < 0 : e.face > 0;
  if (!A[n]) return;
  if (isAura(e)) {
    const ax = e.x + e.w / 2, ay = e.y + e.h / 2, grow = Math.min(1, e.pt / .15), R = (e.h * .72 + Math.sin(time * 14) * 3) * grow;
    const ring = (r, col) => { ctx.fillStyle = col; for (let y = -r; y <= r; y += 2) { const w = Math.sqrt(r * r - y * y); ctx.fillRect(Math.round(ax - w), Math.round(ay + y), Math.round(w * 2), 2); } };
    ring(R + 4, 'rgba(255,170,40,.55)'); ring(R, 'rgba(255,214,90,.45)'); ring(R * .82, 'rgba(255,226,120,.4)'); ring(R * .62, 'rgba(255,244,190,.4)');
    ctx.fillStyle = '#fff'; for (let i = 0; i < 12; i++) { const an = time * 3 + i * .524; ctx.fillRect(Math.round(ax + Math.cos(an) * (R + 6)), Math.round(ay + Math.sin(an) * (R + 6)), 4, 4); }
  }
  const bottom = k.fly ? e.y + e.h + 6 + (e.st === 'crash' ? 0 : 0) : gy;
  sprBottom(n, cx, e.st === 'crash' ? gy : bottom, flip);
  if (e.st === 'stun') stunStars(e);
  if (k.ai === 'darya' && e.ph === 'charge') { const q = Math.min(1, e.pt / 1.8), mx2 = (e.face > 0 ? e.x + e.w + 6 : e.x - 6), my = e.y + e.h - 57, rr = 4 + q * 13 + Math.sin(time * 30) * 2; ctx.fillStyle = 'rgba(120,200,255,' + (.25 + q * .3) + ')'; ctx.beginPath(); ctx.arc(mx2, my, rr * 1.8, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(210,240,255,.9)'; ctx.beginPath(); ctx.arc(mx2, my, rr * .7, 0, 7); ctx.fill(); }
  if (k.ai === 'danah' && (e.ph === 'charge' || e.ph === 'laser')) { const r = 7 + Math.sin(time * 40) * 2 + (e.ph === 'laser' ? 7 : 0); ctx.fillStyle = 'rgba(255,205,240,.6)'; ctx.beginPath(); ctx.arc(cx, e.y - 2, r, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, e.y - 2, r * .5, 0, 7); ctx.fill(); }
  if (e.beam && e.beam.vert) {
    const b = e.beam, fl = Math.floor(time * 30) % 2; ctx.globalAlpha = Math.min(1, e.pt / .1) * .95;
    ctx.fillStyle = 'rgba(255,120,200,.28)'; ctx.fillRect(b.x - 9, b.y, b.w + 18, b.h);
    ctx.fillStyle = 'rgba(255,170,222,.6)'; ctx.fillRect(b.x - 3, b.y, b.w + 6, b.h);
    ctx.fillStyle = '#fff'; ctx.fillRect(b.x + 4, b.y, b.w - 8, b.h);
    ctx.fillStyle = fl ? '#ffe3f4' : '#fff'; ctx.fillRect(b.x + 9, b.y, b.w - 18, b.h);
    for (let i = 0; i < 7; i++) { const py = b.y + b.h - ((time * 420 + i * 97) % Math.max(20, b.h)); ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(b.x + (i % 2 ? -8 : b.w + 4)), Math.round(py), 4, 9); }
    ctx.globalAlpha = 1;
  } else if (e.beam) {
    const b = e.beam, fl = Math.floor(time * 30) % 2, ty = b.y + 4, fade = Math.min(1, e.pt / .12);
    ctx.globalAlpha = fade;
    const cap = (x, y, w, h) => { w = Math.max(w, h); const r = h / 2; ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2); ctx.lineTo(x + r, y + h); ctx.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); ctx.closePath(); ctx.fill(); };
    const cy = ty + 6;
    ctx.fillStyle = 'rgba(120,200,255,.28)'; cap(b.x, cy - 17, b.w, 34);
    ctx.fillStyle = 'rgba(170,225,255,.5)'; cap(b.x, cy - 12, b.w, 24);
    ctx.fillStyle = 'rgba(210,240,255,.85)'; cap(b.x, cy - 8, b.w, 16);
    ctx.fillStyle = '#fff'; cap(b.x, cy - 5, b.w, 10);
    ctx.fillStyle = fl ? '#bfe9ff' : '#fff'; cap(b.x + 3, cy - 1.5, b.w - 6, 3);
    // نهاية الشعاع: تطشير دائري بدل القصّ
    const fx = b.dir > 0 ? b.x + b.w : b.x, sp = 1 + Math.sin(time * 38) * .12;
    ctx.fillStyle = 'rgba(120,200,255,.3)'; ctx.beginPath(); ctx.arc(fx, cy, 21 * sp, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(190,232,255,.75)'; ctx.beginPath(); ctx.arc(fx, cy, 14 * sp, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(fx, cy, 8.5 * sp, 0, 7); ctx.fill();
    for (let i = 0; i < 2; i++) { const ph = (time * 2.6 + i * .5) % 1; ctx.strokeStyle = 'rgba(210,240,255,' + (1 - ph) * .8 + ')'; ctx.lineWidth = 3 - ph * 2; ctx.beginPath(); ctx.arc(fx, cy, 10 + ph * 22, 0, 7); ctx.stroke(); }
    for (let i = 0; i < 9; i++) { const ph = (time * 2.4 + i / 9) % 1, an = i * 0.7 + Math.floor(time * 2.4 + i / 9) * 1.3, d = 12 + ph * 24; ctx.fillStyle = i % 2 ? '#fff' : '#bfe9ff'; ctx.globalAlpha = fade * (1 - ph); const s = 4 - ph * 2.5; ctx.beginPath(); ctx.arc(fx + Math.cos(an) * d, cy + Math.sin(an) * d - ph * ph * 10, s, 0, 7); ctx.fill(); } ctx.globalAlpha = fade;
    for (let i = 0; i < 6; i++) { const px = b.x + ((time * 380 + i * 83) % b.w) * 1; ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(b.dir > 0 ? px : b.x + b.w - (px - b.x)), ty - 8 + (i * 7) % 28, 5, 2); }
    ctx.fillStyle = '#fff'; ctx.fillRect(b.dir > 0 ? b.x - 2 : b.x + b.w - 8, ty - 5, 10, 22);
    ctx.globalAlpha = 1;
  }
}
function drawBubbles() {
  if (!QS || (P.x < QS.x0 - 340 && QS.kind !== 'boss')) return;
  for (const b of bubbles) {
    if (b.cy === undefined || b.gone || b.st === 'pop') continue; let a = 1;
    if (b.st === 'away') a = Math.max(0, 1 - (b.t - b.t0) / 1.6);
    ctx.globalAlpha = a; const sh = b.st === 'away' ? Math.sin(b.t * 40) * 2 : 0, bx = Math.round(b.x + sh), by = Math.round(b.cy), hw = b.hw;
    pill(bx, by, hw + 2, 25, '#2a6fb0'); pill(bx, by, hw, 23, '#a9d6ff'); pill(bx, by, hw - 3, 20, '#d6eeff');
    ctx.fillStyle = '#fff'; ctx.fillRect(bx - hw + 8, by - 14, 8, 3); ctx.fillRect(bx - hw + 5, by - 11, 3, 6); ctx.fillRect(bx + hw - 14, by + 9, 5, 2);
    ctx.fillStyle = '#17304f'; ctx.font = (b.ans.length > 1 ? '900 21px Cairo' : '900 26px Cairo'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl'; ctx.fillText(b.ans, bx, by + 2);
    ctx.globalAlpha = 1;
  }
}
function pill(cx, cy, hw, r, col) { ctx.fillStyle = col; ctx.fillRect(Math.round(cx - hw + r), Math.round(cy - r), Math.round((hw - r) * 2), r * 2); BG.disc(ctx, Math.round(cx - hw + r), Math.round(cy), r, col); BG.disc(ctx, Math.round(cx + hw - r), Math.round(cy), r, col); }
function text(t, x, y, size, col, align = 'center', stroke = '#10213a', dir = 'rtl') {
  ctx.font = `900 ${size}px Cairo`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.direction = dir;
  if (stroke) { ctx.lineWidth = 4; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.strokeText(t, x, y); } ctx.fillStyle = col; ctx.fillText(t, x, y);
}
function fitSize(t, size, maxW) { ctx.font = `900 ${size}px Cairo`; const w = ctx.measureText(t).width; return w > maxW ? Math.max(11, Math.floor(size * maxW / w)) : size; }
function ar(n) { return String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]); }
function drawHoop(cx, cy, k) {
  const r = 19 * k, gr = ctx.createRadialGradient(cx - r * .3, cy - r * .35, 2, cx, cy, r); gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(.55, 'rgba(160,225,255,.32)'); gr.addColorStop(1, 'rgba(90,190,255,.55)');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(200,240,255,.9)'; ctx.lineWidth = 2; ctx.stroke();
  blitS('fh_idle' + (Math.floor(time * 3) % 2), cx, cy + 12 * k, 1.05 * k, false); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(cx - r * .55, cy - r * .55, 5 * k, 3 * k);
}
function drawHUD() {
  if (hambOn()) { const k = Math.max(1, 30 / (cv.clientHeight / H * 26)); /* على الشاشة الصغيرة (وضع الطول) يكبر عشان الإصبع */ HAMB.w = 34 * k; HAMB.h = 26 * k; HAMB.x = W - 100 - HAMB.w; ctx.fillStyle = 'rgba(16,33,58,.62)'; ctx.fillRect(HAMB.x, HAMB.y, HAMB.w, HAMB.h); ctx.fillStyle = '#fff'; for (let i = 0; i < 3; i++) ctx.fillRect(HAMB.x + 8 * k, HAMB.y + (6 + i * 6) * k, HAMB.w - 16 * k, 3 * k); }
  if (hasHoop) drawHoop(W - 26, 62 + Math.sin(time * 4) * 2, .85);
  blit('headIcon', W - 40, 8, false); text(ar(lives) + '×', W - 48, 24, 22, '#fff', 'right', '#10213a', 'ltr');
  blit('pen_red0', 14, 8, false); text('×' + ar(penCount), 48, 24, 22, '#fff', 'left', '#10213a', 'ltr'); ctx.font = '900 22px Cairo'; const pw = ctx.measureText('×' + ar(penCount)).width; text('/ ' + ar(100), 48 + pw + 6, 25, 15, '#cfe6ff', 'left', '#10213a', 'ltr');
  if (!inRoom) text('المرحلة ' + ar(curLv + 1), W / 2, 14, 15, '#fff', 'center', '#10213a');
  drawPowersHud();
  if (!isTouch && !LV.boss) { // شريط مفاتيح التحكم + زر الجري واضح
    const run = keys.run, y = H - 17, items = [['←  →', 'حركة'], ['مسافة', 'قفز'], ['Shift', 'جري سريع'], ['C', 'ضربة الهلال']];
    let x = 14; ctx.globalAlpha = .88;
    for (const [k, v] of items) {
      const isRun = k === 'Shift', hot = isRun && run; ctx.font = '900 12px Cairo'; const kw = ctx.measureText(k).width + 12; ctx.font = '700 12px Cairo'; const vw = ctx.measureText(v).width;
      ctx.fillStyle = hot ? '#ffe27a' : isRun ? 'rgba(255,226,122,.92)' : 'rgba(16,33,58,.72)'; ctx.fillRect(x, y - 9, kw, 18);
      text(k, x + kw / 2, y, 12, hot || isRun ? '#10213a' : '#fff', 'center', null, 'ltr');
      text(v, x + kw + 5 + vw / 2, y, 12, isRun ? '#ffe27a' : '#e8f0ff', 'center', '#10213a'); x += kw + vw + 18;
    }
    ctx.globalAlpha = 1;
  }
  if (LV.boss && typeof drawBossHud === 'function') drawBossHud();
  if (!inRoom && !LV.boss) { // شريط «باقي كم» بكل المراحل
    const x0 = 214, x1 = W - 214, y = 34, f = Math.max(0, Math.min(1, P.x / BLD_X)), left = Math.round((1 - f) * 100);
    ctx.fillStyle = 'rgba(16,33,58,.8)'; ctx.fillRect(x0 - 3, y - 3, x1 - x0 + 6, 16); ctx.fillStyle = '#2a3f66'; ctx.fillRect(x0, y, x1 - x0, 10);
    const gr = ctx.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, '#6fd05a'); gr.addColorStop(1, '#ffe27a'); ctx.fillStyle = gr; ctx.fillRect(x0, y, Math.round((x1 - x0) * f), 10);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x0, y, Math.round((x1 - x0) * f), 3);
    blit('flag0', x1 - 4, y - 20, false, 0, 0, 0, 0, 18, 25); blit('headIcon', Math.round(x0 + (x1 - x0) * f - 10), y - 11, false, 0, 0, 0, 0, 21, 22);
    text(left > 2 ? 'باقي ' + ar(left) + '٪' : 'النهاية أمامك!', W / 2, 60, 14, '#fff', 'center', '#10213a');
  }
  if (P.moon > 0) { const mo = (!inRoom && !LV.boss) ? 44 : 0; /* تحت شريط التقدّم */ ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(W / 2 - 52, 26 + mo, 104, 14); ctx.fillStyle = '#ffe27a'; ctx.fillRect(W / 2 - 50, 28 + mo, Math.round(100 * P.moon / 9), 10); blit('moon0', W / 2 - 80, 20 + mo, false); }
  if (P.big) { const pul = P.hintT > 0 && Math.floor(time * 4) % 2 === 0; ctx.fillStyle = pul ? 'rgba(255,226,122,.95)' : 'rgba(16,33,58,.7)'; ctx.fillRect(10, 42, 190, 24); text(hasCharge() ? (isTouch ? 'أمسك «نور» لضربة الهلال' : 'C = ضربة الهلال (اشحنها)') : (isTouch ? 'اضغط «نور» لضربة الهلال' : 'C = ضربة الهلال'), 105, 55, 15, pul ? '#17304f' : '#ffe27a', 'center', null); }
  if (msg.k > 0 && msg.t) { ctx.globalAlpha = Math.min(1, msg.k * 2); const w = Math.max(220, msg.t.length * 13 + 40); ctx.fillStyle = 'rgba(16,33,58,.78)'; ctx.fillRect(W / 2 - w / 2, 300, w, 40); text(msg.t, W / 2, 321, 20, '#fff', 'center', null); ctx.globalAlpha = 1; }
  if (QS && !QS.done && !QS.hold && (QS.kind === 'boss' ? QS.asking : P.x > QS.x0 - 140)) { const w = Math.min(620, Math.max(380, QS.text.length * 14 + 50)); ctx.fillStyle = 'rgba(16,33,58,.85)'; ctx.fillRect(W / 2 - w / 2, 44, w, 46); ctx.fillStyle = '#ffe27a'; ctx.fillRect(W / 2 - w / 2, 44, w, 3); text(QS.text, W / 2, 70, fitSize(QS.text, 26, w - 24), '#fff', 'center', null); }
}
function drawLifeScreen() {
  const bands = ['#3b8fe0', '#459be6', '#52a8ec', '#62b4f0', '#74c0f3', '#88cbf6'];
  for (let i = 0; i < bands.length; i++) { ctx.fillStyle = bands[i]; ctx.fillRect(0, Math.round(i * H / bands.length), W, Math.ceil(H / bands.length) + 1); }
  const disc = (cx, cy, r, col) => { ctx.fillStyle = col; for (let y = -r; y <= r; y += 2) { const w = Math.sqrt(r * r - y * y); ctx.fillRect(Math.round(cx - w), Math.round(cy + y), Math.round(w * 2), 2); } };
  disc(540, 70, 56, 'rgba(255,255,255,.18)'); disc(540, 70, 46, 'rgba(255,240,160,.35)'); disc(540, 70, 36, '#ffe27a'); disc(540, 70, 28, '#fff3b0');
  const cloud = (x, y, k) => { ctx.fillStyle = '#fff'; ctx.fillRect(x, y + 10 * k, 90 * k, 14 * k); ctx.fillRect(x + 14 * k, y, 40 * k, 14 * k); ctx.fillRect(x + 46 * k, y + 4 * k, 30 * k, 10 * k); };
  cloud(60, 60, 1); cloud(380, 230, 1.2); cloud(170, 280, .8);
  const a = A['headIcon'], k = 3, dw = a[2] * k, dh = a[3] * k, n = String(lsLives).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  if (lsOver) { text('انتهت المحاولات', W / 2, 70, 38, '#fff', 'center', '#10213a'); text('نعيد المرحلة ' + ar(lsLv + 1) + ' من البداية', W / 2, 112, 26, '#ffe27a', 'center', '#10213a'); }
  const cy = lsOver ? 215 : 170;
  blit('headIcon', W / 2 - 90 - dw / 2, cy - dh / 2, false, 0, 0, 0, 0, dw, dh);
  text('×' + n, W / 2 - 40, cy, 78, '#fff', 'left', '#10213a', 'ltr');
  if (!lsOver) text('محاولات متبقية', W / 2, cy + 78, 24, '#fff', 'center', '#10213a');
}
function drawCard() {
  const a = Math.min(1, cardT / .5); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(10,24,52,.86)'; ctx.fillRect(0, 0, W, H);
  text('المرحلة ' + ar(curLv + 1), W / 2, 96, 30, '#ffe27a', 'center', '#10213a');
  text(LV.name, W / 2, 152, 54, '#fff', 'center', '#10213a');
  text(LV.sub, W / 2, 202, 24, '#cfe6ff', 'center', null);
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(50, 248, 540, 64); ctx.fillStyle = '#ffe27a'; ctx.fillRect(50, 248, 4, 64);
  blitS('fh_talk0', 566, 306, 1.8, false); text(LV.tip, 536, 282, fitSize(LV.tip, 18, 470), '#fff', 'right', null);
  if (cardT < 2.6) text('اضغط قفز للبدء', W / 2, 336, 15, '#9fc4f0', 'center', null);
  ctx.globalAlpha = 1;
}
function drawTrans() { if (!trans) return; const k = Math.min(1, trans.t / trans.dur), a = trans.ph === 0 ? k : 1 - k; ctx.fillStyle = `rgba(6,12,28,${a})`; ctx.fillRect(0, 0, W, H); }
// المشاهد المرسومة على عرض ٦٤٠ (القصة والنهاية) تنعرض بالنص بإطار، والجوانب داكنة
function inFrame(fn) {
  if (W === 640) { fn(); return; }
  const w0 = W; ctx.fillStyle = '#0b1226'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate((w0 - 640) / 2, 0); ctx.beginPath(); ctx.rect(0, 0, 640, H); ctx.clip(); W = 640;
  try { fn(); } finally { W = w0; ctx.restore(); }
}
let touchVis = true;
function render() {
  if (isTouch) { const v = layEditing || !(state === 'story' || state === 'finale' || state === 'credits' || state === 'success' || state === 'menu'); if (v !== touchVis) { touchVis = v; $('touch').style.visibility = v ? 'visible' : 'hidden'; } }
  if (state === 'story') { inFrame(drawStory); drawTrans(); return; }
  if (state === 'finale' || state === 'credits' || state === 'success') { inFrame(drawFinale); drawTrans(); return; }
  if (state === 'lifeScreen') { drawLifeScreen(); return; }
  const sh = shakeT > 0 ? Math.round((Math.random() - .5) * 10 * Math.min(1, shakeT * 3)) : 0, cam = Math.round(camX) + sh;
  BG.draw(ctx, cam, time);
  ctx.save(); ctx.translate(-cam, 0);
  BG.lift = { rise: liftRise, door: liftDoor };
  if (!LV.boss && !inRoom) BG.endBuilding(ctx, BLD_X, GY, doorOpen, time, LV.end);
  for (const f of flags) blit(f.on ? 'flag1' : 'flag0', f.c * T + 4, SURF[f.c] * T - 44 + 1, false);
  const c0 = Math.max(0, Math.floor(cam / T) - 1), c1 = Math.min(COLS - 1, Math.floor((cam + W) / T) + 1);
  drawPitFill(c0, c1); drawTiles(c0, c1); drawPipes();
  for (const m of movers) if (m.x + m.w > cam - 20 && m.x < cam + W + 20) drawMover(m);
  for (const p of pens) if (!p.got && p.x > cam - 40 && p.x < cam + W + 40) { const fr = Math.floor(time * 8 + p.x * .05) % (p.col === 'green' || p.col === 'gold' ? 2 : 4); sprBottom('pen_' + p.col + fr, p.x, p.y + 14 + Math.sin(time * 3 + p.x * .05) * 3, false); }
  drawBubbles();
  if (LV.boss || boss) drawBossBack();
  for (const p of powerups) { if (p.kind === 'hoop') { drawHoop(p.x + p.w / 2, p.y + p.h / 2, 1); continue; } const n = p.kind === 'moon' ? 'moon' + (Math.floor(time * 8) % 4) : 'book' + (Math.floor(time * 6) % 3); sprBottom(n, p.x + p.w / 2, p.y + p.h + 2, false); }
  for (const e of enemies) drawEnemy(e);
  for (const o of poofs) { ctx.globalAlpha = Math.max(0, 1 - Math.max(0, o.t - .3) / .25); sprBottom(o.n, o.x, o.y, false); } ctx.globalAlpha = 1;
  if (LV.boss || boss) drawBossFront();
  if ((state === 'win' || state === 'transit') && LV.end === 'lift' && liftT > 0) { ctx.save(); ctx.translate(0, -liftRise); drawPlayer(); ctx.restore(); } else drawPlayer();
  if (LV.end === 'lift' && !LV.boss && !inRoom && BG.liftFront) BG.liftFront(ctx, BLD_X, GY);
  if (state === 'rescue' && rescue) blitS('fh_fly' + (Math.floor(time * 14) % 4), rescue.hx, rescue.hy + 26, 1.9, !!rescue.face);
  if (state === 'warp') drawPipes();
  for (let r = 3; r < 9; r++) for (let c = c0; c <= c1; c++) if (tiles[r][c] === T_GRASS) ctx.drawImage(TX['top' + (hsh(c, r) % 4)], 0, 0, 40, 6, c * T, r * T - 6, 40, 6);
  for (const w of waves) { if (w.big) drawBigWave(w); else blit('b_wave' + (Math.floor(time * 14) % 2), w.x - 18, w.y - 24, w.f < 0); } drawPowersWorld();
  for (const p of particles) { ctx.globalAlpha = Math.min(1, p.life / p.max * 1.5); ctx.fillStyle = p.col; const s = Math.max(2, Math.round(p.s * (p.life / p.max))); ctx.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s); } ctx.globalAlpha = 1;
  for (const f of floaters) text(f.t, f.x + 12, f.y, 18, f.col, 'center');
  if (LV.boss || boss) drawBossSpeech();
  ctx.restore();
  if (LV.water) {
    ctx.fillStyle = 'rgba(20,110,190,.12)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(190,235,255,.10)'; for (let i = 0; i < 5; i++) { const sx = ((i * 170 - cam * .2 + Math.sin(time * .6 + i) * 26) % (W + 200) + W + 200) % (W + 200) - 100; ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx + 46, 0); ctx.lineTo(sx + 130, H); ctx.lineTo(sx + 50, H); ctx.fill(); }
    ctx.fillStyle = 'rgba(230,250,255,.5)'; for (let i = 0; i < 14; i++) { const bx = (i * 61 + cam * .35) % W, by = H - ((time * (24 + i % 5 * 8) + i * 47) % (H + 20)); ctx.fillRect(Math.round(W - bx) % W, Math.round(by), 3, 3); }
  }
  if (LV.spot) {
    const px = P.x + P.w / 2 - cam, py = P.y + P.h / 2, fl = 1 + Math.sin(time * 9) * .03, gr = ctx.createRadialGradient(px, py, 55 * fl, px, py, 235 * fl);
    gr.addColorStop(0, 'rgba(4,4,14,0)'); gr.addColorStop(.5, 'rgba(4,4,14,.42)'); gr.addColorStop(1, 'rgba(4,4,14,.9)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  }
  drawHUD();
  if (state === 'card') drawCard();
  if (state === 'monIntro') drawMonIntro();
  if (state === 'gift') drawGift();
  if (state === 'ending') drawEndingUI();
  drawTrans();
}

/* ---------- الحلقة ---------- */
let last = 0, acc = 0, paused = false;
const HAMB = { x: 0, y: 6, w: 34, h: 26 }; // زر الخطوط الثلاثة (إحداثيات اللعبة؛ x يُحسب من العرض)
const hambOn = () => ['play', 'monIntro', 'gift', 'card', 'win', 'dying', 'lifeScreen', 'rescue', 'warp', 'transit'].includes(state);
function frame(ts) {
  const dt = Math.min(.1, (ts - last) / 1000 || 0); last = ts; acc += dt;
  let n = 0; if (paused) acc = 0; while (!paused && acc >= 1 / 60 && n++ < 6) { update(1 / 60); acc -= 1 / 60; }
  render(); requestAnimationFrame(frame);
}
cv.addEventListener('pointerdown', () => { if (state === 'gift') giftTap = true; else if (state === 'monIntro') monTap = true; else if (state === 'story') storyNext(); else if (state === 'card' && cardT < 2.6) cardT = 0; });
addEventListener('keydown', e => { if (state === 'story') { if (e.key === 'Escape') { startGame(0); } else if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') storyNext(); } });
load().then(() => {
  goLevel(0, true); state = 'menu';
  requestAnimationFrame(frame);
  window.G = {
    get P() { return P; }, get state() { return state; }, set state(v) { state = v; }, keys, startGame, goLevel, get LV() { return LV; }, get boss() { return boss; }, get QS() { return QS; }, get curLv() { return curLv; }, get COLS() { return COLS; },
    get SURF() { return SURF; }, get movers() { return movers; }, get pipes() { return pipes; }, get tiles() { return tiles; }, LEVELS, get enemies() { return enemies; }, get powerups() { return powerups; }, get waves() { return waves; }, get bubbles() { return bubbles; },
    get doorOpen() { return doorOpen; }, set cam(v) { camX = v; }, get camX() { return camX; }, get penCount() { return penCount; }, get lives() { return lives; }, get inRoom() { return inRoom; }, get pens() { return pens; }, get flags() { return flags; },
    enterRoom, beginStory, storyNext, get lock() { return lock; }, get hasHoop() { return hasHoop; }, set hasHoop(v) { hasHoop = v; }, get rescue() { return rescue; }, get lastSafe() { return lastSafe; }
  };
  const q = /[?&]lv=(\d+)/.exec(location.search); if (q) { $('menu').hidden = true; $('title').hidden = true; startGame(Math.min(LEVELS.length - 1, Math.max(0, +q[1] - 1))); }
});

// لا نقطع على اللاعب بتحديث وهو في نص اللعب
window.thabitBusy = () => state !== 'menu' && state !== 'credits' && state !== 'success';
