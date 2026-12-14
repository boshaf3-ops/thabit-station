/* شاشات «مغامرة حاسبة الزكاة»: البداية ← المقدمة ← الخريطة ← التتويج */
(function () {
'use strict';
window.thabitBusy = () => false; // البداية والخريطة تتحدّث بأمان، والتقدّم محفوظ
const Z = window.ZG;
const { WORLDS, SIZE, FIRST, MAX_STARS, ar, nStars, el } = Z;
const $ = (s) => document.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const img = {};
const load = (name) => new Promise((ok) => {
  const i = new Image();
  i.onload = i.onerror = () => ok();
  i.src = `assets/px/${name}.png`;
  img[name] = i;
});
const ready = Promise.all(['hero', 'house', 'sheep', 'cow', 'camel', 'gold', 'silver', 'cash', 'sack', 'tree', 'palm', 'rock', 'crystal', 'shop', 'castle', 'well',
  'crop-wheat', 'crop-barley', 'crop-rice', 'crop-dates', 'crop-grape'].map(load));

/* ---------- أماكن الخريطة (بوحدة البكسل) ---------- */
const W = 192, STEP = 42, TOP = 80, BOTTOM = 56;
const bandH = (w) => (SIZE[w] + 1) * STEP;            // ارتفاع العالم حسب عدد مراحله
const below = (w) => SIZE.slice(0, w + 1).reduce((s, _, k) => s + bandH(k), 0);
const H = TOP + below(SIZE.length - 1) + BOTTOM;
const bandY = (w) => H - BOTTOM - below(w);           // أعلى العالم
const WHERE = SIZE.flatMap((n, w) => Array.from({ length: n }, (_, i) => ({ w, i }))); // رقم العالم والمرحلة لكل نقطة
const ZIG = [50, 142, 66, 130, 54, 138];
const NODES = WHERE.map(({ w, i }) => ({ x: w % 2 ? W - ZIG[i] : ZIG[i], y: bandY(w) + bandH(w) - 36 - i * STEP }));
const START = { x: 96, y: H - 18 };
const CASTLE = { x: 96, y: 66 };

// الطريق: نقاط متتالية بخطوط مستقيمة (فوق وتحت، يمين ويسار)
const ROUTE = [START];
const INDEX = []; // مكان كل مرحلة داخل الطريق
const corner = (b) => {
  const a = ROUTE[ROUTE.length - 1];
  const mid = Math.round((a.y + b.y) / 2);
  if (a.x !== b.x) ROUTE.push({ x: a.x, y: mid }, { x: b.x, y: mid });
  ROUTE.push({ x: b.x, y: b.y });
};
NODES.forEach((n, k) => {
  const { w, i } = WHERE[k];
  if (i === 0 && w) corner({ x: 96, y: bandY(w - 1) }); // البوابة
  corner(n);
  INDEX[k] = ROUTE.length - 1;
});
corner(CASTLE);
const routeAt = (at) => (at < 0 ? 0 : at >= NODES.length ? ROUTE.length - 1 : INDEX[at]);

/* ---------- رسم الأرض ---------- */
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const THEMES = {
  silver: { a: '#cdd9ea', b: '#c2cfe2', deco: ['crystal', 'crystal', 'rock', 'silver'] },
  gold: { a: '#f2d58c', b: '#eac977', deco: ['palm', 'rock', 'gold', 'palm'] },
  money: { a: '#cbc3da', b: '#bfb6d0', deco: ['shop', 'cash', 'shop', 'tree'] },
  zuru: { a: '#c99a62', b: '#bd8d56', deco: ['crop-wheat', 'crop-barley', 'crop-rice', 'crop-dates', 'crop-grape', 'sack', 'well'] },
  anaam: { a: '#9fd06f', b: '#93c562', deco: ['sheep', 'cow', 'camel', 'tree', 'sheep'] },
};
const nearRoute = (x, y, r) => ROUTE.some((b, k) => {
  if (!k) return false;
  const a = ROUTE[k - 1];
  return x > Math.min(a.x, b.x) - r && x < Math.max(a.x, b.x) + r && y > Math.min(a.y, b.y) - r && y < Math.max(a.y, b.y) + r;
});
const movers = []; // حيوانات تتحرك فوق الخريطة

function paint(g) {
  seed = 7;
  movers.length = 0;
  const tiles = (y0, h, a, b) => {
    for (let y = y0; y < y0 + h; y += 8) {
      for (let x = 0; x < W; x += 8) {
        g.fillStyle = ((x + y) / 8) % 2 ? a : b;
        g.fillRect(x, y, 8, 8);
        if (rnd() < 0.16) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 2, y + 3, 2, 1); }
        if (rnd() < 0.12) { g.fillStyle = 'rgba(29,26,46,.16)'; g.fillRect(x + 4, y + 5, 2, 2); }
      }
    }
  };
  tiles(0, TOP, '#8fd8ec', '#86d0e6');
  g.fillStyle = '#9fd06f';
  g.fillRect(0, 56, W, TOP - 56);
  tiles(H - BOTTOM, BOTTOM, '#9fd06f', '#93c562');
  WORLDS.forEach((world, w) => {
    const theme = THEMES[world.id];
    const y0 = bandY(w);
    tiles(y0, bandH(w), theme.a, theme.b);
    // حدود العالم: سور بين العوالم
    for (let x = 0; x < W; x += 12) {
      if (Math.abs(x + 4 - 96) < 14) continue;
      g.fillStyle = '#1d1a2e';
      g.fillRect(x + 1, y0 - 5, 10, 11);
      g.fillStyle = '#9a6234';
      g.fillRect(x + 2, y0 - 4, 8, 9);
      g.fillStyle = '#c58a52';
      g.fillRect(x + 2, y0 - 4, 8, 2);
    }
  });
  // بركة وقناة ماء
  const water = (x, y, w, h) => {
    g.fillStyle = '#2f7fb0';
    g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle = '#5fc0ea';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#c4ecfb';
    for (let k = 0; k < (w * h) / 60; k++) g.fillRect(x + 1 + Math.floor(rnd() * (w - 5)), y + 1 + Math.floor(rnd() * (h - 2)), 3, 1);
  };
  water(4, bandY(0) + 60, 26, 20);
  water(150, bandY(3) + 128, 36, 14);

  // الطريق
  const road = (size, color) => {
    g.fillStyle = color;
    ROUTE.forEach((b, k) => {
      if (!k) return;
      const a = ROUTE[k - 1];
      g.fillRect(Math.min(a.x, b.x) - size / 2, Math.min(a.y, b.y) - size / 2, Math.abs(a.x - b.x) + size, Math.abs(a.y - b.y) + size);
    });
  };
  road(14, '#8a6a3c');
  road(10, '#f6e3b4');
  g.fillStyle = '#d9bd83';
  ROUTE.forEach((b, k) => {
    if (!k) return;
    const a = ROUTE[k - 1];
    const len = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    for (let d = 4; d < len; d += 9) g.fillRect(Math.round(a.x + ((b.x - a.x) * d) / len) - 1, Math.round(a.y + ((b.y - a.y) * d) / len) - 1, 2, 2);
  });

  // الزينة: بعيد عن الطريق والمراحل واللوحات
  const taken = [];
  const free = (x, y, w, h) => x >= 1 && x + w <= W - 1 && !nearRoute(x + w / 2, y + h / 2, Math.max(w, h) / 2 + 9)
    && NODES.every((n) => Math.hypot(n.x - x - w / 2, n.y - y - h / 2) > 20 + w / 3)
    && taken.every((t) => x + w < t[0] || x > t[0] + t[2] || y + h < t[1] || y > t[1] + t[3]);
  WORLDS.forEach((world, w) => {
    const theme = THEMES[world.id];
    const y0 = bandY(w);
    taken.push([60, y0 + 4, 72, 24]); // لوحة اسم العالم
    let placed = 0;
    for (let tries = 0; tries < 800 && placed < Math.round(bandH(w) / 13); tries++) {
      const name = theme.deco[placed % theme.deco.length];
      const sprite = img[name];
      const sw = sprite.width, sh = sprite.height;
      if (!sw) break;
      const x = Math.floor(rnd() * (W - sw)), y = y0 + 8 + Math.floor(rnd() * (bandH(w) - sh - 14));
      if (!free(x, y, sw, sh)) continue;
      taken.push([x, y, sw, sh]);
      placed++;
      if (['sheep', 'cow', 'camel'].includes(name)) movers.push({ name, x, y, phase: rnd() * 6 });
      else g.drawImage(sprite, x, y);
    }
  });
  g.drawImage(img.castle, CASTLE.x - 24, 8);
  g.drawImage(img.house, 130, H - 46);
  [[8, 20], [30, 30], [146, 26], [168, 14], [8, H - 30], [40, H - 36]].forEach(([x, y]) => g.drawImage(img.tree, x, y));
}

/* ---------- الشخصية والمشي ---------- */
const hero = { x: START.x, y: START.y, walking: false };
let back = null;
let raf = 0;
function frame(time) {
  const g = $('#ground').getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(back, 0, 0);
  movers.forEach((m) => g.drawImage(img[m.name], m.x, m.y - (Math.sin(time / 320 + m.phase) > 0.4 ? 1 : 0)));
  const step = hero.walking ? 1 + (Math.floor(time / 130) % 2) : 0;
  g.fillStyle = 'rgba(29,26,46,.3)';
  g.fillRect(Math.round(hero.x) - 6, Math.round(hero.y) + 3, 12, 3);
  const bounce = !hero.walking && Math.sin(time / 260) > 0.6 ? 1 : 0;
  g.drawImage(img.hero, step * 16, 0, 16, 22, Math.round(hero.x) - 8, Math.round(hero.y) - 19 - bounce, 16, 22);
  raf = requestAnimationFrame(frame);
}

const scale = () => $('#ground').getBoundingClientRect().width / W;
function follow(smooth) {
  const top = $('#ground').getBoundingClientRect().top + scrollY;
  scrollTo({ top: top + hero.y * scale() - innerHeight * 0.55, behavior: smooth ? 'smooth' : 'instant' });
}
const place = (at) => { const p = ROUTE[routeAt(at)]; hero.x = p.x; hero.y = p.y; };

let walkId = 0;
function walk(from, to) {
  const id = ++walkId;
  const a = routeAt(from), b = routeAt(to);
  const points = a <= b ? ROUTE.slice(a, b + 1) : ROUTE.slice(b, a + 1).reverse();
  const lengths = points.slice(1).map((p, k) => Math.hypot(p.x - points[k].x, p.y - points[k].y));
  const length = lengths.reduce((s, l) => s + l, 0);
  if (!length || still) { place(to); follow(); return Promise.resolve(); }
  const duration = Math.min(2600, (length / 110) * 1000);
  const t0 = performance.now();
  hero.walking = true;
  return new Promise((done) => {
    const tick = () => {
      if (id !== walkId) return;
      let d = Math.min(1, (performance.now() - t0) / duration) * length;
      const end = d >= length;
      let k = 0;
      while (k < lengths.length - 1 && d > lengths[k]) d -= lengths[k++];
      const r = lengths[k] ? Math.min(1, d / lengths[k]) : 1;
      hero.x = points[k].x + (points[k + 1].x - points[k].x) * r;
      hero.y = points[k].y + (points[k + 1].y - points[k].y) * r;
      follow();
      if (end) { hero.walking = false; done(); } else setTimeout(tick, 16);
    };
    tick();
  });
}

/* ---------- لوحات الخريطة ---------- */
const pct = (x, y) => `left:${(x / W) * 100}%;top:${(y / H) * 100}%`;
const star = (on) => `<img src="assets/px/${on ? 'star' : 'star-off'}.png" alt="">`;

// أول مرحلة مفتوحة ما عدّاها
const frontier = () => WHERE.findIndex(({ w, i }) => {
  return Z.levelOpen(w, i) && !Z.passed(w, i);
});

function why(w, i) {
  if (!Z.worldOpen(w)) {
    const world = WORLDS[w];
    if (!Z.worldDone(w - 1)) return `عدّ كل مراحل ${WORLDS[w - 1].name} أول.`;
    return `بوابة ${world.name} تبي ${nStars(world.gate)}، وعندك ${ar(Z.totalStars())}. أعد أي مرحلة واجمع نجوم أكثر.`;
  }
  return `عدّ المرحلة ${ar(i)} أول.`;
}

let toastTimer = 0;
function toast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 4200);
}

function sheet(html) {
  const s = $('#sheet');
  s.innerHTML = `<div class="card" role="dialog" aria-modal="true">${html}<button class="close">إغلاق</button></div>`;
  s.hidden = false;
  s.querySelector('.close').onclick = () => { s.hidden = true; };
  s.onclick = (e) => { if (e.target === s) s.hidden = true; };
  s.querySelector('.btn, .close').focus({ preventScroll: true });
}

function levelSheet(k) {
  const { w, i } = WHERE[k];
  const world = WORLDS[w];
  const pts = Z.best(w, i);
  sheet(`<p>${world.name}، المرحلة ${ar(i + 1)} <em class="tier ${Z.tier(w, i) === 'صعب' ? 'hard' : ''}">${Z.tier(w, i)}</em></p>
    <h2>${world.levels[i].title}</h2>
    <span class="stars" role="img" aria-label="${ar(Z.stars(pts))} من ٣ نجوم">${[1, 2, 3].map((n) => star(n <= Z.stars(pts))).join('')}</span>
    <p>${pts ? `أحسن نتيجة: ${ar(pts)} من ٥٠` : '٥ مسائل، وتعدّي بثلاث إجابات صحيحة'}</p>
    <p class="small">تلميحاتك: ${ar(Z.hintsLeft())}، وكل ٧ نجوم تعطيك وحدة</p>
    <a class="btn" href="${world.page}.html#world=${world.id}&level=${i + 1}">ادخل المرحلة</a>`);
}

function spots() {
  const next = frontier();
  const nodes = NODES.map((n, k) => {
    const { w, i } = WHERE[k];
    const open = Z.levelOpen(w, i);
    const cls = !open ? 'locked' : Z.passed(w, i) ? 'done' : k === next ? 'now' : '';
    const got = Z.stars(Z.best(w, i));
    return `<button class="spot ${cls}" data-k="${k}" style="${pct(n.x, n.y)}" aria-label="${WORLDS[w].name}، المرحلة ${ar(i + 1)}${open ? `، ${ar(got)} من ٣ نجوم` : '، مقفلة'}">${open ? ar(i + 1) : '<img src="assets/px/lock.png" alt="">'}${open ? `<span class="stars" aria-hidden="true">${[1, 2, 3].map((s) => star(s <= got)).join('')}</span>` : ''}</button>`;
  }).join('');
  const signs = WORLDS.map((world, w) => `<div class="sign" style="${pct(96, bandY(w) + 8)}">${world.name}<small>${ar(Z.worldStars(w))}/${ar(SIZE[w] * 3)}</small></div>`).join('');
  const gates = WORLDS.slice(1).map((world, k) => {
    const w = k + 1;
    const open = Z.worldOpen(w);
    return `<div class="gate ${open ? 'open' : ''}" style="top:${((bandY(k)) / H) * 100}%">${open ? 'البوابة مفتوحة' : `<img src="assets/px/lock.png" alt="">تبي ${ar(world.gate)} <img src="assets/px/star.png" alt="نجمة">`}</div>`;
  }).join('');
  const end = Z.finished() ? `<a class="sign" style="${pct(96, 72)}" href="#win">استلم كأسك</a>` : `<div class="sign" style="${pct(96, 72)}">النهاية</div>`;
  $('#spots').innerHTML = signs + gates + nodes + end;
  $('#stars').textContent = `${ar(Z.totalStars())} / ${ar(MAX_STARS)}`;
  $('#hints').textContent = ar(Z.hintsLeft());
}

const savedAt = () => { const at = Z.read(Z.POS).at; return Number.isInteger(at) ? Math.max(-1, Math.min(NODES.length, at)) : -1; };
const setAt = (at) => Z.write(Z.POS, { ...Z.read(Z.POS), at });

async function goTo(k) {
  const { w, i } = WHERE[k];
  if (!Z.levelOpen(w, i)) { toast(why(w, i)); return; }
  $('#toast').hidden = true;
  const from = savedAt();
  setAt(k);
  await walk(from, k);
  if (!$('#map').hidden) levelSheet(k);
}

$('#ground').height = H;

async function showMap() {
  show('map');
  await ready;
  if ($('#map').hidden) return;
  back = document.createElement('canvas');
  back.width = W;
  back.height = H;
  paint(back.getContext('2d'));
  spots();
  const from = savedAt();
  // وين يوقف البطل: المرحلة الجاية، أو عند البوابة المقفلة، أو القلعة
  const done = Z.finished();
  const next = frontier();
  const lastPassed = WHERE.reduce((last, { w, i }, k) => (Z.passed(w, i) ? k : last), -1);
  const crowned = !!Z.read(Z.POS).won;
  const to = done ? (crowned ? from : NODES.length) : next >= 0 ? next : lastPassed;
  place(from);
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(frame);
  follow();
  if (from !== to) {
    setAt(to);
    await walk(from, to);
    if ($('#map').hidden) return;
    if (done) { Z.write(Z.POS, { at: to, won: 1 }); location.hash = 'win'; return; }
    if (next >= 0) levelSheet(next); // وصل، نعرض له المرحلة
  }
  if (!done && next < 0 && lastPassed >= 0) {
    toast(why(WHERE[lastPassed].w + 1, 0));
  }
}

/* ---------- الشاشات ---------- */
let introTimer = 0;
function show(id) {
  clearTimeout(introTimer);
  walkId++;
  hero.walking = false;
  if (id !== 'map') cancelAnimationFrame(raf);
  document.querySelectorAll('.screen').forEach((s) => { s.hidden = s.id !== id; });
  $('#sheet').hidden = true;
  $('#toast').hidden = true;
  document.querySelectorAll('.confetti').forEach((c) => c.remove());
  if (id !== 'map') scrollTo(0, 0);
}

function showTitle() {
  show('title');
  const has = Object.keys(Z.read('thabit.zakat.game')).length > 0;
  $('#start').textContent = has ? 'كمّل المغامرة' : 'المغامرة';
  $('#fresh').hidden = !has;
}

function showTrain() {
  show('train');
}

function showIntro() {
  // نعيد تشغيل الحركات من أولها
  const intro = $('#intro');
  intro.replaceWith(intro.cloneNode(true));
  show('intro');
  window.pixelText($('#zword'), 'الزكاة', 30, '#f6bd2c', '#1d1a2e');
  $('#skip').onclick = $('#go').onclick = () => { location.hash = 'map'; };
  introTimer = setTimeout(() => { location.hash = 'map'; }, 8000);
}

function showWin() {
  if (!Z.finished()) { location.hash = 'map'; return; }
  show('win');
  window.pixelText($('#winWord'), 'مبروك!', 30, '#f6bd2c', '#1d1a2e');
  const got = Z.totalStars();
  const share = Math.round((got / MAX_STARS) * 100);
  $('#doneText').textContent = share === 100 ? 'ختمت المغامرة كاملة، ما شاء الله!' : 'وصلت النهاية وختمت المغامرة!';
  $('#percent').textContent = `${ar(share)}٪`;
  $('#percentBar').style.width = '0';
  setTimeout(() => { $('#percentBar').style.width = `${share}%`; }, 150);
  $('#winStars').textContent = `جمعت ${ar(got)} من ${ar(MAX_STARS)} نجمة، و${ar(Z.total())} نقطة.`;
  const colors = ['#f6bd2c', '#e0453c', '#2f9e6a', '#5fc0ea', '#f6f0e3'];
  for (let k = 0; k < 36; k++) {
    const c = el('i', 'confetti');
    c.style.cssText = `left:${(k * 37) % 100}%;background:${colors[k % 5]};animation-delay:${(k % 12) * 0.22}s;animation-duration:${2.4 + (k % 5) * 0.3}s`;
    $('#win').append(c);
  }
}

function route() {
  const to = location.hash.slice(1);
  if (to === 'map') showMap();
  else if (to === 'intro') showIntro();
  else if (to === 'train') showTrain();
  else if (to === 'win') showWin();
  else showTitle();
}

$('#start').onclick = () => { location.hash = 'intro'; };
$('#fresh').onclick = () => {
  sheet(`<h2>تبدأ من جديد؟</h2><p>تنمسح نجومك ونقاطك من هذا الجهاز.</p><button class="btn" id="wipe">امسح وابدأ</button>`);
  $('#wipe').onclick = () => { Z.reset(); location.hash = 'intro'; };
};
$('#spots').onclick = (e) => { const b = e.target.closest('.spot'); if (b) goTo(+b.dataset.k); };

addEventListener('hashchange', route);
addEventListener('pageshow', (e) => { if (e.persisted) route(); });

window.pixelText($('#word1'), 'مغامرة', 20, '#f6f0e3', '#1d1a2e');
window.pixelText($('#word2'), 'حاسبة الزكاة', 28, '#f6bd2c', '#1d1a2e');
route();
})();
