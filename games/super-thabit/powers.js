'use strict';
/* القوى الجديدة (قرار المستخدم) — يعطيها الهدهد فهيم في نهاية المرحلة:
   - ٣: الهلال المشحون (مع الكتاب): اضغط ضربة النور ٢ث واتركها = هلال كبير يقضي على كل وحش أمامه (الحوحو يذوب). الضغطة العادية تقضي على وحش واحد.
   - ٥: القفز المزدوج (يعمل من المرحلة ٦).
   - ٧: صدمة النيزك (تعمل في المرحلة ٨). قفزة ثم ▼ في الهواء = هبوط قوي يقتل من تحته.
     بعد قفزتين (مرة كل ٣ دقائق): صاعقة تنفجر وتقتل ما حولها، ومع الثوب (الكتاب) تنطلق ضربة الهلال الكبيرة (٣ يميناً، ٣ يساراً، ٣ للأعلى). ?cd=5 يقصّر الانتظار للتجربة. */
const CD_Q = /[?&]cd=(\d+)/.exec(location.search), SLAM_CD_S = +(CD_Q ? CD_Q[1] : 180), SLAM_CD_BIG = +(CD_Q ? CD_Q[1] : 240);
let slamMax = SLAM_CD_S, slamCD = 0, giftS = null, giftTap = false, giftFlash = 0;
const powFx = { rings: [], bolts: [], smoke: [] };
const CHARGE_S = 2, hasCharge = () => curLv >= 3, hasDJ = () => curLv >= 5, hasSlam = () => curLv >= 7;
const GIFTS = { // مشاهد الهدهد في نهاية المراحل: كل مرحلتين مشهد حواري، وفي ٣ و٥ و٧ يعطيه قوة
  1: { col: '#ffd24a', pre: [['فهيم', 'يا ثابت! كنت أبحث عن الآثار في هذه القلعة القديمة..'], ['فهيم', 'وجدتُ بعضها، ونحن في الطريق الصحيح إلى عرين جهلان!'], ['ثابت', 'رائع يا فهيم! هيا نكمل الطريق.']] },
  2: { col: '#ffd24a', pre: [['ثابت', 'فهيم! أين كنت؟ كنت أبحث عنك!'], ['فهيم', 'كنت أبحث عن الآثار يا ثابت.. وحصلتُ على بعضها، وطريقنا صحيح!'], ['فهيم', 'لكنني وجدتُ لك شيئاً ينفعك: قوة الهلال المشحون!']],
    power: { title: 'قوة جديدة: الهلال المشحون!', desc: ['أمسك زر الضربة نحو ثانيتين ثم اتركه', 'فتنطلق ضربة هلال كبيرة تقضي على كل ما أمامك'] },
    post: [['فهيم', 'تعمل حين يكون معك الكتاب.. والآن توجّه إلى جسر الملك فهد، سنجدهم هناك!']] },
  3: { col: '#7ad4ff', pre: [['فهيم', 'وصلنا آخر الجسر يا ثابت! أمامنا بحر عميق..'], ['ثابت', 'لا يخيفني الماء يا فهيم!'], ['فهيم', 'عظيم! اغطس إلى أعماق الخليج، الآثار هناك.']] },
  4: { col: '#7ad4ff', pre: [['فهيم', 'يا ثابت! وأنا أطير فوق الماء رأيتُ شيئاً عجيباً..'], ['فهيم', 'إنه مصدر طاقة.. وأنت تحتاجه، أمسكه بسرعة!']],
    power: { title: 'قوة جديدة: القفز المزدوج!', desc: ['اضغط «قفز» مرة ثانية وأنت في الهواء', 'فتقفز قفزتين متتاليتين'] },
    post: [['فهيم', 'والآن اركب المصعد، سنصعد إلى عالم جديد!']] },
  5: { col: '#8fe39a', pre: [['فهيم', 'عبرنا الغابة يا ثابت! وجدتُ هنا آثاراً جديدة..'], ['فهيم', 'قلعة الثلج أمامنا، وجهلان ليس بعيداً.'], ['ثابت', 'لن نتوقف الآن!']] },
  6: { col: '#ff9a3d', pre: [['فهيم', 'الآن وصلتَ إلى المرحلة الأخيرة.. أرض جهلان!'], ['فهيم', 'سأعطيك السلاح الأخير: صدمة النيزك!'], ['فهيم', 'اقفز ثم اضغط ▼ في الهواء، وانزل على الأعداء بقوة!'], ['فهيم', 'وإذا قفزتَ مرتين ثم نزلتَ.. ينفجر المكان حولك!']],
    power: { title: 'السلاح الأخير: صدمة النيزك!', desc: ['اقفز ثم اضغط ▼ في الهواء لتهبط بقوة', 'بعد قفزتين: انفجار يقضي على من حولك (كل ٣ دقائق)', 'وبالغترة والعقال: انفجار + ٩ أهلّة (كل ٤ دقائق)'] },
    post: [['ثابت', 'شكراً يا فهيم.. سأحرّرهم بإذن الله!'], ['فهيم', 'العلم يهزم الجهل.. هيا يا بطل!']] }
};
const ARRIVE = { // بعد ركوب المصعد من قاع البحر: وصول إلى العالم المخفي (بداية المرحلة ٦)
  5: { col: '#8fe39a', lift: true, arrive: true, pre: [['فهيم', 'وصلنا الآن إلى العالم المخفي يا ثابت!'], ['فهيم', 'هنا أراضٍ سرّية لا يعرفها أحد.. وأنت عبرتَها بشجاعة!'], ['فهيم', 'هذا العالم سيوصلنا إلى أصدقائنا الذين سحبهم جهلان.'], ['ثابت', 'إذاً لنجدهم بسرعة!']] }
};


/* ---------- القفز المزدوج وصدمة النيزك ---------- */
function airJump() {
  P.vy = -640; P.djUsed = true; P.buf = 0; P.jumpHeld = true; P.jt = 0; sfx.jump(); fx.airJump();
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; particles.push({ x: P.x + P.w / 2, y: P.y + P.h, vx: Math.cos(a) * 100, vy: Math.sin(a) * 28, life: .4, max: .4, s: 4, col: i % 2 ? '#bfe9ff' : '#fff', g: 0 }); }
}
function slamStart() {
  const power = P.djUsed && slamCD <= 0; P.slam = { power, t: 0, big: !!P.big }; P.vx = 0; P.vy = power ? 1500 : 1000; P.dnReady = false;
  fx.slamFall(); if (power) say(P.big ? 'انفجار الهلال!' : 'ضربة النيزك!', 1.2);
}
function slamTick(dt) {
  const s = P.slam; if (!s) return;
  if (P.on && state === 'play') { slamLand(); return; }
  if (state !== 'play' || P.vy < 0) { P.slam = null; return; }
  s.t += dt; P.inv = Math.max(P.inv, .12);
  particles.push({ x: P.x + Math.random() * P.w, y: P.y + P.h * Math.random(), vx: 0, vy: -50, life: .35, max: .35, s: 5, col: s.big ? (s.power ? '#ffd24a' : '#bfe9ff') : (s.power ? '#c9c2b4' : '#fff'), g: 0 });
  if (s.power && Math.random() < .6) particles.push({ x: P.x + P.w / 2, y: P.y - 6, vx: (Math.random() - .5) * 60, vy: -90, life: .4, max: .4, s: 4, col: s.big ? '#ff7a3d' : '#9a948a', g: 0 });
  const box = { x: P.x - 6, y: P.y, w: P.w + 12, h: P.h + 14 };
  for (const e of enemies) if (!['dead', 'crash', 'fall', 'melt', 'poof'].includes(e.st) && rectHit(box, e)) { slamKill(e); }
}
function slamKill(e) { if (ET[e.type].immortal) meltIt(e); else killEnemy(e); sparkle(e.x + e.w / 2, e.y + e.h / 2, 6); }
function slamLand() {
  const s = P.slam; P.slam = null; const cx = P.x + P.w / 2, cy = P.y + P.h;
  shakeT = s.power ? .8 : .25; if (!s.power) sfx.stomp();
  if (!s.power) { // صدمة عادية: بلا الغترة غبار خفيف، ومع الغترة برق فوق مكان النزول
    if (!s.big) { puff(cx, cy - 2, 6, '#e8e0cf'); fx.slamLight(); return; }
    puff(cx, cy - 2, 4, '#fff6c8'); lightning(cx, cy, 1); fx.slamLight(); fx.zap(); powFx.rings.push({ x: cx, y: cy - 4, r: 8, v: 260, life: .35, max: .35, col: '#bfe9ff' }); return;
  }
  slamCD = slamMax = s.big ? SLAM_CD_BIG : SLAM_CD_S; giftFlash = s.big ? .5 : .15; if (s.big) { fx.boom(); fx.zap(); } else fx.smoke();
  if (!s.big) { // ضربة دخانية (قميص وبنطلون): سحابة دخان تقتل من حولك
    powFx.rings.push({ x: cx, y: cy - 6, r: 12, v: 420, life: .6, max: .6, col: '#d8d2c6' }, { x: cx, y: cy - 6, r: 6, v: 260, life: .7, max: .7, col: '#8d877d' });
    for (let i = 0; i < 22; i++) { const a = Math.PI + Math.random() * Math.PI, v = 40 + Math.random() * 230; powFx.smoke.push({ x: cx + (Math.random() - .5) * 24, y: cy - 8 - Math.random() * 10, vx: Math.cos(a) * v * 1.5, vy: Math.sin(a) * v * .5 - Math.random() * 40, r: 14 + Math.random() * 16, gr: 22 + Math.random() * 20, life: .9 + Math.random() * .5, max: 1.4, sh: 195 + Math.floor(Math.random() * 40) }); }
    for (let i = 0; i < 28; i++) { const a = Math.PI + Math.random() * Math.PI, v = 60 + Math.random() * 190; particles.push({ x: cx + (Math.random() - .5) * 30, y: cy - 6, vx: Math.cos(a) * v * 1.6, vy: Math.sin(a) * v * .55, life: .9, max: .9, s: 8 + Math.random() * 8, col: ['#d8d2c6', '#b8b2a6', '#e8e4da'][i % 3], g: -20 }); }
    for (const e of enemies) if (!['dead', 'crash', 'fall', 'melt', 'poof'].includes(e.st) && Math.abs(e.x + e.w / 2 - cx) < 150 && Math.abs(e.y + e.h / 2 - cy) < 110) slamKill(e);
    say('ضربة دخانية!', 1.2); return;
  }
  // بالغترة والعقال: انفجار أرضي + برق + ٩ أهلّة من كل الزوايا
  puff(cx, cy - 2, 14, '#e8e0cf'); lightning(cx, cy, 3);
  powFx.rings.push({ x: cx, y: cy - 6, r: 12, v: 560, life: .65, max: .65, col: '#ffd24a' }, { x: cx, y: cy - 6, r: 6, v: 320, life: .75, max: .75, col: '#fff' }, { x: cx, y: cy - 6, r: 4, v: 180, life: .8, max: .8, col: '#ff9a3d' });
  for (let i = 0; i < 46; i++) { const a = Math.random() * 6.283, v = 120 + Math.random() * 320; particles.push({ x: cx, y: cy - 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6 - 90, life: .75, max: .75, s: 5, col: ['#ffd24a', '#ff9a3d', '#fff'][i % 3], g: 300 }); }
  for (const e of enemies) if (!['dead', 'crash', 'fall', 'melt', 'poof'].includes(e.st) && Math.abs(e.x + e.w / 2 - cx) < 200 && Math.abs(e.y + e.h / 2 - cy) < 150) slamKill(e);
  crescentBurst(cx, cy - 20); fx.crescentBurst(); say('انفجار الهلال!', 1.6);
}
function lightning(x, y, n) { // أعمدة برق تنزل من فوق إلى مكان النزول
  for (let i = 0; i < n; i++) { const bx = x + (i - (n - 1) / 2) * 46 + (Math.random() - .5) * 10, pts = []; let px = bx + (Math.random() - .5) * 20; for (let yy = y - 230; yy < y; yy += 26) { pts.push([px, yy]); px += (Math.random() - .5) * 26; } pts.push([bx, y]); powFx.bolts.push({ pts, life: .35 + i * .05, max: .4 }); }
}
function crescentBurst(x, y) { // ٣ يميناً + ٣ يساراً + ٣ للأعلى
  for (const deg of [0, 14, 28, 180, 166, 152, 62, 90, 118]) { const a = deg * Math.PI / 180; waves.push({ x, y, vx: Math.cos(a) * 560, vy: -Math.sin(a) * 560, life: 1, maxLife: 1, f: Math.cos(a) >= 0 ? 1 : -1, big: true, kill: true, charged: true, k: 2.9, hs: 22, hh: 34, tl: 200, tw: 28 }); }
}
function drawBigWave(w) { // الهلال الكبير: هالة + ذيل مشع متعدد الطبقات + صور خلفية متتابعة + شرارات
  const a = A['b_wave' + (Math.floor(time * 14) % 2)]; if (!a) return;
  const ang = Math.atan2(w.vy || 0, w.vx), k = w.k || 2.1, TL = w.tl || 120, TW = w.tw || 22, age = (w.maxLife || 1) - w.life, grow = Math.min(1, age / .14 + .3), back = ang + Math.PI;
  const pulse = 1 + .1 * Math.sin(time * 34 + w.x * .05), fl = 1 + .12 * Math.sin(time * 40 + w.x * .1);
  ctx.save(); ctx.translate(Math.round(w.x), Math.round(w.y)); ctx.globalCompositeOperation = 'lighter';
  { // هالة كبيرة حول الرأس
    const R = a[3] * k * .6 * pulse, g = ctx.createRadialGradient(0, 0, 4, 0, 0, R); g.addColorStop(0, 'rgba(255,240,190,.28)'); g.addColorStop(.4, 'rgba(255,190,70,.2)'); g.addColorStop(.75, 'rgba(255,110,30,.1)'); g.addColorStop(1, 'rgba(255,90,20,0)');
    ctx.fillStyle = g; ctx.fillRect(-R, -R, R * 2, R * 2);
  }
  { // الذيل: ٤ طبقات + خطّان جانبيان يتموّجان
    const L = TL * grow; ctx.save(); ctx.rotate(back);
    for (const [wm, lm, c0, c1] of [[1.5, 1, 'rgba(255,110,30,.5)', 'rgba(255,60,10,0)'], [1.1, .9, 'rgba(255,170,50,.62)', 'rgba(255,130,30,0)'], [.72, .75, 'rgba(255,226,110,.85)', 'rgba(255,200,60,0)'], [.34, .6, 'rgba(255,255,255,.98)', 'rgba(255,255,230,0)']]) {
      const g = ctx.createLinearGradient(0, 0, L * lm, 0); g.addColorStop(0, c0); g.addColorStop(1, c1); ctx.fillStyle = g; const hw = TW * wm * .6 * fl;
      ctx.beginPath(); ctx.moveTo(0, -hw); ctx.quadraticCurveTo(L * lm * .4, -hw * 1.15, L * lm, 0); ctx.quadraticCurveTo(L * lm * .4, hw * 1.15, 0, hw); ctx.closePath(); ctx.fill();
    }
    ctx.lineCap = 'round';
    for (const sgn of [-1, 1]) { ctx.strokeStyle = 'rgba(255,240,170,.8)'; ctx.lineWidth = 2.5; ctx.beginPath(); for (let x = 0; x <= L * .85; x += 8) { const y = sgn * (TW * .62 * (1 - x / (L * .9)) + 3 * Math.sin(x * .09 - time * 30 + sgn)); x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
    ctx.restore();
  }
  { // صور خلفية للهلال تتلاشى (إحساس بالسرعة)
    for (let i = 3; i >= 1; i--) { ctx.save(); ctx.globalAlpha = .22 / i; ctx.translate(Math.cos(back) * i * k * 7, Math.sin(back) * i * k * 7); ctx.rotate(ang); if (w.vx < 0) ctx.rotate(Math.PI); ctx.scale((w.vx < 0 ? -1 : 1) * (1 + i * .05), 1 + i * .05); ctx.drawImage(atlas, a[0], a[1], a[2], a[3], -a[2] * k / 2, -a[3] * k / 2, a[2] * k, a[3] * k); ctx.restore(); }
  }
  ctx.strokeStyle = 'rgba(255,226,122,.75)'; ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) { const r = back + (i - 4) * .17, l = TL * .22 + ((time * 110 + i * 19) % 34); ctx.beginPath(); ctx.moveTo(Math.cos(r) * 16 * k * .5, Math.sin(r) * 16 * k * .5); ctx.lineTo(Math.cos(r) * (16 * k * .5 + l), Math.sin(r) * (16 * k * .5 + l)); ctx.stroke(); }
  ctx.globalCompositeOperation = 'source-over'; ctx.rotate(ang); if (w.vx < 0) ctx.rotate(Math.PI); ctx.scale(w.vx < 0 ? -1 : 1, 1);
  ctx.drawImage(atlas, a[0], a[1], a[2], a[3], -a[2] * k / 2, -a[3] * k / 2, a[2] * k, a[3] * k);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .22; ctx.drawImage(atlas, a[0], a[1], a[2], a[3], -a[2] * k * 1.06 / 2, -a[3] * k * 1.06 / 2, a[2] * k * 1.06, a[3] * k * 1.06); // وهج فوق الهلال نفسه
  ctx.restore();
  for (let n = 0; n < 2; n++) if (Math.random() < .9) { const bk = back + (Math.random() - .5) * .6, d = 14 + Math.random() * TL * .7; particles.push({ x: w.x + Math.cos(bk) * d, y: w.y + Math.sin(bk) * d, vx: Math.cos(bk) * 30, vy: Math.sin(bk) * 30 - 10, life: .4, max: .4, s: 3 + Math.random() * 4, col: ['#ffe27a', '#fff6c8', '#ffb23d'][n + (Math.random() < .3 ? 1 : 0)], g: 0 }); }
}
function fireWave(big) {
  const cx = P.x + P.w / 2 + P.face * 22; P.atkT = .28;
  if (!big) { P.atkCd = .5; waves.push({ x: cx, y: P.y + 26, vx: P.face * 430, life: 1.1, f: P.face }); fx.wave(); return; }
  P.atkCd = .8; shakeT = .5; giftFlash = Math.max(giftFlash, .28);
  waves.push({ x: cx, y: P.y + 22, vx: P.face * 680, life: 1.7, maxLife: 1.7, f: P.face, big: true, kill: true, charged: true, k: 4, hs: 32, hh: 52, tl: 300, tw: 44 });
  powFx.rings.push({ x: cx, y: P.y + 26, r: 10, v: 420, life: .45, max: .45, col: '#fff6c8' }, { x: cx, y: P.y + 26, r: 5, v: 240, life: .55, max: .55, col: '#ffb23d' });
  for (let i = 0; i < 26; i++) { const a = (Math.random() - .5) * 2.2 + (P.face > 0 ? Math.PI : 0), v = 100 + Math.random() * 280; particles.push({ x: cx, y: P.y + 24, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8, life: .5, max: .5, s: 4 + Math.random() * 3, col: ['#ffe27a', '#fff', '#ff9a3d'][i % 3], g: 0 }); }
  fx.bigWave();
}
function stepCharge(dt) { // اضغط واترك: هلال عادي، أو مشحون بعد ٢ث
  const can = P.big && state === 'play' && !lock && wrongT <= 0 && P.atkCd <= 0 && P.hurtT <= 0 && !P.slam;
  if (!can) { P.chg = 0; fx.chargeStop(); return; }
  if (atkPressed && !(P.chg > 0)) P.chg = .001;
  if (P.chg > 0 && keys.atk) {
    const before = P.chg; P.chg += dt;
    if (P.chg > .25 && !fx._chg) fx.chargeStart(); if (fx._chg) fx.chargeSet(P.chg / CHARGE_S);
    if (before < CHARGE_S && P.chg >= CHARGE_S) { fx.chargeFull(); sparkle(P.x + P.w / 2, P.y + 20, 14); }
    if (P.chg > .35 && Math.random() < .7) { const a = Math.random() * 6.283, d = 40; particles.push({ x: P.x + P.w / 2 + Math.cos(a) * d, y: P.y + 24 + Math.sin(a) * d, vx: -Math.cos(a) * d * 3, vy: -Math.sin(a) * d * 3, life: .3, max: .3, s: 3, col: '#ffe27a', g: 0 }); }
  } else if (P.chg > 0) { const c = P.chg; P.chg = 0; fx.chargeStop(); fireWave(c >= CHARGE_S); }
}
function stepPowers(dt) {
  playerSounds(dt);
  if (state === 'play') slamCD = Math.max(0, slamCD - dt);
  for (const r of powFx.rings) { r.life -= dt; r.r += r.v * dt; r.v *= Math.pow(.05, dt); } powFx.rings = powFx.rings.filter(r => r.life > 0); for (const m of powFx.smoke) { m.life -= dt; m.x += m.vx * dt; m.y += m.vy * dt; m.vx *= Math.pow(.08, dt); m.vy = m.vy * Math.pow(.2, dt) - 30 * dt; m.r += m.gr * dt; } powFx.smoke = powFx.smoke.filter(m => m.life > 0);
  for (const b of powFx.bolts) b.life -= dt; powFx.bolts = powFx.bolts.filter(b => b.life > 0);
  giftFlash = Math.max(0, giftFlash - dt * 2);
}
function drawPowersWorld() {
  for (const m of powFx.smoke) { const a = Math.min(1, m.life / m.max * 1.6) * .8, g = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, m.r); g.addColorStop(0, 'rgba(' + m.sh + ',' + m.sh + ',' + (m.sh - 8) + ',' + a + ')'); g.addColorStop(.65, 'rgba(' + (m.sh - 40) + ',' + (m.sh - 40) + ',' + (m.sh - 48) + ',' + a * .7 + ')'); g.addColorStop(1, 'rgba(120,115,108,0)'); ctx.fillStyle = g; ctx.fillRect(m.x - m.r, m.y - m.r, m.r * 2, m.r * 2); }
  for (const b of powFx.bolts) { const a = Math.max(0, b.life / b.max); ctx.globalCompositeOperation = 'lighter'; for (const [lw, col] of [[9, 'rgba(120,190,255,' + a * .45 + ')'], [3, 'rgba(255,255,255,' + a + ')']]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.beginPath(); b.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); } ctx.globalCompositeOperation = 'source-over'; }
  if (P && P.chg > .3 && state === 'play') { const k = Math.min(1, P.chg / CHARGE_S), r = 12 + 26 * k, full = k >= 1, cx = P.x + P.w / 2 + P.face * 16, cy = P.y + 26; ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * (full ? 1.5 + .25 * Math.sin(time * 18) : 1.2)); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.45, full ? 'rgba(255,226,90,.7)' : 'rgba(255,200,80,.45)'); g.addColorStop(1, 'rgba(255,160,40,0)'); ctx.fillStyle = g; ctx.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(16,33,58,.8)'; ctx.fillRect(P.x + P.w / 2 - 22, P.y - 14, 44, 7); ctx.fillStyle = full ? '#ffe27a' : '#ff9a3d'; ctx.fillRect(P.x + P.w / 2 - 20, P.y - 12, Math.round(40 * k), 3); }
  for (const r of powFx.rings) { ctx.globalAlpha = Math.max(0, r.life / r.max); ctx.strokeStyle = r.col; ctx.lineWidth = 2 + 9 * (r.life / r.max); ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * 1.3, r.r * .55, 0, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1;
  if (P && P.slam && P.slam.power) { const g = ctx.createRadialGradient(P.x + P.w / 2, P.y + P.h / 2, 4, P.x + P.w / 2, P.y + P.h / 2, 46); g.addColorStop(0, 'rgba(255,230,120,.8)'); g.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = g; ctx.fillRect(P.x - 50, P.y - 40, P.w + 100, P.h + 90); }
}
function drawPowersHud() {
  if (giftFlash > 0 && state === 'play') { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(.6, giftFlash) + ')'; ctx.fillRect(0, 0, W, H); }
  if (!hasSlam() || state === 'gift') return; const x = 10, y = P && P.big ? 70 : 42, ready = slamCD <= 0;
  ctx.fillStyle = 'rgba(16,33,58,.78)'; ctx.fillRect(x, y, 138, 22);
  if (ready) { const p = .55 + .45 * Math.sin(time * 6); ctx.fillStyle = 'rgba(255,200,60,' + p * .35 + ')'; ctx.fillRect(x, y, 138, 22); text('▼ صدمة النيزك جاهزة', x + 69, y + 11, 13, '#ffe27a', 'center', null); }
  else { const k = 1 - slamCD / slamMax; ctx.fillStyle = '#ff9a3d'; ctx.fillRect(x + 2, y + 15, Math.round(134 * k), 5); const s = Math.ceil(slamCD); text('ينشحن ' + ar(Math.floor(s / 60)) + ':' + ar(String(s % 60).padStart(2, '0')), x + 69, y + 8, 12, '#cfe6ff', 'center', null); }
}
function levelHint() { if (curLv === 3) say('الهلال المشحون: أمسك زر الضربة ثانيتين ثم اتركه (مع الكتاب)', 7); else if (curLv === 5) say('لديك الآن قفزة مزدوجة: اضغط «قفز» مرتين!', 6); else if (curLv === 7) say('صدمة النيزك: اقفز ثم اضغط ▼ في الهواء!', 6); }

/* ---------- مشهد الهدهد: حوار، وعند الحاجة قوة جديدة ---------- */
const SPK_COL = { 'فهيم': '#ffe27a', 'ثابت': '#9fe0ff' };
function startGift(def) { giftS = { def, t: 0, ph: 0, li: 0, lt: 0, ox: 0, oy: 0, lines: def.pre, stage: 'pre', py: P.y }; state = 'gift'; P.vx = 0; P.vy = 0; P.inv = 0; P.chg = 0; giftTap = false; if (!def.arrive) { bubbles = []; QS = null; } if (def.lift) P.y = giftS.py + 260; }
function giftHud() { // موضع الهدهد على الشاشة
  const G = giftS, px = P.x + P.w / 2 - camX, py = P.y - 30 + (G.def.lift ? G.py - P.y : 0), e = k => k * k * (3 - 2 * k); let x = px + 66, y = py + Math.sin(time * 5) * 4;
  if (G.ph === 0) { const k = e(Math.min(1, G.t / giftD0())); x = px + 66 + 300 * (1 - k); y = py - 140 * (1 - k); }
  else if (G.ph === 5) { const k = e(Math.min(1, G.t / 1)); x = px + 66 + 320 * k; y = py - 170 * k; }
  return { x, y };
}
const giftD0 = () => giftS.def.lift ? 1.9 : 1.1;
function giftLinesDone() {
  const G = giftS, d = G.def;
  if (G.stage === 'pre' && d.power) { G.ph = 2; G.t = 0; const h = giftHud(); G.ox = h.x; G.oy = h.y - 10; sfx.wave(); }
  else if (G.stage === 'pre' && d.post && d.post.length) { G.stage = 'post'; G.lines = d.post; G.li = 0; G.lt = 0; }
  else { G.ph = 5; G.t = 0; }
}
function stepGift(dt) {
  const G = giftS; G.t += dt; P.vx = 0; P.anim += dt; msg = { t: '', k: 0 };
  const tap = jumpPressed || atkPressed || giftTap; giftTap = false; const h = giftHud();
  if (G.def.lift && G.ph === 0) { const k = Math.min(1, G.t / 1.6); P.y = G.py + (1 - k * k * (3 - 2 * k)) * 260; if (G.t < 1.6 && Math.random() < .5) particles.push({ x: P.x + Math.random() * P.w, y: GY + 4, vx: (Math.random() - .5) * 40, vy: -60, life: .5, max: .5, s: 3, col: '#cfe6ff', g: 0 }); else if (G.t >= 1.6) P.y = G.py; }
  if (G.ph === 0 && G.t >= giftD0()) { G.ph = 1; G.t = 0; G.lt = 0; G.li = 0; sfx.life(); P.y = G.py; }
  else if (G.ph === 1) { G.lt += dt; if ((tap && G.lt > .5) || G.lt > 4.2) { G.li++; G.lt = 0; if (G.li >= G.lines.length) giftLinesDone(); } }
  else if (G.ph === 2) { const k = Math.min(1, G.t / 1.1), tx = P.x + P.w / 2 - camX, ty = P.y + 18; G.ox = h.x + (tx - h.x) * k * k; G.oy = h.y - 10 + (ty - h.y + 10) * k * k; if (G.t >= 1.1) { G.ph = 3; G.t = 0; giftFlash = 1; shakeT = .5; sfx.power(); fx.chargeStart(); } }
  else if (G.ph === 3) {
    if (Math.random() < .8) for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283, d = 110, cx = P.x + P.w / 2, cy = P.y + P.h / 2; particles.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, vx: -Math.cos(a) * d * 2.2, vy: -Math.sin(a) * d * 2.2, life: .45, max: .45, s: 4, col: G.def.col, g: 0 }); }
    if (Math.floor(G.t * 3) !== Math.floor((G.t - dt) * 3)) { giftFlash = .5; powFx.rings.push({ x: P.x + P.w / 2, y: P.y + P.h / 2, r: 90, v: -160, life: .5, max: .5, col: G.def.col }); }
    if (fx._chg) fx.chargeSet(G.t / 2.4); if (G.t >= 2.4) { G.ph = 4; G.t = 0; giftFlash = 1; shakeT = .7; fx.chargeStop(); fx.chargeFull(); fx.boom(); sparkle(P.x + 12, P.y + 20, 30); }
  }
  else if (G.ph === 4) { if ((tap && G.t > 1.2) || G.t > 7) { if (G.def.post && G.def.post.length) { G.stage = 'post'; G.lines = G.def.post; G.li = 0; G.lt = 0; G.ph = 1; G.t = 0; } else { G.ph = 5; G.t = 0; } } }
  else if (G.ph === 5 && G.t >= 1) giftFinish();
  for (const p of particles) { p.life -= dt; p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; } particles = particles.filter(p => p.life > 0);
  stepPowers(dt);
}
function giftFinish() { const d = giftS.def; giftS = null; if (d.arrive) { state = 'card'; cardT = 3.4; } else state = 'play'; } // بعدها يكمل دخول الباب كالعادة
function drawGift() {
  const G = giftS; if (!G) return; const def = G.def, h = giftHud(), cx = P.x + P.w / 2 - camX, cy = P.y + P.h / 2, pw = def.power;
  if (def.lift && G.ph <= 5) { // فتحة المصعد: ثابت يصعد من تحت الأرض على منصة
    const x0 = cx - 40, wd = 80; ctx.fillStyle = '#10182c'; ctx.fillRect(x0, GY, wd, H - GY); ctx.fillStyle = '#2a3a5c'; ctx.fillRect(x0, GY, 5, H - GY); ctx.fillRect(x0 + wd - 5, GY, 5, H - GY);
    const py = P.y + P.h; ctx.save(); ctx.beginPath(); ctx.rect(x0 + 5, GY - 2, wd - 10, H); ctx.clip(); ctx.translate(-camX, 0); drawPlayer(); ctx.restore();
    ctx.fillStyle = '#7e8ca8'; ctx.fillRect(cx - 32, py, 64, 9); ctx.fillStyle = '#c4d0e6'; ctx.fillRect(cx - 32, py, 64, 3); ctx.fillStyle = '#4a5878'; ctx.fillRect(cx - 28, py + 9, 56, 3);
  }
  if (pw && G.ph >= 3 && G.ph <= 4) { ctx.fillStyle = 'rgba(8,14,36,' + (G.ph === 3 ? Math.min(.5, G.t * .5) : .5) + ')'; ctx.fillRect(0, 0, W, H); }
  if (pw && G.ph >= 3) { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(cx, cy, 6, cx, cy, 70 + 10 * Math.sin(time * 9)); g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(.4, def.col + '99'); g.addColorStop(1, def.col + '00'); ctx.fillStyle = g; ctx.fillRect(cx - 90, cy - 90, 180, 180); ctx.globalCompositeOperation = 'source-over'; }
  const L = G.ph === 1 ? G.lines[Math.min(G.li, G.lines.length - 1)] : null, talking = L && L[0] === 'فهيم' && Math.floor(time * 6) % 2;
  const fl = G.ph === 1 ? (L && L[0] === 'فهيم' ? 'fh_talk' + (talking ? 1 : 0) : 'fh_idle' + (Math.floor(time * 3) % 2)) : (G.ph <= 5 && (G.ph === 0 || G.ph === 5) ? 'fh_fly' + (Math.floor(time * 14) % 4) : 'fh_fly' + (Math.floor(time * 10) % 4));
  blitS(fl, h.x, h.y + 26, 1.9, true);
  if (G.ph === 2) { const r = 12 + 3 * Math.sin(time * 14), g = ctx.createRadialGradient(G.ox, G.oy, 1, G.ox, G.oy, r * 2.4); g.addColorStop(0, '#fff'); g.addColorStop(.35, def.col); g.addColorStop(1, def.col + '00'); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(G.ox - r * 3, G.oy - r * 3, r * 6, r * 6); ctx.globalCompositeOperation = 'source-over'; }
  if (L) { // لوحة الحوار (صغيرة، أعلى الشاشة)
    ctx.fillStyle = 'rgba(16,33,58,.92)'; ctx.fillRect(40, 44, W - 80, 52); ctx.fillStyle = SPK_COL[L[0]] || '#ffe27a'; ctx.fillRect(40, 44, W - 80, 2);
    text(L[0], W - 54, 58, 13, SPK_COL[L[0]] || '#ffe27a', 'right', null); text(L[1], W / 2, 81, fitSize(L[1], 17, W - 120), '#fff', 'center', null); if (G.lt > .5) text('المس الشاشة للمتابعة', 70, 58, 11, '#9fc4f0', 'left', null);
  }
  if (pw && (G.ph === 4 || (G.ph === 5 && G.t < .5 && G.stage === 'pre'))) {
    const k = Math.min(1, G.t / .45), pop = 1 + .25 * Math.max(0, 1 - k) * Math.sin(k * 8), bw = Math.min(W - 60, 520), bx = W / 2 - bw / 2;
    ctx.save(); ctx.translate(W / 2, 140); ctx.scale(k * pop, k * pop); ctx.translate(-W / 2, -140);
    ctx.fillStyle = 'rgba(8,16,44,.94)'; ctx.fillRect(bx, 66, bw, 150); ctx.fillStyle = def.col; ctx.fillRect(bx, 66, bw, 4); ctx.fillRect(bx, 212, bw, 4);
    text('قوة جديدة!', W / 2, 90, 16, '#ffe27a', 'center', null); text(pw.title, W / 2, 124, fitSize(pw.title, 30, bw - 30), '#fff', 'center', '#10213a');
    pw.desc.forEach((d, i) => text(d, W / 2, 160 + i * 21, fitSize(d, 16, bw - 30), '#cfe6ff', 'center', null));
    ctx.restore(); if (G.t > 1.2) { ctx.globalAlpha = .55 + .45 * Math.sin(time * 5); text(isTouch ? 'المس الشاشة للمتابعة' : 'اضغط للمتابعة', W / 2, 242, 14, '#fff', 'center', '#10213a'); ctx.globalAlpha = 1; }
  }
  if (giftFlash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(.8, giftFlash) + ')'; ctx.fillRect(0, 0, W, H); }
}

/* أصوات الخطوات والهبوط + رفرفة الهدهد في المشاهد */
let _moonT = 0, _moonI = 0, _stAcc = 0, _wasOn = true, _lastVy = 0, _gwT = 0;
function playerSounds(dt) {
  if (!fx._chg || !(P.chg > 0)) { if (fx._chg && state !== 'gift') fx.chargeStop(); }
  if (state === 'gift') { const G = giftS; if (G) { _gwT += dt; if ((G.ph === 0 || G.ph === 5 || G.ph === 2 || G.ph === 3) && _gwT > .24) { _gwT = 0; fx.wing(); } if (G.def.lift && G.ph === 0 && G.t < dt * 1.5) fx.liftHum(1.6); } return; }
  if (state !== 'play') return;
  if (P.moon > 0 && P.trans <= 0) { // نغمات الهلال المتلألئ: تبطؤ وتخفت وتنزل أواخر المدة
    const end = Math.min(1, P.moon / 2.8), slow = 1 - end; _moonT -= dt;
    if (_moonT <= 0) { _moonT = .075 + slow * slow * .26; fx.moonNote(_moonI++, .35 + .65 * end, .78 + .22 * end); }
  } else { _moonT = 0; _moonI = 0; }
  if (P.on && !_wasOn && _lastVy > 320 && !LV.water) fx.land();
  _wasOn = P.on; _lastVy = P.on ? 0 : P.vy;
  if (P.on && !P.slam && !LV.water && !P.duck && Math.abs(P.vx) > 30) { _stAcc += Math.abs(P.vx) * dt; const run = Math.abs(P.vx) > 200; if (_stAcc > (run ? 62 : 46)) { _stAcc = 0; fx.step(run); } } else if (!P.on || Math.abs(P.vx) <= 30) _stAcc = Math.min(_stAcc, 30);
}
