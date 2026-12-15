'use strict';
/* نهاية القصة: عودة للصف ← الشكر (الكريدت) ← «أنهيت اللعبة بنجاح» ← الواجهة */
// أسماء أساتذة قسم العلوم الشرعية للشكر (أضف الأسماء هنا)
const CREDITS_TEACHERS = [];
const FIN_LINES = [
  ['الأستاذ نور الدين', 'الحمد لله على السلامة يا أبنائي.. والآن نكمل درسنا!'],
  ['الأستاذ نور الدين', 'تذكّروا دائماً: العلم نور، والعلم يهزم الجهل.'],
  ['التلاميذ', 'نعم يا أستاذ! نحن مستعدون!']
];
const CREDITS = [
  ['logos'],
  ['title', 'سوبر ثابت'], ['sub', 'الحلقة الأولى'], ['gap', 30],
  ['role', 'إشراف'], ['name', 'المدير المساعد الأستاذ عبد الله الحسيني'], ['gap', 26],
  ['role', 'إعداد وبرمجة'], ['name', 'الأستاذ محمد الشافعي'], ['gap', 26],
  ['role', 'شكر وتقدير'], ['name', 'لمدير المعهد الديني الابتدائي'], ['name', 'الدكتور عبد العزيز السعدي'], ['gap', 26],
  ...(CREDITS_TEACHERS.length ? [['role', 'شكراً لأساتذة قسم العلوم الشرعية'], ...CREDITS_TEACHERS.map(n => ['name', n]), ['gap', 26]] : []),
  ['role', 'شكر جميع طلبة المعهد الديني'], ['name', 'على مساهماتهم وأفكارهم'], ['gap', 30],
  ['sub', 'العلم يهزم الجهل'], ['gap', 20], ['logos']
];
const LOGOS = { school: new Image(), club: new Image() };
LOGOS.school.src = 'assets/logo_school.png?v=20'; LOGOS.club.src = 'assets/logo_club.png?v=20';
let finT = 0, finI = 0, crY = 0, crSpeed = 1, finBG = null, sucT = 0;
function startFinale() {
  state = 'finale'; finT = 0; finI = 0; lock = false;
  if (!finBG) finBG = BG.build(W, 'class');
  particles = []; sfx.ok();
}
function stepFinale(dt) {
  if (state === 'finale') {
    finT += dt; if (finT >= 4.2) { finT = 0; finI++; if (finI >= FIN_LINES.length && !trans) { finI = FIN_LINES.length - 1; startTrans(() => { state = 'credits'; crY = H + 10; crSpeed = 1; }, .8); } }
  } else if (state === 'credits') {
    crY -= 34 * (crSpeed > 1 ? 4 : 1) * dt; if (crY + creditsHeight() < 30 && !trans) startTrans(() => { state = 'success'; sucT = 0; sfx.ok(); }, .8);
  } else if (state === 'success') {
    sucT += dt; if (Math.random() < .4) particles.push({ x: Math.random() * W, y: -10, vx: (Math.random() - .5) * 40, vy: 80 + Math.random() * 90, life: 4, max: 4, s: 5, col: ['#ffd24a', '#ff7a7a', '#7ad4ff', '#9bf08a', '#fff'][Math.floor(Math.random() * 5)], g: 0 });
  }
  for (const p of particles) { p.life -= dt; p.y += p.vy * dt; p.x += p.vx * dt; } particles = particles.filter(p => p.life > 0);
}
function finalePress() {
  if (state === 'credits') crSpeed = 4;
  else if (state === 'success' && sucT > 1.2) finishGame();
}
function finaleRelease() { crSpeed = 1; }
function creditsHeight() { let h = 0; for (const it of CREDITS) h += itemH(it); return h; }
function itemH(it) { return it[0] === 'logos' ? 90 : it[0] === 'title' ? 56 : it[0] === 'sub' ? 34 : it[0] === 'role' ? 32 : it[0] === 'name' ? 34 : it[1]; }
function drawChair(cx, y) { ctx.fillStyle = '#7a4a26'; ctx.fillRect(cx - 24, y - 36, 48, 40); ctx.fillStyle = '#935c32'; ctx.fillRect(cx - 24, y - 36, 48, 4); }
function drawDesk(cx, y) {
  ctx.fillStyle = '#d8a060'; ctx.fillRect(cx - 44, y, 88, 9); ctx.fillStyle = '#f0c48a'; ctx.fillRect(cx - 44, y, 88, 3);
  ctx.fillStyle = '#a8683a'; ctx.fillRect(cx - 40, y + 9, 80, 50); ctx.fillStyle = '#8a5028'; ctx.fillRect(cx - 40, y + 9, 80, 4); ctx.fillStyle = '#6a3c1c'; ctx.fillRect(cx - 40, y + 55, 80, 4);
}
function drawBoardLogos() {
  ctx.fillStyle = '#1f4a3a'; ctx.fillRect(221, 58, 198, 98); ctx.fillStyle = '#2a6a52'; ctx.fillRect(221, 58, 198, 4);
  for (const [img, x] of [[LOGOS.club, 228], [LOGOS.school, 338]]) {
    ctx.fillStyle = 'rgba(255,250,236,.95)'; ctx.beginPath(); ctx.arc(x + 37, 107, 38, 0, 7); ctx.fill();
    if (img.complete && img.naturalWidth) { ctx.imageSmoothingEnabled = true; ctx.drawImage(img, x + 3, 73, 68, 68); ctx.imageSmoothingEnabled = false; }
  }
  ctx.fillStyle = '#e8f0e8'; ctx.fillRect(304, 100, 30, 3); ctx.fillRect(312, 108, 14, 3);
}
function drawClassFinale() {
  BG.use(finBG); BG.draw(ctx, 0, time); drawBoardLogos();
  const F = 304, K = 2.3, tk = Math.floor(time * 3) % 2, line = FIN_LINES[Math.min(finI, FIN_LINES.length - 1)], kidsTalk = line[0] === 'التلاميذ';
  // المعلم واقف أمام السبورة يشرح
  blitS(line[0] === 'الأستاذ نور الدين' && tk ? 'te_talk0' : 'te_idle' + (Math.floor(time * 2) % 2), 320, F - 4, K, false);
  // الطلبة جالسون: المكتب يغطي النصف السفلي من الجسم
  const row = [['ka', 55, false], ['kb', 140, false], ['T', 230, false], ['kc', 420, true], ['ka', 510, true], ['kb', 592, true]], dy = 248;
  row.forEach(([k, x, fl], i) => {
    const hp = kidsTalk ? -Math.abs(Math.sin(time * 7 + i)) * 10 : 0; drawChair(x, dy);
    blitS(k === 'T' ? (P && P.big ? 'b_idle' : 's_idle') : k + (kidsTalk ? '_cheer' : '_idle'), x, F + hp, K, fl); drawDesk(x, dy);
  });
  ctx.fillStyle = 'rgba(12,24,52,.9)'; ctx.fillRect(30, 304, W - 60, 48); ctx.fillStyle = '#ffe27a'; ctx.fillRect(30, 304, W - 60, 2);
  text(line[0], W - 46, 317, 12, '#ffe27a', 'right', null); text(line[1], W / 2, 336, fitSize(line[1], line[1].length > 40 ? 15 : 17, 540), '#fff', 'center', null);
}
function drawCredits() {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0c1a3a'); g.addColorStop(1, '#1a3a6a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { const a = .3 + .7 * Math.abs(Math.sin(time * 1.2 + i)); ctx.globalAlpha = a; ctx.fillRect((i * 97) % W, (i * 53 + 11) % H, 2, 2); } ctx.globalAlpha = 1;
  let y = crY;
  for (const it of CREDITS) {
    const h = itemH(it), cy = y + h / 2;
    if (cy > -40 && cy < H + 40) {
      if (it[0] === 'logos') for (const [img, x] of [[LOGOS.club, W / 2 - 90], [LOGOS.school, W / 2 + 10]]) { ctx.fillStyle = 'rgba(255,250,236,.95)'; ctx.beginPath(); ctx.arc(x + 40, cy, 40, 0, 7); ctx.fill(); if (img.complete && img.naturalWidth) { ctx.imageSmoothingEnabled = true; ctx.drawImage(img, x + 4, cy - 36, 72, 72); ctx.imageSmoothingEnabled = false; } }
      else if (it[0] === 'title') text(it[1], W / 2, cy, 44, '#ffe27a', 'center', '#5a3a08');
      else if (it[0] === 'sub') text(it[1], W / 2, cy, 22, '#cfe6ff', 'center', null);
      else if (it[0] === 'role') text(it[1], W / 2, cy, 19, '#ffe27a', 'center', null);
      else if (it[0] === 'name') text(it[1], W / 2, cy, fitSize(it[1], 24, 560), '#fff', 'center', null);
    }
    y += h;
  }
  ctx.fillStyle = 'rgba(12,26,58,.92)'; ctx.fillRect(0, H - 26, W, 26);
  if (crSpeed === 1) text('اضغط مطوّلاً للتسريع', W / 2, H - 14, 12, 'rgba(255,255,255,.55)', 'center', null);
}
function drawSuccess() {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3b8fe0'); g.addColorStop(1, '#88cbf6'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (const p of particles) { ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x), Math.round(p.y), 5, 5); }
  const k = Math.min(1, sucT / .6), pop = 1 + (1 - k) * .4;
  ctx.save(); ctx.translate(W / 2, 90); ctx.scale(pop, pop); text('أنهيت اللعبة بنجاح!', 0, 0, 46, '#fff', 'center', '#17304f'); ctx.restore();
  text('سوبر ثابت · الحلقة الأولى', W / 2, 140, 24, '#17304f', 'center', null);
  blitS('b_win' + (Math.floor(time * 6) % 2), W / 2, 326, 2.0, false);
  if (sucT > 1.2) text('اضغط للمتابعة', W / 2, 344, 16, '#17304f', 'center', null);
}
function drawFinale() { if (state === 'finale') drawClassFinale(); else if (state === 'credits') drawCredits(); else drawSuccess(); }
