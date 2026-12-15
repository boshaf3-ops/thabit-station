'use strict';
/* جهلان: ثلاث مواجهات في المرحلة الأخيرة
   ١) ساحة مفتوحة وسط المرحلة: بلا قفص ولا معلم، ضربة واحدة على رأسه فيهرب.
   ٢) قفص سحري يُغلق علينا (بلا معلم ولا طلاب) + وحشان: ٣ ضربات على رأسه.
   ٣) النهائية (المعلم والطلاب في القفص): ٣ جولات × ٣ ضربات = ٩. الدرع يردّنا بعيداً؛ يظهر سؤال والفقاعة الصحيحة تكسر الدرع؛
      بعدها ١٠ ثوانٍ فقط للدوس على رأسه وإلا رجع الدرع وأعدنا الجولة. ج١ بلا وحوش، ج٢ ثلاثة وحوش (لا يتجددون)، ج٣ أربعة وحوش (يتجددون بعد كل ضربة) وعيناه حمراوان. */
const BOSS_E1_INTRO = ['هاهاها! دخلتَ منطقتي يا ثابت!', 'سأقضي عليك ولن تخرج من هنا!'];
const BOSS_E2_INTRO = ['هاهاها! وقعتَ في قفصي السحري!', 'ولن أكون وحدي هذه المرة!'];
const BOSS_INTRO = ['هاهاها! وصلتَ أخيراً يا ثابت؟', 'المعلم والتلاميذ في أقفاصي السحرية!', 'لن تقدر على درعي أبداً!', 'تسع ضربات في ثلاث جولات.. ولن تصل!'];
const END_LINES = [['الأستاذ نور الدين', 'أحسنت يا ثابت! أنقذتنا بالعلم.. شكراً لك!'], ['التلاميذ', 'شكراً يا ثابت.. أنت بطل!'], ['فهيم', 'انتصرنا! العلم يهزم الجهل!'], ['الأستاذ نور الدين', 'هيا نرجع إلى المعهد الديني الابتدائي ونكمل دروسنا!']];
let endT = 0, endIdx = 0;
function newBossProg() { return { enc: 1, round: 1, hit: 0, seen: false, seen1: false, seen2: false }; }
let bossProg = newBossProg(), bossBanner = null;
let ARENA_W = 660, BOSS_Z = [0, 0, 0], BOSS_YARD = 46; // يُضبط من game.js / levels.js
const BOSS_ASK_AFTER = 6, BOSS_TIRED_S = 10, BOSS_RESET_ON_MISS = true;
const bossFx = { rings: [], bolts: [], shards: [], flash: 0, scream: 0, shake: 0 };

function ensureBoss() {
  if (boss || !LV.boss) return;
  const e = bossProg.enc, a = BOSS_Z[e - 1] * T;
  boss = { enc: e, a, on: false, locked: false, camX: a + 20, st: 'hidden', t: 0, x: a + 8 * T, y: -170, w: 64, h: 88, vx: 0, vy: 0, face: -1, line: 0, lineT: 0, speech: null, hp: e === 1 ? 1 : 3, inv: 0, runSp: 150, runLen: 1.4, defeated: false, waves: [], shield: false, shT: 0, tireT: 0, rage: false, laugh: 0, shFlash: 0, barsT: 0, ship: null, cage: e === 3 ? { x: a + 12.2 * T, y: GY - 112, w: 170, h: 112, open: false, t: 0 } : null };
}
function bossSay(t, k = 2.4) { if (boss) boss.speech = { t, k }; }
function resetBoss() {
  if (!LV.boss || !boss || boss.defeated) return;
  for (let r = 0; r < 7; r++) setT(BOSS_A0 - 1, r, 0);
  enemies = enemies.filter(e => !e.arena); boss = null; QS = null; bubbles = []; lock = false; bossBanner = null; bossProg.hit = 0;
  bossFx.rings = []; bossFx.bolts = []; bossFx.shards = []; bossFx.flash = 0;
}
function pc0() { return (P.x + P.w / 2) > (boss.x + boss.w / 2) ? 1 : -1; }

/* ---------- الوحوش المرافقة ---------- */
function spawnArenaFoes(n) {
  const B = boss, e3 = B.enc === 3, r = bossProg.round;
  const types = B.enc === 2 ? ['xdeefan', 'xhimar'] : r === 2 ? ['xdeefan', 'xhimar', 'xsaaf'] : ['xdeefan', 'xhimar', 'xsaaf', 'xsinnor'];
  for (let i = 0; i < n; i++) {
    const t = types[Math.floor(Math.random() * types.length)], c = Math.floor((B.camX + 70) / T) + Math.floor(Math.random() * Math.max(1, ARENA_COLS - 6));
    addEnemy(t, c); const e = enemies[enemies.length - 1]; e.arena = true; e.y = -80 - i * 50; e.vy = 0; puff(e.x + e.w / 2, 30, 6, '#c9b8ff');
  }
}
function clearArenaFoes() { for (const e of enemies) if (e.arena && e.st !== 'dead') { e.st = 'dead'; puff(e.x + e.w / 2, e.y + e.h / 2, 8, '#c9b8ff'); } }
function arenaFoesAlive() { return enemies.filter(e => e.arena && e.st !== 'dead' && e.st !== 'crash' && e.st !== 'fall').length; }

/* ---------- السؤال (المواجهة الثالثة) ---------- */
function bossAsk() {
  const B = boss, q = qPick('boss'), idx = q.a.map((_, i) => i).sort(() => Math.random() - .5), n = q.a.length;
  QS = { text: q.q, kind: 'boss', x0: B.a, done: false, hold: false, asking: true };
  bubbles = idx.map((qi, i) => ({ x: B.camX + W * (i + 1) / (n + 1), base: i === 1 && n === 3 ? 150 : 172, ans: q.a[qi], ok: qi === q.ok, hw: Math.max(25, q.a[qi].length * 5.8 + 14), st: 'idle', ph: i * 2, t: 0 }));
  B.st = 'ask'; B.t = 0; bossSay('سؤالي لك! أجب إن استطعت.. هههه', 3);
}
function bossWrong() {
  const B = boss; QS.hold = true; QS.asking = false; for (const o of bubbles) if (o.st === 'idle') { o.st = 'away'; o.t0 = o.t; }
  B.st = 'taunt'; B.t = 0; bossSay('خطأ! هاهاها! تعال وجرّب مرة ثانية', 2.6);
}
function shieldBreak() {
  const B = boss, cx = B.x + B.w / 2, cy = B.y + B.h / 2;
  for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, s = 120 + Math.random() * 260; bossFx.shards.push({ x: cx + Math.cos(a) * 50, y: cy + Math.sin(a) * 56, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 90, life: 1.1, max: 1.1, r: Math.random() * 6, vr: (Math.random() - .5) * 14, s: 5 + Math.random() * 7 }); }
  bossFx.rings.push({ x: cx, y: cy, r: 20, v: 420, life: .6, max: .6, col: '#8fe0ff' }); B.shield = false; shakeT = .5; sfx.pop(); sfx.power();
}
function bossRight() { // إجابة صحيحة: ينكسر الدرع ويتعب
  const B = boss; QS.asking = false; shieldBreak(); B.st = 'tired'; B.t = 0; B.tireT = BOSS_TIRED_S; B.vx = 0;
  bossBanner = { t: 3, a: 'انكسر الدرع!', b: 'اقفز على رأسه خلال ' + ar(BOSS_TIRED_S) + ' ثوانٍ!' }; bossSay('آه.. تعبتُ!', 1.6);
}
function bossScream(txt, big) {
  const B = boss, cx = B.x + B.w / 2, cy = B.y + B.h / 2;
  bossFx.rings.push({ x: cx, y: cy, r: 16, v: 380, life: .8, max: .8, col: B.rage ? '#ff6a6a' : '#c9a0ff' }, { x: cx, y: cy, r: 8, v: 260, life: .9, max: .9, col: '#fff' });
  bossFx.scream = 1.2; bossFx.scTxt = txt; shakeT = big ? .8 : .5; beep(130, .6, 'sawtooth', .1, -90); beep(90, .7, 'square', .06, -60); puff(cx, cy, 12, '#c9b8ff');
}
function bossHit() { // ضربة ناجحة على الرأس بلا درع في المواجهة الثالثة
  const B = boss; bossProg.hit++; B.st = 'dizzy'; B.t = 0; B.vx = 0; B.tireT = 0;
  floatText(B.x, B.y - 8, bossProg.hit >= 3 ? 'القاضية!' : 'ضربة ' + ar(bossProg.hit) + '!', '#ffe27a');
  const n = (bossProg.round - 1) * 3 + bossProg.hit; bossBanner = { t: 1.8, a: ar(n) + ' من ٩', b: bossProg.hit >= 3 ? 'انتهت الجولة!' : 'سيجدّد درعه الآن!' };
}
function renewShield() {
  const B = boss; B.shield = true; B.st = 'shield'; B.t = 0; B.shT = 0; B.shFlash = .6; bossScream('درعي يتجدد!', false);
  if (bossProg.round === 3) { spawnArenaFoes(4); bossBanner = { t: 2.6, a: 'عاد الدرع!', b: 'أربعة وحوش جديدة.. اقضِ عليهم!' }; }
  else bossBanner = { t: 2.4, a: 'عاد الدرع!', b: 'انتظر السؤال التالي..' };
}
function startRound(r) {
  fx.jahlanGrowl(); const B = boss; bossProg.round = r; bossProg.hit = 0; B.shield = true; B.rage = r === 3; B.st = 'shield'; B.t = 0; B.shT = 0; B.vx = 0; B.ship = null; B.tireT = 0; B.inv = .6; QS = null; bubbles = [];
  if (r === 1) bossBanner = { t: 3, a: 'الجولة الأولى', b: 'تفادَ جهلان حتى يظهر السؤال!' };
  else if (r === 2) { bossBanner = { t: 3, a: 'الجولة الثانية', b: 'اقضِ على الوحوش الثلاثة!' }; spawnArenaFoes(3); }
  else { bossBanner = { t: 3, a: 'الجولة الثالثة', b: 'أربعة وحوش وعيناه حمراوان!' }; spawnArenaFoes(4); }
}
function roundClear() {
  const B = boss; clearArenaFoes(); QS = null; bubbles = []; bossBanner = null;
  if (bossProg.round >= 3) { bossDefeat(); return; }
  B.st = 'ship'; B.t = 0; B.shield = false; B.vx = 0; B.sy0 = B.y; B.ship = { x: B.x + B.w / 2, y: -140, on: false, out: 0 }; B.inv = 99; sfx.wave();
}
function bossDefeat() {
  const B = boss; QS = null; bubbles = []; clearArenaFoes(); B.shield = false; B.st = 'hurt'; B.t = 0; B.inv = 99; bossSay('لااا! العلم.. يهزمني؟!', 3); shakeT = .8; sfx.hurt();
}

/* ---------- مواجهة ١ و٢ ---------- */
function encHit() { // ضربة على رأسه في المواجهة ١ أو ٢
  const B = boss; B.hp--; sfx.stomp();
  if (B.hp > 0) { B.st = 'stun'; B.t = 0; B.vx = 0; B.vy = 0; floatText(B.x, B.y - 8, 'ضربة!', '#ffe27a'); return; }
  floatText(B.x, B.y - 8, 'القاضية!', '#ffe27a'); clearArenaFoes(); B.vx = 0; B.vy = 0;
  if (B.enc === 1) { B.st = 'stunend'; B.t = 0; bossSay('آخ! رأسي!', 1.2); }
  else { B.st = 'hurt'; B.t = 0; B.inv = 99; bossSay('آخ! لكنني سأنتظرك عند المعلم!', 3); shakeT = .7; sfx.hurt(); }
}
function encRun(B, sp) { B.st = 'run'; B.t = 0; B.runLen = 1.1 + Math.random() * .9; B.runSp = sp; }
function bossBounds(B) {
  if (B.locked) return [B.camX + 16, B.camX + W - 16 - B.w];
  const yEnd = (BOSS_Z[0] + BOSS_YARD) * T; return [B.a + 10, yEnd - B.w - 10];
}
function bossHarm() { return state === 'play' && rectHit(P, { x: boss.x + 6, y: boss.y + 8, w: boss.w - 12, h: boss.h - 8 }); }

function stepBoss(dt) {
  if (!LV.boss) return; ensureBoss(); const B = boss; if (!B) return; B.t += dt; B.inv = Math.max(0, B.inv - dt); B.laugh = Math.max(0, B.laugh - dt); B.shFlash = Math.max(0, B.shFlash - dt);
  if (bossBanner) { bossBanner.t -= dt; if (bossBanner.t <= 0) bossBanner = null; }
  if (B.speech) { B.speech.k -= dt; if (B.speech.k <= 0) B.speech = null; }
  if (B.cage) B.cage.t += dt;
  const F = bossFx; F.flash = Math.max(0, F.flash - dt * 2.4); F.scream = Math.max(0, F.scream - dt);
  for (const r of F.rings) { r.life -= dt; r.r += r.v * dt; r.v *= Math.pow(.05, dt); } F.rings = F.rings.filter(r => r.life > 0);
  for (const b of F.bolts) b.life -= dt; F.bolts = F.bolts.filter(b => b.life > 0);
  for (const s of F.shards) { s.life -= dt; s.vy += 700 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += s.vr * dt; } F.shards = F.shards.filter(s => s.life > 0);
  const pc = P.x + P.w / 2, bc = B.x + B.w / 2, e3 = B.enc === 3;
  if (!B.on) {
    const trig = B.enc === 1 ? P.x > B.a + 80 : P.x > B.a + 110;
    if (state === 'play' && trig) {
      B.on = true; B.st = 'drop'; B.t = 0; B.vy = 0; lock = true; P.vx = 0; sfx.power();
      if (B.enc === 1) B.x = Math.min(P.x + 240, (BOSS_Z[0] + BOSS_YARD) * T - 140);
      else { B.locked = true; B.barsT = 0; if (e3) for (let r = 0; r < 7; r++) setT(BOSS_A0 - 1, r, T_MAGIC); shakeT = .5; }
    } return;
  }
  if (B.locked) {
    B.barsT += dt;
    if (state === 'play') { const lo = B.camX + 14, hi = B.camX + W - 14 - P.w; if (P.x < lo) { P.x = lo; P.vx = Math.max(0, P.vx); } else if (P.x > hi) { P.x = hi; P.vx = Math.min(0, P.vx); } }
    for (const e of enemies) if (e.arena && e.st === 'walk') { const lo = B.camX + 14, hi = B.camX + W - 14 - e.w; if (e.x < lo) { e.x = lo; e.vx = Math.abs(e.vx); e.face = 1; } else if (e.x > hi) { e.x = hi; e.vx = -Math.abs(e.vx); e.face = -1; } }
  }
  if (['run', 'tele', 'stun', 'idle', 'shield', 'ask', 'taunt', 'tired', 'dizzy'].includes(B.st)) B.face = pc > bc ? 1 : -1;
  const [xmin, xmax] = bossBounds(B);
  for (const w of B.waves) { w.x += w.dir * 270 * dt; w.life -= dt; if (w.life > 0 && state === 'play' && rectHit(P, { x: w.x - 16, y: GY - 22, w: 32, h: 22 })) { w.life = 0; hurtPlayer(); } }
  B.waves = B.waves.filter(w => w.life > 0);
  // التصادم مع اللاعب
  const stompable = e3 ? B.st === 'tired' : ['run', 'tele', 'leap', 'land'].includes(B.st);
  const bounceable = e3 && B.shield && ['shield', 'ask', 'taunt'].includes(B.st);
  const harmful = e3 ? B.shield && ['shield', 'ask'].includes(B.st) : ['run', 'tele', 'leap', 'land'].includes(B.st);
  if ((stompable || bounceable || harmful) && state === 'play' && P.trans <= 0 && bossHarm()) {
    const above = P.vy > 40 && P.y + P.h - B.y < 34 + P.vy * dt * 2;
    if (above && stompable && B.inv <= 0) {
      P.vy = keys.jump ? -640 : -430; P.jumpHeld = !!keys.jump; P.y = B.y - P.h - 1; B.inv = 1.2; shakeT = .3; sfx.stomp(); sparkle(B.x + 32, B.y, 10);
      if (e3) bossHit(); else encHit();
    } else if (above && bounceable) { // الدرع يقذف اللاعب بعيداً وجهلان يضحك
      if (B.inv <= 0) { P.vy = -620; P.vx = (pc >= bc ? 1 : -1) * 430; P.hurtT = .45; P.y = B.y - P.h - 1; B.inv = .5; B.laugh = .9; B.shFlash = .35; shakeT = .25; sfx.stomp(); beep(520, .18, 'triangle', .05, 380); sparkle(pc, B.y, 8); if (!B.speech) bossSay(['هههه! درعي لا يُكسر!', 'لن تؤذيني يا ثابت!', 'هاهاها! ارجع من حيث أتيت!'][Math.floor(Math.random() * 3)], 1.8); }
    } else if (harmful && B.inv <= 0) hurtPlayer();
  }
  switch (B.st) {
    case 'drop':
      B.vy += 1900 * dt; B.y += B.vy * dt;
      if (B.y + B.h >= GY) {
        B.y = GY - B.h; B.vy = 0; B.st = 'intro'; B.t = 0; B.line = 0; B.lineT = 0; shakeT = .6; sfx.stomp(); puff(B.x + 32, GY - 4, 10, '#c9b8ff');
        const L = e3 ? (bossProg.seen ? ['هاهاها! عدتَ يا ثابت؟'] : BOSS_INTRO) : B.enc === 1 ? (bossProg.seen1 ? ['هاهاها! عدتَ إليّ!'] : BOSS_E1_INTRO) : (bossProg.seen2 ? ['هاهاها! عدتَ إلى قفصي!'] : BOSS_E2_INTRO);
        B.lines = L; bossSay(L[0], 2.4);
      }
      break;
    case 'intro':
      B.lineT += dt; if (B.lineT >= 2.5) { B.lineT = 0; B.line++; if (B.line >= B.lines.length) { lock = false; if (e3) { bossProg.seen = true; startRound(bossProg.round); } else { if (B.enc === 1) bossProg.seen1 = true; else { bossProg.seen2 = true; spawnArenaFoes(2); bossBanner = { t: 3, a: 'اقفز على رأسه ثلاث مرات!', b: 'واحذر الوحوش التي معه' }; } if (B.enc === 1) bossBanner = { t: 3, a: 'اقفز على رأس جهلان!', b: 'ضربة واحدة تكفي لإبعاده' }; encRun(B, B.enc === 1 ? 150 : 135); } } else bossSay(B.lines[B.line], 2.4); }
      break;
    /* --- ١ و٢ --- */
    case 'run': B.face = pc > bc ? 1 : -1; B.x = Math.max(xmin, Math.min(xmax, B.x + B.face * B.runSp * dt)); if (B.t > B.runLen) { B.st = 'tele'; B.t = 0; } break;
    case 'tele': if (B.t > .5) { B.st = 'leap'; B.t = 0; const air = 2 * 780 / 2300; B.vy = -780; B.vx = Math.max(-340, Math.min(340, (pc - bc) / air)); sfx.wave(); } break;
    case 'leap':
      B.vy += 2300 * dt; B.x = Math.max(xmin, Math.min(xmax, B.x + B.vx * dt)); B.y += B.vy * dt;
      if (B.vy > 0 && B.y + B.h >= GY) { B.y = GY - B.h; B.vy = 0; B.vx = 0; B.st = 'land'; B.t = 0; shakeT = .4; sfx.stomp(); puff(B.x + 32, GY - 4, 8, '#c9b8ff'); B.waves.push({ x: B.x + B.w / 2, dir: -1, life: 1.4 }, { x: B.x + B.w / 2, dir: 1, life: 1.4 }); }
      break;
    case 'land': if (B.t > .7) encRun(B, B.enc === 1 ? 150 : 135); break;
    case 'stun': if (B.t > 1.3) encRun(B, B.enc === 1 ? 150 : 135); break;
    case 'stunend': // المواجهة ١: يتألم ثم يهرب ناحية الأمام
      if (B.t > 1.3) { B.st = 'flee'; B.t = 0; B.face = 1; bossSay('سأنتظرك في الأمام.. تعال إليّ إن استطعت!', 3.2); } break;
    case 'flee':
      B.x += 460 * dt; B.face = 1; if (Math.random() < .5) puff(B.x, B.y + B.h - 6, 1, '#c9b8ff');
      if (B.x > camX + W + 40 || B.t > 3.4) { bossProg.enc = 2; boss = null; bossBanner = { t: 3, a: 'هرب جهلان!', b: 'تابع الطريق.. إنه ينتظرك' }; }
      break;
    /* --- ٣ --- */
    case 'shield': case 'ask': {
      const sp = ({ 1: 62, 2: 78, 3: 96 })[bossProg.round] * (B.st === 'ask' ? .45 : 1) * ([1, 1.12, 1.25][typeof diff === 'number' ? diff : 0] || 1);
      B.x = Math.max(xmin, Math.min(xmax, B.x + B.face * sp * dt));
      if (B.st === 'shield' && state === 'play' && arenaFoesAlive() === 0) { B.shT += dt; if (B.shT >= BOSS_ASK_AFTER) bossAsk(); }
      break; }
    case 'taunt': if (B.t > 1.6) bossAsk(); break;
    case 'tired':
      B.tireT -= dt;
      if (B.tireT <= 0) { // انتهى الوقت: يرجع الدرع وتُلغى الجولة
        if (BOSS_RESET_ON_MISS) bossProg.hit = 0;
        B.shield = true; B.st = 'shield'; B.t = 0; B.shT = 0; B.shFlash = .6; bossScream('انتهى الوقت!', false);
        bossBanner = { t: 3, a: 'ضاعت الفرصة!', b: BOSS_RESET_ON_MISS ? 'عاد الدرع.. أعد الجولة من أولها' : 'عاد الدرع..' };
        if (bossProg.round === 3) spawnArenaFoes(4);
      }
      break;
    case 'dizzy': if (B.t > 1.3) { if (bossProg.hit >= 3) roundClear(); else renewShield(); } break;
    case 'ship': {
      const t = B.t, s = B.ship, cx = s.x, feet = 58, hover = 118, sGround = GY - feet + 2; // قدماه على سطح السفينة (y+٥٨)
      const onDeck = () => { B.y = s.y + feet - B.h - 2; };
      if (t < .6) { B.y = B.sy0 - Math.pow(t / .6, 1.6) * (B.sy0 + 220); }
      else {
        s.on = true;
        if (t < 1.2) { s.y = -140 + (hover + 140) * (1 - Math.pow(1 - (t - .6) / .6, 3)); onDeck(); }
        else if (t < 3.6) { s.y = hover + Math.sin(t * 5) * 5; onDeck(); }
        else if (t < 4.3) { const k = (t - 3.6) / .7; s.y = hover + (sGround - hover) * k * k; onDeck(); }
        else B.y = GY - B.h;
      }
      B.x = cx - B.w / 2; B.face = 1;
      const r = bossProg.round;
      if (!B.f1 && t >= 1.3) { B.f1 = 1; bossSay(r === 1 ? 'الآن سترى يا ثابت.. سأستدعي حلفائي!' : 'الآن سأستجمع كل قوتي!', 3); bossScream('آآآآه!', true); }
      if (r === 2) { for (const lt of [1.5, 1.95, 2.4, 2.85]) { const k = 'l' + lt; if (!B[k] && t >= lt) { B[k] = 1; bossBolt(); } } if (!B.f2 && t >= 2.3) { B.f2 = 1; B.rage = true; F.flash = 1; sfx.hurt(); } }
      if (t >= 4.3 && !B.f3) { B.f3 = 1; B.y = GY - B.h; shakeT = .6; sfx.stomp(); puff(B.x + 32, GY - 4, 12, '#c9b8ff'); s.out = .01; F.rings.push({ x: B.x + 32, y: GY - 6, r: 10, v: 520, life: .6, max: .6, col: '#fff' }); }
      if (s.out) { s.out += dt; s.y -= 600 * dt * s.out; }
      if (t >= 4.6) { B.f1 = B.f2 = B.f3 = 0; for (const k of ['l1.5', 'l1.95', 'l2.4', 'l2.85']) B[k] = 0; B.ship = null; startRound(r + 1); }
      break; }
    /* --- النهاية --- */
    case 'stagewin': break;
    case 'hurt':
      if (Math.random() < .5) particles.push({ x: B.x + Math.random() * B.w, y: B.y + Math.random() * B.h, vx: (Math.random() - .5) * 120, vy: -80 - Math.random() * 100, life: .6, max: .6, s: 5, col: '#ffd24a', g: 300 });
      if (B.t > 2.4) { B.st = 'poof'; B.t = 0; sfx.pop(); sparkle(B.x + 32, B.y + 44, 18); }
      break;
    case 'poof':
      if (B.t > .9) {
        if (e3) { B.st = 'gone'; B.t = 0; B.defeated = true; B.cage.open = true; B.cage.t = 0; sfx.ok(); sparkle(B.cage.x + 85, B.cage.y + 60, 24); say('انكسرت الأقفاص! ادخل وحرّر الأستاذ والتلاميذ', 6); }
        else { // المواجهة ٢: يختفي وينفتح القفص
          bossProg.enc = 3; clearArenaFoes(); lock = false; boss = null; bossBanner = { t: 3.4, a: 'انفتح القفص!', b: 'تابع الطريق إلى جهلان الأخير' }; sfx.ok();
        }
      } break;
    case 'gone': break;
  }
  if (boss && B.defeated && B.cage && B.cage.open && state === 'play' && pc > B.cage.x + 30) startEnding();
}
function bossBolt() {
  const B = boss, x = camX + 60 + Math.random() * (W - 120), pts = [[x, -10]]; let y = -10, xx = x;
  while (y < GY) { y += 28 + Math.random() * 26; xx += (Math.random() - .5) * 50; pts.push([xx, Math.min(y, GY)]); }
  bossFx.bolts.push({ pts, life: .22, max: .22 }); bossFx.flash = .7; shakeT = .35; beep(70, .5, 'sawtooth', .09, -30); beep(140, .3, 'square', .05, -90);
}
function startEnding() { state = 'ending'; bossBanner = null; endT = 0; endIdx = 0; P.vx = 0; P.face = 1; sfx.ok(); sparkle(P.x, P.y, 20); }
function stepEnding(dt) {
  endT += dt; P.vx = 0; P.vy = Math.min(900, P.vy + 2000 * dt); moveBox(P, dt); P.anim += dt * 3;
  if (Math.random() < .35) particles.push({ x: camX + Math.random() * W, y: -10, vx: (Math.random() - .5) * 40, vy: 90 + Math.random() * 90, life: 3, max: 3, s: 5, col: ['#ffd24a', '#ff7a7a', '#7ad4ff', '#9bf08a', '#fff'][Math.floor(Math.random() * 5)], g: 0 });
  for (const p of particles) { p.life -= dt; p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; } particles = particles.filter(p => p.life > 0);
  if (endT >= 3 && endIdx < END_LINES.length - 1) { endT = 0; endIdx++; }
  else if (endT >= 3.6 && endIdx === END_LINES.length - 1 && !trans) startTrans(startFinale, .8);
}
function drawEndingUI() {
  const [who, t] = END_LINES[endIdx]; ctx.fillStyle = 'rgba(12,24,52,.9)'; ctx.fillRect(30, 288, W - 60, 56); ctx.fillStyle = '#ffe27a'; ctx.fillRect(30, 288, W - 60, 2);
  text(who, W - 46, 303, 13, '#ffe27a', 'right', null); text(t, W / 2, 326, fitSize(t, t.length > 40 ? 15 : 17, 540), '#fff', 'center', null);
}

/* ---------- الرسم ---------- */
function cageBars(x, y, w, h, alpha, t) {
  ctx.globalAlpha = alpha; ctx.fillStyle = 'rgba(176,96,255,.18)'; ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = '#4a2a78'; ctx.fillRect(x, y, w, 5); ctx.fillRect(x, y + h - 5, w, 5);
  for (let i = 0; i <= w; i += 14) { ctx.fillStyle = '#6a3aa8'; ctx.fillRect(x + Math.min(i, w - 4), y, 4, h); ctx.fillStyle = '#b48cff'; ctx.fillRect(x + Math.min(i, w - 4), y, 1, h); }
  ctx.fillStyle = '#d6a21e'; ctx.fillRect(x + w / 2 - 7, y + h - 34, 14, 14); ctx.fillStyle = '#ffd24a'; ctx.fillRect(x + w / 2 - 5, y + h - 32, 10, 10); ctx.fillStyle = '#5a3a08'; ctx.fillRect(x + w / 2 - 1, y + h - 29, 2, 5);
  ctx.fillStyle = '#e6d4ff'; ctx.fillRect(x + ((t * 60) % w), y + ((t * 40) % h), 3, 8);
  ctx.globalAlpha = 1;
}
function drawBossBack() {
  ensureBoss(); const B = boss; if (!B || !B.cage) return; const c = B.cage, op = c.open, k = (Math.floor(time * 2) % 2);
  const by = c.y + c.h - 4;
  const hp = i => op && (c.t > .9 || state === 'ending') ? -Math.abs(Math.sin(time * 7 + i * 1.7)) * (i === 2 ? 8 : 17) : 0;
  sprBottom(op ? 'ka_cheer' : 'ka_scared', c.x + 26, by + hp(0), false); sprBottom(op ? 'kb_cheer' : 'kb_scared', c.x + 58, by + hp(1), false);
  sprBottom(op ? 'te_cheer' + k : (k ? 'te_cage0' : 'te_cage1'), c.x + 96, by + hp(2), false); sprBottom(op ? 'kc_cheer' : 'kc_scared', c.x + 140, by + hp(3), false);
  if (!op) cageBars(c.x, c.y, c.w, c.h, 1, time);
  else if (c.t < .9) cageBars(c.x, c.y, c.w, c.h, 1 - c.t / .9, time);
}
function drawShip(x, y) {
  const fl = Math.floor(time * 18) % 2;
  ctx.save(); ctx.translate(Math.round(x), Math.round(y));
  ctx.fillStyle = 'rgba(255,170,60,.9)'; ctx.fillRect(-18, 56, 12, 14 + fl * 8); ctx.fillRect(6, 56, 12, 14 + (1 - fl) * 8); ctx.fillStyle = '#ffe27a'; ctx.fillRect(-15, 56, 6, 8 + fl * 5); ctx.fillRect(9, 56, 6, 8 + (1 - fl) * 5);
  // جناحان
  ctx.fillStyle = '#6a3aa8'; ctx.beginPath(); ctx.moveTo(-60, 50); ctx.lineTo(-128, 22); ctx.lineTo(-62, 70); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(60, 50); ctx.lineTo(128, 22); ctx.lineTo(62, 70); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b48cff'; ctx.fillRect(-120, 26, 40, 3); ctx.fillRect(80, 26, 40, 3);
  // الهيكل
  ctx.fillStyle = '#2a1442'; ctx.beginPath(); ctx.moveTo(-84, 62); ctx.lineTo(84, 62); ctx.lineTo(58, 100); ctx.lineTo(-58, 100); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4a2a78'; ctx.beginPath(); ctx.moveTo(-84, 62); ctx.lineTo(84, 62); ctx.lineTo(66, 90); ctx.lineTo(-66, 90); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d6a21e'; ctx.fillRect(-86, 58, 172, 6); ctx.fillStyle = '#ffd24a'; ctx.fillRect(-86, 58, 172, 2);
  for (let i = -3; i <= 3; i++) { ctx.fillStyle = '#e6d4ff'; ctx.globalAlpha = .55 + .45 * Math.sin(time * 6 + i); ctx.fillRect(i * 22 - 3, 72, 6, 8); } ctx.globalAlpha = 1;
  ctx.fillStyle = '#f0e0ff'; ctx.beginPath(); ctx.moveTo(-84, 58); ctx.lineTo(-100, 40); ctx.lineTo(-84, 50); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(84, 58); ctx.lineTo(100, 40); ctx.lineTo(84, 50); ctx.closePath(); ctx.fill();
  ctx.restore();
}
const bossRedCache = {};
function bossRedFrame(name) { // نسخة بعينين (وفم) حمراء: كل البقع الذهبية ما عدا التاج
  if (bossRedCache[name]) return bossRedCache[name];
  const a = A[name], w = a[2], h = a[3], c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.drawImage(atlas, a[0], a[1], w, h, 0, 0, w, h); const im = x.getImageData(0, 0, w, h), d = im.data;
  const gold = i => d[i + 3] > 200 && d[i] > 190 && d[i + 1] > 120 && d[i + 2] < 150, seen = new Uint8Array(w * h), comps = [];
  for (let p = 0; p < w * h; p++) {
    if (seen[p] || !gold(p * 4)) continue; const st = [p], pix = []; seen[p] = 1; let minY = h, maxY = 0;
    while (st.length) { const q = st.pop(); pix.push(q); const qx = q % w, qy = (q / w) | 0; minY = Math.min(minY, qy); maxY = Math.max(maxY, qy); for (const n of [q - 1, q + 1, q - w, q + w]) { if (n < 0 || n >= w * h || seen[n]) continue; if ((n === q - 1 && qx === 0) || (n === q + 1 && qx === w - 1)) continue; if (gold(n * 4)) { seen[n] = 1; st.push(n); } } }
    comps.push({ pix, minY, maxY });
  }
  comps.sort((p, q) => p.minY - q.minY); const crownBottom = comps.length ? comps[0].maxY : 0;
  for (const cp of comps) if (cp.minY >= crownBottom - 1 && cp.pix.length > 3) for (const q of cp.pix) { const i = q * 4; d[i] = 255; d[i + 1] = Math.round(d[i + 1] * .12); d[i + 2] = Math.round(d[i + 2] * .1); }
  x.putImageData(im, 0, 0); return (bossRedCache[name] = c);
}
function drawShield(B) {
  const cx = Math.round(B.x + B.w / 2), cy = Math.round(B.y + B.h / 2 + 2), rx = 66, ry = 72, col = B.rage ? '255,110,110' : '110,200,255';
  const g = ctx.createRadialGradient(cx - 14, cy - 22, 8, cx, cy, ry); g.addColorStop(0, 'rgba(' + col + ',.05)'); g.addColorStop(.7, 'rgba(' + col + ',.16)'); g.addColorStop(1, 'rgba(' + col + ',.46)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(' + col + ',' + (.65 + .25 * Math.sin(time * 5)) + ')'; ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx - 2, ry - 2, 0, 0, 7); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1.5;
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.ellipse(cx, cy, Math.abs(Math.cos((i + time * .9) * .45)) * rx, ry, 0, 0, 7); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(cx - 40, cy - 52, 14, 4); ctx.fillRect(cx - 46, cy - 46, 4, 12);
  if (B.shFlash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(.7, B.shFlash * 1.6) + ')'; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.fill(); }
}
function drawBossFront() {
  const B = boss; if (!B) return; const F = bossFx;
  // قضبان القفص على جانبي الشاشة
  if (B.locked && !B.defeated) { const k = Math.min(1, B.barsT / .7), h = 290 * k; for (const sx of [camX, camX + W - 12]) { ctx.fillStyle = 'rgba(150,70,255,.30)'; ctx.fillRect(sx, 0, 12, h); for (let i = 0; i < 2; i++) { ctx.fillStyle = i ? '#b48cff' : '#6a3aa8'; ctx.fillRect(sx + 1 + i * 6, 0, 4, h); } ctx.fillStyle = '#e6d4ff'; ctx.fillRect(sx + 3, ((time * 80) % 280), 3, 12); } }
  if (!B.on || B.st === 'gone') { drawBossFx(F); return; }
  const t = B.t; let n = 'j_idle' + (Math.floor(time * 3) % 3), ox = 0, a = 1;
  switch (B.st) {
    case 'drop': case 'leap': n = 'j_leap'; break;
    case 'tele': n = 'j_dash'; ox = Math.sin(time * 60) * 1.5; break;
    case 'land': n = 'j_land'; break;
    case 'taunt': case 'ask': n = 'j_laugh' + (Math.floor(time * 5) % 2); break;
    case 'shield': if (B.laugh > 0) n = 'j_laugh' + (Math.floor(time * 8) % 2); else if (B.t < .5 || bossProg.round > 1) n = 'j_dash'; break;
    case 'tired': n = 'j_hurt2'; ox = Math.sin(time * 9) * 1.2; break;
    case 'dizzy': case 'stun': case 'stunend': case 'hurt': case 'stagewin': n = 'j_hurt' + (Math.floor(t * 4) % 4); ox = Math.sin(time * 50) * 3; break;
    case 'flee': case 'run': n = 'j_dash'; break;
    case 'ship': n = B.t < .6 ? 'j_leap' : (B.f1 ? 'j_laugh' + (Math.floor(time * 7) % 2) : 'j_idle0'); break;
    case 'poof': n = 'j_poof'; a = Math.max(0, 1 - t / .9); break;
  }
  if (B.rage) { const g = ctx.createRadialGradient(B.x + 32, B.y + 40, 6, B.x + 32, B.y + 44, 90); g.addColorStop(0, 'rgba(255,40,40,' + (.28 + .12 * Math.sin(time * 8)) + ')'); g.addColorStop(1, 'rgba(255,40,40,0)'); ctx.fillStyle = g; ctx.fillRect(B.x - 70, B.y - 50, 204, 200); }
  if (B.ship && B.ship.on) drawShip(B.ship.x, B.ship.y);
  ctx.globalAlpha = a;
  if (B.rage && !n.startsWith('j_hurt') && n !== 'j_poof' && A[n]) { const c = bossRedFrame(n), f = A[n], x = Math.round(B.x + B.w / 2 + ox - f[2] / 2), y = Math.round(B.y + B.h + SINK - f[3]); if (B.face > 0) { ctx.save(); ctx.translate(x + f[2], y); ctx.scale(-1, 1); ctx.drawImage(c, 0, 0); ctx.restore(); } else ctx.drawImage(c, x, y); }
  else sprBottom(n, B.x + B.w / 2 + ox, B.y + B.h + SINK, B.face > 0);
  ctx.globalAlpha = 1;
  if (B.shield && B.st !== 'ship' && B.st !== 'hurt' && B.st !== 'poof') drawShield(B);
  for (const w of B.waves) { const px = Math.round(w.x), s = Math.floor(time * 20) % 2; ctx.fillStyle = 'rgba(150,70,255,.55)'; ctx.fillRect(px - 18, GY - 26, 36, 26); ctx.fillStyle = '#b48cff'; ctx.fillRect(px - 12, GY - 20 - s * 2, 24, 20 + s * 2); ctx.fillStyle = '#f0e0ff'; ctx.fillRect(px - 5, GY - 14 - s * 2, 10, 14 + s * 2); }
  // مؤشر الوقت فوق رأسه وهو متعب
  if (B.st === 'tired') { const k = Math.max(0, B.tireT / BOSS_TIRED_S), bx = Math.round(B.x + B.w / 2 - 44), by = Math.round(B.y - 26); ctx.fillStyle = 'rgba(16,33,58,.85)'; ctx.fillRect(bx - 2, by - 2, 92, 14); ctx.fillStyle = k > .35 ? '#4ad06a' : '#e8412c'; ctx.fillRect(bx, by, Math.round(88 * k), 10); text('اقفز! ' + ar(Math.ceil(B.tireT)), B.x + B.w / 2, by - 14, 16, '#fff', 'center', '#10213a'); }
  drawBossFx(F);
}
function drawBossFx(F) {
  for (const r of F.rings) { ctx.globalAlpha = Math.max(0, r.life / r.max); ctx.strokeStyle = r.col; ctx.lineWidth = 2 + 8 * (r.life / r.max); ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * .8, 0, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1;
  for (const s of F.shards) { ctx.globalAlpha = Math.max(0, s.life / s.max); ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.r); ctx.fillStyle = '#bfe9ff'; ctx.beginPath(); ctx.moveTo(0, -s.s); ctx.lineTo(s.s * .7, s.s * .6); ctx.lineTo(-s.s * .7, s.s * .6); ctx.closePath(); ctx.fill(); ctx.restore(); } ctx.globalAlpha = 1;
  for (const b of F.bolts) { ctx.globalAlpha = Math.min(1, b.life / b.max * 1.5); for (const [w, c] of [[9, 'rgba(160,110,255,.5)'], [3, '#fff']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); b.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); } } ctx.globalAlpha = 1;
  if (F.scream > 0 && boss && F.scTxt) { const k = 1 - F.scream / 1.2, B = boss; ctx.globalAlpha = Math.min(1, F.scream * 2); text(F.scTxt, B.x + B.w / 2 + Math.sin(time * 70) * 3, B.y - 56 - k * 30, 28 + k * 10, B.rage ? '#ff6a6a' : '#e6d4ff', 'center', '#2a1442'); ctx.globalAlpha = 1; }
}
function drawBossSpeech() {
  const B = boss; if (!B || !B.speech) return; const t = B.speech.t, w = Math.max(120, t.length * 12 + 30), x = Math.round(Math.max(camX + w / 2 + 8, Math.min(camX + W - w / 2 - 8, B.x + B.w / 2))), y = Math.max(34, Math.round(B.y - 28));
  ctx.globalAlpha = Math.min(1, B.speech.k * 3); ctx.fillStyle = '#2a1442'; ctx.fillRect(x - w / 2 - 2, y - 18, w + 4, 38); ctx.fillStyle = '#f4ecff'; ctx.fillRect(x - w / 2, y - 16, w, 34); ctx.fillStyle = '#f4ecff'; ctx.fillRect(x - 5, y + 18, 10, 6);
  text(t, x, y + 1, 17, '#3a1a5a', 'center', null); ctx.globalAlpha = 1;
}

function drawBossHud() {
  const B = boss, F = bossFx;
  if (F.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(.85, F.flash) + ')'; ctx.fillRect(0, 0, W, H); }
  if (bossBanner) { const k = Math.min(1, bossBanner.t * 2); ctx.globalAlpha = k; ctx.fillStyle = 'rgba(16,33,58,.86)'; ctx.fillRect(W / 2 - 200, 112, 400, 70); ctx.fillStyle = '#ffe27a'; ctx.fillRect(W / 2 - 200, 112, 400, 3); text(bossBanner.a, W / 2, 138, fitSize(bossBanner.a, 26, 380), '#ffe27a', 'center', null); text(bossBanner.b, W / 2, 166, fitSize(bossBanner.b, 17, 380), '#fff', 'center', null); ctx.globalAlpha = 1; }
  if (!B || !B.on || B.st === 'gone' || B.defeated || B.enc === 1) return;
  const y = H - 24; ctx.fillStyle = 'rgba(16,33,58,.82)'; ctx.fillRect(W / 2 - 112, y - 14, 224, 30);
  if (B.enc === 2) { text('جهلان', W / 2 + 108, y, 13, '#ffe27a', 'right', null); for (let i = 0; i < 3; i++) { const x = W / 2 - 96 + i * 26; ctx.fillStyle = '#10213a'; ctx.fillRect(x - 1, y - 8, 22, 17); ctx.fillStyle = i < B.hp ? '#e8412c' : '#4a3a44'; ctx.fillRect(x + 1, y - 6, 18, 13); if (i < B.hp) { ctx.fillStyle = '#ff9a7a'; ctx.fillRect(x + 3, y - 4, 14, 3); } } return; }
  text('الجولة ' + ar(bossProg.round) + ' من ٣', W / 2 + 108, y, 13, '#ffe27a', 'right', null);
  for (let i = 0; i < 3; i++) { const x = W / 2 - 96 + i * 26; ctx.fillStyle = '#10213a'; ctx.fillRect(x - 1, y - 8, 22, 17); ctx.fillStyle = i < bossProg.hit ? '#4ad06a' : '#34506a'; ctx.fillRect(x + 1, y - 6, 18, 13); text(i < bossProg.hit ? '✓' : '', x + 10, y, 12, '#fff', 'center', null); }
  if (B.shield) text('الدرع يحميه', W / 2, 66, 14, '#bfe9ff', 'center', '#10213a');
}
