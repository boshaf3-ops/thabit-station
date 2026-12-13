// شاشة «سلامو»: البداية، والسجادة، واللوحات حواليها
const { VALUES, ACTIONS, LEVELS, ASK_SECONDS } = Salamo;
const SAVE = 'thabit.salamo.game2';
const STATS = 'thabit.salamo.stats';
const PLEDGE = 'thabit.salamo.pledge';
const LEVEL_NAMES = { 1: 'سهل', 2: 'وسط', 3: 'صعب' };
const GRADES = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس'];
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const RATIO = 408 / 584;                         // عرض البطاقة على طولها
const SWEEP = 1000;                              // مدة انتقال الشعاع من لاعب للي بعده
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const app = document.getElementById('app');
const ARROW = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#0f5c57" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M5 2v5h5"/></svg>');

const store = {
  get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* المتصفح ما يسمح بالحفظ */ } },
  drop(key) { try { localStorage.removeItem(key); } catch { /* نفس الشي */ } },
};

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value === null || value === undefined) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat().filter((c) => c !== false && c !== null && c !== undefined));
  return el;
}

const picture = (name) => `assets/cards/${name}.jpg`;
const face = (card) => picture(typeof card === 'number' ? `v${card}` : `a-${card}`);
const cardName = (card) => (typeof card === 'number' ? VALUES[card][0] : ACTIONS[card].title);
const stepsWord = (n) => (n === 2 ? 'بطاقتين' : n === 4 ? '٤ بطاقات' : n === 1 ? 'بطاقة' : `${AR(n)} بطاقات`);

let game = null;
let ui = null;
let timer = null;
let picked = [];                      // البطاقات المختارة للنزع
let level = store.get('thabit.salamo.level') || 2;
let players = Math.min(4, store.get('thabit.salamo.players') || 4);

const nameOf = (seat) => (seat === 0 ? 'أنت' : game.seats[seat].name);
const myTurn = () => game.actor() === 0;
// علامة المنع: دائرة حمراء عليها خط
const BAN = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="41" fill="#fff4" stroke="#fff" stroke-width="18"/><path d="M22 22 78 78" stroke="#fff" stroke-width="18"/><circle cx="50" cy="50" r="41" fill="none" stroke="#c4232b" stroke-width="12"/><path d="M22 22 78 78" stroke="#c4232b" stroke-width="12"/></svg>';

// ---------- البداية ----------
function setup() {
  clearTimeout(timer);
  game = null;
  ui = null;
  const saved = store.get(SAVE);
  const stats = store.get(STATS) || {};
  const pledge = store.get(PLEDGE);
  const record = [1, 2, 3].filter((l) => stats[l]).map((l) => `${LEVEL_NAMES[l]}: فزت ${AR(stats[l].won)} من ${AR(stats[l].played)}`);
  const choose = (label, list, current, pick) => h('div', { class: 'choose' }, h('span', {}, label),
    h('div', { class: 'chips', role: 'group', 'aria-label': label }, list.map(([value, text]) => h('button', {
      class: value === current ? 'chip on' : 'chip', 'aria-pressed': String(value === current), onclick: () => { pick(value); setup(); },
    }, text))));
  app.replaceChildren(h('div', { class: 'home' },
    h('header', { class: 'station' },
      h('a', { class: 'wordmark', href: '../../', 'aria-label': 'Thabit Station، محطة ثابت' },
        h('img', { src: '../../assets/mark.png', alt: '' }),
        h('span', {}, h('b', {}, h('i', {}, 'THABIT'), ' STATION'), h('small', {}, h('i', {}, 'محطــــــة'), h('span', {}, 'ثــــــابت')))),
      h('img', { class: 'club', src: '../../assets/thabit.png', alt: 'نادي ثابت' })),
    h('a', { class: 'back', href: '../../' }, '‹ كل الألعاب'),
    h('div', { class: 'brand' },
      h('img', { class: 'logo', src: 'assets/logo.png', alt: 'سلامو' }),
      h('p', { class: 'slogan' }, 'العبْ… وتخلّق!')),
    h('div', { class: 'panel' },
      choose('عدد اللاعبين', [2, 3, 4].map((n) => [n, AR(n)]), players, (n) => { players = n; store.set('thabit.salamo.players', n); }),
      h('p', { class: 'hint' }, `أنت ومعك ${players === 2 ? 'لاعب كمبيوتر واحد' : `${AR(players - 1)} من الكمبيوتر`}`),
      choose('المستوى', [1, 2, 3].map((n) => [n, LEVEL_NAMES[n]]), level, (n) => { level = n; store.set('thabit.salamo.level', n); }),
      h('button', { class: 'go', onclick: start }, 'ابدأ اللعب'),
      saved && h('button', { class: 'alt', onclick: resume }, 'كمّل لعبتك'),
      h('button', { class: 'link', onclick: showRules }, 'طريقة اللعب')),
    record.length > 0 && h('p', { class: 'record' }, record.join(' · ')),
    pledge && h('p', { class: 'record' }, `وعدك: أطبّق «${VALUES[pledge][0]}»`),
    h('p', { class: 'credit' }, 'من إصدارات نادي ثابت · تصميم وإعداد: أ. محمد الشافعي')));
}

function start() {
  game = new Salamo({ players, level });
  build();
  step();
}

function resume() {
  const saved = store.get(SAVE);
  if (!saved) return setup();
  game = Salamo.restore(saved);
  build();
  step();
}

function showRules() {
  const list = [
    'في دورك اضغط على الكومة واسحب بطاقة.',
    'بطاقة قيمة: تنحط في خانتها على لوحتك. إذا الخانة ممتلئة ترجع أسفل الكومة.',
    '«أتحدّاك»: سؤال من العلوم الشرعية، وعندك ٧ ثواني. جواب صح ينزع اللي بعدك بطاقة، وغلط أو خلص الوقت تنزع أنت.',
    '«ما قصّرت +٢»: تختار صديقك، ويسحب بطاقتين في دوره.',
    '«أوقف دوره»: اللاعب اللي بعدك يفقد دوره.',
    '«اقلب الجولة»: ينعكس اتجاه اللعب.',
    '«−٢» و«−٤»: تنزع بطاقتين أو أربع من لوحتك.',
    'إذا بقيت لك خانة وحدة اضغط «سلامو!» بسرعة، وإلا تنزع منك بطاقة.',
    'أول من يملأ خاناته التسع يفوز.',
  ];
  const dialog = h('dialog', { class: 'rules' },
    h('h2', {}, 'طريقة اللعب'), h('ul', {}, list.map((text) => h('li', {}, text))),
    h('button', { class: 'go', onclick: () => dialog.close() }, 'تمام'));
  clearTimeout(timer);                     // اللعبة توقف وأنت تقرأ
  document.body.append(dialog);
  dialog.addEventListener('close', () => { dialog.remove(); if (game && ui) { ui.askKey = null; step(); } });
  dialog.showModal();
}

// ---------- الطاولة ----------
const order = () => ({ 2: ['bottom', 'top'], 3: ['bottom', 'right', 'left'], 4: ['bottom', 'right', 'top', 'left'] })[game.seats.length];
const TURN = { bottom: 0, right: -90, top: 180, left: 90 };

function build() {
  picked = [];
  const where = order();
  const seats = game.seats.map((seat, s) => {
    const side = where[s];
    const slots = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => h(s === 0 ? 'button' : 'div', {
      class: 'slot', 'data-v': v, onclick: s === 0 ? () => tapSlot(v) : null,
    }, h('img', { src: picture(`slot${v}`), alt: s === 0 ? VALUES[v][0] : '' })));
    const board = h('div', { class: 'board' }, slots);
    const box = h(s === 0 ? 'div' : 'button', {
      class: `seat ${side}`, 'data-seat': s, onclick: s === 0 ? null : () => game.stage === 'gift' && myTurn() && act(() => game.gift(s)),
    }, board);
    const ban = h('div', { class: 'ban', hidden: true });
    ban.innerHTML = BAN;
    ban.append(h('b', {}, s === 0 ? 'طافك الدور' : 'طاف دوره'));
    box.append(ban);
    const count = h('b', {});
    const badge = h('em', {});
    const plate = h('div', { class: s === 0 ? `plate ${side}` : `plate ${side} other` }, h('span', {}, s === 0 ? 'أنت' : seat.name), count, badge);
    return { side, box, board, slots, plate, count, badge, ban };
  });
  ui = {
    seats,
    seen: game.event.id,
    turns: -1,                        // عشان «دورك الآن» تطلع أول ما يوصلك الدور
    holder: 0,                        // صاحب الدور اللي كان مشع
    arriving: false,                  // الشعاع بالطريق
    cards: new Map(),                 // بطاقات النص حسب رقمها
    hidden: new Set(),                // خانات تنتظر البطاقة توصلها
    bg: h('div', { class: 'rug' }),
    way: h('div', { class: 'way', role: 'img' }, h('i', {}, h('img', { src: ARROW, alt: '' })), h('small', {})),
    stack: h('button', { class: 'stack', 'aria-label': 'البطاقات المرمية', onclick: () => game.stage === 'show' && myTurn() && act(() => game.resolve()) }),
    deck: h('button', { class: 'deck', 'aria-label': 'اسحب بطاقة', onclick: () => game.stage === 'draw' && myTurn() && act(() => game.draw()) },
      h('img', { src: picture('back'), alt: '' }), h('b', {})),
    flash: h('div', { class: 'flash', role: 'status' }),
    now: h('div', { class: 'now', role: 'status' }),
    prompt: h('div', { class: 'prompt' }),
    ask: h('div', { class: 'ask' }),
    shout: h('div', { class: 'shout' }),
    over: h('div', { class: 'over' }),
  };
  ui.table = h('div', { class: 'table' }, ui.bg, seats.flatMap((s) => [s.box, s.plate]), ui.stack, ui.way, ui.deck, ui.flash, ui.prompt, ui.now);
  app.replaceChildren(h('div', { class: 'game' },
    h('header', {},
      h('button', { class: 'small', onclick: showRules }, 'القواعد'),
      h('strong', {}, 'سلامو'),
      h('button', { class: 'small', onclick: setup }, 'خروج')),
    ui.table, ui.ask, ui.shout, ui.over));
  layout();
}

// المقاسات تنحسب من حجم الشاشة: جوال (طولي) أو كمبيوتر (عريض)
// لوحتك أنت الكبيرة، وكل اللي ضدك لوحاتهم صغيرة وبنفس المقاس
function measure(W, H) {
  const n = game.seats.length;
  const bx = (c) => 3 * c + 14;                        // عرض اللوحة
  const by = (c) => 3 * c / RATIO + 14;                // طولها
  const fromHeight = (space) => (space - 14) * RATIO / 3;
  const clamp = (v, lo, hi) => Math.floor(Math.max(lo, Math.min(hi, v)));
  const wide = W > H * 1.05;
  const NAME = 20;
  const top = n !== 3;
  const sides = n > 2;
  let me, opp, side = 0;
  if (wide) {
    const sum = (H - NAME - 16 - 150 - 28) * RATIO / 3;  // عرض بطاقتك + بطاقتهم، والوسط ١٥٠
    opp = clamp(sum * .36, 28, 56);
    me = clamp(top ? sum - opp : fromHeight(H - 170), 30, 100);
    if (sides) side = opp = clamp(Math.min(opp, ((W - 320) / 2 - 28) * RATIO / 3), 24, 56);
  } else {
    opp = clamp(fromHeight((W - 8 - 92) / 2), 22, 40);
    if (sides) side = opp;
    if (n === 2) me = clamp(Math.min(fromHeight(H - NAME - 6 - by(opp) - 210 - 6), (W - 40) / 3), 30, 120);
    else {
      const mid = Math.max(bx(side), 148) + 8;
      const rest = H - mid - (top ? by(opp) + NAME + 8 : NAME) - 14;
      me = clamp(Math.min(fromHeight(rest), (W - 150) / 3), 30, 120);
    }
  }
  return { wide, me, up: opp, side, bx, by, NAME };
}

function layout() {
  if (!ui) return;
  const W = ui.table.clientWidth;
  let H = ui.table.clientHeight;
  const { wide, me, up, side, bx, by, NAME } = measure(W, H);
  const n = game.seats.length;
  const size = { bottom: me, top: up, left: side, right: side };
  const places = {};
  const pad = 6;
  const mineY = H - by(me) - pad;
  places.bottom = { x: (W - bx(me)) / 2, y: mineY, w: bx(me), h: by(me) };
  if (ui.seats.some((s) => s.side === 'top')) places.top = { x: (W - bx(up)) / 2, y: NAME + pad, w: bx(up), h: by(up) };
  const above = places.top ? places.top.y + places.top.h : pad;
  // الجانبيات ملفوفة ٩٠ درجة: عرضها هو طول اللوحة
  const midY = !wide && n === 3 ? (above + NAME + mineY) / 2 : (above + mineY) / 2;
  const sideY = wide ? H / 2 : midY;
  if (side) {
    const w = by(side), tall = bx(side);
    places.left = { x: pad, y: sideY - tall / 2, w, h: tall };
    places.right = { x: W - w - pad, y: sideY - tall / 2, w, h: tall };
  }
  ui.seats.forEach((seat) => {
    const c = size[seat.side];
    const p = places[seat.side];
    Object.assign(seat.box.style, { left: `${p.x}px`, top: `${p.y}px`, width: `${p.w}px`, height: `${p.h}px` });
    seat.board.style.setProperty('--c', `${c}px`);
    seat.board.style.transform = `translate(-50%, -50%) rotate(${TURN[seat.side]}deg)`;
    seat.c = c;
    const plate = seat.plate.style;
    plate.left = `${p.x + p.w / 2}px`;
    plate.top = `${p.y - NAME / 2 - 1}px`;
    const half = seat.plate.offsetWidth / 2 + 3;        // الاسم الطويل ما يطلع برا الشاشة
    plate.left = `${Math.max(half, Math.min(W - half, p.x + p.w / 2))}px`;
    if (seat.side === 'bottom') {                      // اسمك على يسار لوحتك
      plate.left = `${wide ? p.x - 42 : Math.max(40, p.x / 2)}px`;
      plate.top = `${p.y + p.h / 2}px`;
    }
  });

  // النص: كومة البطاقات المرمية، والسحب على يمينها أو على يمين لوحتك
  const roomy = wide || n === 2;
  const gap = side ? W - 2 * (by(side) + pad) : W;
  const card = Math.floor(wide ? Math.min(110, (mineY - above - 44) * RATIO, gap / 3) : Math.min(n === 2 ? 92 : 72, gap - 22, (mineY - above - 72) * RATIO));
  const stackY = wide ? midY - 16 : (above + mineY - 62) / 2;   // تحتها مكان للحكم والتنبيه
  Object.assign(ui.stack.style, { left: `${W / 2}px`, top: `${stackY}px`, width: `${card}px`, height: `${card / RATIO}px` });
  const deckW = wide ? card * .85 : Math.min(66, (W - bx(me)) / 2 - 16);
  const deckAt = roomy
    ? { x: Math.min(W / 2 + card / 2 + (wide ? 90 : 54) + deckW / 2, W - deckW / 2 - 14), y: stackY }
    : { x: W - (W - bx(me)) / 4 - 2, y: places.bottom.y + places.bottom.h / 2 };
  Object.assign(ui.deck.style, { left: `${deckAt.x}px`, top: `${deckAt.y}px`, width: `${deckW}px` });
  // علامة الاتجاه على يسار لوحتك فوق اسمك، وبالجوال مع لاعبين يسار الكومة
  Object.assign(ui.way.style, !side && !wide
    ? { left: `${W / 2 - card / 2 - 44}px`, top: `${stackY}px` }
    : { left: `${wide ? places.bottom.x - 70 : Math.max(36, places.bottom.x / 2)}px`, top: `${places.bottom.y + 44}px` });
  ui.now.style.left = `${W / 2}px`;
  ui.now.style.top = `${stackY}px`;
  ui.flash.style.left = `${W / 2}px`;
  ui.flash.style.top = `${stackY + card / RATIO / 2 + 4}px`;
  ui.prompt.style.left = `${wide ? W / 2 - card / 2 - 180 : W / 2}px`;      // بالعريض: على يسار الكومة
  ui.prompt.style.top = `${wide ? stackY : mineY - 20}px`;
  ui.cardW = card;

  // الوسط البيج من السجادة
  const sideDepth = side ? by(side) + pad : 0;
  const x = wide ? Math.max(24, sideDepth * .72) : (side ? Math.max(20, sideDepth * .55) : 22);
  const y1 = Math.max(22, above - (places.top ? places.top.h * .22 : -10));
  const y2 = Math.min(H - 22, mineY + by(me) * (wide ? .2 : .16));
  ui.field = { x, y: y1, w: W - 2 * x, h: y2 - y1 };
  ui.bg.innerHTML = Rug.draw(W, H, ui.field);
  render();
}

addEventListener('resize', () => { if (ui) layout(); });
document.fonts.ready.then(() => { if (ui) layout(); });

// ---------- سير اللعب ----------
// كل حركة تمر من هني
function act(move) {
  const before = game.event.id;
  clearTimeout(timer);
  move();
  if (game.event.id !== before) picked = [];
  step();
}

function step() {
  save();
  render();
  if (game.stage === 'over') return;
  const bot = !myTurn();
  const { stage, card } = game;
  if (stage === 'result') timer = setTimeout(() => act(() => game.penalty()), 3000);
  else if (stage === 'show') {
    const wait = card === 'challenge' ? 1100 : typeof card === 'number' ? 1000 : 1700;
    timer = setTimeout(() => act(() => game.resolve()), wait);
  } else if (bot) {
    const wait = { draw: 600, gift: 1000, remove: 1100, salamo: 900, ask: 3000 }[stage];
    timer = setTimeout(() => act(() => game.botStep()), (ui.pause ? wait + 500 : wait) + (Number(ui.arriving) || 0));
  } else if (stage === 'ask') timer = setTimeout(() => act(() => game.timeout()), ASK_SECONDS * 1000);
  else if (stage === 'salamo') timer = setTimeout(() => act(() => game.forget()), LEVELS[game.level].shout * 1000);
  ui.pause = false;
}

function save() {
  if (game.stage !== 'over') { store.set(SAVE, game); return; }
  if (game.counted) return;
  game.counted = true;                     // المباراة تنحسب مرة وحدة
  store.drop(SAVE);
  const stats = store.get(STATS) || {};
  const row = stats[game.level] || { played: 0, won: 0 };
  stats[game.level] = { played: row.played + 1, won: row.won + (game.winner === 0 ? 1 : 0) };
  store.set(STATS, stats);
}

function tapSlot(v) {
  if (!(game.stage === 'remove' && myTurn() && game.seats[0].cards[v])) return;
  if (game.count === 1) { act(() => game.remove([v])); return; }       // وحدة: ضغطة وتنزع
  picked = picked.includes(v) ? picked.filter((x) => x !== v) : [...picked, v].slice(-game.count);
  render();
}

// ---------- الكلام ----------
// الحكم بسرعة تحت الكومة أول ما تنكشف البطاقة
function ruling() {
  const card = game.card;
  const me = game.turn === 0;
  const who = nameOf(game.turn);
  if (typeof card === 'number') {
    if (game.seats[game.turn].cards[card]) return 'مكررة: ترجع للكومة';
    return me ? `✓ خانة ${AR(card)} في لوحتك` : `✓ ${who}: خانة ${AR(card)}`;
  }
  if (card === 'challenge') return '⚡ أتحدّاك!';
  if (card === 'plus2') return me ? '+٢ اختر صديقك' : `+٢ من ${who}`;
  if (card === 'skip') { const t = game.nextSeat(); return t === 0 ? '⊘ طاف دورك' : `⊘ ${nameOf(t)} طاف دوره`; }
  if (card === 'reverse') return '⇄ انعكس الدور';
  const n = Math.min(card === 'minus2' ? 2 : 4, game.filled(game.turn));
  if (!n) return 'اللوحة فاضية، ما ينزع شي';
  return me ? `انزع ${AR(n)}` : `${who} ينزع ${AR(n)}`;
}

function news(e) {
  const you = e.seat === 0;
  const who = nameOf(e.seat);
  switch (e.type) {
    case 'draw': return ruling();
    case 'gift': return e.target === 0 ? 'اسحب بطاقتين في دورك' : `${nameOf(e.target)} يسحب بطاقتين`;
    case 'removed': return `${you ? 'نزعت' : `${who} نزع`}: ${e.values.map((v) => VALUES[v][0]).join('، ')}`;
    case 'nothing': return `${you ? 'لوحتك' : `لوحة ${who}`} فاضية، ما ينزع شي`;
    case 'salamo': return `📣 ${you ? 'صرخت' : `${who} صرخ`}: سلامو!`;
    case 'forgot': return `${you ? 'نسيت' : `${who} نسي`} «سلامو!»، وانتزعت «${VALUES[e.values[0]][0]}»`;
    default: return null;               // الباقي: يظل آخر كلام ظاهر
  }
}

function prompt() {
  const mine = myTurn();
  const who = nameOf(game.actor());
  if (game.stage === 'draw') {
    const two = game.left > 1;
    if (mine) return [two ? 'اسحب بطاقتين ← من الكومة' : 'دورك! اسحب من الكومة'];
    return [two ? `${who} يسحب بطاقتين` : `الدور الآن: ${who}`];
  }
  if (game.stage === 'gift') return [mine ? 'اضغط على لوحة صديقك' : `${who} يختار…`];
  if (game.stage === 'remove') {
    if (!mine) return [`${who} ينزع…`];
    if (game.count === 1) return ['اضغط البطاقة اللي تنزعها'];
    return [`انزع ${stepsWord(game.count)}`, h('button', {
      class: 'go', disabled: picked.length !== game.count, onclick: () => act(() => game.remove(picked)),
    }, `انزع (${AR(picked.length)} من ${AR(game.count)})`)];
  }
  return [];
}

// ---------- الرسم ----------
function render() {
  if (!ui?.field) return;
  const e = game.event;
  const fresh = e.id !== ui.seen;
  ui.seen = e.id;

  // النص أول، عشان البطاقة الطايرة تعرف من وين تطلع
  renderStack(fresh && e.type === 'draw');
  if (fresh && e.type === 'placed') land(e.seat, e.card);
  if (fresh && e.type === 'removed') leaveBoard(e.seat, e.values);

  if ((game.turns || 0) !== ui.turns) passTurn(fresh && e.type === 'placed' ? 560 : 0);

  ui.seats.forEach((seat, s) => {
    const data = game.seats[s];
    seat.slots.forEach((slot, i) => {
      const v = i + 1;
      const has = data.cards[v] && !ui.hidden.has(`${s}-${v}`);
      const img = slot.firstChild;
      const src = picture(has ? `v${v}` : `slot${v}`);
      if (!img.src.endsWith(src)) img.src = src;
      slot.classList.toggle('has', has);
      const can = s === 0 && game.stage === 'remove' && game.remover === 0 && has;
      slot.classList.toggle('can', can);
      slot.classList.toggle('picked', s === 0 && picked.includes(v));
    });
    const active = !ui.arriving && game.stage !== 'over' && game.actor() === s;
    seat.box.classList.toggle('turn', active);
    const out = !!game.out?.[s] && !active;
    seat.box.classList.toggle('out', out);
    seat.ban.hidden = !out;
    seat.plate.classList.toggle('turn', active);
    const choose = s > 0 && game.stage === 'gift' && myTurn();
    seat.box.classList.toggle('pick', choose);
    if (s > 0) seat.box.setAttribute('aria-label', `لوحة ${data.name}${choose ? '، اختره' : ''}`);
    seat.count.textContent = `${AR(game.filled(s))}/٩`;
    seat.badge.textContent = game.skipped[s] ? '⊘' : game.due[s] ? `+${AR(game.due[s])}` : game.filled(s) === 8 ? '!' : '';
  });

  // way = 1 يعني عكس عقارب الساعة على الشاشة: من تحت لليمين لفوق
  const reversed = game.way === -1;
  ui.way.classList.toggle('back', reversed);
  ui.way.lastChild.textContent = reversed ? 'مع عقارب الساعة' : 'عكس عقارب الساعة';
  ui.way.setAttribute('aria-label', `الدور ماشي ${ui.way.lastChild.textContent}`);
  const canDraw = game.stage === 'draw' && myTurn();
  ui.deck.querySelector('b').textContent = AR(game.pile.length);
  ui.deck.classList.toggle('glow', canDraw);
  ui.deck.disabled = !canDraw;

  if (fresh) {
    let text = news(e);
    if (e.jumped?.includes(0)) text = null;
    if (e.shuffled) text = '🔀 دارت الكومة وانخلطت';
    if (text) flash(text, e.type === 'forgot' || (e.type === 'removed' && e.seat === 0) || e.jumped?.includes(0));
    if (['salamo', 'forgot', 'skip', 'gift', 'reverse'].includes(e.type) || e.jumped || e.type === 'removed') ui.pause = true;
  }
  ui.prompt.replaceChildren(...prompt());

  if (fresh && e.type === 'draw' && e.card === 'reverse') announce('⇄ انقلب الدور!');
  if (fresh && e.jumped?.includes(0)) { ui.flash.classList.remove('on'); announce('⊘ طافك الدور', true); }   // مرة وحدة تكفي

  renderAsk();
  renderShout();
  if (game.stage === 'over' && !ui.done) { ui.done = true; setTimeout(renderOver, 1200); }
}

function flash(text, bad) {
  ui.flash.textContent = text;
  ui.flash.classList.toggle('bad', !!bad);
  ui.flash.classList.add('on');
  clearTimeout(ui.flashTimer);             // حكم على السريع، ما يظل مغطي اللوحات
  ui.flashTimer = setTimeout(() => ui.flash.classList.remove('on'), 2800);
  if (!calm) ui.flash.animate([{ transform: 'translateX(-50%) scale(.6)', opacity: 0 }, { transform: 'translateX(-50%) scale(1.12)', opacity: 1, offset: .6 }, { transform: 'translateX(-50%) scale(1)', opacity: 1 }], { duration: 320 });
}

// الدور انتقل: الشعاع يمشي من اللي خلص للي بعده، وبعدين يشع
function passTurn(wait) {
  const first = ui.turns === -1;
  const from = ui.holder;
  ui.turns = game.turns || 0;
  ui.holder = game.turn;
  const screen = ui;
  const token = (screen.token = (screen.token || 0) + 1);
  const arrived = () => {
    if (ui !== screen || screen.token !== token) return;
    screen.arriving = false;
    render();
    if (game.turn === 0 && game.stage === 'draw') announce('دورك الآن!');
    if (!first && !calm) screen.seats[game.turn].box.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.09)' }, { transform: 'scale(1)' }], { duration: 420 });
  };
  if (first || calm) { screen.arriving = false; queueMicrotask(arrived); return; }
  screen.arriving = wait + SWEEP;
  setTimeout(() => { if (ui === screen && screen.token === token) sweep(from, game.turn, arrived); }, wait);
}

// شعاع على قوس دائرة حوالين الطاولة، بنفس اتجاه اللعب
function sweep(from, to, done) {
  const W = ui.table.clientWidth, H = ui.table.clientHeight;
  const at = {};
  for (const seat of ui.seats) at[seat.side] = spot(seat.box);
  const cx = W / 2;
  const top = at.top ? at.top.y : null;
  const cy = at.right ? at.right.y : (top + at.bottom.y) / 2;
  const rx = at.right ? at.right.x - cx : Math.min(W * .37, 300);
  const down = at.bottom.y - cy;
  const up = top === null ? down * .8 : cy - top;
  const ANGLE = { bottom: 90, right: 0, top: 270, left: 180 };
  const start = ANGLE[ui.seats[from].side];
  const dir = game.way === 1 ? -1 : 1;                       // بالشاشة: الزاوية الزايدة = مع عقارب الساعة
  const span = ((((ANGLE[ui.seats[to].side] - start) * dir) % 360) + 360) % 360 || 360;
  const points = Array.from({ length: 49 }, (_, i) => {
    const a = (start + dir * span * i / 48) * Math.PI / 180;
    return `${(cx + rx * Math.cos(a)).toFixed(1)},${(cy + (Math.sin(a) > 0 ? down : up) * Math.sin(a)).toFixed(1)}`;
  });
  const box = h('div', { class: 'beam', 'data-way': game.way === 1 ? 'ccw' : 'cw' });
  box.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`
    + ['glow', 'core'].map((c) => `<path class="${c}" d="M${points.join('L')}"/>`).join('')
    + '<g><circle r="13"/><path d="M-4,-7 L5,0 L-4,7"/></g></svg>';
  ui.table.append(box);
  const paths = box.querySelectorAll('path.glow, path.core');
  const head = box.querySelector('g');
  const length = paths[0].getTotalLength();
  const tail = Math.min(length * .7, 190);
  for (const path of paths) {
    path.style.strokeDasharray = `${tail} ${length * 2}`;
    path.animate([{ strokeDashoffset: tail }, { strokeDashoffset: tail - length }], { duration: SWEEP, easing: 'ease-in-out', fill: 'both' });
  }
  const frames = Array.from({ length: 31 }, (_, i) => {
    const p = paths[0].getPointAtLength(length * i / 30);
    const q = paths[0].getPointAtLength(Math.min(length, length * i / 30 + 2));
    const o = paths[0].getPointAtLength(Math.max(0, length * i / 30 - 2));
    return { transform: `translate(${p.x}px, ${p.y}px) rotate(${Math.atan2(q.y - o.y, q.x - o.x) * 180 / Math.PI}deg)` };
  });
  head.animate(frames, { duration: SWEEP, easing: 'ease-in-out', fill: 'both' });
  setTimeout(() => {
    done();
    box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).finished.then(() => box.remove(), () => box.remove());
  }, SWEEP);
}

// كلمة كبيرة بالنص: دورك الآن، أو طافك الدور
function announce(text, bad) {
  ui.now.textContent = text;
  ui.now.classList.toggle('bad', !!bad);
  ui.now.getAnimations().forEach((a) => a.cancel());
  const at = (scale, opacity, offset) => ({ transform: `translate(-50%, -50%) scale(${scale})`, opacity, offset });
  ui.now.animate([at(.4, 0, 0), at(1.15, 1, .16), at(1, 1, .28), at(1, 1, .82), at(.95, 0, 1)], { duration: 1700 });
}

// ينقل صورة من مكان لمكان فوق الطاولة
function fly(src, from, to, done, ms = 480) {
  if (calm || !from || !to) { done?.(); return; }
  const ghost = h('img', { class: 'ghost', src });
  Object.assign(ghost.style, { left: '0', top: '0', width: `${to.w}px`, height: `${to.w / RATIO}px` });
  ui.table.append(ghost);
  const at = (p) => `translate(${p.x - to.w / 2}px, ${p.y - to.w / RATIO / 2}px) rotate(${p.turn || 0}deg) scale(${p.w / to.w})`;
  ghost.animate([{ transform: at(from) }, { transform: at(to) }], { duration: ms, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' })
    .finished.then(() => { ghost.remove(); done?.(); }, () => ghost.remove());
}

// مركز العنصر داخل الطاولة
function spot(el, w, turn = 0) {
  const r = el.getBoundingClientRect(), t = ui.table.getBoundingClientRect();
  return { x: r.x - t.x + r.width / 2, y: r.y - t.y + r.height / 2, w, turn };
}
const slotSpot = (s, v) => spot(ui.seats[s].slots[v - 1], ui.seats[s].c, TURN[ui.seats[s].side]);

function renderStack(drawn) {
  const live = new Set(game.table.map((t) => t.id));
  for (const [id, el] of ui.cards) if (!live.has(id)) { el.remove(); ui.cards.delete(id); }
  for (const t of game.table) {
    let el = ui.cards.get(t.id);
    const isNew = !el;
    if (isNew) {
      el = h('img', { src: face(t.card), alt: cardName(t.card) });
      ui.cards.set(t.id, el);
      ui.stack.append(el);
    }
    el.style.transform = `translate(${t.x * ui.cardW * .3}px, ${t.y * ui.cardW * .25}px) rotate(${t.tilt}deg)`;
    if (isNew && drawn && t === game.table.at(-1) && !calm) {
      el.style.visibility = 'hidden';
      fly(el.src, spot(ui.deck, ui.deck.offsetWidth), { ...spot(ui.stack, ui.cardW), turn: t.tilt }, () => { el.style.visibility = ''; }, 380);
    }
  }
  ui.stack.disabled = !(game.stage === 'show' && myTurn());
}

// بطاقة القيمة تطير من النص لخانتها
function land(s, v) {
  const key = `${s}-${v}`;
  if (calm) return;
  ui.hidden.add(key);
  const screen = ui;
  fly(face(v), spot(ui.stack, ui.cardW), slotSpot(s, v), () => {
    screen.hidden.delete(key);
    if (ui !== screen) return;
    render();
    ui.seats[s].slots[v - 1].animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 300 });
  }, 620);
}

// المنزوعة ترجع للكومة
function leaveBoard(s, values) {
  for (const v of values) fly(face(v), slotSpot(s, v), spot(ui.deck, ui.deck.offsetWidth * .6), null, 700);
}

// ---------- أتحداك ----------
function renderAsk() {
  const on = game.stage === 'ask' || game.stage === 'result';
  ui.ask.classList.toggle('open', on);
  if (!on) { ui.ask.replaceChildren(); ui.askKey = null; clearInterval(ui.tick); return; }
  const key = `${game.question.i}-${game.stage}`;
  if (ui.askKey === key) return;
  ui.askKey = key;
  clearInterval(ui.tick);
  const q = QUESTIONS[game.question.i];
  const texts = [q.c, ...q.x];
  const who = nameOf(game.turn);
  const mine = game.turn === 0;
  const res = game.result;
  const options = game.question.order.map((k, shown) => h('button', {
    class: !res ? 'opt' : shown === res.right ? 'opt right' : shown === res.chosen ? 'opt wrong' : 'opt dim',
    disabled: !!res || !mine,
    onclick: () => act(() => game.answer(shown)),
  }, texts[k]));
  let top;
  if (res) {
    const t = res.target;
    const empty = !game.filled(t);
    top = [
      h('div', { class: res.correct ? 'verdict yes' : 'verdict no' }, res.timeout ? '⏰ انتهى الوقت' : res.correct ? '✓ إجابة صحيحة' : '✗ إجابة خاطئة'),
      h('div', { class: 'sentence', role: 'status' }, empty ? `${t === 0 ? 'لوحتك' : `لوحة ${nameOf(t)}`} فاضية، ما ينزع شي`
        : t === 0 ? 'تنزع بطاقة من لوحتك' : `${nameOf(t)} ينزع بطاقة من لوحته`),
    ];
  } else {
    const seconds = h('b', {}, AR(ASK_SECONDS));
    let left = ASK_SECONDS;
    ui.tick = setInterval(() => { left -= 1; seconds.textContent = AR(Math.max(0, left)); }, 1000);
    top = [
      h('div', { class: 'who' }, mine ? '⚡ أتحدّاك! جاوب بسرعة' : `⚡ أتحدّاك! السؤال لـ ${who}`),
      h('div', { class: 'time' }, h('i', { style: `--t:${ASK_SECONDS}s` }), seconds),
    ];
  }
  ui.ask.replaceChildren(h('div', { class: 'sheet', role: 'dialog', 'aria-label': 'أتحداك' },
    top,
    h('div', { class: 'tag' }, `الصف ${GRADES[q.g]} · ${q.t}`),
    h('h2', {}, q.q),
    h('div', { class: 'options' }, options),
    res && h('button', { class: 'go', onclick: () => act(() => game.penalty()) }, 'تمام')));
}

function renderShout() {
  const on = game.stage === 'salamo' && game.turn === 0;
  ui.shout.classList.toggle('open', on);
  if (!on) { ui.shout.replaceChildren(); return; }
  if (ui.shout.firstChild) return;
  ui.shout.append(h('button', { class: 'big', style: `--t:${LEVELS[game.level].shout}s`, onclick: () => act(() => game.shout()) },
    h('b', {}, 'سلامو!'), h('span', {}, 'اضغط بسرعة'), h('i', {})));
}

// ---------- النهاية ----------
function renderOver() {
  if (!ui || game?.stage !== 'over') return;
  const won = game.winner === 0;
  const row = (store.get(STATS) || {})[game.level];
  const say = h('div', { class: 'pledge' });
  const pick = (v) => {
    store.set(PLEDGE, v);
    say.replaceChildren(h('b', {}, VALUES[v][0]), h('q', {}, VALUES[v][1]),
      h('span', {}, 'قل لمن حولك: كيف بتطبّقها هذا الأسبوع؟'));
  };
  ui.over.replaceChildren(h('div', { class: 'card-box', role: 'dialog', 'aria-label': 'نهاية اللعبة' },
    h('div', { class: 'cup' }, won ? '🏆' : '🌟'),
    h('h2', {}, won ? 'سلامو! فزت' : `فاز ${game.seats[game.winner].name}`),
    h('p', {}, won ? 'ملأت خاناتك التسع، ما شاء الله' : `ملأت أنت ${AR(game.filled(0))} من ٩. حظًّا أوفر المرة الجاية`),
    row && h('p', { class: 'saved' }, `سجلك (${LEVEL_NAMES[game.level]}): فزت ${AR(row.won)} من ${AR(row.played)}`),
    h('p', { class: 'askv' }, won ? 'اختر قيمة وقل كيف بتطبّقها:' : 'وأنت، أي قيمة بتطبّقها هذا الأسبوع؟'),
    h('div', { class: 'chips' }, [1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => h('button', {
      class: 'chip', style: `--c:${VALUES[v][2]}`,
      onclick: (ev) => { ev.currentTarget.parentNode.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === ev.currentTarget)); pick(v); },
    }, VALUES[v][0]))),
    say,
    h('button', { class: 'go', onclick: start }, 'لعبة جديدة'),
    h('button', { class: 'alt', onclick: setup }, 'رجوع')));
  ui.over.classList.add('open');
  if (won && !calm) confetti();
}

function confetti() {
  const colors = ['#C9A04A', '#E3C47A', '#1F8A4C', '#D94A34', '#ffffff'];
  for (let k = 0; k < 90; k++) {
    const bit = h('i', { class: 'confetti', style: `left:${Math.random() * 100}vw;background:${colors[k % colors.length]}` });
    document.body.append(bit);
    bit.animate([{ transform: 'translateY(-10vh) rotate(0)' }, { transform: `translate(${(Math.random() - .5) * 160}px, 110vh) rotate(${Math.random() * 900}deg)` }],
      { duration: 1800 + Math.random() * 1600, delay: Math.random() * 500, easing: 'cubic-bezier(.3,.4,.7,1)' }).onfinish = () => bit.remove();
  }
  navigator.vibrate?.([140, 70, 140, 70, 260]);
}

setup();
