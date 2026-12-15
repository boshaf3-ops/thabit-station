'use strict';
/* بطاقة تعريف الوحش: أول مرة يظهر وحش للاعب تقف اللعبة وتطلع بطاقة بملء الشاشة (اسمه وقوته وطريقة القضاء عليه).
   كل وحش مرة وحدة بس (محفوظ على الجهاز). ?mon=1 يعرض كل البطاقات كل مرة (للتجربة). لا يتصفّر أبداً حتى مع «لعبة جديدة». */
const MON_KEY = 'super-thabit-mon-v2';
const MON = {
  darya: { name: 'بو درياء', tag: 'صاحب الليزر اللؤلؤي', col: '#35c8ff', spr: 'bd_idle',
    power: ['يطلق شعاع ليزر طويل', 'بمستوى رأسك'], warn: ['لما يقف ويشحن ويلمع..', 'فسيطلق الليزر بعد لحظة!'], kill: ['انحنِ ليمرّ الليزر فوقك', 'ثم اقفز على رأسه مرتين'] },
  saaf: { name: 'أم السعف والليف', tag: 'السيدة صاحبة السوط', col: '#5fd36b', spr: 'us_idle',
    power: ['ضخمة وقوية', 'تضرب بسوطها الطويل'], warn: ['ترفع السوط قبل الضربة..', 'ابتعد قبل أن تنزله!'], kill: ['اقفز على رأسها لتدوخ', 'ثم اقفز مرة ثانية'] },
  himar: { name: 'أم حمار', tag: 'حاملة الفانوس', col: '#ffc83d', spr: 'uh_idle',
    power: ['تضرب بفانوسها المضيء'], warn: ['إذا لمع الفانوس بهالة ذهبية', 'لا تقفز عليها! تخسر محاولة'], kill: ['اقفز عليها وهالتها مطفأة', 'أو اضربها بالنور بعد الكتاب'] },
  deefan: { name: 'أم الديفان', tag: 'التي تمشي تائهة', col: '#b27bff', spr: 'ud_idle',
    power: ['تمشي تائهة يمين ويسار', 'وتؤذيك إذا لمستها'], warn: ['حركتها غير منتظمة..', 'لا تقترب منها من الجنب'], kill: ['اقفز على رأسها لتدوخ', 'ثم مرة ثانية للقضاء عليها'] },
  bashir: { name: 'بو بشير', tag: 'الطائر الغطّاس', col: '#ff6a5a', spr: 'bb_idle',
    power: ['يطير فوقك ثم ينقضّ', 'فجأة عليك'], warn: ['راقب مكانه في السماء..', 'وابتعد قبل أن يغطس'], kill: ['اقفز عليه فيسقط', 'ويتحطم على الأرض'] },
  sinnor: { name: 'سنّور', tag: 'القط القفّاز', col: '#ff9a3d', spr: 'sn_walk1',
    power: ['يمشي خطوتين سريعتين', 'ثم يقفز عليك'], warn: ['إذا توقف لحظة..', 'فهو يجهّز للقفزة'], kill: ['اقفز على رأسه لتدوّخه', 'ثم مرة ثانية'] },
  howhow: { name: 'الحوحو', tag: 'الذي لا يموت', col: '#8a6cff', spr: 'hw_idle',
    power: ['ضخم ولا يموت أبداً!', 'يذوب ثم يرجع من جديد'], warn: ['لا تضيّع وقتك معه..', 'سيعود بعد قليل'], kill: ['اقفز عليه ليذوب', 'وأكمل طريقك بسرعة'] },
  blob: { name: 'الدائري الصغير', tag: 'الصغير الدايخ', col: '#c46bff', spr: 'm_walk0',
    power: ['صغير يمشي ذهاباً وإياباً', 'ويصدمك إذا لمسته'], warn: ['لا تلمسه من الجنب..', 'قفزتك أسرع منه'], kill: ['اقفز على رأسه لتدوّخه', 'ثم مرة ثانية'] },
  hamoor: { name: 'الهامور', tag: 'سمكة الأعماق', col: '#2fe0c8', spr: 'hm_idle',
    power: ['يسبح ببطء ثم يندفع', 'بسرعة نحوك'], warn: ['إذا تجمّد لحظة..', 'فسيندفع عليك!'], kill: ['اقفز عليه ليدوخ', 'ثم مرة ثانية'] },
  danah: { name: 'الدانة', tag: 'الصدفة الحارسة', col: '#ff7ac8', spr: 'dn_idle',
    power: ['صدفة ثابتة في القاع', 'تطلق ليزراً إلى الأعلى'], warn: ['عيناها تتبعانك..', 'إذا فتحت فابتعد عن فوقها'], kill: ['اقفز عليها', 'فتختفي فوراً'] }
};
let monSeen = new Set(), MI = null, monTap = false;
const MON_ALWAYS = /[?&]mon=1/.test(location.search);
try { if (!MON_ALWAYS) for (const k of JSON.parse(localStorage.getItem(MON_KEY) || '[]')) monSeen.add(k); } catch (e) { }
function monSave() { if (MON_ALWAYS) return; try { localStorage.setItem(MON_KEY, JSON.stringify([...monSeen])); } catch (e) { } }
function monReset() { monSeen.clear(); monSave(); }
const MON_T = { land: .2, name: .62, p1: 1.1, p2: 1.5, p3: 1.9, ready: 2.7 };

function checkMonIntro() {
  if (state !== 'play' || trans || typeof A === 'undefined' || !A) return;
  for (const e of enemies) {
    const k = ET[e.type]; if (!k) continue; const id = k.ai || e.type;
    if (monSeen.has(id) || !MON[id] || e.st === 'poof' || e.dead) continue;
    if (e.x + e.w < camX + 6 || e.x > camX + W - 6 || e.y + e.h < 0 || e.y > H) continue;
    monSeen.add(id); monSave(); monShow(id); return;
  }
}
function monShow(id) {
  MI = { id, t: 0, parts: [], rings: [], bangs: [], fired: {}, flash: 0, shake: 0, skip: false };
  state = 'monIntro'; jumpPressed = atkPressed = false; monTap = false;
}
function monBang(x, y, rot, txt, col) { MI.bangs.push({ x, y, rot, txt, col, t: 0 }); }
function monBurst(x, y, n, col, sp) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = 60 + Math.random() * sp; MI.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: .5 + Math.random() * .6, max: 1.1, s: 2 + Math.random() * 4, col: i % 3 ? col : '#fff' }); }
}
function monLayout() {
  const m = MON[MI.id], a = A[m.spr], sc = Math.min(4.4, 178 / a[3], W * .4 / a[2]);
  return { m, a, sc, sx: W * .26, sb: H - 74 };
}
function monSnd(f, d, ty, v, sl) { if (typeof beep === 'function') beep(f, d, ty, v, sl); }
function monImpact(x, y, big) {
  const { m } = monLayout(); MI.flash = big ? .55 : .35; MI.shake = big ? .5 : .32;
  MI.rings.push({ x, y, r: 10, v: 520, life: .55, max: .55, col: m.col }, { x, y, r: 6, v: 300, life: .6, max: .6, col: '#fff' });
  monBurst(x, y, big ? 46 : 28, m.col, 360); monSnd(big ? 62 : 90, .32, 'square', .13, -40); monSnd(150, .2, 'sawtooth', .07, -80);
}
function stepMonIntro(dt) {
  const I = MI; if (!I) { state = 'play'; return; }
  I.t += dt; const t = I.t, L = monLayout();
  if (!I.fired.land && t >= MON_T.land) { I.fired.land = 1; monImpact(L.sx, L.sb - L.a[3] * L.sc * .5, true); monBang(L.sx - 78, L.sb - L.a[3] * L.sc - 18, -.28, 'طاخ!', '#ffd24a'); }
  if (!I.fired.name && t >= MON_T.name) { I.fired.name = 1; monImpact(W * .5, 58, false); monBang(W * .5 + 150, 96, .22, 'طاخ!', '#ff7a5a'); }
  if (!I.fired.p1 && t >= MON_T.p1) { I.fired.p1 = 1; MI.shake = .25; monSnd(220, .1, 'square', .07, 120); monBang(W - 56, 150, .3, 'طاخ!', '#7ad4ff'); monBurst(W * .74, 130, 14, '#fff', 200); }
  if (!I.fired.p2 && t >= MON_T.p2) { I.fired.p2 = 1; MI.shake = .18; monSnd(260, .1, 'square', .07, 120); monBurst(W * .74, 215, 12, '#fff', 200); }
  if (!I.fired.p3 && t >= MON_T.p3) { I.fired.p3 = 1; MI.shake = .18; monSnd(330, .1, 'square', .07, 160); monBurst(W * .74, 290, 12, '#fff', 200); }
  I.flash = Math.max(0, I.flash - dt * 2.2); I.shake = Math.max(0, I.shake - dt);
  for (const p of I.parts) { p.life -= dt; p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } I.parts = I.parts.filter(p => p.life > 0);
  for (const r of I.rings) { r.life -= dt; r.r += r.v * dt; r.v *= Math.pow(.03, dt); } I.rings = I.rings.filter(r => r.life > 0);
  for (const b of I.bangs) b.t += dt; I.bangs = I.bangs.filter(b => b.t < 1);
  const press = monTap || jumpPressed || atkPressed; monTap = false; jumpPressed = atkPressed = false;
  if (press && t > .25) {
    if (t < MON_T.ready) { for (const k of ['land', 'name', 'p1', 'p2', 'p3']) I.fired[k] = 1; I.t = MON_T.ready; I.parts = []; }
    else { MI = null; state = 'play'; jumpPressed = atkPressed = false; }
  }
}
function monRR(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
const monEo = p => 1 - Math.pow(1 - Math.max(0, Math.min(1, p)), 3), monEi = p => Math.pow(Math.max(0, Math.min(1, p)), 3);
function monBack(p) { p = Math.max(0, Math.min(1, p)); const c1 = 2.0; return 1 + (c1 + 1) * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); }
function drawMonIntro() {
  const I = MI; if (!I) return; const t = I.t, { m, a, sc, sx, sb } = monLayout();
  ctx.save();
  // ظلمة + أشعة
  const fade = Math.min(1, t / .18); ctx.fillStyle = 'rgba(5,8,24,' + (.9 * fade) + ')'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(sx, sb - a[3] * sc * .5); ctx.rotate(t * .25); ctx.globalAlpha = .17 * fade; ctx.fillStyle = m.col;
  for (let i = 0; i < 14; i++) { ctx.rotate(Math.PI * 2 / 14); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-26, -460); ctx.lineTo(26, -460); ctx.closePath(); ctx.fill(); } ctx.restore();
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, W * .7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (I.shake > 0) { const s = 12 * Math.pow(I.shake / .5, 1.2); ctx.translate((Math.random() - .5) * s, (Math.random() - .5) * s); }
  // وهج خلف الوحش
  const gl = ctx.createRadialGradient(sx, sb - a[3] * sc * .5, 10, sx, sb - a[3] * sc * .5, a[3] * sc * .9); gl.addColorStop(0, m.col + '55'); gl.addColorStop(1, m.col + '00'); ctx.fillStyle = gl; ctx.fillRect(0, 0, W * .6, H);
  // الوحش: يهوي كبيراً ثم يضرب
  const pl = t / MON_T.land; let s = sc, al = 1, bob = 0, sq = 1;
  if (pl < 1) { s = sc * (1 + 2.6 * (1 - monEi(pl))); al = Math.min(1, pl * 5); } else { const q = t - MON_T.land; sq = 1 - .16 * Math.exp(-q * 9) * Math.cos(q * 20); bob = Math.sin(t * 2.2) * 2.5; }
  const dw = a[2] * s, dh = a[3] * s * sq; ctx.globalAlpha = al; ctx.imageSmoothingEnabled = false;
  const cy = sb - a[3] * sc * .5 + (pl < 1 ? -(1 - monEi(pl)) * 60 : 0);
  ctx.drawImage(atlas, a[0], a[1], a[2], a[3], Math.round(sx - dw / 2), Math.round(cy + a[3] * sc * .5 - dh + bob), Math.round(dw), Math.round(dh)); ctx.globalAlpha = 1;
  // ظل تحت الوحش
  if (pl >= 1) { ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(sx, sb + 4, a[2] * sc * .42, 7, 0, 0, 7); ctx.fill(); }
  // لافتة الاسم
  const pn = (t - MON_T.name + .18) / .18; if (pn > 0) {
    const y = -90 + 90 * monEo(pn), bw = Math.min(W - 40, 420), bx = W / 2 - bw / 2;
    ctx.fillStyle = 'rgba(8,16,44,.94)'; monRR(bx, 10 + y, bw, 64, 14); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = m.col; ctx.stroke();
    ctx.fillStyle = m.col; monRR(bx + bw - 128, 2 + y, 120, 20, 8); ctx.fill(); text('وحش جديد!', bx + bw - 68, 12 + y, 13, '#10213a', 'center', null);
    text(m.name, W / 2, 36 + y, fitSize(m.name, 34, bw - 40), '#fff', 'center', '#10213a');
    text(m.tag, W / 2, 62 + y, 13, '#ffe27a', 'center', null);
  }
  // لوحة المعلومات
  const px = W * .5 + 4, pw = W - px - 16, rows = [['قوّته', '#ff6a6a', m.power, MON_T.p1], ['احذر', '#ffb13d', m.warn, MON_T.p2], ['القضاء عليه', '#5fd36b', m.kill, MON_T.p3]];
  rows.forEach(([lab, col, lines, t0], i) => {
    const pp = (t - t0) / .28; if (pp <= 0) return; const slide = (1 - monBack(pp)) * 140, y0 = 92 + i * 76;
    ctx.globalAlpha = Math.min(1, pp * 3); ctx.save(); ctx.translate(slide, 0);
    ctx.fillStyle = 'rgba(8,16,44,.9)'; monRR(px, y0, pw, 68, 12); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = col; ctx.stroke();
    ctx.fillStyle = col; monRR(px + pw - 104, y0 - 9, 96, 20, 8); ctx.fill(); text(lab, px + pw - 56, y0 + 1, 13, '#10213a', 'center', null);
    lines.forEach((ln, j) => text(ln, px + pw - 10, y0 + 28 + j * 20, fitSize(ln, 15, pw - 22), '#fff', 'right', '#10213a'));
    ctx.restore(); ctx.globalAlpha = 1;
  });
  // «طاخ!»
  for (const b of I.bangs) {
    const k = b.t / .9, pop = k < .2 ? monBack(k / .2) : 1, al = k > .7 ? 1 - (k - .7) / .3 : 1; ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot); ctx.scale(pop * 1.2, pop * 1.2); ctx.globalAlpha = al;
    ctx.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 24 : 44, an = i / 16 * 6.283; ctx.lineTo(Math.cos(an) * r * 1.3, Math.sin(an) * r); } ctx.closePath(); ctx.fillStyle = b.col; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#10213a'; ctx.stroke();
    text(b.txt, 0, 2, 26, '#fff', 'center', '#10213a'); ctx.restore();
  }
  // حلقات وجسيمات
  ctx.globalCompositeOperation = 'lighter';
  for (const r of I.rings) { const k = Math.max(0, r.life / r.max); ctx.strokeStyle = r.col; ctx.globalAlpha = k * .9; ctx.lineWidth = 2 + 10 * k; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * 1.25, r.r * .8, 0, 0, 7); ctx.stroke(); }
  for (const p of I.parts) { ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max * 1.6)); ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x - p.s / 2), Math.round(p.y - p.s / 2), p.s, p.s); }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  if (I.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + I.flash + ')'; ctx.fillRect(-20, -20, W + 40, H + 40); }
  ctx.restore();
  if (t >= MON_T.ready - .2) { const bl = .5 + .5 * Math.sin(t * 5); ctx.globalAlpha = .55 + .45 * bl; text(typeof isTouch !== 'undefined' && isTouch ? 'المس الشاشة للمتابعة' : 'اضغط للمتابعة', W / 2, H - 14, 16, '#fff', 'center', '#10213a'); ctx.globalAlpha = 1; }
}
