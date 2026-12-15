/* شهادة «تحدّي الزكاة»: تُرسم على Canvas بمقاس A4 عرضي (٢٠٠٠×١٤١٤) فتُحفظ صورة أو تُطبع بدون خادم.
 * Cert.load(base)   يحمّل الشعارات والخط.
 * Cert.render(canvas, رقم_التصميم، { name, date })  يرسم الشهادة.
 * Cert.academicYear(date) السنة الدراسية: من أغسطس تبدأ سنة جديدة (٢٠٢٦ - ٢٠٢٧، ثم ٢٠٢٧ - ٢٠٢٨ …). */
'use strict';
(function () {
const W = 2000, H = 1414;
const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/\d/g, (d) => AR[d]);
const IMG = {};

function academicYear(d = new Date()) {
  const y = d.getFullYear(), m = d.getMonth(); // أغسطس = 7
  const a = m >= 7 ? y : y - 1;
  return `${ar(a)} - ${ar(a + 1)}`;
}
const dateText = (d = new Date()) => `${ar(d.getDate())} / ${ar(d.getMonth() + 1)} / ${ar(d.getFullYear())}`;

function loadImg(src) { return new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }); }
async function load(base = '') {
  const [inst, club, logo, mark] = await Promise.all(['institute.png', 'club.png', 'logo.webp', 'mark.webp'].map((f) => loadImg(base + 'assets/' + f)));
  Object.assign(IMG, { inst, club, logo, mark });
  try { await document.fonts.load('900 40px Cairo'); await document.fonts.load('600 40px Cairo'); } catch (e) { /* نكمل بخط النظام */ }
}

/* ---------- أدوات الرسم ---------- */
function rnd(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function star8(g, cx, cy, R, r = R * 0.72, rot = 0) {
  g.beginPath();
  for (let k = 0; k < 16; k++) { const a = rot + (k * Math.PI) / 8 - Math.PI / 2, rad = k % 2 ? r : R; g.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); }
  g.closePath();
}
function girih(g, color, alpha, step = 150, line = 2) {
  g.save(); g.strokeStyle = color; g.globalAlpha = alpha; g.lineWidth = line;
  for (let y = -step; y < H + step; y += step) for (let x = -step; x < W + step; x += step) {
    star8(g, x + ((y / step) % 2 ? step / 2 : 0), y, step * 0.5, step * 0.36); g.stroke();
  }
  g.restore();
}
function font(g, size, weight = 800) { g.font = `${weight} ${size}px Cairo, "Segoe UI", Tahoma, sans-serif`; g.direction = 'rtl'; }
function text(g, s, x, y, size, color, o = {}) {
  const { weight = 800, align = 'center', maxW = 0, shadow = null, stroke = null } = o;
  g.save(); font(g, size, weight); g.textAlign = align; g.textBaseline = 'middle';
  let sz = size;
  if (maxW) { while (g.measureText(s).width > maxW && sz > 20) { sz -= 2; font(g, sz, weight); } }
  if (shadow) { g.shadowColor = shadow.c; g.shadowBlur = shadow.b; g.shadowOffsetY = shadow.y || 0; }
  if (stroke) { g.lineJoin = 'round'; g.lineWidth = stroke.w; g.strokeStyle = stroke.c; g.strokeText(s, x, y); }
  g.fillStyle = color; g.fillText(s, x, y); g.restore();
}
function wrap(g, s, size, maxW, weight = 600) {
  font(g, size, weight);
  const words = s.split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  return lines;
}
function fit(g, img, cx, cy, maxW, maxH) { if (!img) return; const k = Math.min(maxW / img.width, maxH / img.height); g.drawImage(img, cx - img.width * k / 2, cy - img.height * k / 2, img.width * k, img.height * k); }
function lin(g, x0, y0, x1, y1, stops) { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => l.addColorStop(o, c)); return l; }
function rad(g, x, y, r0, r1, stops) { const l = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => l.addColorStop(o, c)); return l; }
function sparkle(g, x, y, r, color, alpha = 1) {
  g.save(); g.globalAlpha = alpha; g.fillStyle = color; g.beginPath();
  g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill(); g.restore();
}
function plate(g, cx, cy, r, ring) { // قرص فاتح خلف الشعار على الخلفيات الداكنة
  g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 40; g.shadowOffsetY = 12;
  g.fillStyle = rad(g, cx - r * 0.3, cy - r * 0.4, r * 0.1, r, [[0, '#ffffff'], [1, '#e8f1f7']]); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.restore();
  g.save(); g.lineWidth = 10; g.strokeStyle = ring; g.beginPath(); g.arc(cx, cy, r - 5, 0, 7); g.stroke(); g.restore();
}
function seal(g, cx, cy, R, s) { // ختم الإتمام: حافة مسنّنة ذهبية، قرص ملوّن، إكليل، ٧/٧، وشريطان
  const rib = s.rib || ['#00b7d4', '#f06030'];
  g.save(); g.translate(cx, cy);
  [[-1, 12, rib[0]], [1, -12, rib[1]]].forEach(([d, rot, c]) => { // الشريطان بشق على شكل V
    g.save(); g.rotate((rot * Math.PI) / 180); g.translate(d * R * 0.42, R * 0.35);
    g.fillStyle = c; g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 10; g.shadowOffsetY = 4;
    g.beginPath(); g.moveTo(-R * .3, 0); g.lineTo(R * .3, 0); g.lineTo(R * .3, R * 1.2); g.lineTo(0, R * 0.98); g.lineTo(-R * .3, R * 1.2); g.closePath(); g.fill();
    g.shadowColor = 'transparent'; g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(-R * .3, 0, R * .6, R * .35); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-R * .3, 0, R * .1, R * 1.15); g.restore();
  });
  g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 22; g.shadowOffsetY = 8;
  g.fillStyle = lin(g, -R, -R, R, R, [[0, '#fff3b8'], [.45, '#f2b72f'], [.75, '#c98a14'], [1, '#ffe08a']]);
  g.beginPath(); for (let k = 0; k < 48; k++) { const an = (k / 48) * Math.PI * 2, r = k % 2 ? R * 0.9 : R; g.lineTo(Math.cos(an) * r, Math.sin(an) * r); } g.closePath(); g.fill();
  g.shadowColor = 'transparent';
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, R * 0.8, 0, 7); g.stroke();
  const d = s.disc || ['#1ec8e4', '#0a5d96'];
  g.fillStyle = rad(g, -R * .25, -R * .3, R * .05, R * .78, [[0, d[0]], [1, d[1]]]); g.beginPath(); g.arc(0, 0, R * 0.74, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R * 0.6, 0, 7); g.stroke();
  // سبع نجوم صغيرة = المستويات السبعة
  g.fillStyle = s.leaf || '#ffe9a6';
  for (let k = 0; k < 7; k++) { const an = -Math.PI / 2 + (k * Math.PI * 2) / 7; star8(g, Math.cos(an) * R * 0.62, Math.sin(an) * R * 0.62, R * 0.075, R * 0.05, an); g.fill(); }
  g.restore();
  text(g, '٧ / ٧', cx, cy - R * 0.04, R * 0.46, '#ffffff', { weight: 900, shadow: { c: 'rgba(0,30,70,.55)', b: 6, y: 2 } });
  text(g, 'مستويات', cx, cy + R * 0.3, R * 0.2, 'rgba(255,255,255,.95)', { weight: 800 });
}

/* ---------- النص المشترك ---------- */
const LINE1 = 'نبارك لفقيه الزكاة الطالب';
const LINE3 = (year) => `اجتيازه «تحدّي الزكاة» للعام الدراسي ${year} بتفوّق وإتقان، بعد أن أنهى مستوياته السبعة بتوفيق الله وأثبت فهمه لأحكام الزكاة، سائلين الله أن ينفع بعلمه ويجعله من المسارعين إلى الخيرات.`;
const SIGN = { r: ['منسق قسم العلوم الشرعية', 'الأستاذ محمد الشافعي'], l: ['مدير المعهد الديني الابتدائي', 'الدكتور عبد العزيز السعدي'] };

/* يرسم المحتوى فوق أي خلفية. th: ألوان التصميم */
function content(g, p, th) {
  const year = academicYear(p.date), cx = W / 2;
  // الشعارات الثلاثة
  const topY = th.logoY || 235;
  if (th.plate) { plate(g, cx, topY + 5, 178, th.plateRing); }
  fit(g, IMG.logo, cx, topY + 5, th.plate ? 250 : 320, th.plate ? 260 : 290);
  const sideR = th.side || 215;
  if (th.sidePlate) { [[W - 215, th.sideY || 225], [215, th.sideY || 225]].forEach(([x, y]) => plate(g, x, y, sideR * 0.58, th.plateRing)); }
  fit(g, IMG.inst, W - 215, th.sideY || 225, sideR * (th.sidePlate ? 0.9 : 1), sideR * (th.sidePlate ? 0.9 : 1));
  fit(g, IMG.club, 215, th.sideY || 225, sideR * (th.sidePlate ? 0.9 : 1), sideR * (th.sidePlate ? 0.9 : 1));
  // السنة الدراسية
  const yy = th.yearY || 462;
  g.save(); font(g, 50, 800); const yw = g.measureText(`العام الدراسي ${year}`).width + 110; g.restore();
  g.save(); rr(g, cx - yw / 2, yy - 44, yw, 88, 44); g.fillStyle = th.chip; g.fill(); g.lineWidth = 3; g.strokeStyle = th.chipLine; g.stroke(); g.restore();
  text(g, `العام الدراسي ${year}`, cx, yy + 2, 50, th.chipInk, { weight: 800 });
  // العنوان
  if (th.title) text(g, 'شهادة اجتياز', cx, (th.yearY || 462) + 100, 70, th.titleInk || th.accentSolid, { weight: 900, shadow: th.titleShadow });
  const y1 = (th.yearY || 462) + 190;
  text(g, LINE1, cx, y1, 58, th.sub, { weight: 700 });
  // الاسم
  const name = (p.name || 'اسم الطالب').trim();
  g.save(); font(g, 124, 900); let nz = 124; while (g.measureText(name).width > 1380 && nz > 40) { nz -= 4; font(g, nz, 900); } const nw = g.measureText(name).width; g.restore();
  const ny = y1 + 112;
  text(g, name, cx, ny, nz, th.name, { weight: 900, shadow: th.nameShadow });
  // خط تحت الاسم
  const lw = Math.max(520, nw + 140);
  g.save(); g.strokeStyle = th.line; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx - lw / 2, ny + 74); g.lineTo(cx - 34, ny + 74); g.moveTo(cx + 34, ny + 74); g.lineTo(cx + lw / 2, ny + 74); g.stroke();
  g.fillStyle = th.line; star8(g, cx, ny + 74, 22, 15); g.fill(); g.restore();
  // الفقرة
  const lines = wrap(g, LINE3(year), 44, 1400, 600);
  lines.forEach((l, k) => text(g, l, cx, ny + 142 + k * 62, 44, th.ink, { weight: 600 }));
  // التواقيع
  const sy = 1216;
  [[W - 460, SIGN.r], [460, SIGN.l]].forEach(([x, [role, who]]) => {
    g.save(); g.strokeStyle = th.line; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 230, sy - 56); g.lineTo(x + 230, sy - 56); g.stroke(); g.restore();
    text(g, role, x, sy - 8, 42, th.sub, { weight: 700, maxW: 460 });
    text(g, who, x, sy + 56, 52, th.ink, { weight: 900, maxW: 460 });
  });
  // الختم والتاريخ
  seal(g, cx, 1146, 92, th.seal || {});
  text(g, dateText(p.date), cx, 1288, 30, th.sub, { weight: 700 });
}

/* ---------- تصاميم بألوان شعار تحدّي الزكاة ---------- */
const C = { cyan: '#00c0d8', blue: '#0078a8', navy: '#18487a', deep: '#0b2a4c', orange: '#f06030', amber: '#f09018', yellow: '#ffc82e', green: '#00c090' };
const logoG = (g, x0 = 560, x1 = 1440) => lin(g, x0, 0, x1, 0, [[0, C.blue], [.35, C.cyan], [.65, C.green], [1, C.amber]]);
const logoG2 = (g, x0 = 560, x1 = 1440) => lin(g, x0, 0, x1, 0, [[0, C.cyan], [.4, '#ffffff'], [.7, C.yellow], [1, C.orange]]);
function wm(g, x, y, size, alpha, rot = 0) { // علامة الشعار كخلفية
  const m = IMG.mark; if (!m) return; const k = size / m.width;
  g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = alpha; g.drawImage(m, -m.width * k / 2, -m.height * k / 2, m.width * k, m.height * k); g.restore();
}
function wmTile(g, size, alpha, gap) {
  const m = IMG.mark; if (!m) return; const k = size / m.width;
  g.save(); g.globalAlpha = alpha; let row = 0;
  for (let y = 40; y < H + 100; y += gap * .86, row++) for (let x = (row % 2 ? gap / 2 : 0); x < W + 100; x += gap) g.drawImage(m, x - m.width * k / 2, y - m.height * k / 2, m.width * k, m.height * k);
  g.restore();
}
function frameG(g, inset, w, r, cols) { g.save(); g.strokeStyle = lin(g, 0, 0, W, H, cols); g.lineWidth = w; rr(g, inset, inset, W - 2 * inset, H - 2 * inset, r); g.stroke(); g.restore(); }
const designs = [
  { // ١ سماء التحدي
    name: 'سماء التحدي', desc: 'أبيض مضيء بإطار بألوان الشعار وعلامته كخلفية في الزاوية',
    draw(g, p) {
      g.fillStyle = '#fbfeff'; g.fillRect(0, 0, W, H);
      g.fillStyle = rad(g, 0, 0, 0, 900, [[0, 'rgba(0,192,216,.35)'], [1, 'rgba(0,192,216,0)']]); g.fillRect(0, 0, W, H);
      g.fillStyle = rad(g, W, H, 0, 900, [[0, 'rgba(240,144,24,.28)'], [1, 'rgba(240,144,24,0)']]); g.fillRect(0, 0, W, H);
      wm(g, 300, H - 230, 880, .2, -0.1);
      frameG(g, 44, 14, 46, [[0, C.cyan], [.4, C.green], [.7, C.amber], [1, C.orange]]);
      g.save(); g.strokeStyle = 'rgba(0,120,168,.35)'; g.lineWidth = 3; rr(g, 78, 78, W - 156, H - 156, 30); g.stroke(); g.restore();
      content(g, p, { ink: '#0b2a4c', sub: '#3a6585', name: logoG(g), line: C.cyan, chip: C.navy, chipLine: C.cyan, chipInk: '#fff', title: true, titleInk: C.blue, seal: { disc: ['#1ec8e4', '#0a5d96'], rib: [C.cyan, C.orange] } });
    },
  },
  { // ٢ الأزرق العميق
    name: 'الأزرق العميق', desc: 'كحلي عميق بوهج سماوي ولمسات برتقالية وعلامة كبيرة خلف النص',
    draw(g, p) {
      g.fillStyle = lin(g, 0, 0, W, H, [[0, '#0b2a4c'], [.55, '#12447a'], [1, '#0a6e9a']]); g.fillRect(0, 0, W, H);
      g.fillStyle = rad(g, W * .82, H * .35, 0, 900, [[0, 'rgba(0,192,216,.35)'], [1, 'rgba(0,192,216,0)']]); g.fillRect(0, 0, W, H);
      wm(g, W - 380, H - 420, 1100, .1, .1);
      const r = rnd(8); for (let k = 0; k < 40; k++) sparkle(g, r() * W, r() * H, 8 + r() * 14, '#fff', .35 + r() * .5);
      g.save(); g.shadowColor = 'rgba(240,144,24,.7)'; g.shadowBlur = 22; frameG(g, 46, 8, 40, [[0, C.yellow], [.5, C.orange], [1, C.amber]]); g.restore();
      g.save(); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; rr(g, 76, 76, W - 152, H - 152, 26); g.stroke(); g.restore();
      content(g, p, { plate: true, plateRing: C.amber, sidePlate: true, ink: '#eef8ff', sub: '#9fd6ee', name: logoG2(g), nameShadow: { c: 'rgba(0,0,0,.4)', b: 18, y: 6 }, line: C.amber, chip: 'rgba(255,255,255,.12)', chipLine: C.amber, chipInk: '#ffd66b', title: true, titleInk: C.yellow, seal: { disc: ['#1ec8e4', '#0a5d96'], rib: [C.cyan, C.orange] } });
    },
  },
  { // ٣ الزجاج الملوّن
    name: 'الزجاج الملوّن', desc: 'لوح زجاجي على بقع بألوان الشعار، وعلامة الشعار في زاوية اللوح',
    draw(g, p) {
      g.fillStyle = '#eefaff'; g.fillRect(0, 0, W, H);
      [[220, 160, 720, C.cyan], [W - 140, 250, 640, C.orange], [W * .5, H - 60, 760, C.green], [60, H - 220, 520, C.blue], [W - 380, H - 240, 480, C.yellow]].forEach(([x, y, rr_, c]) => { g.fillStyle = rad(g, x, y, 0, rr_, [[0, c + 'dd'], [1, c + '00']]); g.fillRect(0, 0, W, H); });
      const r = rnd(7); for (let k = 0; k < 40; k++) sparkle(g, r() * W, r() * H, 8 + r() * 16, '#fff', .55 + r() * .4);
      g.save(); g.shadowColor = 'rgba(0,60,110,.3)'; g.shadowBlur = 60; g.shadowOffsetY = 24; rr(g, 90, 70, W - 180, H - 140, 90); g.fillStyle = 'rgba(255,255,255,.66)'; g.fill(); g.restore();
      g.save(); rr(g, 90, 70, W - 180, H - 140, 90); g.clip(); wm(g, 360, H - 250, 760, .26, -.12); g.restore();
      g.save(); rr(g, 90, 70, W - 180, H - 140, 90); g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.95)'; g.stroke(); g.restore();
      content(g, p, { logoY: 245, ink: '#0b2a4c', sub: '#35557f', name: logoG(g), line: C.blue, chip: 'rgba(255,255,255,.8)', chipLine: C.cyan, chipInk: C.navy, title: true, titleInk: C.blue, seal: { disc: ['#1ec8e4', '#0a5d96'], rib: [C.cyan, C.orange] } });
    },
  },
  { // ٤ الشعلة (زوايا حادة)
    name: 'الشعلة', desc: 'مثلثات ملوّنة في الزاويتين بألوان الشعار وعلامة كبيرة في الوسط',
    draw(g, p) {
      g.fillStyle = '#fffdf8'; g.fillRect(0, 0, W, H);
      wm(g, W / 2, H / 2 + 40, 1000, .05);
      const poly = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
      poly(C.blue, [[0, 0], [700, 0], [0, 560]]); poly(C.cyan, [[0, 0], [470, 0], [0, 380]]); poly(C.green, [[0, 0], [250, 0], [0, 200]]);
      poly(C.orange, [[W, H], [W - 700, H], [W, H - 560]]); poly(C.amber, [[W, H], [W - 470, H], [W, H - 380]]); poly(C.yellow, [[W, H], [W - 250, H], [W, H - 200]]);
      g.save(); g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,40,80,.3)'; g.shadowBlur = 40; rr(g, 120, 100, W - 240, H - 200, 40); g.fill(); g.restore();
      g.save(); rr(g, 120, 100, W - 240, H - 200, 40); g.clip(); wm(g, W / 2, H / 2 + 30, 1000, .13); g.restore();
      g.save(); g.strokeStyle = C.deep; g.lineWidth = 6; rr(g, 120, 100, W - 240, H - 200, 40); g.stroke(); g.restore();
      content(g, p, { ink: '#0b2a4c', sub: '#3a6585', name: lin(g, 560, 0, 1440, 0, [[0, C.blue], [.5, C.orange], [1, C.amber]]), line: C.deep, chip: C.deep, chipLine: C.amber, chipInk: C.yellow, title: true, titleInk: C.green, side: 190, seal: { disc: ['#ff8a4a', '#d83f1a'], rib: [C.blue, C.green], leaf: '#fff3c8' } });
    },
  },
  { // ٥ ليل الشعار (نمط متكرر)
    name: 'ليل الشعار', desc: 'خلفية داكنة بنمط متكرر من علامة الشعار وإطار نيون سماوي برتقالي',
    draw(g, p) {
      g.fillStyle = lin(g, 0, 0, W, H, [[0, '#071a33'], [.6, '#0c3160'], [1, '#08506e']]); g.fillRect(0, 0, W, H);
      wmTile(g, 120, .07, 200);
      g.fillStyle = rad(g, W / 2, 500, 0, 900, [[0, 'rgba(0,192,216,.3)'], [1, 'rgba(0,192,216,0)']]); g.fillRect(0, 0, W, H);
      const neon = (c, w, inset, r_) => { g.save(); g.shadowColor = c; g.shadowBlur = 28; g.strokeStyle = c; g.lineWidth = w; rr(g, inset, inset, W - 2 * inset, H - 2 * inset, r_); g.stroke(); g.restore(); };
      neon(C.cyan, 6, 46, 36); neon(C.orange, 4, 76, 24);
      content(g, p, { plate: true, plateRing: C.cyan, sidePlate: true, ink: '#eaf6ff', sub: '#8fd6f0', name: logoG2(g), nameShadow: { c: 'rgba(0,192,216,.7)', b: 28 }, line: C.orange, chip: 'rgba(0,192,216,.14)', chipLine: C.cyan, chipInk: '#9af0ff', title: true, titleInk: C.amber, titleShadow: { c: 'rgba(240,96,48,.8)', b: 22 }, seal: { disc: ['#1ec8e4', '#0a5d96'], rib: [C.cyan, C.orange] } });
    },
  },
  { // ٦ الأخضر المشرق
    name: 'الأخضر المشرق', desc: 'تدرج أخضر فيروزي منعش وعلامة الشعار كبيرة في الزاوية العلوية',
    draw(g, p) {
      g.fillStyle = lin(g, 0, 0, W, H, [[0, '#00a8c0'], [.5, '#00b894'], [1, '#2ed07a']]); g.fillRect(0, 0, W, H);
      wm(g, W - 120, 120, 1100, .22, .15);
      g.fillStyle = rad(g, 200, H - 100, 0, 800, [[0, 'rgba(255,200,46,.45)'], [1, 'rgba(255,200,46,0)']]); g.fillRect(0, 0, W, H);
      g.save(); g.shadowColor = 'rgba(0,60,50,.35)'; g.shadowBlur = 50; g.shadowOffsetY = 18; rr(g, 100, 80, W - 200, H - 160, 50); g.fillStyle = 'rgba(255,255,255,.93)'; g.fill(); g.restore();
      g.save(); rr(g, 100, 80, W - 200, H - 160, 50); g.clip(); wm(g, W - 220, 200, 800, .1, .15); g.restore();
      g.save(); g.strokeStyle = C.orange; g.lineWidth = 7; rr(g, 128, 108, W - 256, H - 216, 34); g.stroke(); g.restore();
      content(g, p, { side: 200, ink: '#0b3a3a', sub: '#2f6a68', name: lin(g, 560, 0, 1440, 0, [[0, C.blue], [.5, C.green], [1, C.orange]]), line: C.orange, chip: '#0a6a66', chipLine: C.yellow, chipInk: '#fff', title: true, titleInk: '#0a8a70', seal: { disc: ['#2ed07a', '#087a62'], rib: [C.blue, C.orange] } });
    },
  },
  { // ٧ الأفق الأنيق
    name: 'الأفق الأنيق', desc: 'رسمي هادئ: كحلي وأحمر شعار المعهد مع لمسات الشعار',
    draw(g, p) {
      g.fillStyle = lin(g, 0, 0, 0, H, [[0, '#fffdf7'], [1, '#f3f8fb']]); g.fillRect(0, 0, W, H);
      girih(g, '#0078a8', .07, 170, 2);
      wm(g, W / 2, H / 2 + 60, 1050, .1);
      g.save(); g.strokeStyle = C.deep; g.lineWidth = 12; rr(g, 46, 46, W - 92, H - 92, 10); g.stroke(); g.strokeStyle = C.amber; g.lineWidth = 4; rr(g, 74, 74, W - 148, H - 148, 6); g.stroke(); g.restore();
      [[74, 74], [W - 74, 74], [74, H - 74], [W - 74, H - 74]].forEach(([x, y], k) => { g.fillStyle = [C.cyan, C.green, C.orange, C.amber][k]; star8(g, x, y, 46, 32); g.fill(); g.fillStyle = C.deep; star8(g, x, y, 18, 12); g.fill(); });
      content(g, p, { ink: '#0b2a4c', sub: '#4a6a85', name: lin(g, 560, 0, 1440, 0, [[0, C.deep], [.5, C.blue], [1, C.deep]]), line: C.amber, chip: C.deep, chipLine: C.amber, chipInk: '#ffe08a', title: true, titleInk: C.deep, seal: { disc: ['#2a6aa8', '#0b2a4c'], rib: [C.blue, C.orange] } });
    },
  },
  { // ٨ الدوائر
    name: 'الدوائر', desc: 'حلقات متدرجة من الزاويتين بألوان الشعار وعلامته في زاوية',
    draw(g, p) {
      g.fillStyle = '#fbfeff'; g.fillRect(0, 0, W, H);
      const ring = (x, y, r0, cols) => cols.forEach((c, k) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r0 - k * 105, 0, 7); g.fill(); });
      ring(0, 0, 620, [C.deep, C.blue, C.cyan, C.green, '#9fe9d0']); ring(W, H, 620, [C.orange, C.amber, C.yellow, '#ffe9a0', '#fff6d0']);
      g.save(); g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,40,80,.25)'; g.shadowBlur = 40; rr(g, 110, 90, W - 220, H - 180, 44); g.fill(); g.restore();
      g.save(); rr(g, 110, 90, W - 220, H - 180, 44); g.clip(); wm(g, W - 300, H - 280, 820, .16, -.1); g.restore();
      content(g, p, { side: 190, ink: '#0b2a4c', sub: '#3a6585', name: logoG(g), line: C.cyan, chip: C.navy, chipLine: C.cyan, chipInk: '#fff', title: true, titleInk: C.blue, seal: { disc: ['#1ec8e4', '#0a5d96'], rib: [C.cyan, C.orange] } });
    },
  },
];

function render(canvas, index, p = {}) {
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  g.lineJoin = 'round';
  designs[((index % designs.length) + designs.length) % designs.length].draw(g, { name: p.name || '', date: p.date || new Date() });
  return canvas;
}

globalThis.Cert = { load, render, designs, academicYear, W, H };
})();
