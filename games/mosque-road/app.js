'use strict';

const COLORS = ['#2257B0', '#C23B22', '#1E8A48', '#7345BA'];
const DARK = ['#12306E', '#7A1F0E', '#0C4D26', '#3F1F78'];
const VIVID = ['#0066ff', '#ff6a00', '#00e63a', '#c318ff'];     // ألوان القطع فاقعة عشان تبان فوق الخريطة
const ART = '1';                     // غيّره إذا تغيّرت صور الخرايط، عشان المتصفح ما يعرض القديمة
const REGIONS = ['جزيرة اللؤلؤ', 'الصحراء الذهبية', 'الغابة الخضراء', 'جبال الثلج'];
const GRADES = ['كل الصفوف', 'الصف الأول', 'الصف الثاني', 'الصف الثالث', 'الصف الرابع', 'الصف الخامس', 'الصف السادس'];
const SVG = 'http://www.w3.org/2000/svg';

const app = document.getElementById('app');
let session = null;                   // كائن جديد لكل لعبة مفتوحة
let view = null;
let board = null;
let ui = null;                       // عناصر شاشة اللعب
let selected = null;                 // ترتيب البطاقة المختارة
let picks = [];                      // القطع المختارة
let busy = false;
let timer = null;
let seenAnswer = null;               // رقم آخر جواب انعرض
let reveal = null;                   // نتيجة السؤال المعروضة الحين
let deadline = 0;                    // نهاية عدّاد السؤال على هذا الجهاز
let turnEnd = 0;                     // نهاية عدّاد الدور
let mode = null;                     // الخيار المختار للبطاقة اللي فيها خيارين
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'style') el.style.cssText = value;
    else if (value !== false && value != null) el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}
function s(tag, props = {}, ...children) {
  const el = document.createElementNS(SVG, tag);
  for (const [key, value] of Object.entries(props)) el.setAttribute(key, value);
  el.append(...children);
  return el;
}

let toastTimer = null;
function toast(text, ms = 3000) {
  const box = document.getElementById('toast');
  box.textContent = text;
  box.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('show'), ms);
}

const api = (path, body) => Local.request(path, body);

async function act(type, extra = {}) {
  if (busy) return;
  busy = true;
  try {
    const next = await api('/api/act', { type, v: view.v, ...extra });
    selected = null;
    picks = [];
    mode = null;
    update(next);
  } catch (err) {
    toast(err.message);
  } finally {
    busy = false;
  }
}

async function poll() {
  clearTimeout(timer);
  if (!session) return;
  const mine = session;
  try {
    const data = await api(`/api/state?v=${view ? view.v : ''}`);
    if (session !== mine) return;
    if (!data.same) update(data);
  } catch (err) {
    if (session !== mine) return;
    leave();
    toast(err.message);
    return;
  }
  clearTimeout(timer);
  timer = setTimeout(poll, 250);
}

function leave() {
  clearTimeout(timer);
  session = null;
  view = null;
  ui = null;
  home();
}

function begin() {
  theme(false);
  session = {};
  view = null;
  ui = null;
  seenAnswer = null;
  reveal = null;
  selected = null;
  picks = [];
  mode = null;
  poll();
}

async function start(options) {
  try {
    await api('/api/create', options);
    begin();
  } catch (err) {
    toast(err.message);
  }
}

// لون شريط الجهاز وخلفية الصفحة: كحلي المحطة في الاختيار، وبنفسجي اللعبة وقت اللعب
function theme(setup) {
  document.body.classList.toggle('setup', setup);
  document.querySelector('meta[name="theme-color"]').content = setup ? '#10151b' : '#2c0f57';
}

const LEVELS = [[1, 'سهل'], [2, 'وسط'], [3, 'صعب']];
const PREFS = 'thabit.mosque-road.prefs';

function prefs() {
  try { return JSON.parse(localStorage.getItem(PREFS)) || {}; } catch { return {}; }
}
function remember(value) {
  try { localStorage.setItem(PREFS, JSON.stringify({ ...prefs(), ...value })); } catch { /* التخزين مقفل */ }
}

// أزرار اختيار: واحد منها مضغوط
function segmented(label, list, chosen, pick) {
  const buttons = list.map(([value, text]) => h('button', {
    'aria-pressed': String(value === chosen),
    onclick: (e) => {
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
      pick(value);
    },
  }, text));
  return [h('div', { class: 'label' }, label), h('div', { class: 'segmented', role: 'group', 'aria-label': label }, buttons)];
}

// الصفوف: أكثر من اختيار، و«كل الصفوف» تحددها كلها أو تشيلها
function gradePicker(chosen, pick) {
  const all = [1, 2, 3, 4, 5, 6];
  const set = new Set(chosen);
  const toggle = (grade) => {
    if (grade) set.has(grade) ? set.delete(grade) : set.add(grade);
    else if (set.size === all.length) set.clear();
    else all.forEach((g) => set.add(g));
    paint();
    pick(all.filter((g) => set.has(g)));
  };
  const buttons = all.map((g) => h('button', { onclick: () => toggle(g) }, GRADES[g].replace('الصف ', '')));
  const every = h('button', { class: 'every', onclick: () => toggle(0) }, GRADES[0]);
  function paint() {
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(set.has(all[k]))));
    every.setAttribute('aria-pressed', String(set.size === all.length));
  }
  paint();
  return [h('div', { class: 'label' }, 'الصفوف ', h('small', {}, '(تقدر تختار أكثر من صف)')),
    h('div', { class: 'segmented grades', role: 'group', 'aria-label': 'الصفوف' }, buttons, every)];
}

function home() {
  let { grades = [], level = 2 } = prefs();
  const stats = Local.stats();
  const record = LEVELS.filter(([value]) => stats[value])
    .map(([value, text]) => `${text}: فزت ${stats[value].won} من ${stats[value].played}`);
  theme(true);
  app.replaceChildren(
    h('header', { class: 'brand' },
      h('a', { class: 'wordmark', href: '../../', 'aria-label': 'Thabit Station، محطة ثابت' },
        h('img', { src: '../../assets/mark.png', alt: '' }),
        h('span', {}, h('b', {}, h('i', {}, 'THABIT'), ' STATION'), h('small', {}, h('i', {}, 'محطــــــة'), h('span', {}, 'ثــــــابت')))),
      h('img', { class: 'club-logo', src: '../../assets/thabit.png', alt: 'نادي ثابت' })),
    h('a', { class: 'back', href: '../../' }, '‹ كل الألعاب'),
    h('section', { class: 'panel' },
      h('img', { class: 'logo', src: 'assets/logo.png', alt: 'الطريق إلى المسجد' }),
      Local.saved() && h('p', {}, h('button', { class: 'big good', onclick: begin }, 'كمّل لعبتك')),
      ...gradePicker(grades, (list) => { grades = list; remember({ grades }); }),
      ...segmented('مستوى خصمك', LEVELS, level, (v) => { level = v; remember({ level }); }),
      h('p', {}, h('button', {
        class: 'big go',
        onclick: () => {
          if (!grades.length) { toast('اختر صف واحد على الأقل'); return; }
          if (Local.saved() && !confirm('فيه لعبة ما خلصت. تبدأ وحدة جديدة؟')) return;
          start({ grades, level });
        },
      }, 'ابدأ اللعب')),
      record.length > 0 && h('p', { class: 'center record' }, record.join(' · '))),
    h('p', { class: 'credit' }, 'من إصدارات نادي ثابت · تصميم وإعداد الأستاذ محمد الشافعي'));
}

/* ---------- شاشة اللعب ---------- */

// أماكن اللاعبين الأربعة على الخريطة: 0 فوق يسار، 1 فوق يمين، 2 تحت يمين، 3 تحت يسار (أنت)
const AVATARS = {
  tall: [[265, 96], [790, 96], [790, 1592], [265, 1592]],
  wide: [[265, 96], [1425, 96], [1425, 955], [265, 955]],
};
const wideScreen = matchMedia('(min-width: 900px) and (min-aspect-ratio: 6/5)');
const geo = () => (ui.wide ? board.wide : board);
const spot = (at) => AVATARS[ui.wide ? 'wide' : 'tall'][at];
const HOME_AT = [3, 0, 1, 2];                  // اتجاه كل ركن، لتوزيع البطاقات بالوسط
const PILE = [[-62, -66, -13], [62, -66, 11], [62, 66, -9], [-62, 66, 12]];

// كل جهاز يشوف منطقته تحت على اليسار
const corner = (seat) => (seat - view.you + 7) % 4;
const shift = () => (geo().starts[3] - board.starts[view.you] + 44) % 44;

function point(seat, index, loc) {
  if (loc < 0) return geo().homes[corner(seat)][index];
  if (loc >= 100) return geo().lanes[corner(seat)][loc - 100];
  return geo().ring[(loc + shift()) % 44];
}

const PAWN = 'M-20 20 Q-20 13 -12 11 Q-6 1 -7 -6 Q-13 -9 -12 -13 Q-7 -15 -8 -19 Q-9 -31 0 -31 Q9 -31 8 -19 Q7 -15 12 -13 Q13 -9 7 -6 Q6 1 12 11 Q20 13 20 20 Z';

function pawn(seat, index) {
  return s('g', { class: 'piece', 'data-id': `${seat}-${index}` },
    s('circle', { class: 'hit', r: 46, fill: 'transparent' }),
    s('g', { transform: 'scale(1.6)' },
      s('ellipse', { cy: 20, rx: 24, ry: 9, fill: '#0008' }),
      s('path', { d: PAWN, fill: 'none', stroke: '#14091f', 'stroke-width': 9, 'stroke-linejoin': 'round' }),
      s('path', { d: PAWN, fill: VIVID[seat], stroke: '#fff', 'stroke-width': 4, 'stroke-linejoin': 'round' }),
      s('path', { class: 'shine', d: PAWN, fill: '#fff6a8' }),       // التوهج من داخل القطعة
      s('text', {
        y: 9, 'text-anchor': 'middle', 'dominant-baseline': 'middle', fill: '#fff',
        'font-size': 18, 'font-weight': 900, stroke: '#14091f', 'stroke-width': 4, 'paint-order': 'stroke',
      }, String(index + 1))));
}

// أربع شخصيات مرسومة: غترة بيضا، شماغ أحمر، قحفية، غترة وعقال
function face(kind) {
  const skin = ['#f2c29b', '#dfa578', '#f6cfa8', '#c98f62'][kind];
  const parts = [s('path', { d: 'M-38 52 Q-34 22 0 22 Q34 22 38 52 Z', fill: ['#fff', '#f4ead8', '#e8f1ff', '#fff'][kind] })];
  if (kind !== 2) {
    const cloth = kind === 1 ? '#fdf2f0' : '#ffffff';
    parts.push(s('path', { d: 'M-30 -14 Q-28 -42 0 -42 Q28 -42 30 -14 L40 34 Q26 40 22 24 L20 -4 L-20 -4 L-22 24 Q-26 40 -40 34 Z', fill: cloth, stroke: '#c9c3d8', 'stroke-width': 2 }));
    if (kind === 1) {
      parts.push(s('path', { d: 'M-27 -20 L27 -20 M-24 -30 L24 -30 M-35 14 L-23 18 M35 14 L23 18 M-32 2 L-22 6 M32 2 L22 6', stroke: '#c8312a', 'stroke-width': 3.5, 'stroke-dasharray': '4 3', fill: 'none' }));
    }
  }
  parts.push(s('ellipse', { cx: 0, cy: 2, rx: 21, ry: 24, fill: skin }));
  if (kind === 2) {
    parts.push(s('path', { d: 'M-22 -5 Q-20 -36 0 -36 Q20 -36 22 -5 Q10 -19 0 -18 Q-10 -19 -22 -5 Z', fill: '#4a2c17' }),
      s('path', { d: 'M-19 -21 Q-16 -42 0 -42 Q16 -42 19 -21 Q0 -29 -19 -21 Z', fill: '#fff', stroke: '#7345BA', 'stroke-width': 2.5 }));
  } else {
    parts.push(s('path', { d: 'M-21 -8 Q0 -26 21 -8 Q18 -30 0 -30 Q-18 -30 -21 -8 Z', fill: kind === 1 ? '#fdf2f0' : '#fff' }),
      s('path', { d: 'M-27 -24 Q0 -38 27 -24', stroke: '#1d1d24', 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' }));
  }
  parts.push(s('circle', { cx: -8, cy: 1, r: 3.2, fill: '#2b1a10' }), s('circle', { cx: 8, cy: 1, r: 3.2, fill: '#2b1a10' }),
    s('path', { d: 'M-8 13 Q0 20 8 13', stroke: '#8a3b22', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }),
    s('circle', { cx: -13, cy: 9, r: 3.5, fill: '#e8695a', opacity: .35 }), s('circle', { cx: 13, cy: 9, r: 3.5, fill: '#e8695a', opacity: .35 }));
  return s('g', {}, ...parts);
}

function avatar(seat) {
  const [x, y] = spot(corner(seat));
  const name = s('text', { class: 'who', y: 79, 'text-anchor': 'middle', 'dominant-baseline': 'middle' });
  const tag = s('rect', { x: -92, y: 58, width: 184, height: 42, rx: 21, fill: DARK[seat], stroke: '#fff', 'stroke-width': 3 });
  const count = s('text', { y: 1, 'text-anchor': 'middle', 'dominant-baseline': 'middle' });
  const clip = `clip${seat}`;
  const side = corner(seat) % 3 ? -66 : 66;
  const ring = s('circle', { class: 'ring', r: 74, transform: 'rotate(-90)', pathLength: 100, 'stroke-dasharray': '100 100' });
  const secs = s('text', { y: 1, 'text-anchor': 'middle', 'dominant-baseline': 'middle' });
  const el = s('g', { class: 'avatar', transform: `translate(${x} ${y})` },
    s('circle', { class: 'glow', r: 85 }),
    s('circle', { r: 64, fill: COLORS[seat], stroke: '#fff', 'stroke-width': 6 }),
    s('clipPath', { id: clip }, s('circle', { r: 61 })),
    s('g', { 'clip-path': `url(#${clip})` }, s('g', { transform: 'scale(1.22)' }, face(seat))),
    s('circle', { class: 'track', r: 74 }), ring, tag, name,
    s('g', { class: 'count', transform: `translate(${side} -40)` },
      s('rect', { x: -20, y: -26, width: 40, height: 52, rx: 7, fill: '#fff', stroke: DARK[seat], 'stroke-width': 4 }), count),
    s('g', { class: 'secs', transform: `translate(${-side} -40)` }, s('circle', { r: 27 }), secs));
  return { el, name, count, ring, secs };
}

function buildGame() {
  const marks = s('g');
  const pieces = [];
  const layer = s('g');
  for (let seat = 0; seat < 4; seat++) {
    pieces.push([0, 1, 2].map((index) => {
      const el = pawn(seat, index);
      el.addEventListener('click', () => tapPiece(`${seat}-${index}`));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapPiece(`${seat}-${index}`); }
      });
      layer.append(el);
      return el;
    }));
  }
  ui = { wide: wideScreen.matches };       // الأماكن تعتمد على شكل الشاشة
  const avatars = [0, 1, 2, 3].map(avatar);
  const pile = s('g', { class: 'pile' });
  const fx = s('g', { class: 'fx' });
  const { width, height } = geo();
  const svg = s('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': 'لوحة اللعب' },
    s('image', { href: `assets/${ui.wide ? 'wide' : 'map'}_${view.you}.jpg?v=${ART}`, width, height }),
    s('defs', {}, s('linearGradient', { id: 'tail', x1: '1', x2: '0', y1: '0', y2: '0' },
      s('stop', { offset: 0, 'stop-color': '#ffd84d' }), s('stop', { offset: 1, 'stop-color': '#ffd84d', 'stop-opacity': 0 }))),
    ...avatars.map((a) => a.el), pile, layer, marks, fx);
  ui = {
    wide: ui.wide, pieces, marks, layer, pile, avatars, fx,
    banner: h('div', { class: 'banner' }),
    shown: null, movingUntil: 0, active: null, glowAt: 0, deals: null, dealing: false, dealt: [0, 0, 0, 0], dealIn: false,
    cards: new Map(),                        // البطاقات المرمية على المسجد
    round: h('div', { class: 'round' }),
    bar: h('div', { class: 'topbar' }),
    status: h('div', { class: 'statusbar', role: 'status' }),
    sheet: h('div', { class: 'sheet' }),
    hand: h('div', { class: 'hand' }),
    fresh: true,
  };
  app.replaceChildren(h('div', { class: ui.wide ? 'game wide' : 'game' }, ui.bar,
    h('div', { class: 'board' }, svg, ui.banner), ui.status, ui.hand, ui.sheet));
  window.scrollTo(0, 0);
}

function renderPile() {
  const center = geo().center;
  const wanted = new Set(view.table.map((t) => t.n));
  for (const [n, el] of ui.cards) {
    if (!wanted.has(n)) { el.remove(); ui.cards.delete(n); }
  }
  for (const t of view.table) {
    if (ui.cards.has(t.n)) continue;
    const at = corner(t.seat);
    const [dx, dy, turn] = PILE[at];
    const rest = `translate(${center[0] + dx}px, ${center[1] + dy}px) rotate(${turn}deg)`;
    const el = s('g', { class: 'thrown' },
      s('rect', { x: -83, y: -115, width: 166, height: 230, rx: 14, fill: COLORS[t.seat] }),
      s('image', { href: t.key ? `assets/cards/${t.key}.jpg` : 'assets/back.jpg', x: -76, y: -108, width: 152, height: 216, preserveAspectRatio: 'none' }));
    ui.cards.set(t.n, el);
    ui.pile.append(el);
    if (ui.fresh) { el.style.transform = rest; continue; }
    const [x, y] = spot(at);                 // تطير من اللاعب إلى المسجد
    el.style.transform = `translate(${x}px, ${y}px) rotate(0deg) scale(.35)`;
    el.getBoundingClientRect();
    el.style.transition = 'transform .55s cubic-bezier(.2,.8,.3,1)';
    el.style.transform = rest;
  }
  ui.fresh = false;
  clearTimeout(ui.sweep);
  ui.pile.classList.remove('gone');
  if (view.trick_done && view.table.length) {
    const { pile } = ui;                    // الشاشة ممكن تتغير قبل لا يخلص الوقت
    ui.sweep = setTimeout(() => pile.classList.add('gone'), 2000);
  }
}

// الشهاب ينتقل من صاحب الدور للي بعده، وعقبها يتوهج
function shootingStar(from, to) {
  const [x1, y1] = spot(corner(from));
  const [x2, y2] = spot(corner(to));
  const angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  const points = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? 17 : 40;
    const a = i * Math.PI / 5;
    return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
  const star = s('g', { class: 'star' },
    s('path', { d: 'M0 -16 L-230 0 L0 16 Z', fill: 'url(#tail)' }),
    s('polygon', { points, fill: '#fff6b0', stroke: '#ffb300', 'stroke-width': 5, 'stroke-linejoin': 'round' }));
  ui.fx.append(star);
  star.animate([
    { transform: `translate(${x1}px, ${y1}px) rotate(${angle}deg)` },
    { transform: `translate(${x2}px, ${y2}px) rotate(${angle}deg)` },
  ], { duration: 650, easing: 'ease-in-out', fill: 'forwards' });
  setTimeout(() => star.remove(), 680);
}

function glow() {
  const lit = performance.now() >= ui.glowAt - 20;
  ui.avatars.forEach((a, i) => a.el.classList.toggle('turn', lit && ui.active === i));
}

function renderTurn() {
  const active = view.winner === null ? (view.question ? view.question.answerer : view.turn) : null;
  if (!ui.dealing && !moving() && !reveal && active !== ui.active) {     // الشهاب بعد ما تخلص الحركة
    const from = ui.active;
    ui.active = active;
    if (from !== null && active !== null && !calm) {
      shootingStar(from, active);
      ui.glowAt = performance.now() + 650;
      const screen = ui;
      setTimeout(() => { if (ui === screen) glow(); }, 660);
    }
  }
  if (ui.dealing) ui.avatars.forEach((a) => a.el.classList.remove('turn'));
  else glow();
}

// البطاقات تتنثر من الوسط: 4 لكل لاعب، ويبدأ باللي عليه البدء
function dealCards() {
  if (calm || document.hidden) return;
  const screen = ui;
  const later = (ms, fn) => setTimeout(() => { if (ui === screen) fn(); }, ms);
  const wait = Math.max(view.table.length ? 1400 : 200, reveal ? 2400 : 0,
    ui.movingUntil - performance.now() + 500);                              // خلّ آخر جولة وحركتها تبين
  screen.dealing = true;
  screen.dealt = [0, 0, 0, 0];
  const run = screen.run = (screen.run || 0) + 1;
  const title = view.hand_no === 1 ? `راوند ${view.round} · خلط جديد` : `توزيعة ${view.hand_no} من 3`;
  later(wait, () => {
    screen.pile.classList.add('gone');
    screen.banner.textContent = title;
    screen.banner.classList.add('show');
  });
  for (let k = 0; k < 16; k++) {
    later(wait + 450 + k * 100, () => {
      if (run !== screen.run) return;
      const seat = (view.starter + k * 3) % 4;
      const [x, y] = spot(corner(seat));
      const [cx, cy] = geo().center;
      const card = s('g', { class: 'flying' },
        s('image', { href: 'assets/back.jpg', x: -55, y: -78, width: 110, height: 156, preserveAspectRatio: 'none' }));
      screen.fx.append(card);
      card.animate([
        { transform: `translate(${cx}px, ${cy}px) rotate(0deg) scale(1)` },
        { transform: `translate(${x}px, ${y}px) rotate(${k % 2 ? 300 : -300}deg) scale(.45)` },
      ], { duration: 420, easing: 'ease-out', fill: 'forwards' });
      later(430, () => {
        card.remove();
        screen.dealt[seat] += 1;
        screen.avatars[seat].count.textContent = String(screen.dealt[seat]);
      });
    });
  }
  later(wait + 450 + 16 * 100 + 450, () => {
    if (run !== screen.run) return;
    screen.dealing = false;
    screen.dealIn = true;
    screen.banner.classList.remove('show');
    render();
  });
}

const myKey = () => (selected === null ? null : view.hand[selected]);
const cardMoves = () => view.moves.filter((m) => m.card !== null && view.hand[m.card] === myKey()
  && (mode === null || m.kind === mode));
function cancel() { selected = null; picks = []; mode = null; render(); }

// البطاقات اللي فيها خيارين
function choices(key) {
  const next = view.seats[(view.you + 3) % 4].name;
  return {
    A: ['آس: وش تبي؟', ['out', 'طلّع قطعة'], ['step', '10 خطوات قاتلة']],
    X: ['تخلّص: وش تبي؟', ['step', 'تقدّم 3 خطوات'], ['discard', `احذف بطاقة من يد ${next}`]],
    7: ['سبعة: وش تبي؟', ['step', 'قطعة وحدة 7 خطوات'], ['split', 'قسّمها على قطعتين']],
  }[key];
}
// ما فيه أي حركة: أي بطاقة تختارها تنرمي وبس
const burning = () => view.moves.length > 0 && view.moves.every((m) => m.kind === 'burn');
const askingMode = () => selected !== null && mode === null && !burning() && !!choices(myKey()) && !view.question && view.winner === null;

function chooseMode(kind) {
  mode = kind;
  const moves = cardMoves();
  if (kind === 'out' || kind === 'discard') { act('move', { id: moves[0].id }); return; }   // تنفّذ على طول
  picks = moves.length === 1 ? [...moves[0].picks] : [];
  render();
}
const startsWith = (move, list) => list.every((id, i) => move.picks[i] === id);
const picking = () => view.question?.stage === 'pick' && view.question.targets && !reveal;

function nextPieces() {
  if (picking()) return view.question.targets;
  if (selected === null) return [];
  return [...new Set(cardMoves().filter((m) => startsWith(m, picks) && m.picks.length > picks.length)
    .map((m) => m.picks[picks.length]))];
}

function tapPiece(id) {
  if (view.question) {
    if (view.question.targets?.includes(id)) act('pick', { piece: id });
    return;
  }
  if (selected === null) return;
  if (nextPieces().includes(id)) picks.push(id);
  else if (picks.includes(id)) picks = picks.slice(0, picks.indexOf(id));
  else if (cardMoves().some((m) => m.picks[0] === id)) picks = [id];
  else return;
  render();
}

const readyMoves = () => cardMoves().filter((m) => startsWith(m, picks) && m.picks.length === picks.length);

function tapCard(index) {
  if (!view.moves.length || ui.dealing || moving()) return;
  if (selected === index) {                  // ضغطة ثانية: ارمها
    const ready = readyMoves();
    if (ready.length === 1) { act('move', { id: ready[0].id }); return; }
    toast(ready.length ? 'اختر من الأزرار' : 'اضغط على القطعة اللي تبيها');
    return;
  }
  selected = index;
  picks = [];
  mode = null;
  const moves = cardMoves();
  if (!moves.length) {
    toast('هذي البطاقة ما لها حركة الحين');
    selected = null;
  } else if (moves.length === 1 && myKey() !== '5' && !choices(myKey())) {
    picks = [...moves[0].picks];             // حركة وحدة: نعرضها مباشرة
  }
  render();
}

function statusText() {
  const name = (seat) => view.seats[seat].name;
  if (view.winner !== null) {
    const mine = view.winner === view.you % 2;
    return `${mine ? '🎉 فزتوا!' : 'انتهت اللعبة.'} ${name(view.winner)} و${name(view.winner + 2)}`;
  }
  if (ui.dealing) return 'توزيع البطاقات…';
  if (moving() && !reveal) return ui.active === view.you ? 'قطعتك تتحرك…' : `${name(ui.active ?? view.turn)} يتحرك…`;
  const q = view.question;
  if (picking()) return 'اضغط على قطعة خصمك اللي تبي ترجعها';
  if (q) {
    if (q.stage === 'pick') return `${name(q.picker)} يختار القطعة…`;
    const who = q.answerer === view.you ? 'لك' : `لـ ${name(q.answerer)}`;
    return q.type === 'duel' ? `⚔️ تحدّي ${who}` : `؟ سؤال ${who}`;
  }
  if (view.turn !== view.you) {
    return view.seats[view.turn].bot ? `${name(view.turn)} يفكر…` : `دور ${name(view.turn)}…`;
  }
  if (burning()) return selected === null ? 'ما عندك حركة: اختر بطاقة وارمها' : 'اضغطها مرة ثانية عشان ترميها';
  if (selected === null) return 'دورك! اختر بطاقة';
  if ((myKey() === '5' || mode) && !picks.length) return 'اضغط على قطعة متوهجة';
  if (nextPieces().length && !picks.length) return 'اضغط على القطعة';
  if (nextPieces().length) return 'القطعة الثانية؟';
  return 'اضغط البطاقة مرة ثانية';
}

// الخانات اللي تمر عليها القطعة من مكانها القديم للجديد
function route(seat, from, to, key) {
  if (from < 0 || to < 0 || key === 'J') return [to];         // طلوع، رجوع للبيت، تبديل
  if (from >= 100) return to > from ? Array.from({ length: to - from }, (_, k) => from + k + 1) : [to];
  const start = board.starts[seat];
  if (to >= 100) {                                            // دخول الممر
    const cells = [];
    for (let c = from; c !== (start + 43) % 44;) { c = (c + 1) % 44; cells.push(c); }
    for (let k = 100; k <= to; k++) cells.push(k);
    return cells.length > 14 ? [to] : cells;                  // رجوع ورا البداية ثم دخول: قفزة وحدة
  }
  const ahead = (to - from + 44) % 44;
  const back = 44 - ahead;
  const step = ahead <= 10 ? 1 : (back <= 10 ? -1 : 0);   // قدّام لين 10 خانات، وإلا رجوع
  if (!step) return [to];
  return Array.from({ length: step > 0 ? ahead : back }, (_, k) => (from + step * (k + 1) + 44) % 44);
}

// قفزة بعد قفزة، كأن أحد يحرك القطعة بيده
function hop(el, seat, index, from, cells, delay) {
  const big = cells.length === 1;
  const each = big ? 520 : 300;
  const at = (loc) => point(seat, index, loc);
  const frame = (x, y, scale, offset, easing) => ({ transform: `translate(${x}px, ${y}px) scale(${scale})`, offset, easing });
  const frames = [frame(...at(from), 1, 0, 'ease-out')];
  let [px, py] = at(from);
  cells.forEach((loc, k) => {
    const [x, y] = at(loc);
    const up = big ? 170 : 62;
    frames.push(
      frame((px + x) / 2, (py + y) / 2 - up, big ? 1.45 : 1.25, (k + .42) / cells.length, 'ease-in'),
      frame(x, y, 1, (k + .84) / cells.length, 'linear'),
      frame(x, y, 1, (k + 1) / cells.length, 'ease-out'));
    [px, py] = [x, y];
  });
  ui.layer.append(el);                                        // اللي تتحرك فوق الباقي
  el.animate(frames, { duration: each * cells.length, delay, fill: 'backwards' });
  return delay + each * cells.length;
}

function movePieces() {
  if (reveal) return;                                         // القفز بعد ما تختفي نتيجة السؤال
  const before = ui.shown;
  ui.shown = view.pos.map((row) => row.slice());
  const moved = [];
  const captured = [];
  for (let seat = 0; seat < 4; seat++) {
    for (let i = 0; i < 3; i++) {
      const [x, y] = point(seat, i, view.pos[seat][i]);
      ui.pieces[seat][i].style.transform = `translate(${x}px, ${y}px)`;
      if (before && before[seat][i] !== view.pos[seat][i]) (view.pos[seat][i] < 0 ? captured : moved).push([seat, i]);
    }
  }
  const last = view.table[view.table.length - 1];
  const thrown = !!last && last.n !== ui.thrownN;
  ui.thrownN = last?.n;
  if (!before || calm || document.hidden) return;
  const key = last?.key;
  const wait = thrown && (moved.length || captured.length) ? 550 : 0;      // البطاقة توصل المسجد، وبعدين تتحرك القطعة
  let end = wait;
  for (const [seat, i] of moved) {                            // القطعتين (بطاقة 7) وحدة بعد الثانية
    const cells = route(seat, before[seat][i], view.pos[seat][i], key);
    end = Math.max(end, hop(ui.pieces[seat][i], seat, i, before[seat][i], cells, key === 'J' ? wait : end));
  }
  for (const [seat, i] of captured) {                         // المأكولة تطير لبيتها بعد ما توصل القطعة
    hop(ui.pieces[seat][i], seat, i, before[seat][i], [-1], Math.max(0, end - 120));
  }
  if (captured.length) end += 420;
  if (moved.length || captured.length) {
    ui.movingUntil = performance.now() + end;
    const screen = ui;
    setTimeout(() => { if (ui === screen) render(); }, end + 30);   // عقبها ينتقل الدور أو يطلع السؤال
  }
}

const moving = () => performance.now() < ui.movingUntil;

function renderPieces() {
  const can = new Set(view.winner === null ? nextPieces() : []);
  if (myKey() === '5' && !burning() && view.winner === null && !view.question) {      // تبقى متوهجة عشان تغيّر اختيارك
    cardMoves().forEach((m) => can.add(m.picks[0]));
  }
  const chosen = new Set(picks);
  for (let seat = 0; seat < 4; seat++) {
    for (let i = 0; i < 3; i++) {
      const el = ui.pieces[seat][i];
      const id = `${seat}-${i}`;
      el.querySelector('.halo')?.remove();
      const active = can.has(id) || chosen.has(id);
      el.classList.toggle('can', active);
      el.classList.toggle('sel', chosen.has(id));
      el.setAttribute('aria-label', `قطعة ${i + 1} لـ ${view.seats[seat].name}`);
      if (active) {
        el.prepend(s('circle', { class: 'halo', r: 46 }));
        el.setAttribute('tabindex', 0);
        el.setAttribute('role', 'button');
        ui.layer.append(el);                 // فوق باقي القطع
      } else {
        el.removeAttribute('tabindex');
        el.removeAttribute('role');
      }
    }
  }
}

function renderStatus() {
  ui.marks.replaceChildren();
  const buttons = [];
  if (selected !== null && !view.question) {
    const ready = readyMoves();
    for (const move of ready) {
      buttons.push(h('button', { class: 'good', onclick: () => act('move', { id: move.id }) }, `✓ ${move.label}`));
    }
    if (ready.length === 1 && picks.length) {
      ready[0].picks.forEach((id, k) => {
        const [seat, index] = id.split('-').map(Number);
        const [x, y] = point(seat, index, ready[0].to[k]);
        const ghost = s('circle', { class: 'ghost', cx: x, cy: y, r: 42 });
        ghost.addEventListener('click', () => act('move', { id: ready[0].id }));
        ui.marks.append(ghost);
      });
    }
    buttons.push(h('button', { class: 'alt', onclick: cancel }, 'إلغاء'));
  }
  if (view.winner !== null) {
    buttons.push(h('button', { onclick: () => act('again') }, 'لعبة جديدة'),
      h('button', { class: 'alt', onclick: leave }, 'رجوع'));
  }
  const mine = view.winner === null && !view.question && view.turn === view.you && !moving();
  ui.status.classList.toggle('mine', mine);
  const text = h('span', {}, statusText());
  const last = view.log[view.log.length - 1];
  const hint = selected !== null && !view.question && !readyMoves().length;   // وش المطلوب الحين
  ui.status.replaceChildren(...(buttons.length ? [hint && text, ...buttons].filter(Boolean)
    : [h('div', {}, text, last && !mine && view.winner === null && h('small', {}, last))]));
}

function timerBar(q) {
  return h('div', { class: 'timer' }, h('b', {}, String(Math.ceil(q.limit))), h('div', {}, h('i')));
}

function tickClock() {
  if (!ui || !view) return;
  const clock = view.winner === null && !ui.dealing && !moving() ? view.clock : null;
  const left = clock ? Math.max(0, Math.min(clock.limit, (turnEnd - performance.now()) / 1000)) : 0;
  ui.avatars.forEach((a, i) => {
    const on = clock?.seat === i;
    a.el.classList.toggle('timing', on);
    a.el.classList.toggle('low', on && left <= 5);
    if (!on) return;
    a.ring.style.strokeDashoffset = String(100 * (1 - left / clock.limit));
    a.secs.textContent = String(Math.ceil(left));
  });
}

function tick() {
  tickClock();
  const box = ui && ui.sheet.querySelector('.timer');
  if (!box || !view?.question) return;
  const limit = view.question.limit;
  const left = Math.max(0, Math.min(limit, (deadline - performance.now()) / 1000));
  box.querySelector('b').textContent = String(Math.ceil(left));
  box.querySelector('i').style.width = `${(left / limit) * 100}%`;
  box.classList.toggle('low', left <= 3);
}

function renderChoice() {
  const key = `mode-${selected}`;
  ui.sheet.classList.add('open');
  if (ui.sheetKey === key) return;
  ui.sheetKey = key;
  const [title, ...options] = choices(myKey());
  const moves = cardMoves();
  ui.sheet.replaceChildren(h('div', { class: 'question' },
    h('h2', {}, title),
    h('div', { class: 'choice' }, options.map(([kind, label]) => {
      const can = moves.some((m) => m.kind === kind);
      return h('button', { class: 'opt', disabled: !can, onclick: () => chooseMode(kind) },
        label, !can && h('small', {}, 'ما يصير الحين'));
    })),
    h('button', { class: 'alt', onclick: cancel }, 'إلغاء')));
}

function renderSheet() {
  if (!reveal && !ui.dealing && !moving() && askingMode()) { renderChoice(); return; }
  const q = reveal || view.question;
  const show = q && view.winner === null && (reveal || (!moving() && q.stage !== 'pick' && q.options));
  ui.sheet.classList.toggle('open', !!show);
  if (!show) { ui.sheet.replaceChildren(); ui.sheetKey = null; return; }
  const name = (seat) => view.seats[seat].name;
  const who = reveal ? reveal.seat : q.answerer;
  const mine = who === view.you;
  const key = JSON.stringify([!!reveal, q.q, q.stage || '', who]);
  if (ui.sheetKey === key) return;           // لا نعيد رسم نفس السؤال
  ui.sheetKey = key;
  const choosing = !reveal && q.stage === 'choose';
  const head = reveal
    ? h('div', { class: `verdict ${reveal.correct ? 'yes' : 'no'}` },
      reveal.timeout ? `⏰ انتهى الوقت${mine ? '' : ` على ${reveal.name}`}`
        : `${mine ? '' : `${reveal.name}: `}${reveal.correct ? '✓ صح' : '✗ غلط'}`)
    : h('div', { class: 'asker', style: `--c:${COLORS[who]}` },
      choosing ? (mine ? 'صح! اختر مكافأتك' : `${name(who)} يختار مكافأته`)
        : (mine ? 'سؤالك! جاوب بسرعة' : `السؤال لـ ${name(who)}`));
  const options = choosing
    ? (mine ? h('div', { class: 'options' },
      h('button', { class: 'opt', onclick: () => act('choose', { option: 'move' }) }, 'تقدّم 5 خطوات'),
      h('button', { class: 'opt', onclick: () => act('choose', { option: 'draw' }) }, 'اسحب بطاقة')) : null)
    : h('div', { class: 'options' }, q.options.map((text, i) => {
      let kind = '';
      if (reveal) kind = i === reveal.right ? ' right' : (i === reveal.chosen ? ' wrong' : ' dim');
      return h('button', {
        class: `opt${kind}`, disabled: !!reveal || !mine,
        onclick: (e) => { e.currentTarget.classList.add('picked'); act('answer', { choice: i }); },
      }, text);
    }));
  ui.sheet.replaceChildren(h('div', { class: 'question' }, head,
    !reveal && !choosing && timerBar(q),
    h('span', { class: 'tag' }, `${q.subject} · ${GRADES[q.grade]}`),
    h('h2', {}, q.q), options,
    !reveal && !choosing && h('div', { class: 'ruling' },
      `صح: ${q.right} · غلط أو خلص الوقت: ${q.wrong}`)));
  tick();
}

function showRules() {
  const rules = [
    'تبي تلعب بطاقة؟ اضغطها، واضغطها مرة ثانية (أو زر ✓) وتنرمي على المسجد.',
    'الدور عكس عقارب الساعة: من اللاعب للي على يمينه. عندك 15 ثانية، وإذا خلصت تنلعب لك بطاقة.',
    'كل لاعب يرمي بطاقة = جولة. خلصت الأربع بطاقات = توزيعة جديدة من نفس الكومة.',
    'خلصت الكومة = راوند جديد بخلط عشوائي، ويبدأ اللي على يمين اللي بدأ.',
    '«5 بكيفك»: القطع اللي تقدر تحركها تتوهج. اضغط وحدة، وبعدين «حرّك 5 خطوات».',
    'القطع تطلع من البيت ببطاقة «الآس» أو «انطلق».',
    'السؤال: 3 خيارات و7 ثواني (أسئلة الأول والثاني 12 ثانية). انتهاء الوقت مثل الجواب الغلط.',
    'الغلط في صف أول إلى ثالث: ترجع خطوة. رابع إلى سادس: جزاء البطاقة.',
    'بطاقة «أتحداك» يجاوبها اللي على يمينك.',
    'أول فريق يوقّف قطعه الست في محطات النهاية يفوز، ومن خلّص يلعب لشريكه.',
    'إذا وقفت على قطعة خصم ترجع للبيت.',
    'قطعتك على «البداية» حقتك = باب مقفل: ما أحد يعدّيها ولا ياخذ مكانها ولا يطيّرها لين تتحرك.',
    'على بداية غيرك ما لك حماية.',
    'ما تقف على قطعتك ولا قطعة شريكك.',
    'دائرة «؟»: السؤال لك، والنتيجة مكتوبة تحته.',
    view.exact ? 'ممر النهاية: بالعدد الضبط، وما تقفز فوق قطعك.'
      : 'ممر النهاية: تقدر تقفز فوق قطعك، بس العدد لازم يكفي: الزيادة ما تنحسب.',
    'ما عندك ولا حركة؟ ارمِ بطاقة وحدة بدون ما تنلعب.',
  ];
  const box = h('dialog', { onclose: () => box.remove() }, h('h3', {}, 'ملخّص القواعد'),
    h('ol', {}, rules.map((r) => h('li', {}, r))),
    h('button', { onclick: () => box.close() }, 'تمام'));
  document.body.append(box);
  box.showModal();
}

function render() {
  movePieces();            // أول شي: عشان الدور والعداد ينتظرون القطعة لين توقف
  view.seats.forEach((seat, i) => {
    const a = ui.avatars[i];
    a.name.textContent = i === view.you ? `${seat.name} (أنت)` : `${seat.name}${i === (view.you + 2) % 4 ? ' 🤝' : ''}`;
    a.count.textContent = String(ui.dealing ? ui.dealt[i] : seat.cards);
  });
  renderTurn();
  ui.bar.replaceChildren(
    h('button', { onclick: showRules }, 'القواعد'),
    h('div', { class: 'round' }, `الراوند ${view.round} · الجولة ${Math.max(1, view.trick)}`),
    h('button', { onclick: () => confirm('تطلع من اللعبة؟ تقدر تكملها بعدين.') && leave() }, 'خروج'));

  ui.hand.replaceChildren(...view.hand.map((key, i) => {
    const playable = view.moves.some((m) => m.card !== null && view.hand[m.card] === key);
    return h('button', {
      class: `card${selected === i ? ' on' : ''}${view.moves.length && !playable ? ' off' : ''}`,
      'aria-label': `بطاقة ${key}`, 'aria-pressed': String(selected === i), onclick: () => tapCard(i),
    }, h('img', { src: `assets/cards/${key}.jpg`, alt: '' }));
  }));
  ui.hand.classList.toggle('dealing', ui.dealing);
  ui.hand.classList.toggle('deal-in', ui.dealIn);
  ui.dealIn = false;

  renderPile();
  renderSheet();
  renderStatus();
  renderPieces();
  tickClock();
}

function update(next) {
  if (view && next.v < view.v) return;
  const changed = !view || next.v !== view.v;
  view = next;
  if (changed) { selected = null; picks = []; mode = null; }
  if (!ui) { buildGame(); seenAnswer = view.last?.id ?? 0; reveal = null; }
  if (view.question?.left !== undefined) deadline = performance.now() + view.question.left * 1000;
  const answered = view.last?.id ?? 0;
  if (answered > seenAnswer) {              // اعرض النتيجة ثانيتين قبل اللي بعده
    reveal = view.last;
    const shown = reveal;
    setTimeout(() => { if (reveal === shown && ui) { reveal = null; render(); } }, 2300);
  }
  seenAnswer = answered;
  if (view.clock) turnEnd = performance.now() + view.clock.left * 1000;
  // أول دخول: نحرك التوزيع بس إذا اللعبة توها بادية
  if (ui.deals === null) ui.deals = view.trick === 0 && !view.table.length ? view.deals - 1 : view.deals;
  if (view.deals !== ui.deals) { ui.deals = view.deals; movePieces(); dealCards(); }
  render();
}

setInterval(tick, 100);

// كبرت النافذة أو انقلب الجوال: نبني الشاشة بالشكل المناسب
wideScreen.addEventListener('change', () => {
  if (!ui || !view) return;
  const { deals } = ui;
  buildGame();
  ui.deals = deals;
  render();
});

(function main() {
  board = globalThis.BOARD;
  home();
})();
