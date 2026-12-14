/* سين جيم الشرعيات: فريقين، ست فئات، ٣٦ سؤال. الحالة كلها محفوظة على الجهاز. */
'use strict';

const SAVE = 'thabit.seen-jeem.match';
const SEEN = 'thabit.seen-jeem.used'; // الأسئلة اللي طلعت، عشان ما تتكرر
const STATS = 'thabit.seen-jeem.stats'; // تقراها «إنجازاتي» في المحطة
const MUTE = 'thabit.seen-jeem.mute';
const TIERS = [200, 400, 600];
const NEED = 6; // أسئلة كل فئة في المسابقة
const FIRST_SECONDS = 60;
const SECOND_SECONDS = 30;
const RANGES = { all: [1, 6], low: [1, 3], high: [4, 6] };
const ARABIC_GRADE = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس'];

const ar = (n) => n.toLocaleString('ar-EG', { useGrouping: false });
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};
const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* نكمل بدون حفظ */ }
};
const shuffle = (list) => {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};

const category = (id) => BANK.find((c) => c.id === id);
// ثلاث درجات من ألوان الشعار تدور على الفئات
const TONES = ['#4a1894', '#8c2378', '#33208f'];
const toneOf = (cat) => TONES[BANK.indexOf(cat) % TONES.length];
// سؤال الصور: نصه يتكرر، فالمفتاح ياخذ الأيقونات معاه
const keyOf = (id, question) => `${id}|${question[1]}${question[3] ? `|${question[3]}` : ''}`;

/* ───────── سحب الأسئلة ───────── */

function inRange(cat, range) {
  const [from, to] = RANGES[range];
  return TIERS.flatMap((tier) => cat[tier].filter((q) => !q[0] || (q[0] >= from && q[0] <= to)).map((q) => ({ tier, q })));
}

// سؤالين لكل مستوى: اللي ما طلع أول، وبعدها اللي صار له أطول وقت. وإذا المستوى ناقص في هالصفوف نكمل من الأقرب له
function draw(id, range, used) {
  const pool = shuffle(inRange(category(id), range));
  const last = (item) => used.indexOf(keyOf(id, item.q)); // ‎-1 يعني ما طلع أبد
  pool.sort((a, b) => last(a) - last(b));
  const taken = new Set();
  const cells = [];
  const take = (tier, match) => {
    const found = pool.filter((item) => !taken.has(item) && match(item))
      .sort((a, b) => Math.abs(a.tier - tier) - Math.abs(b.tier - tier))[0];
    if (!found) return;
    taken.add(found);
    cells.push({ cat: id, pts: tier, q: found.q, done: false });
  };
  TIERS.forEach((tier) => { for (let n = 0; n < 2; n += 1) take(tier, (item) => item.tier === tier); });
  TIERS.forEach((tier) => {
    while (cells.filter((c) => c.pts === tier).length < 2 && taken.size < pool.length) take(tier, () => true);
  });
  return cells;
}

/* ───────── الصوت ───────── */

let audio;
let muted = read(MUTE, false);
function beep(notes, type = 'triangle') {
  if (muted) return;
  try {
    audio ||= new AudioContext();
    audio.resume();
    notes.forEach(([freq, at, long = 0.14]) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + at;
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.14, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + long);
      osc.connect(gain).connect(audio.destination);
      osc.start(start);
      osc.stop(start + long);
    });
  } catch { /* بدون صوت */ }
}
const SOUND = {
  open: [[392, 0], [523, 0.09], [659, 0.18]],
  tick: [[880, 0, 0.06]],
  end: [[220, 0, 0.4], [165, 0.25, 0.5]],
  reveal: [[587, 0], [784, 0.12, 0.25]],
  point: [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.3, 0.35]],
  none: [[300, 0, 0.2], [240, 0.18, 0.3]],
};

/* ───────── الشاشات ───────── */

let match = read(SAVE, null);
let screen = 'home';

function show(name) {
  screen = name;
  document.body.classList.toggle('playing', name === 'board' || name === 'question');
  document.querySelectorAll('.screen').forEach((node) => { node.hidden = node.id !== name; });
  if (name !== 'question') stopTimer();
  if (name === 'home') $('resume').hidden = !match || match.over;
  scrollTo(0, 0);
}
window.thabitBusy = () => screen === 'board' || screen === 'question' || screen === 'setup';

/* ───────── التجهيز ───────── */

let range = 'all';
let picks = [];

const usable = (cat) => inRange(cat, range).length >= NEED;
const teamName = (i) => $(`name${i}`).value.trim() || `الفريق ${i ? 'الثاني' : 'الأول'}`;

function paintSetup() {
  picks = picks.filter((id) => usable(category(id)));
  document.querySelectorAll('#ranges button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.range === range)));
  $('cats').replaceChildren(...BANK.map((cat) => {
    const button = el('button', 'cat');
    button.type = 'button';
    button.style.setProperty('--c', toneOf(cat));
    button.innerHTML = iconSVG(cat.icon);
    button.append(el('b', '', cat.name));
    const at = picks.indexOf(cat.id);
    button.setAttribute('aria-pressed', String(at >= 0));
    if (at >= 0) button.append(el('i', `badge t${at % 2}`, teamName(at % 2)));
    if (!usable(cat)) {
      button.disabled = true;
      button.append(el('small', '', 'مو لهالصفوف'));
    }
    button.addEventListener('click', () => {
      if (picks.includes(cat.id)) picks = picks.filter((id) => id !== cat.id);
      else if (picks.length < 6) picks.push(cat.id);
      paintSetup();
    });
    return button;
  }));
  const left = 6 - picks.length;
  $('pickTurn').textContent = left ? `${teamName(picks.length % 2)} يختار فئة (باقي ${ar(left)})` : 'جاهزين! اضغطوا «ابدأ المسابقة»';
  $('pickTurn').className = `pick-turn ${left ? `t${picks.length % 2}` : ''}`;
  $('start').disabled = left > 0;
}

function startMatch() {
  const used = read(SEEN, []);
  // فئات الفريق الأول ثم الثاني بالتناوب، عشان كل فريق يشوف فئاته في جهته
  const order = [picks[0], picks[2], picks[4], picks[1], picks[3], picks[5]];
  match = {
    over: false,
    range,
    turn: 0,
    armed: false,
    open: null,
    cats: order,
    owners: [0, 0, 0, 1, 1, 1],
    cells: order.flatMap((id) => draw(id, range, used)),
    teams: [0, 1].map((i) => ({ name: teamName(i), score: 0, helps: { two: true, think: true, double: true } })),
  };
  write(SAVE, match);
  beep(SOUND.open);
  paintBoard();
  show('board');
}

/* ───────── اللوحة ───────── */

function paintTeam(i) {
  const team = match.teams[i];
  const box = document.querySelector(`.team[data-team="${i}"]`);
  box.classList.toggle('active', match.turn === i);
  const score = el('div', 'score');
  const minus = el('button', 'adjust', '−');
  const plus = el('button', 'adjust', '+');
  [[minus, -100, 'نقص ١٠٠'], [plus, 100, 'زيد ١٠٠']].forEach(([button, delta, label]) => {
    button.type = 'button';
    button.setAttribute('aria-label', `${label} لـ${team.name}`);
    button.addEventListener('click', () => {
      team.score += delta;
      write(SAVE, match);
      paintBoard();
    });
  });
  score.append(minus, el('b', '', ar(team.score)), plus);
  const helps = el('div', 'helps');
  [['two', 'جوابين'], ['think', 'استشارة'], ['double', 'مضاعفة ×٢']].forEach(([id, label]) => {
    const armed = id === 'double' && match.armed && match.turn === i;
    const chip = el('button', `help${armed ? ' armed' : ''}`, label);
    chip.type = 'button';
    // المضاعفة تنضغط هني قبل ما ينفتح السؤال. الباقي من داخل السؤال
    chip.disabled = !team.helps[id] || id !== 'double' || match.turn !== i;
    chip.classList.toggle('spent', !team.helps[id]);
    if (id === 'double') {
      chip.addEventListener('click', () => {
        match.armed = !match.armed;
        write(SAVE, match);
        paintBoard();
      });
    }
    helps.append(chip);
  });
  box.replaceChildren(el('h3', '', team.name), score, helps);
}

function paintBoard() {
  paintTeam(0);
  paintTeam(1);
  const now = match.teams[match.turn];
  $('turn').textContent = match.armed ? `${now.name}: السؤال الجاي مضاعف!` : `الدور على ${now.name}`;
  $('turn').className = `turn t${match.turn}`;
  $('grid').replaceChildren(...match.cats.map((id, n) => {
    const cat = category(id);
    const block = el('section', 'block');
    block.style.setProperty('--c', toneOf(cat));
    const middle = el('div', `face t${match.owners[n]}`);
    middle.innerHTML = iconSVG(cat.icon);
    middle.append(el('b', '', cat.name));
    const sides = [el('div', 'side'), el('div', 'side')];
    match.cells.forEach((cell, at) => {
      if (cell.cat !== id) return;
      const column = sides[0].children.length <= sides[1].children.length ? 0 : 1;
      const tile = el('button', 'tile', ar(cell.pts));
      tile.type = 'button';
      tile.disabled = cell.done;
      tile.dataset.cell = at;
      tile.setAttribute('aria-label', `${cat.name} ${ar(cell.pts)}`);
      tile.addEventListener('click', () => openCell(at));
      sides[column].append(tile);
    });
    block.append(sides[0], middle, sides[1]);
    return block;
  }));
  $('finish').textContent = 'إنهاء المسابقة';
  delete $('finish').dataset.sure;
}

/* ───────── السؤال ───────── */

let clock = null;
let endsAt = 0;
let total = FIRST_SECONDS;
let shownLeft = 0;

function stopTimer() {
  clearInterval(clock);
  clock = null;
}

function paintTimer() {
  const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
  if (left !== shownLeft) {
    shownLeft = left;
    if (left > 0 && left <= 5) beep(SOUND.tick);
    if (left === 0) beep(SOUND.end, 'sawtooth');
  }
  $('secs').textContent = ar(left);
  $('timer').style.setProperty('--p', `${(left / total) * 100}%`);
  $('timer').classList.toggle('low', left <= 10);
  if (!left) stopTimer();
}

function startTimer(seconds) {
  stopTimer();
  total = seconds;
  endsAt = Date.now() + seconds * 1000;
  shownLeft = seconds;
  paintTimer();
  clock = setInterval(paintTimer, 200);
}

function openCell(at) {
  const cell = match.cells[at];
  if (!cell || cell.done) return;
  if (!match.open || match.open.at !== at) {
    const doubled = match.armed;
    if (doubled) match.teams[match.turn].helps.double = false;
    match.armed = false;
    match.open = { at, doubled, passed: false, shown: false, two: false };
    // القائمة مرتبة: آخر سؤال طلع يروح لآخرها
    const key = keyOf(cell.cat, cell.q);
    write(SEEN, [...read(SEEN, []).filter((k) => k !== key), key]);
    write(SAVE, match);
  }
  paintQuestion();
  show('question');
  beep(SOUND.open);
  $('card').classList.remove('in');
  void $('card').offsetWidth; // يعيد الحركة
  $('card').classList.add('in');
  if (!match.open.shown) startTimer(match.open.passed ? SECOND_SECONDS : FIRST_SECONDS);
}

const answering = () => (match.open.passed ? 1 - match.turn : match.turn);

function paintQuestion() {
  const { at, doubled, passed, shown, two } = match.open;
  const cell = match.cells[at];
  const cat = category(cell.cat);
  const team = match.teams[answering()];
  $('question').style.setProperty('--c', toneOf(cat));
  $('qcat').textContent = cat.name;
  $('qpts').textContent = doubled ? `${ar(cell.pts)} ×٢` : ar(cell.pts);
  $('qgrade').textContent = cell.q[0] ? `الصف ${ARABIC_GRADE[cell.q[0]]}` : 'لغز بالصور';
  $('who').textContent = passed ? `انتقل الدور: ${team.name}` : `${team.name}${two ? ': لكم جوابين!' : '، دوركم'}`;
  $('who').className = `who t${answering()}`;
  const icons = cell.q[3] ? cell.q[3].split(' ') : [];
  $('qpic').hidden = !icons.length;
  $('qpic').replaceChildren(...icons.map((icon) => el('span', /^[٠-٩]+$/.test(icon) ? 'num' : '', icon)));
  $('qtext').textContent = cell.q[1];
  $('atext').textContent = cell.q[2];
  $('answer').hidden = !shown;
  $('asking').hidden = shown;
  $('judge').hidden = !shown;
  $('timer').hidden = shown;
  $('pass').hidden = passed;
  const mine = match.teams[match.turn].helps;
  document.querySelectorAll('[data-help]').forEach((b) => {
    b.hidden = passed;
    b.disabled = !mine[b.dataset.help];
  });
  [0, 1].forEach((i) => {
    const button = document.querySelector(`[data-win="${i}"]`);
    button.textContent = match.teams[i].name;
  });
}

function useHelp(id) {
  const helps = match.teams[match.turn].helps;
  if (!match.open || match.open.shown || match.open.passed || !helps[id]) return;
  helps[id] = false;
  if (id === 'two') match.open.two = true;
  if (id === 'think') startTimer(Math.ceil(Math.max(0, endsAt - Date.now()) / 1000) + 30);
  write(SAVE, match);
  paintQuestion();
  beep(SOUND.reveal);
}

function judge(winner) {
  if (!match.open || !match.open.shown) return;
  const { at, doubled } = match.open;
  const cell = match.cells[at];
  cell.done = true;
  if (winner !== null) {
    // المضاعفة للفريق اللي فعّلها بس
    match.teams[winner].score += cell.pts * (doubled && winner === match.turn ? 2 : 1);
  }
  match.open = null;
  match.turn = 1 - match.turn;
  write(SAVE, match);
  beep(winner === null ? SOUND.none : SOUND.point);
  if (match.cells.every((c) => c.done)) return finish();
  paintBoard();
  show('board');
}

/* ───────── النهاية ───────── */

function finish() {
  const [a, b] = match.teams;
  const played = match.cells.some((c) => c.done);
  if (!match.over && played) {
    const stats = read(STATS, {});
    const row = stats.match || { played: 0, won: 0 };
    stats.match = { played: row.played + 1, won: row.won + (a.score === b.score ? 0 : 1) };
    write(STATS, stats);
  }
  match.over = true;
  match.open = null;
  write(SAVE, match);
  $('winTitle').textContent = a.score === b.score ? 'تعادل! كلكم كفو' : `فاز ${(a.score > b.score ? a : b).name}`;
  $('winScore').replaceChildren(
    el('span', 't0', `${a.name}: ${ar(a.score)}`),
    el('span', 't1', `${b.name}: ${ar(b.score)}`),
  );
  const colors = ['#ffd417', '#e0447e', '#c79bff', '#7a35d6', '#fff'];
  $('confetti').replaceChildren(...Array.from({ length: 70 }, (_, i) => {
    const piece = el('i');
    piece.style.cssText = `left:${Math.random() * 100}%;background:${colors[i % colors.length]};animation-delay:${Math.random() * 2.5}s;animation-duration:${2.4 + Math.random() * 2}s`;
    return piece;
  }));
  show('winner');
  beep(SOUND.point);
}

/* ───────── الأزرار ───────── */

document.querySelectorAll('.logo-slot').forEach((slot) => { slot.innerHTML = logoHTML(); });
document.querySelector('.trophy').innerHTML = trophySVG();
document.body.prepend(backdrop());

document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => show(b.dataset.go)));
$('new').addEventListener('click', () => { picks = []; paintSetup(); show('setup'); });
$('again').addEventListener('click', () => { picks = []; paintSetup(); show('setup'); });
$('resume').addEventListener('click', () => {
  if (!match) return;
  if (match.open) openCell(match.open.at);
  else { paintBoard(); show('board'); }
});
document.querySelectorAll('#ranges button').forEach((b) => b.addEventListener('click', () => { range = b.dataset.range; paintSetup(); }));
[0, 1].forEach((i) => $(`name${i}`).addEventListener('input', paintSetup));
$('random').addEventListener('click', () => {
  const rest = shuffle(BANK.filter((c) => usable(c) && !picks.includes(c.id)).map((c) => c.id));
  if (picks.length === 6) picks = shuffle(BANK.filter(usable).map((c) => c.id)).slice(0, 6);
  else picks.push(...rest.slice(0, 6 - picks.length));
  paintSetup();
});
$('start').addEventListener('click', () => { if (picks.length === 6) startMatch(); });
document.querySelectorAll('[data-help]').forEach((b) => b.addEventListener('click', () => useHelp(b.dataset.help)));
$('pass').addEventListener('click', () => {
  match.open.passed = true;
  write(SAVE, match);
  paintQuestion();
  startTimer(SECOND_SECONDS);
});
$('reveal').addEventListener('click', () => {
  match.open.shown = true;
  write(SAVE, match);
  stopTimer();
  paintQuestion();
  beep(SOUND.reveal);
});
document.querySelectorAll('[data-win]').forEach((b) => b.addEventListener('click', () => judge(b.dataset.win === 'none' ? null : Number(b.dataset.win))));
$('finish').addEventListener('click', () => {
  // ضغطتين عشان ما تنتهي بالغلط
  const button = $('finish');
  if (button.dataset.sure) return finish();
  button.dataset.sure = '1';
  button.textContent = 'متأكد؟ اضغط مرة ثانية';
});

const paintSound = () => document.querySelectorAll('.sound').forEach((b) => { b.textContent = muted ? 'الصوت: مقفل' : 'الصوت: شغال'; });
document.querySelectorAll('.sound').forEach((b) => b.addEventListener('click', () => {
  muted = !muted;
  write(MUTE, muted);
  paintSound();
}));
paintSound();
show('home');
