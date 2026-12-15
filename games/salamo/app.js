// شاشة «سلامو»: البداية، والسجادة، واللوحات حواليها
const { VALUES, ACTIONS, LEVELS, ASK_SECONDS } = Salamo;
const SAVE = 'thabit.salamo.game2';
const SAVE_GROUP = 'thabit.salamo.group';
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
let groupPlayers = Math.min(4, store.get('thabit.salamo.groupPlayers') || 4);

// فردي: المقعد ٠ أنت والباقي كمبيوتر. جماعي (game.group): كلهم ناس حول شاشة وحدة
const isYou = (seat) => !game.group && seat === 0;
const human = (seat) => !!game.group || seat === 0;
const nameOf = (seat) => (isYou(seat) ? 'أنت' : game.seats[seat].name);
const myTurn = () => human(game.actor());
const PLAYER_NAMES = ['اللاعب الأول', 'اللاعب الثاني', 'اللاعب الثالث', 'اللاعب الرابع'];
// علامة المنع: دائرة حمراء عليها خط
const BAN = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="41" fill="#fff4" stroke="#fff" stroke-width="18"/><path d="M22 22 78 78" stroke="#fff" stroke-width="18"/><circle cx="50" cy="50" r="41" fill="none" stroke="#c4232b" stroke-width="12"/><path d="M22 22 78 78" stroke="#c4232b" stroke-width="12"/></svg>';

// ---------- شاشة الشعار ----------
// أول ما تنفتح اللعبة: الشعار ولمعته، وأي ضغطة تودّي لاختيار طريقة اللعب
// أماكن النجمات على كلمة «سلامو» بالنسبة المئوية من الشعار، وتأخير كل وحدة بالثانية
const TWINKLES = [[65, 30, 11, 0], [47, 35, 8, .35], [94, 39, 9, .15], [81, 43, 6, .55], [36, 41, 7, .25], [13, 43, 9, .45], [5, 70, 7, .1]];
function splash() {
  const go = () => { removeEventListener('keydown', onKey); setup(); };
  const onKey = (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest?.('a')) { e.preventDefault(); go(); } };
  addEventListener('keydown', onKey);
  app.replaceChildren(h('div', { class: 'splash', onclick: (e) => { if (!e.target.closest('a')) go(); } },
    h('a', { class: 'back', href: '../../' }, '‹ كل الألعاب'),
    h('div', { class: 'shiny' },
      h('img', { src: 'assets/logo.png', alt: 'سلامو' }),
      h('i', { class: 'halo', 'aria-hidden': 'true' }),
      h('i', { class: 'sweep', 'aria-hidden': 'true' }),
      TWINKLES.map(([x, y, w, d]) => h('i', { class: 'star', 'aria-hidden': 'true', style: `left:${x}%;top:${y}%;width:${w}%;--d:${d}s` }))),
    h('button', { class: 'tap' }, 'اضغط في أي مكان للبدء'),
    h('p', { class: 'credit' }, 'من إصدارات نادي ثابت · تصميم وإعداد: أ. محمد الشافعي')));
}

// ---------- البداية ----------
function setup(mode) {
  clearTimeout(timer);
  game = null;
  ui = null;
  const stats = store.get(STATS) || {};
  const pledge = store.get(PLEDGE);
  const record = [1, 2, 3].filter((l) => stats[l]).map((l) => `${LEVEL_NAMES[l]}: فزت ${AR(stats[l].won)} من ${AR(stats[l].played)}`);
  const choose = (label, list, current, pick) => h('div', { class: 'choose' }, h('span', {}, label),
    h('div', { class: 'chips', role: 'group', 'aria-label': label }, list.map(([value, text]) => h('button', {
      class: value === current ? 'chip on' : 'chip', 'aria-pressed': String(value === current), onclick: () => { pick(value); setup(mode); },
    }, text))));
  const counts = [2, 3, 4].map((n) => [n, AR(n)]);
  const option = (id, icon, title, note) => h('button', { class: 'mode', 'data-mode': id, onclick: () => setup(id) },
    h('i', { 'aria-hidden': 'true' }, icon), h('b', {}, title), h('small', {}, note));
  let panel;
  if (mode === 'solo') {
    panel = h('div', { class: 'panel' },
      h('h2', {}, 'لعب فردي'),
      choose('عدد اللاعبين', counts, players, (n) => { players = n; store.set('thabit.salamo.players', n); }),
      h('p', { class: 'hint' }, `أنت ومعك ${players === 2 ? 'لاعب كمبيوتر واحد' : `${AR(players - 1)} من الكمبيوتر`}`),
      choose('المستوى', [1, 2, 3].map((n) => [n, LEVEL_NAMES[n]]), level, (n) => { level = n; store.set('thabit.salamo.level', n); }),
      h('button', { class: 'go', onclick: () => start('solo') }, 'ابدأ اللعب'),
      h('button', { class: 'link', onclick: () => setup() }, 'رجوع'));
  } else if (mode === 'group') {
    panel = h('div', { class: 'panel' },
      h('h2', {}, 'لعب جماعي'),
      choose('كم عدد اللاعبين (وأنت منهم)؟', counts, groupPlayers, (n) => { groupPlayers = n; store.set('thabit.salamo.groupPlayers', n); }),
      h('p', { class: 'note' }, 'سيتم اللعب على شاشة واحدة: حطوا الجهاز بالنص، وكل واحد يقعد من ناحيته.'),
      h('p', { class: 'hint' }, 'يفضّل جهاز لوحي (آيباد)، وينفع الهاتف.'),
      h('button', { class: 'go', onclick: () => start('group') }, 'ابدأ اللعب'),
      h('button', { class: 'link', onclick: () => setup() }, 'رجوع'));
  } else {
    panel = h('div', { class: 'modes' },
      option('solo', '👤', 'لعب فردي', 'أنت ضد الكمبيوتر'),
      option('group', '👥', 'لعب جماعي', 'من لاعبين إلى أربعة على شاشة وحدة'),
      store.get(SAVE) && h('button', { class: 'alt', onclick: () => resume(SAVE) }, 'كمّل لعبتك الفردية'),
      store.get(SAVE_GROUP) && h('button', { class: 'alt', onclick: () => resume(SAVE_GROUP) }, 'كمّلوا لعبتكم الجماعية'),
      h('button', { class: 'link', onclick: showRules }, 'طريقة اللعب'));
  }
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
    panel,
    record.length > 0 && h('p', { class: 'record' }, record.join(' · ')),
    pledge && h('p', { class: 'record' }, `وعدك: أطبّق «${VALUES[pledge][0]}»`),
    h('p', { class: 'credit' }, 'من إصدارات نادي ثابت · تصميم وإعداد: أ. محمد الشافعي')));
}

function start(mode) {
  if (mode === 'group') {
    game = new Salamo({ players: groupPlayers, level: 1 });     // مهلة «سلامو!» الأطول
    game.group = true;
    game.seats.forEach((seat, s) => { seat.name = PLAYER_NAMES[s]; });
  } else game = new Salamo({ players, level });
  build();
  step();
}

function resume(key) {
  const saved = store.get(key);
  if (!saved) return setup();
  game = Salamo.restore(saved);
  build();
  step();
}

function showRules() {
  const list = [
    game?.group ? 'في دورك اضغط على بطاقاتك اللي على يمينك.' : 'في دورك اضغط على الكومة واسحب بطاقة.',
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
  const group = !!game.group;
  const seats = game.seats.map((seat, s) => {
    const side = where[s];
    const slots = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => h(human(s) ? 'button' : 'div', {
      class: 'slot', 'data-v': v, onclick: human(s) ? () => tapSlot(s, v) : null,
    }, h('img', { src: picture(`slot${v}`), alt: human(s) ? VALUES[v][0] : '' })));
    const board = h('div', { class: 'board' }, slots);
    // بالجماعي اللوحة فيها أزرار، فالمربع نفسه يكون div
    const box = h(group || s === 0 ? 'div' : 'button', {
      class: `seat ${side}`, 'data-seat': s,
      onclick: !group && s === 0 ? null : () => game.stage === 'gift' && myTurn() && s !== game.turn && act(() => game.gift(s)),
    }, board);
    const ban = h('div', { class: 'ban', hidden: true });
    ban.innerHTML = BAN;
    ban.append(h('b', {}, human(s) ? 'طافك الدور' : 'طاف دوره'));
    box.append(ban);
    const gift = h('div', { class: 'ban gift', hidden: true }, h('i', {}, '+٢'), h('b', {}, 'سحبتين'));
    if (group) box.append(gift);
    const count = h('b', {});
    const badge = h('em', {});
    const plate = h('div', { class: group ? 'plate other' : s === 0 ? `plate ${side}` : `plate ${side} other` },
      h('span', {}, isYou(s) ? 'أنت' : seat.name), count, badge);
    // بطاقات كل لاعب على يمينه
    const deck = group && h('button', {
      class: 'deck mine', 'aria-label': `بطاقات ${seat.name}`,
      onclick: () => game.stage === 'draw' && game.turn === s && act(() => game.draw()),
    }, h('img', { src: picture('back'), alt: '' }));
    const zone = group && h('div', { class: `zone ${side}` }, plate, box, deck);
    return { side, box, board, slots, plate, count, badge, ban, gift, deck, zone };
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
    deck: !group && h('button', { class: 'deck', 'aria-label': 'اسحب بطاقة', onclick: () => game.stage === 'draw' && myTurn() && act(() => game.draw()) },
      h('img', { src: picture('back'), alt: '' }), h('b', {})),
    flash: h('div', { class: 'flash', role: 'status' }),
    now: h('div', { class: 'now', role: 'status' }),
    prompt: h('div', { class: 'prompt' }),
    ask: h('div', { class: 'ask' }),
    shout: h('div', { class: 'shout' }),
    over: h('div', { class: 'over' }),
  };
  // بالجماعي الكلام يلف ناحية صاحبه: كل رسالة داخل محور بنص الطاولة
  const texts = [ui.flash, ui.prompt, ui.now];
  if (group) ui.pivots = texts.map((el) => h('div', { class: 'pivot' }, el));
  ui.notes = h('div', { class: 'notes' });
  ui.pop = h('div', { class: 'pop' });
  ui.table = h('div', { class: 'table' }, ui.bg, seats.flatMap((s) => (group ? [s.zone] : [s.box, s.plate])), ui.stack, ui.way, ui.deck || [], ui.pivots || texts,
    group ? [ui.notes, ui.pop] : []);
  app.replaceChildren(h('div', { class: group ? 'game group' : 'game' },
    h('header', {},
      h('button', { class: 'small', onclick: showRules }, 'القواعد'),
      h('strong', {}, 'سلامو'),
      h('button', { class: 'small', onclick: () => setup(group ? 'group' : 'solo') }, 'خروج')),
    ui.table, ui.ask, ui.shout, ui.over));
  layout();
}

// رسالة الدور على يسار صاحبها (بطاقاته على يمينه). وإذا يساره ضيق، تقعد قدام لوحته
const LEFT_OF = { bottom: [-1, 0], right: [0, 1], top: [1, 0], left: [0, -1] };      // يسار اللاعب على الشاشة
const INWARD = { bottom: [0, -1], right: [-1, 0], top: [0, 1], left: [1, 0] };
function placePrompt(s) {
  if (!game.group || !ui.plan) return;
  const { rect, zw, zh, NAME, sides } = ui.plan;
  const W = ui.table.clientWidth, H = ui.table.clientHeight;
  const side = sideOf(s), r = rect[side], el = ui.prompt;
  const [dx, dy] = LEFT_OF[side], [ix, iy] = INWARD[side];
  const zx = r.x + r.w / 2, zy = r.y + r.h / 2;
  const bx = zx - ix * NAME / 2, by = zy - iy * NAME / 2;            // نص لوحته
  const edge = dx ? zx + dx * zw / 2 : zy + dy * zw / 2;
  let free = (dx ? (dx < 0 ? edge : W - edge) : (dy < 0 ? edge : H - edge)) - 4;
  for (const other of sides.filter((x) => x !== side)) {
    const o = rect[other];
    const beside = dx ? o.y < by + 40 && o.y + o.h > by - 40 : o.x < bx + 40 && o.x + o.w > bx - 40;
    const gap = dx ? (dx < 0 ? edge - (o.x + o.w) : o.x - edge) : (dy < 0 ? edge - (o.y + o.h) : o.y - edge);
    if (beside && gap >= 0) free = Math.min(free, gap);
  }
  let x, y;
  if (free >= 84) {
    el.style.maxWidth = `${Math.min(200, free - 12)}px`;
    const along = Math.abs(edge - (dx ? zx : zy)) + 6 + el.offsetWidth / 2;
    [x, y] = dx ? [zx + dx * along, by] : [bx, zy + dy * along];
  } else {
    el.style.maxWidth = `${Math.min(200, zw + 40)}px`;
    const along = zh / 2 + el.offsetHeight / 2 + 2;
    [x, y] = [zx + ix * along, zy + iy * along];
  }
  el.style.left = '0px';
  el.style.top = '0px';
  Object.assign(el.parentNode.style, { left: `${x}px`, top: `${y}px` });
}

// ---------- إشعارات الجماعي ----------
// يلف المربع ناحية اللاعب، ويصغره ويزيحه لين يدخل كله بالطاولة
function settle(box, s, x, y) {
  const deg = TURN[sideOf(s)], sideways = deg % 180 !== 0;
  const W = ui.table.clientWidth, H = ui.table.clientHeight;
  const w = sideways ? box.offsetHeight : box.offsetWidth, h2 = sideways ? box.offsetWidth : box.offsetHeight;
  const k = Math.min(1, (W - 12) / w, (H - 12) / h2);
  const keep = (v, half, size) => Math.min(size - half - 6, Math.max(half + 6, v));
  box.style.left = `${keep(x, w * k / 2, W)}px`;
  box.style.top = `${keep(y, h2 * k / 2, H)}px`;
  box.style.transform = `translate(-50%, -50%) rotate(${deg}deg) scale(${k})`;
}

// إشعار سريع فوق لوحة اللاعب s، يختفي من نفسه أو أول ما تنسحب البطاقة اللي بعدها
function notify(s, title, text, { card, bad } = {}) {
  const r = ui.plan.rect[sideOf(s)];
  const box = h('div', { class: `notice${card ? ' big' : ''}${bad ? ' bad' : ''}`, 'data-seat': s, role: 'status' },
    card && h('img', { src: face(card), alt: cardName(card) }), h('strong', {}, title), text && h('span', {}, text));
  box.style.width = `${Math.max(120, Math.min(card ? 180 : 210, ui.plan.zw * .85))}px`;
  ui.notes.querySelectorAll(`[data-seat="${s}"]`).forEach((old) => old.remove());
  ui.notes.append(box);
  settle(box, s, r.x + r.w / 2, r.y + r.h / 2);
  setTimeout(() => box.remove(), 2400);
}

function groupNews(e) {
  const who = nameOf(e.seat);
  if (e.type === 'draw') {
    ui.notes.replaceChildren();
    if (typeof e.card === 'number' && game.seats[e.seat].cards[e.card]) notify(e.seat, 'مكررة!', 'ترجع للكومة', { bad: true });
  } else if (e.type === 'gift') notify(e.target, 'حصلت على سحبتين!', `من ${who}`, { card: 'plus2' });
  else if (e.type === 'skip') notify(e.target, 'طافك الدور!', `${who} وقّف دورك`, { card: 'skip', bad: true });
  else if (e.type === 'removed') notify(e.seat, 'انتزعت من لوحتك', e.values.map((v) => VALUES[v][0]).join('، '), { bad: true });
  else if (e.type === 'forgot') notify(e.seat, 'نسيت «سلامو!»', `انتزعت «${VALUES[e.values[0]][0]}»`, { bad: true });
  else if (e.type === 'salamo') notify(e.seat, '📣 سلامو!', 'باقي لك خانة وحدة');
  else if (e.type === 'nothing') notify(e.seat, 'لوحتك فاضية', 'ما ينزع شي');
}

// الحكم مربع كبير بشكل البطاقة، ملفوف ناحية اللي سحبها
function renderPop() {
  if (!game.group) return;
  const { stage, card, turn } = game;
  const choosing = stage === 'gift';
  const rule = stage === 'show' && typeof card !== 'number' && card !== 'challenge' && card !== 'plus2';
  const key = choosing || rule ? `${stage}-${game.thrown}` : null;
  if (key === ui.popKey) return;
  ui.popKey = key;
  ui.pop.replaceChildren();
  if (!key) return;
  let text = 'اختر من يسحب سحبتين';
  if (card === 'skip') text = `${nameOf(game.nextSeat())} يطوفه الدور`;
  else if (card === 'reverse') text = 'انقلب اتجاه اللعب';
  else if (rule) {
    const want = card === 'minus2' ? 2 : 4, have = game.filled(turn);
    text = !have ? 'لوحتك فاضية، ما ينزع شي' : have <= want ? 'تنزع كل بطاقاتك' : `انزع ${stepsWord(want)} من لوحتك`;
  }
  const box = h('div', { class: choosing ? 'popbox choose' : 'popbox', role: 'dialog', 'aria-label': cardName(card), onclick: rule ? () => act(() => game.resolve()) : null },
    h('img', { src: face(card), alt: cardName(card) }),
    h('strong', {}, text),
    choosing && h('div', { class: 'picks' }, game.others().map((s) => h('button', { class: 'go', 'data-seat': s, onclick: () => act(() => game.gift(s)) },
      `${game.seats[s].name} (${AR(game.filled(s))}/٩)`))));
  box.style.width = `${Math.min(270, ui.table.clientWidth - 40)}px`;
  ui.pop.append(box);
  settle(box, turn, ui.table.clientWidth / 2, ui.table.clientHeight / 2);
}

// ---------- اتجاه اللاعب (جماعي) ----------
const sideOf = (s) => ui.seats[s].side;
const deckOf = (s) => ui.seats[s].deck || ui.deck;
// يلف الرسالة ناحية اللاعب s
function aim(el, s) {
  if (game.group) el.parentNode.style.transform = `rotate(${TURN[sideOf(s)]}deg)`;
}
// يلف نافذة كاملة (السؤال، سلامو، النهاية) ناحيته، ويصغرها لين تدخل الشاشة
function fit(panel) {
  const deg = TURN[sideOf(Number(panel.dataset.seat))];
  const sideways = deg % 180 !== 0;
  if (!panel.classList.contains('spin')) panel.style.width = `${Math.min(420, (sideways ? innerHeight : innerWidth) - 24)}px`;
  const w = panel.offsetWidth, tall = panel.offsetHeight;
  const k = Math.min(1, (innerHeight - 16) / (sideways ? w : tall), (innerWidth - 16) / (sideways ? tall : w));
  panel.style.transform = `translate(-50%, -50%) rotate(${deg}deg) scale(${k})`;
}
function turnTo(panel, s) {
  if (!game.group) return;
  panel.dataset.seat = s;
  panel.classList.add('turned');
  fit(panel);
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

// الجماعي: كل اللوحات بنفس المقاس، وكل لاعب لوحته واسمه وبطاقاته ملفوفين ناحيته.
// ندور أكبر مقاس تدخل فيه الأربع جهات بدون ما تتراكب، ويبقى النص فاضي للبطاقة المكشوفة
function groupPlan(W, H) {
  // الأفضل لوحات الجانبين بنص الجنب، إلا إذا هالشي يصغر البطاقات واجد
  const centred = fitPlan(W, H, true), free = fitPlan(W, H, false);
  return centred.c >= free.c * .82 ? centred : free;
}

function fitPlan(W, H, centred) {
  const sides = order();
  const NAME = 24, EDGE = 4;
  const hit = (a, b) => a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1;
  for (let c = 130; c >= 14; c--) {
    const bw = 3 * c + 14, bh = 3 * c / RATIO + 14;
    const gap = Math.max(5, c * .12), dw = c * 1.05;
    const zw = bw + gap + dw, zh = bh + NAME;
    const card = Math.min(150, Math.max(36, c * (c < 40 ? 1.25 : 1.6)));
    const free = card / RATIO + (c < 30 ? 8 : 16);
    const low = H - zh - EDGE;
    const mid = ((sides.includes('top') ? zh + EDGE : 0) + low) / 2;
    for (const [cy, sideY] of [[H / 2, H / 2], [mid, H / 2], ...(centred ? [] : [[mid, mid]])]) {
      const rect = {
        bottom: { x: (W - zw) / 2, y: low, w: zw, h: zh },
        top: { x: (W - zw) / 2, y: EDGE, w: zw, h: zh },
        right: { x: W - zh - EDGE, y: sideY - zw / 2, w: zh, h: zw },
        left: { x: EDGE, y: sideY - zw / 2, w: zh, h: zw },
      };
      const used = sides.map((side) => rect[side]);
      used.push({ x: (W - free) / 2, y: cy - free / 2, w: free, h: free });
      const inside = used.every((r) => r.x >= 0 && r.y >= 0 && r.x + r.w <= W && r.y + r.h <= H);
      if ((inside && used.every((r, i) => used.slice(i + 1).every((o) => !hit(r, o)))) || c === 14) {
        return { c, bw, bh, gap, dw, zw, zh, NAME, rect, card, cy, sideY, free, sides };
      }
    }
  }
}

function layoutGroup() {
  const W = ui.table.clientWidth, H = ui.table.clientHeight;
  ui.plan = { W, H, ...groupPlan(W, H) };
  const { c, bw, bh, gap, dw, zw, zh, NAME, rect, card, cy, sideY, free, sides } = ui.plan;
  ui.seats.forEach((seat) => {
    const r = rect[seat.side];
    Object.assign(seat.zone.style, {
      left: `${r.x + r.w / 2 - zw / 2}px`, top: `${r.y + r.h / 2 - zh / 2}px`, width: `${zw}px`, height: `${zh}px`,
      transform: `rotate(${TURN[seat.side]}deg)`,
    });
    Object.assign(seat.box.style, { left: '0px', top: `${NAME}px`, width: `${bw}px`, height: `${bh}px` });
    seat.board.style.setProperty('--c', `${c}px`);
    seat.board.style.transform = 'translate(-50%, -50%)';
    seat.c = c;
    Object.assign(seat.plate.style, { left: `${bw / 2}px`, top: `${NAME / 2 - 1}px` });
    Object.assign(seat.deck.style, { left: `${bw + gap}px`, top: `${NAME + (bh - dw / RATIO) / 2}px`, width: `${dw}px` });
  });
  const tall = card / RATIO;
  Object.assign(ui.stack.style, { left: `${W / 2}px`, top: `${cy}px`, width: `${card}px`, height: `${tall}px` });
  // علامة الاتجاه جنب الكومة، وإذا الشاشة ضيقة ندور لها أقرب مكان فاضي
  const taken = sides.map((side) => rect[side]).concat({ x: W / 2 - card / 2, y: cy - tall / 2, w: card, h: tall });
  const clear = ([x, y]) => x >= 18 && x <= W - 18 && y >= 18 && y <= H - 18
    && taken.every((r) => x + 17 < r.x || x - 17 > r.x + r.w || y + 17 < r.y || y - 17 > r.y + r.h);
  const sideTop = sides.length > 2 ? sideY - zw / 2 : cy;
  const spots = [[W / 2 - card / 2 - 22, cy], [W / 2, ((sides.includes('top') ? zh : 0) + sideTop) / 2],
    [W / 2 + zw / 2 + 24, cy - tall / 2], [W / 2 - zw / 2 - 24, zh / 2], [W / 2 + zw / 2 + 24, zh / 2], [24, 24]];
  const [wx, wy] = spots.find(clear) || spots[0];
  Object.assign(ui.way.style, { left: `${wx}px`, top: `${wy}px` });
  for (const pivot of ui.pivots) Object.assign(pivot.style, { left: `${W / 2}px`, top: `${cy}px` });
  const room = `${Math.max(116, free + 40)}px`;
  Object.assign(ui.flash.style, { left: '0px', top: `${-tall / 2 - 14}px`, maxWidth: room });
  ui.prompt.style.left = '0px';
  Object.assign(ui.now.style, { left: '0px', top: '0px' });
  ui.cardW = card;
  ui.bigW = Math.max(card, Math.min(Math.max(card * 1.7, 110), W * .42, H * .3));   // وأول ما تنكشف تكبر
  ui.popKey = undefined;
  ui.field = { x: 22, y: 22, w: W - 44, h: H - 44 };
  ui.bg.innerHTML = Rug.draw(W, H, ui.field);
  render();
  document.querySelectorAll('.turned').forEach(fit);
}

function layout() {
  if (!ui) return;
  if (game.group) return layoutGroup();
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
  if (stage === 'result') timer = setTimeout(() => act(() => game.penalty()), game.group ? 4500 : 3000);
  else if (stage === 'show') {
    // بالجماعي: «ما قصّرت» يطلع اختيارها على طول، وباقي الأحكام وقتها أطول شوي عشان تنقرا
    const wait = card === 'challenge' ? 1100 : typeof card === 'number' ? (game.group ? 1300 : 1000) : !game.group ? 1700 : card === 'plus2' ? 420 : 2200;
    timer = setTimeout(() => act(() => game.resolve()), wait);
  } else if (bot) {
    const wait = { draw: 600, gift: 1000, remove: 1100, salamo: 900, ask: 3000 }[stage];
    timer = setTimeout(() => act(() => game.botStep()), (ui.pause ? wait + 500 : wait) + (Number(ui.arriving) || 0));
  } else if (stage === 'ask') timer = setTimeout(() => act(() => game.timeout()), ASK_SECONDS * 1000);
  else if (stage === 'salamo') timer = setTimeout(() => act(() => game.forget()), LEVELS[game.level].shout * 1000);
  ui.pause = false;
}

function save() {
  const key = game.group ? SAVE_GROUP : SAVE;
  if (game.stage !== 'over') { store.set(key, game); return; }
  if (game.counted) return;
  game.counted = true;                     // المباراة تنحسب مرة وحدة
  store.drop(key);
  if (game.group) return;                  // السجل للعب الفردي بس
  const stats = store.get(STATS) || {};
  const row = stats[game.level] || { played: 0, won: 0 };
  stats[game.level] = { played: row.played + 1, won: row.won + (game.winner === 0 ? 1 : 0) };
  store.set(STATS, stats);
}

function tapSlot(s, v) {
  if (!(game.stage === 'remove' && game.remover === s && game.seats[s].cards[v])) return;
  if (game.count === 1) { act(() => game.remove([v])); return; }       // وحدة: ضغطة وتنزع
  picked = picked.includes(v) ? picked.filter((x) => x !== v) : [...picked, v].slice(-game.count);
  render();
}

// ---------- الكلام ----------
// الحكم بسرعة تحت الكومة أول ما تنكشف البطاقة
function ruling() {
  const card = game.card;
  const me = isYou(game.turn);
  const who = nameOf(game.turn);
  if (typeof card === 'number') {
    if (game.seats[game.turn].cards[card]) return 'مكررة: ترجع للكومة';
    return me ? `✓ خانة ${AR(card)} في لوحتك` : `✓ ${who}: خانة ${AR(card)}`;
  }
  if (card === 'challenge') return '⚡ أتحدّاك!';
  if (card === 'plus2') return me ? '+٢ اختر صديقك' : `+٢ من ${who}`;
  if (card === 'skip') { const t = game.nextSeat(); return isYou(t) ? '⊘ طاف دورك' : `⊘ ${nameOf(t)} طاف دوره`; }
  if (card === 'reverse') return '⇄ انعكس الدور';
  const n = Math.min(card === 'minus2' ? 2 : 4, game.filled(game.turn));
  if (!n) return 'اللوحة فاضية، ما ينزع شي';
  return me ? `انزع ${AR(n)}` : `${who} ينزع ${AR(n)}`;
}

function news(e) {
  const you = isYou(e.seat);
  const who = nameOf(e.seat);
  switch (e.type) {
    case 'draw': return ruling();
    case 'gift': return isYou(e.target) ? 'اسحب بطاقتين في دورك' : `${nameOf(e.target)} يسحب بطاقتين`;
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
    if (game.group) return [h('b', {}, 'دورك الآن!'), h('small', {}, two ? 'اسحب مرتين من بطاقاتك' : 'اضغط على بطاقاتك')];
    if (mine) return [two ? 'اسحب بطاقتين ← من الكومة' : 'دورك! اسحب من الكومة'];
    return [two ? `${who} يسحب بطاقتين` : `الدور الآن: ${who}`];
  }
  if (game.stage === 'gift') return game.group ? [] : [mine ? 'اضغط على لوحة صديقك' : `${who} يختار…`];
  if (game.stage === 'remove') {
    if (!mine) return [`${who} ينزع…`];
    if (game.group && game.remover !== game.turn) return [h('b', {}, `${nameOf(game.turn)} جاوب صح!`), h('small', {}, 'اضغط البطاقة اللي تنزعها')];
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
      const mine = human(s) && game.stage === 'remove' && game.remover === s;
      slot.classList.toggle('can', mine && has);
      slot.classList.toggle('picked', mine && picked.includes(v));
    });
    const active = !ui.arriving && game.stage !== 'over' && game.actor() === s;
    seat.box.classList.toggle('turn', active);
    const out = !!game.out?.[s] && !active;
    seat.box.classList.toggle('out', out);
    seat.ban.hidden = !out;
    seat.gift.hidden = out || game.stage === 'over' || !(game.due[s] > 0 || (s === game.turn && game.left > 1 && game.stage === 'draw'));
    seat.plate.classList.toggle('turn', active);
    const choose = game.stage === 'gift' && myTurn() && (game.group ? s !== game.turn : s > 0);
    seat.box.classList.toggle('pick', choose);
    if (!human(s)) seat.box.setAttribute('aria-label', `لوحة ${data.name}${choose ? '، اختره' : ''}`);
    seat.count.textContent = `${AR(game.filled(s))}/٩`;
    seat.badge.textContent = game.skipped[s] ? '⊘' : game.due[s] ? `+${AR(game.due[s])}` : game.filled(s) === 8 ? '!' : '';
    if (seat.deck) {
      const canDraw = active && game.stage === 'draw';
      seat.deck.classList.toggle('glow', canDraw);
      seat.deck.disabled = !canDraw;
    }
  });

  // way = 1 يعني عكس عقارب الساعة على الشاشة: من تحت لليمين لفوق
  const reversed = game.way === -1;
  ui.way.classList.toggle('back', reversed);
  ui.way.lastChild.textContent = reversed ? 'مع عقارب الساعة' : 'عكس عقارب الساعة';
  ui.way.setAttribute('aria-label', `الدور ماشي ${ui.way.lastChild.textContent}`);
  if (ui.deck) {
    const canDraw = game.stage === 'draw' && myTurn();
    ui.deck.querySelector('b').textContent = AR(game.pile.length);
    ui.deck.classList.toggle('glow', canDraw);
    ui.deck.disabled = !canDraw;
  }

  if (fresh && game.group) groupNews(e);
  else if (fresh) {
    let text = news(e);
    if (!game.group && e.jumped?.includes(0)) text = null;
    if (e.shuffled) text = '🔀 دارت الكومة وانخلطت';
    if (text) flash(text, e.type === 'forgot' || (e.type === 'removed' && human(e.seat)) || (!game.group && e.jumped?.includes(0)), e.seat);
    if (['salamo', 'forgot', 'skip', 'gift', 'reverse'].includes(e.type) || e.jumped || e.type === 'removed') ui.pause = true;
  }
  ui.prompt.replaceChildren(...prompt());
  aim(ui.prompt, game.actor());
  placePrompt(game.actor());

  if (!game.group && fresh && e.type === 'draw' && e.card === 'reverse') announce('⇄ انقلب الدور!', false, e.seat);
  const jumped = !game.group && fresh && e.jumped?.find(human);
  if (typeof jumped === 'number') { ui.flash.classList.remove('on'); announce('⊘ طافك الدور', true, jumped); }   // مرة وحدة تكفي

  renderPop();
  renderAsk();
  renderShout();
  if (game.stage === 'over' && !ui.done) { ui.done = true; setTimeout(renderOver, 1200); }
}

function flash(text, bad, seat) {
  aim(ui.flash, seat);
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
    if (!game.group && human(game.turn) && game.stage === 'draw') announce('دورك الآن!', false, game.turn);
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
function announce(text, bad, seat) {
  aim(ui.now, seat);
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
    // بالجماعي البطاقة المكشوفة تواجه اللي سحبها
    const facing = game.group ? TURN[sideOf(t.seat ?? game.turn)] : 0;
    const zoom = !!game.group && game.stage === 'show' && t === game.table.at(-1) && typeof t.card === 'number';
    const width = zoom ? ui.bigW : ui.cardW;
    el.style.transform = `translate(${t.x * ui.cardW * .3}px, ${t.y * ui.cardW * .25}px) rotate(${facing + t.tilt}deg) scale(${width / ui.cardW})`;
    if (isNew && drawn && t === game.table.at(-1) && !calm) {
      el.style.visibility = 'hidden';
      const deck = deckOf(game.turn);
      fly(el.src, spot(deck, deck.offsetWidth, facing), { ...spot(ui.stack, width), turn: facing + t.tilt }, () => { el.style.visibility = ''; }, 380);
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
  fly(face(v), spot(ui.stack, game.group ? ui.bigW : ui.cardW), slotSpot(s, v), () => {
    screen.hidden.delete(key);
    if (ui !== screen) return;
    render();
    ui.seats[s].slots[v - 1].animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 300 });
  }, 620);
}

// المنزوعة ترجع للكومة
function leaveBoard(s, values) {
  const deck = deckOf(s);
  for (const v of values) fly(face(v), slotSpot(s, v), spot(deck, deck.offsetWidth * .6, game.group ? TURN[sideOf(s)] : 0), null, 700);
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
  const mine = human(game.turn);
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
    const you = game.group ? t === game.turn : t === 0;      // الكلام موجه لصاحب السؤال
    top = [
      h('div', { class: res.correct ? 'verdict yes' : 'verdict no' }, res.timeout ? '⏰ انتهى الوقت' : res.correct ? '✓ إجابة صحيحة' : '✗ إجابة خاطئة'),
      h('div', { class: 'sentence', role: 'status' }, empty ? `${you ? 'لوحتك' : `لوحة ${nameOf(t)}`} فاضية، ما ينزع شي`
        : you ? 'تنزع بطاقة من لوحتك' : `${nameOf(t)} ينزع بطاقة من لوحته`),
    ];
  } else {
    const seconds = h('b', {}, AR(ASK_SECONDS));
    let left = ASK_SECONDS;
    ui.tick = setInterval(() => { left -= 1; seconds.textContent = AR(Math.max(0, left)); }, 1000);
    top = [
      h('div', { class: 'who' }, game.group ? `⚡ أتحدّاك يا ${who}!` : mine ? '⚡ أتحدّاك! جاوب بسرعة' : `⚡ أتحدّاك! السؤال لـ ${who}`),
      h('div', { class: 'time' }, h('i', { style: `--t:${ASK_SECONDS}s` }), seconds),
    ];
  }
  ui.ask.replaceChildren(h('div', { class: 'sheet', role: 'dialog', 'aria-label': 'أتحداك' },
    top,
    h('div', { class: 'tag' }, `الصف ${GRADES[q.g]} · ${q.t}`),
    h('h2', {}, q.q),
    h('div', { class: 'options' }, options),
    res && h('button', { class: 'go', onclick: () => act(() => game.penalty()) }, 'تمام')));
  turnTo(ui.ask.firstChild, game.turn);
}

function renderShout() {
  const on = game.stage === 'salamo' && human(game.turn);
  ui.shout.classList.toggle('open', on);
  if (!on) { ui.shout.replaceChildren(); return; }
  if (ui.shout.firstChild) return;
  const big = h('button', { class: 'big', style: `--t:${LEVELS[game.level].shout}s`, onclick: () => act(() => game.shout()) },
    h('b', {}, 'سلامو!'), h('span', {}, game.group ? game.seats[game.turn].name : 'اضغط بسرعة'), h('i', {}));
  ui.shout.append(h('div', { class: 'spin' }, big));
  turnTo(ui.shout.firstChild, game.turn);
}

// ---------- النهاية ----------
function renderOver() {
  if (!ui || game?.stage !== 'over') return;
  const group = !!game.group;
  const won = group || game.winner === 0;
  const row = !group && (store.get(STATS) || {})[game.level];
  const say = h('div', { class: 'pledge' });
  const pick = (v) => {
    store.set(PLEDGE, v);
    say.replaceChildren(h('b', {}, VALUES[v][0]), h('q', {}, VALUES[v][1]),
      h('span', {}, 'قل لمن حولك: كيف بتطبّقها هذا الأسبوع؟'));
  };
  ui.over.replaceChildren(h('div', { class: 'card-box', role: 'dialog', 'aria-label': 'نهاية اللعبة' },
    h('div', { class: 'cup' }, won ? '🏆' : '🌟'),
    h('h2', {}, group ? `سلامو! فاز ${game.seats[game.winner].name}` : won ? 'سلامو! فزت' : `فاز ${game.seats[game.winner].name}`),
    h('p', {}, group ? 'ملأ خاناته التسع، ما شاء الله' : won ? 'ملأت خاناتك التسع، ما شاء الله' : `ملأت أنت ${AR(game.filled(0))} من ٩. حظًّا أوفر المرة الجاية`),
    row && h('p', { class: 'saved' }, `سجلك (${LEVEL_NAMES[game.level]}): فزت ${AR(row.won)} من ${AR(row.played)}`),
    h('p', { class: 'askv' }, group ? 'أي قيمة بتطبّقونها هذا الأسبوع؟' : won ? 'اختر قيمة وقل كيف بتطبّقها:' : 'وأنت، أي قيمة بتطبّقها هذا الأسبوع؟'),
    h('div', { class: 'chips' }, [1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => h('button', {
      class: 'chip', style: `--c:${VALUES[v][2]}`,
      onclick: (ev) => { ev.currentTarget.parentNode.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === ev.currentTarget)); pick(v); },
    }, VALUES[v][0]))),
    say,
    h('button', { class: 'go', onclick: () => start(group ? 'group' : 'solo') }, 'لعبة جديدة'),
    h('button', { class: 'alt', onclick: () => setup(group ? 'group' : 'solo') }, 'رجوع')));
  ui.over.classList.add('open');
  turnTo(ui.over.firstChild, game.winner);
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

splash();
