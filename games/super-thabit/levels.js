'use strict';
/* تعريف المراحل والغرف + أداة البناء (تعتمد على دوال game.js وقت التشغيل) */
const QW = 1000; // عرض مفتاح مكعبات الأسئلة

function mkBuilder(def) {
  let s = (def.seed | 0) || 7;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const b = { x: 0, rnd, altFrom: 1e9, cnt: {}, pool: def.pool || [], def };
  b.ri = n => Math.floor(rnd() * n);
  b.rr = (a, c) => a + b.ri(c - a + 1);
  const setS = (c0, n, row) => { for (let c = c0; c < c0 + n; c++) SURF[c] = row; };
  b.flat = n => { const c = b.x; setS(c, n, 7); b.x += n; return c; };
  b.pit = n => { const c = b.x; setS(c, n, 99); b.x += n; return c; };
  b.hill = (n, h) => { const c = b.x; setS(c, n, 7 - h); b.x += n; return c; };
  b.trench = n => { const c = b.x; setS(c, n, 8); b.x += n; return c; };
  b.col = () => def.pens[b.ri(def.pens.length)];
  b.arc = (c0, c1, n, hgt, col, row = 7, dy = 55) => arcPens(c0 * T, c1 * T, row * T - dy, hgt, n, col || b.col());
  b.q = (c, r, what) => { setT(c, r, T_Q); qinfo[r * QW + c] = what || 'pen'; };
  b.hide = (c, r, what) => { setT(c, r, T_HIDE); qinfo[r * QW + c] = what || 'hoop'; };
  b.brick = (c, r, n = 1) => { for (let i = 0; i < n; i++) setT(c + i, r, T_BRICK); };
  b.stoneB = (c, r, n = 1) => { for (let i = 0; i < n; i++) setT(c + i, r, T_STONE); };
  b.pipe = (c, h, o = {}) => { const row = SURF[c], top = row - h; for (let r = top; r < row; r++) { setT(c, r, T_PIPE); setT(c + 1, r, T_PIPE); } pipes.push(Object.assign({ c, h, topRow: top, baseRow: row }, o)); };
  b.foe = (t, c, row) => addEnemy(t, c, row);
  b.shelf = (c, n, row) => { for (let i = 0; i < n; i++) setT(c + i, row, T_TOP); };
  b.pillar = (c, h, w = 1) => { for (let i = 0; i < w; i++) for (let r = 7 - h; r < 7; r++) setT(c + i, r, T_STONE); };
  b.hang = (c, len, w = 1) => { for (let i = 0; i < w; i++) for (let r = 0; r < len; r++) setT(c + i, r, T_STONE); };
  b.lift = (x, w, yTop, yBot, speed, startBottom, pause) => movers.push({ kind: 'lift', x, y: startBottom ? yBot : yTop, w, h: 16, vx: 0, vy: startBottom ? -speed : speed, x0: x, x1: x, y0: yTop, y1: yBot, dx: 0, dy: 0, wait: 0, pause: pause || .7, ph: 0, hurt: false, col: 0 });
  b.fish = (t, c, y) => { addEnemy(t, c); const e = enemies[enemies.length - 1]; e.y = y; e.by = y; };
  b.hazard = (kind, x, y, w, h, o = {}) => movers.push({ kind, x, y, w, h, vx: 0, x0: x, x1: x, hurt: true, noLand: true, dx: 0, dy: 0, ph: rnd() * 6, y0: o.y0, y1: o.y1, vy: o.vy || 0, pause: o.pause === undefined ? .15 : o.pause, wait: 0, col: 0, sp: o.sp });
  b.firebar = (c, r, n = 5, sp = 1.7, a0 = 0) => { const x = c * T + T / 2, y = r * T + T / 2; movers.push({ kind: 'firebar', x: x - 90, y: y - 90, w: 180, h: 180, cx: x, cy: y, n, sp, ang: a0, noLand: true, hurt: false, vx: 0, x0: x, x1: x, dx: 0, dy: 0, col: 0 }); };
  b.pickFoe = () => {
    const ok = b.pool.filter(p => !p[2] || (b.cnt[p[0]] || 0) < p[2]); let tot = 0; ok.forEach(p => tot += p[1]); if (!tot) return null;
    let r = rnd() * tot; for (const p of ok) { r -= p[1]; if (r <= 0) { b.cnt[p[0]] = (b.cnt[p[0]] || 0) + 1; return p[0]; } } return ok[0][0];
  };
  b.rfoe = (c, row) => { if (rnd() > (def.foeP || .6)) return; const t = b.pickFoe(); if (t) addEnemy(t, c, row); };
  b.flag = c => flags.push({ c, on: false });
  b.mover = (kind, x0, x1, y, w, h, speed, o = {}) => movers.push({ kind, x: x0, y, w, h, vx: speed, x0, x1: x1 - w, hurt: !!o.hurt, dx: 0, col: o.col || 0, ph: rnd() * 6 });
  b.question = (key, a0, kind) => {
    const q = qPick(key), n = q.a.length;
    QS = { text: q.q, kind, x0: a0 * T, done: false };
    bubbles = q.a.map((t, i) => ({ x: (a0 + (n === 3 ? 5 : 7) + i * (n === 3 ? 5 : 6)) * T + 20, base: i === 1 && n === 3 ? 166 : 178, ans: t, ok: i === q.ok, hw: Math.max(25, t.length * 5.8 + 14), st: 'idle', ph: i * 2, t: 0 }));
  };
  b.finale = key => { b.flat(4); b.flag(b.x - 3); const a0 = b.x; b.flat(36); b.flag(a0); b.question(key, a0, 'door'); BLD_X = (a0 + 24) * T; };
  b.bossYard = () => { b.flat(4); b.flag(b.x - 3); BOSS_Z[0] = b.x; b.flat(BOSS_YARD); b.flat(3); }; // ساحة مفتوحة: المواجهة ١
  b.bossBox = () => { b.flat(4); b.flag(b.x - 3); BOSS_Z[1] = b.x; b.flat(ARENA_COLS); b.flat(3); }; // قفص سحري: المواجهة ٢
  b.bossArena = () => { b.flat(4); b.flag(b.x - 3); const a0 = b.x; BOSS_Z[2] = a0; b.flat(ARENA_COLS); b.flag(a0); for (let r = 0; r < ROWS; r++) setT(b.x, r, T_STONE); b.flat(2); BOSS_A0 = a0; };
  b.ramps = [];
  // أرض منحنية ناعمة: n عموداً، ارتفاع h صفوف للأعلى (سالب = منخفض). تبدأ وتنتهي على الأرض العادية
  b.curve = (n, h, o = {}) => {
    const c0 = b.x, base = 7 * T, Y = x => base - h * T * (1 - Math.cos(2 * Math.PI * Math.min(1, Math.max(0, x / (n * T))))) / 2 * (o.sharp ? 1 : 1);
    for (let i = 0; i < n; i++) { const yL = Y(i * T), yR = Y((i + 1) * T); SURF[c0 + i] = Math.max(0, Math.floor(Math.min(yL, yR) / T)); b.ramps.push([c0 + i, yL, yR]); }
    b.x += n;
    const out = { c: c0, n, surf: i => Y(i * T) };
    // أقلام تتبع المنحنى
    const np = o.pens === undefined ? Math.max(4, n >> 1) : o.pens, col = o.col || b.col();
    for (let i = 0; i < np; i++) { const u = (i + .5) / np, x = c0 * T + u * n * T; pens.push({ x, y: Y(u * n * T) - 52 - Math.sin(u * Math.PI) * 10, col, got: false }); }
    return out;
  };
  b.finish = () => {
    COLS = b.x;
    for (let c = 0; c < COLS; c++) { const s0 = SURF[c]; if (s0 > 8) continue; const alt = c >= b.altFrom; setT(c, s0, alt ? T_TOP2 : T_TOP); for (let r = s0 + 1; r < ROWS; r++) setT(c, r, alt ? T_FILL2 : T_DIRT); }
    RAMPN = 0;
    for (const [c, yL, yR] of b.ramps) {
      const alt = c >= b.altFrom, lo = Math.min(yL, yR), hi = Math.max(yL, yR), rS = Math.max(0, Math.floor(lo / T)), rE = Math.max(rS, Math.ceil(hi / T) - 1);
      for (let r = 0; r < ROWS; r++) tiles[r][c] = 0;
      for (let r = rS; r < ROWS; r++) {
        if (r > rE) { tiles[r][c] = alt ? T_FILL2 : T_DIRT; continue; }
        const oL = Math.min(T, Math.max(0, yL - r * T)), oR = Math.min(T, Math.max(0, yR - r * T));
        if (oL >= T && oR >= T) continue;
        if (oL <= 0 && oR <= 0 && r > rS) { tiles[r][c] = alt ? T_FILL2 : T_DIRT; continue; }
        tiles[r][c] = T_RAMP; RAMP[r * 1000 + c] = [oL, oR, alt ? 1 : 0]; RAMPN++;
      }
    }
  };
  b.run = list => {
    let n = 0;
    for (const it of list) {
      if (typeof it === 'function') { it(b); continue; }
      const [name, o] = Array.isArray(it) ? it : [it, {}];
      if (name === 'FLAG') { b.flat(2); b.flag(b.x - 2); continue; }
      SEG[name](b, o); n++;
    }
  };
  return b;
}

/* ===== قطع جاهزة، كل قطعة تبدأ وتنتهي على الأرض العادية ===== */
const SEG = {
  walk(b, o = {}) {
    const n = b.rr(9, 13), c = b.flat(n); b.arc(c + 1, c + n - 1, Math.min(8, n - 2), b.rr(16, 34), null, 7, 52);
    if (o.foe) b.foe(o.foe, c + (n >> 1)); else { b.rfoe(c + 3 + b.ri(3)); if (n > 11 && b.rnd() < .55) b.rfoe(c + n - 3); }
  },
  pit(b, o = {}) { b.flat(2); const n = o.n || b.rr(2, 3), c = b.pit(n); b.arc(c - .8, c + n + .3, n + 4, 70, null, 7, 45); b.flat(3); if (o.foe) b.foe(o.foe, b.x - 2); },
  hill(b, o = {}) { b.flat(2); const w = b.rr(4, 7), h = o.h || b.rr(1, 3), c = b.hill(w, h); b.arc(c, c + w, w, 14, null, 7 - h, 50); b.rfoe(c + (w >> 1)); b.flat(2); },
  trench(b) { b.flat(2); const w = b.rr(5, 8), c = b.trench(w); b.arc(c, c + w, w, 12, null, 8, 50); b.rfoe(c + (w >> 1)); b.flat(3); },
  pipes(b) {
    b.flat(3); const c1 = b.flat(2); b.pipe(c1, b.rr(2, 3)); b.arc(c1 - .5, c1 + 2.5, 5, 40, null, 7, 150);
    const g = b.rr(4, 6), c2 = b.flat(g); b.rfoe(c2 + (g >> 1)); const c3 = b.flat(2); b.pipe(c3, b.rr(2, 3)); b.flat(3);
  },
  plat(b, o = {}) {
    const n = b.rr(13, 16), c = b.flat(n), pc = c + 4; b.brick(pc - 2, 5, 2); b.brick(pc, 4); b.q(pc + 1, 4, o.what || 'pen'); b.brick(pc + 2, 4, 3);
    b.arc(pc, pc + 5, 6, 0, null, 4, 40); b.rfoe(c + 2); b.rfoe(pc + 7); b.arc(pc + 8, pc + 11, 3, 10, null, 7, 52);
  },
  wall(b) { b.flat(2); b.hill(1, b.rr(2, 3)); b.flat(3); const c = b.flat(4); b.rfoe(c + 2); b.hill(2, 1); b.flat(3); },
  mountain(b) {
    b.flat(2); const h = b.rr(2, 3); for (let i = 1; i <= h; i++) b.hill(2, i);
    const w = b.rr(3, 4), c = b.hill(w, h); b.arc(c, c + w, w, 10, null, 7 - h, 50); for (let i = h - 1; i >= 1; i--) b.hill(2, i); b.rfoe(c + 1); b.flat(3);
  },
  blocks(b, o = {}) {
    const c = b.flat(13), a = c + 3; b.brick(a, 4); b.q(a + 1, 4, o.a || 'pen'); b.brick(a + 2, 4); b.q(a + 3, 4, o.b || 'book'); b.brick(a + 4, 4);
    if (o.moon) { b.q(a + 7, 4, 'moon'); b.brick(a + 6, 4); b.brick(a + 8, 4); } b.arc(c + 1, c + 12, 8, 14, null, 7, 52); b.rfoe(c + 10);
  },
  // مكعب مخفي فيه فقاعة الهدهد: يظهر فقط لو ضربته من تحت
  secret(b, o = {}) {
    const v = o.v | 0;
    if (v === 0) { const c = b.flat(14), a = c + 5; b.brick(a, 4, 2); b.hide(a + 2, 4); b.brick(a + 3, 4, 2); b.arc(c + 1, c + 13, 7, 12, null, 7, 52); }
    else if (v === 1) { const c = b.flat(15); b.hide(c + 7, 3); b.arc(c + 1, c + 6, 4, 10, null, 7, 52); b.arc(c + 9, c + 14, 4, 10, null, 7, 52); b.rfoe(c + 11); }
    else if (v === 2) { const c = b.flat(14), a = c + 5; b.q(a, 4, 'pen'); b.hide(a + 1, 4); b.q(a + 2, 4, 'pen'); b.brick(a + 3, 4); b.arc(c + 1, c + 13, 7, 12, null, 7, 52); b.rfoe(c + 11); }
    else { b.flat(2); const c = b.pit(4); b.hide(c + 1, 3); b.arc(c - .8, c + 4.3, 7, 70, null, 7, 45); b.flat(3); }
  },
  // ===== قطع التنويع =====
  // صعود درج ثم هضبة ثم نزول (اركب فوق وانزل)
  stairs(b, o = {}) {
    const h = o.h || 2, w = o.w || 2, len = o.len || 6; b.flat(2);
    for (let i = 1; i <= h; i++) b.hill(w, i);
    const c = b.hill(len, h); b.arc(c, c + len, len, 10, null, 7 - h, 50); if (o.brick && h <= 2) { b.brick(c + 1, 7 - h - 3, len - 2); b.q(c + 2, 7 - h - 3, 'pen'); }
    if (o.foe) b.foe(o.foe, c + (len >> 1)); else b.rfoe(c + (len >> 1));
    if (o.cliff) { b.trench(o.cliff); const t0 = b.x - o.cliff; b.arc(t0, b.x, o.cliff, 10, null, 8, 50); b.rfoe(t0 + 2); b.hill(1, 0); b.flat(1); }
    else for (let i = h - 1; i >= 1; i--) b.hill(w, i);
    b.flat(2);
  },
  // نزلة مفاجئة إلى خندق ثم صعود
  canyon(b, o = {}) {
    const h = o.h || 2; b.flat(2); for (let i = 1; i <= h; i++) b.hill(2, i);
    const c = b.hill(4, h); b.arc(c, c + 4, 4, 10, null, 7 - h, 50);
    const t = b.trench(o.n || 7); b.arc(t, t + (o.n || 7), o.n || 7, 8, null, 8, 50); b.rfoe(t + 2); if ((o.n || 7) > 6) b.rfoe(t + 5);
    b.hill(2, 0); b.flat(2);
  },
  // أحجار عائمة تصعد درجة درجة فوق الفراغ ثم تنزل
  ledges(b, o = {}) {
    b.flat(2); const steps = o.steps || 4, c = b.pit(steps * 3 + 3);
    for (let i = 0; i < steps; i++) { const rr = 6 - (i < steps / 2 ? i : steps - 1 - i); b.stoneB(c + 1 + i * 3, rr, 2); b.arc(c + 1 + i * 3, c + 3 + i * 3, 2, 0, null, rr, 50); }
    b.arc(c, c + steps * 3 + 3, steps * 2, 60, null, 7, 120); if (o.foe) b.foe(o.foe, c - 1); b.flat(3);
  },
  // ربوات كثيرة: صعدة ونزلة (0 = حفرة صغيرة)
  rollers(b, o = {}) {
    const hs = o.hs || [1, 2, 1, 3, 2, 1, 2]; b.flat(2);
    for (let k = 0; k < hs.length; k++) { const w = o.w || (2 + (k % 2)); if (hs[k] === 0) { const t = b.trench(w); b.arc(t, t + w, w, 8, null, 8, 50); } else { const c = b.hill(w, hs[k]); b.arc(c, c + w, w, 8, null, 7 - hs[k], 48); if (k % 3 === 1) b.rfoe(c + (w >> 1)); } }
    b.flat(2);
  },
  // مصعدان متعاكسان فوق الفراغ: انتظر ثم اقفز
  lifts(b, o = {}) {
    b.flat(2); const n = o.n || 9, c = b.pit(n), yB = 7 * T, yT = 7 * T - (o.amp || 80);
    b.lift((c + .4) * T, 104, yT, yB, o.sp || 55, true); b.lift((c + n - 3.4) * T, 104, yT, yB, o.sp || 55, false);
    b.arc(c, c + n, n, 40, null, 7, 140); b.flat(3); if (o.foe) b.foe(o.foe, b.x - 2);
  },
  // طابقان: ممر علوي وممر سفلي، يربطهما مصعدان
  tiers(b, o = {}) {
    const n = o.n || 20; b.flat(3); const c = b.flat(n + 9);
    const sA = c + 1, sB = c + n + 5; // مكان المصعدين
    b.shelf(sA + 3, sB - sA - 3, 3);
    for (const g of (o.gaps || [])) for (let i = 0; i < 2; i++) setT(sA + 3 + g + i, 3, 0);
    b.lift(sA * T + 12, 96, 3 * T, 7 * T, o.sp || 62, true); b.lift(sB * T + 12, 96, 3 * T, 7 * T, o.sp || 62, false);
    b.arc(sA + 3, sB, n, 0, null, 3, 52); b.arc(sA + 3, sB, n - 2, 0, null, 7, 50);
    const up = o.up || [], lo = o.lo || [];
    up.forEach((t, i) => b.foe(t, sA + 6 + Math.floor(i * (n - 8) / Math.max(1, up.length - 1 || 1)), 3));
    lo.forEach((t, i) => b.foe(t, sA + 6 + Math.floor((i + .5) * (n - 6) / lo.length)));
    if (!up.length) b.rfoe(sA + 8, 3); if (!lo.length) { b.rfoe(sA + 10); b.rfoe(sB - 6); }
    b.flat(3);
  },
  // ركض: فجوات واسعة لا تعدّيها إلا بالجري (Shift) مع القفز
  dash(b, o = {}) {
    b.flat(2); for (const g of (o.gaps || [4, 5])) { b.flat(o.run || 5); const c = b.pit(g); b.arc(c - .8, c + g + .3, g + 4, 70, null, 7, 45); }
    b.flat(4); if (o.foe) b.foe(o.foe, b.x - 2);
  },
  // قاع البحر: أعمدة وصخور وأعشاب ومخاطر
  reef(b, o = {}) {
    const v = o.v | 0, n = o.n || 18; b.flat(2); const c = b.flat(n);
    if (v === 0) { for (let i = 0; i < 3; i++) { b.pillar(c + 3 + i * 5, 3 + (i % 2)); b.arc(c + 4 + i * 5, c + 7 + i * 5, 3, 20, null, 2, 50); } }
    else if (v === 1) { for (let i = 0; i < 3; i++) { b.hang(c + 3 + i * 5, 4); b.pillar(c + 5 + i * 5, 3); } b.arc(c + 2, c + n - 1, 8, 30, null, 4, 40); }
    else if (v === 2) { b.hazard('urchin', (c + 3) * T, 7 * T - 38, 38, 38); b.hazard('urchin', (c + 8) * T, 7 * T - 38, 38, 38); b.hazard('jelly', (c + 6) * T, 90, 36, 40, { y0: 70, y1: 200, vy: 55 }); b.hazard('jelly', (c + 11) * T, 90, 36, 40, { y0: 60, y1: 210, vy: 70 }); b.arc(c + 1, c + n - 1, 9, 40, null, 4, 40); }
    else if (v === 4) { b.pillar(c + 6, 2); b.pillar(c + 11, 3); b.fish('hamoor', c + 17, 110); b.fish(o.two ? 'hamoorG' : 'hamoor', c + 21, 200); b.arc(c + 1, c + n - 1, 8, 46, null, 5, 45); }
    else if (v === 5) { b.foe('danah', c + 9); b.hang(c + 2, 2, 2); b.arc(c + 4, c + 15, 9, 70, null, 6, 60); }
    else if (v === 6) { b.hang(c + 1, 3, n - 2); b.foe('danah', c + 6); b.foe('danah', c + 14); b.arc(c + 2, c + n - 2, 10, 20, null, 6, 60); }
    else if (v === 7) { b.foe('danah', c + 4); b.hazard('urchin', (c + 8) * T, 7 * T - 38, 38, 38); b.pillar(c + 10, 3); b.fish('hamoorR', c + 17, 140); b.fish('hamoorO', c + 21, 205); b.arc(c + 1, c + n - 1, 9, 50, null, 4, 45); }
    else { b.pillar(c + 3, 4, 2); b.hang(c + 6, 5, 2); b.hazard('urchin', (c + 9) * T, 7 * T - 38, 38, 38); b.pillar(c + 11, 3, 2); b.hang(c + 14, 4, 2); b.hazard('jelly', (c + 9) * T, 90, 36, 40, { y0: 40, y1: 150, vy: 75 }); b.arc(c + 1, c + n - 1, 10, 40, null, 4, 40); }
    b.flat(2);
  },
  // ===== قطع القلعة والتنويع =====
  // مطارق حجرية تهوي وتصعد: اعبر حين ترتفع
  crusher(b, o = {}) {
    b.flat(3); const n = o.n || 3, bot = 7 * T - 58;
    for (let i = 0; i < n; i++) { const c = b.flat(7); b.hazard('crusher', (c + 3) * T - 2, i % 2 ? 8 : bot, 44, 58, { y0: 8, y1: bot, vy: 150 + b.ri(50), pause: .9 }); b.arc(c + 1, c + 6, 4, 8, null, 7, 52); }
    b.rfoe(b.x - 3); b.flat(3);
  },
  // عدة حفر متتالية بينها جزر صغيرة
  pits(b, o = {}) {
    const k = o.k || 4; b.flat(2);
    for (let i = 0; i < k; i++) { b.flat(2 + (i % 3 === 1 ? 1 : 0)); const w = 2 + (i % 2) + (o.wide ? 1 : 0), c = b.pit(w); b.arc(c - 1, c + w + 1, w + 2, 48, null, 7, 52); }
    b.flat(3);
  },
  // ثلاثة طوابق: أرضي ووسط وعلوي، تربطها مصاعد
  tiers3(b, o = {}) {
    const n = o.n || 24; b.flat(3); const c = b.flat(n + 9), sA = c + 1, sB = c + n + 5;
    b.shelf(sA + 3, 2, 4); b.shelf(sA + 8, sB - 9 - (sA + 8) + 1, 4); b.shelf(sB - 5, 5, 4); b.shelf(sA + 8, sB - 9 - (sA + 8) + 1, 1);
    for (const g of (o.g4 || [])) for (let i = 0; i < 2; i++) setT(sA + 9 + g + i, 4, 0);
    for (const g of (o.g1 || [])) for (let i = 0; i < 2; i++) setT(sA + 9 + g + i, 1, 0);
    const sp = o.sp || 70;
    b.lift(sA * T + 12, 96, 4 * T, 7 * T, sp, true); b.lift((sA + 5) * T + 12, 96, 1 * T, 4 * T, sp, true); b.lift((sB - 8) * T + 12, 96, 1 * T, 4 * T, sp, false); b.lift(sB * T + 12, 96, 4 * T, 7 * T, sp, false);
    b.arc(sA + 8, sB - 9, 8, 0, null, 1, 52); b.arc(sA + 8, sB - 9, 8, 0, null, 4, 52); b.arc(sA + 3, sB - 1, n - 2, 0, null, 7, 50);
    const mid = Math.floor((sA + sB) / 2);
    b.foe(o.top || 'blob', mid, 1); b.foe(o.mid || 'deefan', mid - 2, 4); b.foe(o.lo || 'darya', sA + 7); b.foe(o.lo2 || 'himar', sB - 8);
    b.flat(3);
  },
  // حمم + كرات نار تقفز + حجران عائمان
  lavaHop(b, o = {}) {
    const n = o.n || 11; b.flat(2); const c = b.pit(n);
    b.stoneB(c + 2, 6, 2); b.stoneB(c + n - 4, 6, 2); b.arc(c, c + n, 7, 50, null, 7, 110);
    b.hazard('podoboo', (c + 1) * T + 6, 120, 28, 30, { y0: 120, y1: 335, vy: 240, pause: 1.0 }); b.hazard('podoboo', (c + 5) * T + 6, 150, 28, 30, { y0: 100, y1: 335, vy: 270, pause: .8 }); b.hazard('podoboo', (c + n - 2) * T + 6, 130, 28, 30, { y0: 120, y1: 335, vy: 250, pause: 1.2 });
    b.flat(3);
  },
  // عصا نار دوّارة فوق كتل
  firebars(b, o = {}) {
    b.flat(3); const n = o.n || 2; for (let i = 0; i < n; i++) { const c = b.flat(8); b.stoneB(c + 3, 5, 1); b.firebar(c + 3, 5, 5, i % 2 ? -1.8 : 1.8, i); b.arc(c + 1, c + 7, 5, 20, null, 7, 52); }
    b.rfoe(b.x - 4); b.flat(3);
  },
  // جسر حجري فوق الحمم إلى غرفة الزعيم
  bridge(b, o = {}) {
    b.flat(3); const n = o.n || 16, c = b.pit(n); b.stoneB(c, 7, n); b.firebar(c + 5, 4, 5, 1.6, 0); b.firebar(c + 11, 4, 5, -1.6, 2); b.arc(c + 1, c + n - 1, 9, 20, null, 7, 52); b.flat(3);
  },
  // ===== أرض منحنية =====
  // قوس واحد: ترتفع ثم تنزل بنعومة
  arch(b, o = {}) {
    b.flat(2); const n = o.n || b.rr(12, 18), h = o.h || b.rr(1, 2), s = b.curve(n, h);
    if (o.foe) b.foe(o.foe, s.c + (n >> 1)); else { b.rfoe(s.c + (n >> 1)); if (n > 14) b.rfoe(s.c + n - 3); }
    b.flat(2);
  },
  // موجات متتالية بأحجام مختلفة: عالية، منخفضة، أعلى..
  swell(b, o = {}) {
    b.flat(2); const hs = o.hs || [1, -1, 2, 1].map(x => x), ws = o.ws || [10, 9, 14, 11];
    for (let i = 0; i < hs.length; i++) { const s = b.curve(ws[i % ws.length] + (b.ri(3) - 1), hs[i]); if (i % 2 === 0) b.rfoe(s.c + (s.n >> 1)); }
    b.flat(2);
  },
  // جسر كبير: قوس عالٍ وطويل (يطلع ثم ينزل)
  hump(b, o = {}) {
    b.flat(2); const n = o.n || b.rr(22, 28), s = b.curve(n, 2, { pens: 8 });
    b.rfoe(s.c + 5); b.foe(o.foe || (b.pickFoe() || 'saaf'), s.c + (n >> 1)); b.rfoe(s.c + n - 5); b.flat(2);
  },
  // وادٍ: تنزل ثم تطلع
  valley(b, o = {}) {
    b.flat(2); const n = o.n || b.rr(10, 14), s = b.curve(n, -1, { pens: 5 });
    b.rfoe(s.c + (n >> 1)); if (n > 11) b.rfoe(s.c + 3); b.flat(2);
  },
  warp(b, o) { b.flat(3); const c = b.flat(2); b.pipe(c, 2, { warp: o.room, ret: o.id + '_out', id: o.id + '_in' }); b.flat(3); },
  out(b, o) { b.flat(3); const c = b.flat(2); b.pipe(c, 2, { id: o.id + '_out' }); b.flat(3); },
  pipes2(b, o) { b.flat(3); const c = b.flat(2); b.pipe(c, 2, { warp: o.r1, id: 'p1' }); b.flat(1); const d = b.flat(2); b.pipe(d, 3, { warp: o.r2, id: 'p2' }); b.flat(3); b.rfoe(b.x - 5); },
  warp1(b, o) { b.flat(3); const c = b.flat(2); b.pipe(c, o.h || 2, { warp: o.room, id: 'w' + c }); b.flat(3); },
  // الجسر: سيارات على الطريق + شاحنات تعبر الفجوات
  road(b) {
    b.flat(2); const n = b.rr(16, 22), c = b.flat(n); b.arc(c + 1, c + n - 1, 8, 24, null, 7, 52);
    const k = n > 19 ? 2 : 1; for (let i = 0; i < k; i++) b.mover('van', (c + 3 + i * 9) * T, (c + n - 1) * T, 7 * T - 44, 100, 44, 55 + b.ri(30), { hurt: true, col: b.ri(6) });
    b.rfoe(c + 2); b.flat(2);
  },
  gapVan(b) {
    b.flat(2); const n = b.rr(6, 8), c = b.pit(n); b.mover('van', c * T, (c + n) * T, 7 * T, 100, 40, 62 + b.ri(14), { col: b.ri(6) }); b.arc(c, c + n, n, 30, null, 7, 125); b.flat(3);
  },
  cones(b) { b.flat(3); b.hill(1, 1); b.flat(3); b.hill(1, 2); b.flat(3); const c = b.flat(4); b.rfoe(c + 1); b.hill(2, 1); b.flat(3); },
  // جذوع / ألواح متحركة فوق فجوة
  gapMove(b, o = {}) {
    const kind = o.kind || (LV && LV.gapKind) || 'log'; b.flat(2); const n = b.rr(6, 8), c = b.pit(n);
    b.mover(kind, c * T, (c + n) * T, 7 * T, 96, 20, 58 + b.ri(14), {}); if (n >= 7) b.mover(kind, (c + 1) * T, (c + n) * T, 7 * T - 80, 80, 20, 46, {});
    b.arc(c, c + n, n, 36, null, 7, 118); b.flat(3);
  }
};
function mixPlan(b, n, weights, specials) {
  const out = []; let last = '', tot = 0; weights.forEach(w => tot += w[1]); let since = 0;
  for (let i = 0; i < n; i++) {
    if (specials[i]) { out.push(specials[i]); since++; if (since >= 4) { out.push('FLAG'); since = 0; } last = ''; continue; }
    let k, g = 0; do { let r = b.rnd() * tot; k = weights[0][0]; for (const w of weights) { r -= w[1]; if (r <= 0) { k = w[0]; break; } } } while (k === last && ++g < 8);
    out.push(k); last = k; since++; if (since >= 4) { out.push('FLAG'); since = 0; }
  }
  return out;
}

/* ===== الغرف الجانبية ===== */
function roomPens(b, from) {
  const c = b.x; b.arc(c + 1, c + 9, 8, 0, 'red', 7, 50); b.brick(c + 11, 5, 4); b.arc(c + 11, c + 15, 4, 0, 'yellow', 5, 40); b.arc(c + 11, c + 19, 8, 34, 'blue', 7, 60); b.arc(c + 20, c + 28, 8, 0, 'green', 7, 50);
  b.flat(30);
}
const ROOMS = {
  class1: { theme: 'class', seed: 5, hello: 'صفّك! اجمع الأقلام ثم اخرج من الأنبوب (▼) — يطلعك أبعد في الطريق', pens: ['red', 'blue', 'yellow', 'green'], make(b) { b.flat(4); roomPens(b); b.flat(2); const p = b.flat(2); b.pipe(p, 2, { exit: true }); b.flat(4); } },
  base1: { theme: 'basement', seed: 6, hello: 'قبو مهجور! خذ الأقلام والقلم الذهبي ثم اخرج (▼)', pens: ['red', 'blue', 'yellow', 'green'], make(b) { b.flat(4); roomPens(b); b.brick(b.x - 12, 4, 3); b.arc(b.x - 12, b.x - 9, 3, 0, 'gold', 4, 40); b.flat(2); const p = b.flat(2); b.pipe(p, 2, { exit: true }); b.flat(4); } },
  base2: { theme: 'basement', seed: 12, hello: 'قبو قديم تحت الأرض.. اجمع الأقلام واخرج (▼)', pens: ['blue', 'yellow', 'green'], make(b) { b.flat(4); b.arc(b.x + 1, b.x + 7, 8, 0, 'blue', 6, 50); b.stoneB(b.x + 8, 5, 2); b.arc(b.x + 8, b.x + 11, 3, 0, 'yellow', 3, 40); b.flat(14); b.brick(b.x - 8, 4, 4); b.arc(b.x - 8, b.x - 5, 4, 0, 'green', 4, 40); b.flat(10); b.arc(b.x - 7, b.x - 1, 8, 0, 'red', 6, 50); const p = b.flat(2); b.pipe(p, 2, { exit: true }); b.flat(4); } },
  dark1: { theme: 'dark', spot: true, seed: 8, hello: 'ممر مظلم! ما تشوف إلا حولك.. اجمع الأقلام واخرج (▼)', pens: ['blue', 'yellow', 'green'], make(b) { b.flat(4); roomPens(b); b.flat(2); const p = b.flat(2); b.pipe(p, 2, { exit: true }); b.flat(4); } },
  lib1: { theme: 'library', seed: 14, hello: 'مكتبة قديمة سرية! خذ الأقلام واخرج (▼)', pens: ['red', 'blue', 'yellow', 'green'], make(b) { b.flat(4); roomPens(b); b.brick(b.x - 16, 4, 3); b.arc(b.x - 16, b.x - 13, 3, 0, 'yellow', 4, 40); b.flat(2); const p = b.flat(2); b.pipe(p, 2, { exit: true }); b.flat(4); } }
};
for (const [id, key, th] of [['q2', 'r2', 'library'], ['q3', 'r3', 'library'], ['q6', 'r6', 'cave']]) {
  ROOMS[id] = { theme: th, seed: 9, hello: 'غرفة السؤال! أجب صح تأخذ القلم الذهبي', pens: ['red', 'blue', 'yellow', 'green'], make(b) { b.flat(4); b.arc(b.x + 1, b.x + 9, 8, 0, 'red', 7, 50); b.flat(10); const a0 = b.x; b.flat(24); b.question(key, a0, 'room'); b.flat(2); const p = b.flat(2); b.pipe(p, 2, { exit: true }); b.flat(4); } };
}

/* ===== المراحل ===== */
// يضيف علم حفظ كل k قطع
function withFlags(list, k = 4) { const out = []; let n = 0; for (const it of list) { out.push(it); if (++n % k === 0) out.push('FLAG'); } return out; }
const LEVELS = [
  { // ١ المنامة — تعارف: مشي وقفز وحفر صغيرة
    name: 'المنامة', sub: 'المرفأ المالي وبرجا التجارة', theme: 'manama', end: 'tower', seed: 101, pit: null, pens: ['red', 'blue', 'yellow', 'green'],
    tip: 'استعد! اضرب علامة الاستفهام تحت المكعب، وخذ الكتاب ثم الهلال',
    pool: [['darya', 2, 3], ['saaf', 5], ['blob', 2]],
    make(b) {
      b.flat(5); b.flag(2);
      const c = b.flat(14); b.brick(c + 2, 4); b.q(c + 3, 4, 'pen'); b.brick(c + 4, 4); b.q(c + 5, 4, 'book'); b.brick(c + 6, 4); b.arc(c + 1, c + 13, 8, 14, 'red', 7, 52); b.foe('blob', c + 11);
      b.run(mixPlan(b, 16, [['walk', 4], ['pit', 3], ['hill', 2], ['trench', 2], ['plat', 2], ['wall', 2], ['pipes', 1], ['mountain', 1]],
        { 3: ['blocks', { moon: true }], 5: ['warp', { room: 'class1', id: 'A' }], 10: ['secret', { v: 0 }], 8: ['out', { id: 'A' }], 12: ['blocks', { moon: true }] }));
      b.finale('l1');
    }
  },
  { // ٢ قلعة البحرين — اركب فوق وانزل تحت: درج وهضاب وخنادق وأحجار عائمة
    name: 'قلعة البحرين', sub: 'اصعد الأسوار وانزل الخنادق', theme: 'qalat', end: 'fort', seed: 202, pit: null, pens: ['yellow', 'red', 'blue', 'green'],
    tip: 'اصعد الدرج، انزل الخندق، واقفز على الأحجار العائمة. وأم حمار: لا تدُس عليها حين تلمع الهالة!',
    pool: [['darya', 2, 4], ['saaf', 3]],
    make(b) {
      b.flat(5); b.flag(2); b.flat(6); b.arc(b.x - 5, b.x - 1, 5, 14, 'yellow', 7, 52); b.flat(5); b.foe('saaf', b.x - 3);
      b.run(withFlags([
        ['stairs', { h: 1 }], ['blocks', { moon: true }], ['canyon', { h: 1, n: 5 }], ['walk', {}],
        ['ledges', { steps: 2 }], ['walk', { foe: 'himar' }], ['pipes2', { r1: 'base1', r2: 'q2' }], ['stairs', { h: 2, brick: true }],
        ['crusher', {}], ['canyon', { h: 2, n: 6 }], ['blocks', { moon: true }], ['secret', { v: 2 }],
        ['pits', { k: 4 }], ['cones', {}], ['ledges', { steps: 3 }], ['stairs', { h: 3, len: 5 }],
        ['canyon', { h: 2, n: 8 }], ['crusher', { n: 4 }], ['blocks', { moon: true }], ['tiers', { n: 18, up: ['saaf'], lo: ['himar'] }],
        ['stairs', { h: 3, cliff: 4 }], ['ledges', { steps: 4 }], ['mountain', {}], ['walk', {}]
      ]));
      b.finale('l2');
    }
  },
  { // ٣ الرفاع والصخير — صعدات ونزلات كثيرة (ربوات) ثم الحلبة
    name: 'الرفاع والصخير', sub: 'صعدات ونزلات.. ثم حلبة السباق', theme: 'riffa', end: 'stadium', seed: 303, pit: null, pens: ['blue', 'red', 'yellow', 'green'],
    tip: 'الطريق كله صعدات ونزلات! اقفز وانتبه، وبعد برج الساعة تبدأ حلبة الصخير',
    pool: [['darya', 1, 2], ['saaf', 3], ['himar', 2, 5], ['deefan', 3]],
    make(b) {
      b.flat(5); b.flag(2); b.flat(6); b.foe('deefan', b.x - 3); b.flat(4);
      const plan = withFlags([
        ['swell', { hs: [1, 2, 1] }], ['blocks', { moon: true }], ['valley', {}], ['hump', {}],
        ['warp1', { room: 'q3' }], ['rollers', { hs: [1, 2, 1], w: 3 }], ['pit', { n: 2 }], ['arch', { h: 2 }],
        ['secret', { v: 1 }], ['swell', { hs: [-1, 2, -1, 1] }], ['walk', { foe: 'darya' }], ['hump', { foe: 'himar' }],
        ['blocks', { moon: true }], ['valley', { n: 14 }], ['warp1', { room: 'dark1' }], ['arch', { n: 18, h: 2 }],
        ['pit', { n: 3 }], ['swell', { hs: [2, -1, 2, -1, 2] }], ['rollers', { hs: [1, 3, 0, 3, 1] }], ['hump', {}],
        ['blocks', { moon: true }], ['valley', {}], ['arch', { h: 1 }], ['swell', { hs: [1, 2, -1, 2, 1], ws: [9, 12, 10] }], ['walk', {}]
      ]);
      const mid = Math.floor(plan.length * .5); b.run(plan.slice(0, mid)); b.altFrom = b.x; b.run(plan.slice(mid));
      b.finale('l3');
    }
  },
  { // ٤ جسر الملك فهد — توقيت: سيارات ومصاعد وانتظار
    name: 'جسر الملك فهد', sub: 'انتظر.. ثم اقفز في الوقت المناسب', theme: 'causeway', end: 'border', seed: 404, pit: 'water', pens: ['red', 'yellow', 'blue', 'green'],
    tip: 'اقفز فوق السيارات ولا تلمس جانبها، وانتظر المصعد حتى ينزل لك!',
    pool: [['darya', 1, 2], ['saaf', 2], ['himar', 2, 4], ['deefan', 3]],
    make(b) {
      b.flat(5); b.flag(2); b.flat(7); b.foe('deefan', b.x - 3); b.flat(1);
      b.run(withFlags([
        ['road', {}], ['hump', {}], ['gapVan', {}], ['blocks', { moon: true }], ['swell', { hs: [1, 2, 1] }], ['lifts', { n: 9 }],
        ['secret', { v: 1 }], ['cones', {}], ['hump', { n: 28 }], ['gapVan', {}], ['road', {}], ['valley', {}],
        ['lifts', { n: 10, amp: 100, foe: 'saaf' }], ['arch', { h: 2, n: 18 }], ['gapVan', {}], ['blocks', { moon: true }], ['hump', {}],
        ['road', {}], ['lifts', { n: 9, amp: 120, sp: 65 }], ['swell', { hs: [2, -1, 2] }], ['gapVan', {}], ['hump', { n: 28 }],
        ['lifts', { n: 11, amp: 120, sp: 70 }], ['road', {}]
      ]));
      b.finale('l4');
    }
  },
  { // ٥ قاع الخليج — سباحة: الهامور (يسبح من اليمين لليسار ويندفع) والدانة (ليزر عمودي)
    name: 'أعماق الخليج', sub: 'اسبح! اضغط (قفز) مراراً للصعود', theme: 'sea', end: 'lift', seed: 515, pit: null, water: true, pens: ['blue', 'yellow', 'green', 'red'],
    tip: 'تحت الماء! اضغط (قفز) لتسبح لأعلى، و↓ للغوص. احذر الهامور والدانة',
    pool: [],
    make(b) {
      b.flat(8); b.flag(2); b.flat(4);
      b.run(withFlags([
        ['reef', { v: 0 }], ['walk', {}], ['reef', { v: 4, n: 24 }], ['secret', { v: 1 }], ['hill', {}], ['reef', { v: 5, n: 20 }],
        ['reef', { v: 1 }], ['reef', { v: 4, n: 26, two: true }], ['walk', {}], ['reef', { v: 6, n: 20 }], ['blocks', { moon: true }],
        ['reef', { v: 2, n: 20 }], ['reef', { v: 7, n: 26 }], ['hill', {}], ['reef', { v: 5, n: 22 }], ['reef', { v: 4, n: 26, two: true }], ['reef', { v: 3, n: 22 }], ['reef', { v: 7, n: 28 }]
      ]));
      b.finale('sea');
    }
  },
  { // ٦ الغابة — سرعة: أبو بشير يلاحقك، اركض
    name: 'الغابة الغامضة', sub: 'اركض! أبو بشير يلاحقك', theme: 'forest', end: 'hut', progress: true, seed: 606, pit: 'water', pens: ['green', 'yellow', 'red', 'blue'],
    tip: 'بو بشير يلاحقك طول الطريق! اركض (Shift) واقفز الفجوات الواسعة ولا تتوقف',
    pool: [['himar', 2, 4], ['saaf', 3], ['bashir', 3]], chase: { type: 'bashir', every: 4, max: 2, from: 12 },
    make(b) {
      b.flat(7); b.flag(2); b.flat(8); b.foe('bashir', b.x - 3);
      b.run(withFlags([
        ['dash', { gaps: [4] }], ['blocks', { moon: true }], ['gapMove', {}], ['dash', { gaps: [4, 5] }], ['warp1', { room: 'dark1' }], ['stairs', { h: 1, len: 4, foe: 'himar' }],
        ['pits', { k: 3 }], ['secret', { v: 3 }], ['dash', { gaps: [5, 4, 5] }], ['canyon', { h: 1, n: 5 }], ['gapMove', {}], ['dash', { gaps: [5, 5] }],
        ['warp1', { room: 'base2' }], ['blocks', { moon: true }], ['pits', { k: 4, wide: true }], ['dash', { gaps: [5, 5, 5], run: 4 }], ['walk', { foe: 'himar' }],
        ['gapMove', {}], ['dash', { gaps: [5, 4], run: 4 }], ['pits', { k: 3, wide: true }], ['dash', { gaps: [5, 5], run: 4 }]
      ]));
      b.finale('l5');
    }
  },
  { // ٧ قلعة الثلج — طابقان: ممر علوي وسفلي ووحوش في الاثنين
    name: 'قلعة الثلج', sub: 'طابقان.. ووحوش في الاثنين', theme: 'snow', end: 'ice', seed: 707, pit: null, pens: ['blue', 'yellow', 'red', 'green'],
    tip: 'اركب المصعد للطابق العلوي أو امشِ في الأسفل.. والحوحو لا يموت، تخطّاه بسرعة!',
    pool: [['sinnor', 2], ['darya', 2, 3], ['himar', 2, 4], ['saaf', 2]],
    make(b) {
      b.flat(5); b.flag(2); b.flat(8); b.foe('sinnor', b.x - 3);
      const plan = withFlags([
        ['tiers', { n: 16, up: ['saaf'], lo: ['darya'] }], ['walk', { foe: 'howhow' }], ['blocks', { moon: true }], ['ledges', { steps: 3 }],
        ['crusher', {}], ['tiers3', { n: 22, top: 'blob', mid: 'deefan', lo: 'darya', lo2: 'himar' }], ['warp1', { room: 'q6' }], ['pits', { k: 3 }],
        ['tiers', { n: 20, gaps: [8], up: ['saaf', 'sinnor'], lo: ['himar'] }], ['walk', { foe: 'howhow' }], ['secret', { v: 0 }], ['warp1', { room: 'lib1' }],
        ['gapMove', {}], ['tiers3', { n: 26, g4: [3], g1: [5], top: 'blob', mid: 'himar', lo: 'saaf', lo2: 'darya' }], ['blocks', { moon: true }], ['lifts', { n: 10, amp: 110 }],
        ['pits', { k: 4, wide: true }], ['tiers', { n: 24, gaps: [5, 11, 17], up: ['sinnor', 'darya', 'sinnor'], lo: ['himar', 'saaf'] }], ['crusher', { n: 4 }],
        ['tiers3', { n: 28, g4: [2, 9], g1: [4], top: 'blob', mid: 'saaf', lo: 'himar', lo2: 'darya' }]
      ]);
      const mid = Math.floor(plan.length * .55); b.run(plan.slice(0, mid)); b.altFrom = b.x; b.run(plan.slice(mid));
      b.finale('l6');
    }
  },
  { // ٨ عرين جهلان — كل شيء معاً ثم المعركة الأخيرة
    name: 'عرين جهلان', sub: 'المعركة الأخيرة', theme: 'volcano', end: 'lair', seed: 808, pit: 'lava', pens: ['yellow', 'red', 'blue', 'green'], boss: true,
    tip: 'الوحوش هنا تحوّلت إلى النسخة المظلمة.. كل ما تعلمته تحتاجه الآن!',
    pool: [['xdarya', 2, 5], ['xsaaf', 3], ['xhimar', 2, 6], ['xdeefan', 3], ['xsinnor', 3]],
    make(b) {
      b.flat(5); b.flag(2); b.flat(8); b.foe('xdeefan', b.x - 3);
      b.run(withFlags([
        ['stairs', { h: 2, brick: true }], ['blocks', { moon: true }], ['crusher', {}], ['lavaHop', {}], ['walk', { foe: 'xhowhow' }], ['firebars', {}], ['lifts', { n: 9 }],
        ['tiers3', { n: 22, top: 'blob', mid: 'xdeefan', lo: 'xdarya', lo2: 'xhimar' }], ['blocks', { moon: true }], ['gapMove', {}], ['pits', { k: 4 }]
      ]));
      b.bossYard();
      b.run(withFlags([
        ['secret', { v: 1 }], ['firebars', { n: 3 }], ['lavaHop', { n: 13 }], ['crusher', { n: 4 }], ['tiers', { n: 22, gaps: [8], up: ['xsinnor', 'xsaaf'], lo: ['xhimar'] }],
        ['blocks', { moon: true }], ['lifts', { n: 11, amp: 120, sp: 70 }], ['firebars', { n: 2 }], ['pits', { k: 5, wide: true }], ['tiers3', { n: 26, g4: [3], g1: [5], top: 'blob', mid: 'xsaaf', lo: 'xdarya', lo2: 'xhimar' }]
      ]));
      b.run(['FLAG', ['blocks', { moon: true }]]);
      b.bossBox();
      b.run(withFlags([['blocks', { moon: true }], 
        ['lavaHop', { n: 11 }], ['walk', {}], ['bridge', {}]
      ]));
      b.bossArena();
    }
  }
];
for (const l of LEVELS) if (l.theme === 'volcano') l.gapKind = 'rock'; else if (l.theme === 'snow') l.gapKind = 'ice'; else l.gapKind = 'log';
