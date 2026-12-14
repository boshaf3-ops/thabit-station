/* مغامرة حاسبة الزكاة: العوالم والمراحل والأسئلة والنجوم والتلميحات.
 * كل مرحلة ٥ مسائل، والإجابة الصحيحة ١٠ نقاط. الصفحات نفسها هي اللي تصحّح؛
 * هنا نختار المسألة ونحسب النقاط. الحفظ على الجهاز. */
(function () {
'use strict';
const $ = (s) => document.querySelector(s);
const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/\d/g, (d) => AR[d]);
const fmt = (n) => {
  const [whole, part] = String(Math.round(n * 1000) / 1000).split('.');
  return ar(whole.replace(/\B(?=(\d{3})+(?!\d))/g, '٬') + (part ? '٫' + part : ''));
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const step = (a, b, s) => a + s * int(0, Math.floor((b - a) / s));
const times = (n, gen) => Array(n).fill(gen);
const el = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; if (html) e.innerHTML = html; return e; };

const ROUND = 5;       // مسائل المرحلة
const POINTS = 10;     // لكل إجابة صحيحة
const PASS = 30;       // تعدّي المرحلة
const GIFT = 2;        // تلميحات هدية من البداية
const PER_HINT = 7;    // تلميحة لكل ٧ نجوم
const SAVE = 'thabit.zakat.game';
const POS = 'thabit.zakat.pos';     // مكان الشخصية على الخريطة
const SEEN = 'thabit.zakat.seen';   // الأسئلة اللي طلعت قبل، عشان ما تتكرر
const HINTS = 'thabit.zakat.hints'; // التلميحات المستعملة
const STATS = 'thabit.zakat.stats'; // تقراها «إنجازاتي» في المحطة

/* ---------- المسائل ----------
 * كل مرحلة خمس «خانات»، وكل خانة تولّد مسألة من مدى واسع، فما تتكرر بين مرة ومرة. */
const short = () => int(3, 9); // أشهر ما تكمل الحول

// الأنعام
const aq = (kind, n, extra) => ({ kind, n, muslim: 1, sawm: 1, months: 12, ...extra });

// الزروع
const DUE_CROPS = ['wheat', 'rice', 'barley', 'dates', 'grape'];
const FRUITS = ['apple', 'orange', 'tomato', 'cucumber'];
const WATERS = ['rain', 'spring', 'well'];
const FLOW = ['rain', 'spring'];
const zq = (extra) => ({ crop: pick(DUE_CROPS), water: pick(WATERS), kg: step(700, 5000, 100), muslim: 1, ...extra });

// الفضة والذهب والنقود
const money = (kind, amt, price, extra) => ({ kind, amt, price, muslim: 1, own: 1, months: 12, ...extra });
const broken = (gen) => () => ({ ...gen(), ...pick([{ months: short() }, { own: 0 }, { muslim: 0 }]) });
const price = () => int(40, 65);
const cashDue = () => { const p = price(); return money('cash', 40 * int(Math.ceil((p * 85 * 1.05) / 40), Math.floor((p * 85 * 5) / 40)), p); };
const cashLow = () => { const p = price(); return money('cash', p * 85 - step(20, 900, 5), p); };
const cashAt = (diff) => () => { const p = price(); return money('cash', p * 85 + diff(), p); };

function metal(kind, name, m) {
  const q = (amount) => () => money(kind, amount(), 48);
  const due = q(m.due), below = q(m.below);
  return [
    { title: `كم زكاة ${name}؟`, tip: 'إذا بلغ النصاب: اقسم الوزن على ٤٠.', view: 1, make: () => times(5, due) },
    { title: 'تجب أو لا تجب؟', tip: 'مو كل مال فيه زكاة. شوف المربعات قبل تجاوب.', view: 1, make: () => [
      due, due, below,
      () => ({ ...due(), months: short() }),
      () => ({ ...due(), ...pick([{ own: 0 }, { muslim: 0 }]) }),
    ] },
    { title: 'تحدّي النصاب', tip: `المربعات مخفية. تذكّر نصاب ${name} بنفسك.`, view: 2, make: () => [
      q(m.edgeDue), q(m.edgeBelow), q(m.hard), broken(q(m.hard)), below,
    ] },
  ];
}
const SILVER_Q = {
  due: () => step(600, 4000, 40), below: () => step(100, 590, 5), hard: () => step(600, 6000, 5),
  edgeDue: () => pick([595, 596, 600, 605, 610, 620, 640]), edgeBelow: () => pick([594, 593, 592, 590, 585, 580, 560]),
};
const GOLD_Q = {
  due: () => step(100, 1200, 20), below: () => int(10, 84), hard: () => int(90, 600),
  edgeDue: () => pick([85, 86, 87, 88, 90, 92, 95]), edgeBelow: () => pick([84, 83, 82, 81, 80, 78, 75]),
};

// الذهب مثل الفضة، وقبل التحدّي مرحلة أوزان ناتجها فيه كسور
function goldLevels() {
  const [easy, rules, last] = metal('gold', 'الذهب', GOLD_Q);
  const odd = () => { let w; do w = step(90, 590, 10); while (w % 40 === 0); return money('gold', w, 48); };
  return [easy, rules, { title: 'أوزان ناتجها فيه كسور', tip: 'الناتج يطلع بفاصلة. استعمل الآلة الحاسبة.', view: 1, make: () => times(5, odd) }, last];
}

const WORLDS = [
  { id: 'silver', name: 'عالم الفضة', page: 'money', gate: 0, levels: metal('silver', 'الفضة', SILVER_Q) },
  { id: 'gold', name: 'عالم الذهب', page: 'money', gate: 4, levels: goldLevels() },
  { id: 'money', name: 'عالم النقود', page: 'money', gate: 12, levels: [
    { title: 'زكاة النقود', tip: 'إذا بلغ المال النصاب: اقسمه على ٤٠.', view: 1, make: () => times(5, cashDue) },
    { title: 'انتبه للشروط', tip: 'مو كل مال فيه زكاة. شوف المربعات قبل تجاوب.', view: 1, make: () => [
      cashDue, cashDue, cashLow,
      () => ({ ...cashDue(), months: short() }),
      () => ({ ...cashDue(), ...pick([{ own: 0 }, { muslim: 0 }]) }),
    ] },
    { title: 'مبالغ كبيرة وكسور', tip: 'اقسم على ٤٠، والناتج ممكن يطلع بفاصلة.', view: 1,
      make: () => times(5, () => money('cash', step(6000, 60000, 50), price())) },
    { title: 'احسب النصاب بنفسك', tip: 'النصاب = ٨٥ × سعر جرام الذهب.', view: 2, make: () => [
      cashAt(() => 0), cashAt(() => -step(5, 100, 5)), cashAt(() => step(5, 200, 5)), cashDue, broken(cashDue),
    ] },
    { title: 'التحدّي الأخير للنقود', tip: 'مبالغ على حدّ النصاب ومبالغ كبيرة. احسب بدقة.', view: 2, make: () => {
      const big = () => money('cash', step(15000, 40000, 50), price());
      return [cashAt(() => 0), cashAt(() => -step(5, 40, 5)), cashAt(() => int(1, 400)), big, broken(big)];
    } },
  ] },
  { id: 'zuru', name: 'عالم الزروع', page: 'zuru', gate: 22, levels: [
    { title: 'كم النسبة؟', tip: 'بغير كلفة العُشر، وبكلفة نصف العُشر.', view: 1, make: () => [
      () => zq({ water: 'rain' }), () => zq({ water: 'spring' }), () => zq({ water: 'well' }), () => zq({ water: 'well' }), () => zq(),
    ] },
    { title: 'تجب أو لا تجب؟', tip: 'انتبه لنوع المحصول وكميته ومالكه.', view: 1, make: () => [
      () => zq(), () => zq({ water: 'well' }),
      () => zq({ crop: pick(FRUITS) }),
      () => zq({ kg: step(200, 640, 10) }),
      () => pick([zq({ muslim: 0 }), zq({ crop: pick(FRUITS) })]),
    ] },
    { title: 'احسبها بالكيلو', tip: 'العُشر: اقسم على ١٠. نصف العُشر: اقسم على ٢٠.', view: 1, needAmt: true, make: () => {
      const flow = () => zq({ water: pick(FLOW) });
      const well = () => zq({ water: 'well', kg: step(800, 6000, 100) });
      return [flow, flow, flow, well, well];
    } },
    { title: 'الكيلو مع الشروط', tip: 'تأكد إنها تجب أول، بعدين احسب.', view: 1, needAmt: true, make: () => [
      () => zq({ water: 'well', kg: step(800, 6000, 100) }),
      () => zq({ water: pick(FLOW), kg: step(700, 5000, 50) }),
      () => zq({ kg: step(700, 5000, 50) }),
      () => zq({ crop: pick(FRUITS) }),
      () => zq({ kg: step(500, 640, 5) }),
    ] },
    { title: 'من ذاكرتك', tip: 'المربعات مخفية. تذكّر النصاب والنسبة بنفسك.', view: 2, make: () => [
      () => zq({ kg: step(650, 690, 5) }),
      () => zq({ kg: step(600, 645, 5) }),
      () => zq({ water: 'well', kg: step(700, 6000, 100) }),
      () => zq({ crop: pick(FRUITS) }),
      () => pick([zq({ muslim: 0 }), zq({ water: pick(FLOW) })]),
    ] },
    { title: 'التحدّي الكبير', tip: 'المربعات مخفية، واكتب المقدار بالكيلو.', view: 2, needAmt: true, make: () => [
      () => zq({ water: 'well', kg: step(650, 900, 10) }),
      () => zq({ water: 'well', kg: step(1300, 6000, 50) }),
      () => zq({ water: pick(FLOW), kg: step(725, 5900, 25) }),
      () => zq({ kg: step(610, 645, 5) }),
      () => pick([zq({ crop: pick(FRUITS) }), zq({ muslim: 0 })]),
    ] },
  ] },
  { id: 'anaam', name: 'عالم الأنعام', page: 'anaam', gate: 36, levels: [
    { title: 'ابدأ بالسهل', tip: 'كم يخرج من كل قطيع؟', view: 1, make: () => {
      const sheep = () => aq('sheep', int(40, 120));
      const camel = () => aq('camel', int(5, 15));
      return [sheep, sheep, camel, camel, () => aq('cow', step(30, 90, 5))];
    } },
    { title: 'أعداد أكبر', tip: 'الشروط كلها متحققة، المطلوب تحسب كم يخرج.', view: 1, make: () => {
      const camel = () => aq('camel', int(5, 15));
      return [() => aq('sheep', int(121, 200)), () => aq('sheep', int(40, 200)), camel, camel, () => aq('cow', int(40, 115))];
    } },
    { title: 'انتبه للشروط', tip: 'مو كل قطيع فيه زكاة. شوف المربعات قبل تجاوب.', view: 1, make: () => [
      () => aq('camel', int(5, 15)),
      () => aq('cow', int(30, 120)),
      ...shuffle([
        () => aq('sheep', int(40, 200), { muslim: 0 }),
        () => aq('cow', int(30, 120), { sawm: 0 }),
        () => aq('camel', int(5, 15), { months: short() }),
        () => aq('sheep', int(10, 39)),
      ]).slice(0, 3),
    ] },
    { title: 'تذكّر النصاب', tip: 'المربعات مخفية. كم نصاب كل نوع؟', view: 2, make: () => [
      () => aq('camel', int(1, 4)), () => aq('camel', int(5, 9)),
      () => aq('cow', int(15, 29)), () => aq('cow', int(30, 45)),
      () => aq('sheep', int(25, 55)),
    ] },
    { title: 'تحدّي الحدود', tip: 'المربعات مخفية. تذكّر النصاب والشروط بنفسك.', view: 2, make: () => [
      () => aq('sheep', int(110, 132)),
      () => aq('cow', pick([int(25, 35), int(55, 65)])),
      () => aq('camel', int(4, 15)),
      () => aq('cow', int(85, 112)),
      () => aq('sheep', int(121, 200), pick([{ muslim: 0 }, { sawm: 0 }, { months: short() }])),
    ] },
  ] },
];
const SIZE = WORLDS.map((w) => w.levels.length); // مراحل كل عالم
const FIRST = SIZE.map((_, w) => SIZE.slice(0, w).reduce((a, b) => a + b, 0)); // ترتيب أول مرحلة على الخريطة
const MAX_STARS = SIZE.reduce((a, b) => a + b, 0) * 3;
// النص الأول من كل عالم سهل، والباقي صعب
const tier = (w, i) => (i < Math.ceil(SIZE[w] / 2) ? 'سهل' : 'صعب');

// «٤ نجوم» بس «١٧ نجمة»
const nStars = (n) => `${ar(n)} ${n >= 3 && n <= 10 ? 'نجوم' : 'نجمة'}`;

/* ---------- الحفظ والتقدّم ---------- */
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* المتصفح ما يسمح بالحفظ */ } };
// w رقم العالم، i رقم المرحلة داخله
const best = (w, i) => read(SAVE)[`${WORLDS[w].id}-${i + 1}`] || 0;
const stars = (pts) => (pts >= ROUND * POINTS ? 3 : pts >= 40 ? 2 : pts >= PASS ? 1 : 0);
const sum = (list) => list.reduce((a, b) => a + b, 0);
const worldStars = (w) => sum(WORLDS[w].levels.map((_, i) => stars(best(w, i))));
const totalStars = () => sum(WORLDS.map((_, w) => worldStars(w)));
const total = () => sum(WORLDS.map((world, w) => sum(world.levels.map((_, i) => best(w, i)))));
const passed = (w, i) => best(w, i) >= PASS;
const worldDone = (w) => WORLDS[w].levels.every((_, i) => passed(w, i));
const worldOpen = (w) => w === 0 || (worldDone(w - 1) && totalStars() >= WORLDS[w].gate);
const levelOpen = (w, i) => worldOpen(w) && (i === 0 || passed(w, i - 1));
const finished = () => WORLDS.every((_, w) => worldDone(w));
const hintsEarned = () => GIFT + Math.floor(totalStars() / PER_HINT);
const hintsLeft = () => Math.max(0, hintsEarned() - (read(HINTS).used || 0));
const reset = () => [SAVE, POS, HINTS].forEach((k) => { try { localStorage.removeItem(k); } catch { /* ما فيه */ } });

// خمس مسائل جديدة: نفضّل اللي ما طلعت قبل، وإذا خلصت ناخذ أقدمها
function draw(w, i) {
  const key = `${WORLDS[w].id}-${i + 1}`;
  const all = read(SEEN);
  const seen = all[key] || [];
  const round = new Set();
  const list = shuffle(WORLDS[w].levels[i].make()).map((gen) => {
    let chosen, age = -1;
    for (let t = 0; t < 80 && age !== Infinity; t++) {
      const q = gen();
      const sig = JSON.stringify(q);
      if (round.has(sig)) continue;
      const at = seen.lastIndexOf(sig);
      const since = at < 0 ? Infinity : seen.length - at;
      if (since > age) { chosen = q; age = since; }
    }
    chosen ||= gen();
    round.add(JSON.stringify(chosen));
    return chosen;
  });
  write(SEEN, { ...all, [key]: [...seen, ...list.map((q) => JSON.stringify(q))].slice(-80) });
  return list;
}

window.ZG = { WORLDS, SIZE, FIRST, ROUND, PASS, MAX_STARS, POS, ar, nStars, el, read, write, best, stars, tier, draw, worldStars, totalStars, total, passed, worldDone, worldOpen, levelOpen, finished, hintsLeft, reset };

const page = document.body.dataset.zk;
if (page === 'hub') return; // الخريطة في adventure.js

/* ---------- التلميح: يقرّب الحل وما يعطي الناتج ---------- */
function hintText(q) {
  if (page === 'money') {
    const nisab = q.kind === 'gold' ? 85 : q.kind === 'silver' ? 595 : q.price * 85;
    const unit = q.kind === 'cash' ? 'دينار' : 'جرام';
    if (!q.muslim) return 'انتبه للمالك: من شروط الزكاة الإسلام.';
    if (!q.own) return 'المال أمانة لغيره. هل يملكه ملكًا تامًّا؟';
    if (q.months < 12) return 'كم شهر مرّ عليه؟ الزكاة تبي حول كامل (١٢ شهرًا).';
    if (q.amt < nisab) return q.kind === 'cash'
      ? `قارن بالنصاب: ٨٥ × ${fmt(q.price)} = ${fmt(nisab)} دينار.`
      : `قارن بالنصاب: نصاب ${q.kind === 'gold' ? 'الذهب' : 'الفضة'} ${fmt(nisab)} جرامًا.`;
    return `تجب فيه الزكاة. اقسم ${fmt(q.amt)} ${unit} على ٤٠.`;
  }
  if (page === 'zuru') {
    if (!q.muslim) return 'انتبه للمالك: من شروط الزكاة الإسلام.';
    if (!DUE_CROPS.includes(q.crop)) return 'انتبه لنوع المحصول: لا زكاة في الفاكهة والخضار.';
    if (q.kg < 650) return 'قارن الكمية بالنصاب: ٦٥٠ كجم.';
    const rule = q.water === 'well' ? 'سُقي بكلفة، ففيه نصف العُشر (٥٪).' : 'سُقي بغير كلفة، ففيه العُشر (١٠٪).';
    const calc = WORLDS[run.w].levels[run.i].needAmt ? ` اقسم ${fmt(q.kg)} على ${q.water === 'well' ? '٢٠' : '١٠'}.` : '';
    return `تجب فيه الزكاة. ${rule}${calc}`;
  }
  const nisab = { camel: 5, cow: 30, sheep: 40 }[q.kind];
  const name = { camel: 'الإبل', cow: 'البقر', sheep: 'الغنم' }[q.kind];
  if (!q.muslim) return 'انتبه للمالك: من شروط الزكاة الإسلام.';
  if (!q.sawm) return 'الأنعام معلوفة. هل تحقق شرط السَّوم؟';
  if (q.months < 12) return 'كم شهر مرّ؟ الزكاة تبي حول كامل (١٢ شهرًا).';
  if (q.n < nisab) return `قارن العدد بالنصاب: نصاب ${name} ${ar(nisab)}.`;
  if (q.kind === 'camel') return `تجب. في كل ٥ من الإبل شاة، وعندك ${ar(q.n)}.`;
  if (q.kind === 'cow') return `تجب. في كل ٣٠ بقرة بقرة، وعندك ${ar(q.n)}.`;
  return `تجب. من ٤٠ إلى ١٢٠ شاة فيها شاة، ومن ١٢١ إلى ٢٠٠ فيها شاتان. وعندك ${ar(q.n)}.`;
}

/* ---------- أثناء اللعب ---------- */
let run = null;
const star = (on) => `<img src="assets/px/${on ? 'star' : 'star-off'}.png" alt="">`;
const starRow = (n) => `<span class="stars" role="img" aria-label="${ar(n)} من ٣ نجوم">${[1, 2, 3].map((k) => star(k <= n)).join('')}</span>`;

function hud() {
  const world = WORLDS[run.w];
  const level = world.levels[run.i];
  $('#hudWorld').textContent = `${world.name} (${tier(run.w, run.i)})`;
  $('#hudTitle').textContent = `المرحلة ${ar(run.i + 1)}: ${level.title}`;
  $('#hudTip').textContent = level.tip;
  $('#dots').innerHTML = run.questions.map((_, k) => `<li class="${run.marks[k] === undefined ? (k === run.k ? 'now' : '') : run.marks[k] ? 'ok' : 'no'}">${run.marks[k] === undefined ? ar(k + 1) : run.marks[k] ? '✓' : '✗'}</li>`).join('');
  $('#qNum').textContent = `${ar(run.k + 1)} / ${ar(ROUND)}`;
  $('#score').textContent = ar(run.score);
  $('#all').textContent = ar(totalStars());
}

function hintButton() {
  const left = hintsLeft();
  $('#hintCount').textContent = ar(left);
  $('#hintBtn').classList.toggle('empty', !left && !run.hinted);
}

function showHint() {
  const card = $('#hintCard');
  if (!run.hinted) {
    if (!hintsLeft()) {
      $('#hintText').textContent = `خلصت تلميحاتك. تحصل على وحدة جديدة كل ${ar(PER_HINT)} نجوم.`;
      card.hidden = false;
      return;
    }
    run.hinted = true;
    write(HINTS, { used: (read(HINTS).used || 0) + 1 });
    hintButton();
  }
  $('#hintText').textContent = hintText(run.questions[run.k]);
  card.hidden = false;
}

function lockAnswer(on) {
  [...$('#ansp').children].forEach((c) => { if (c.id !== 'fb') c.inert = on; });
}

function question() {
  const level = WORLDS[run.w].levels[run.i];
  run.answered = false;
  run.hinted = false;
  lockAnswer(false);
  window.zk.load({ ...run.questions[run.k], level: level.view, quiz: true, ...(page === 'zuru' ? { needAmt: !!level.needAmt } : {}) });
  $('#hintCard').hidden = true;
  hintButton();
  hud();
  scrollTo(0, 0);
}

function start(w, i) {
  run = { w, i, k: 0, score: 0, marks: [], questions: draw(w, i), answered: false };
  history.replaceState(null, '', `#world=${WORLDS[w].id}&level=${i + 1}`);
  write(POS, { ...read(POS), at: FIRST[w] + i });
  $('#end')?.remove();
  question();
}

// تنادَى من الصفحة بعد كل تصحيح
window.zkDone = (ok) => {
  if (!run) return;
  if (!run.answered) {
    run.answered = true;
    run.marks[run.k] = !!ok;
    if (ok) run.score += POINTS;
    hud();
  }
  $('#hintCard').hidden = true;
  if (run.marks[run.k]) $('#fb h3').insertAdjacentHTML('beforeend', ` <span class="plus">+${ar(POINTS)}</span>`);
  const next = $('#fbBtn');
  next.textContent = run.k + 1 < ROUND ? 'المسألة التالية' : 'شوف نتيجتك';
  next.onclick = () => {
    if (run.k + 1 < ROUND) { run.k++; question(); } else finish();
  };
  lockAnswer(true);
  next.focus({ preventScroll: true });
  next.scrollIntoView({ block: 'nearest' });
};

function finish() {
  const { w, i, score } = run;
  const world = WORLDS[w];
  const before = best(w, i);
  const wasFinished = finished();
  const hintsBefore = hintsEarned();
  if (score > before) write(SAVE, { ...read(SAVE), [`${world.id}-${i + 1}`]: score });
  const stats = read(STATS).levels || { played: 0, won: 0 };
  write(STATS, { levels: { played: stats.played + 1, won: stats.won + (score >= PASS ? 1 : 0) } });

  const ok = score >= PASS;
  const won = !wasFinished && finished();
  const gift = hintsEarned() - hintsBefore;
  const next = WORLDS[w + 1];
  let note = `تحتاج ${ar(PASS)} نقطة (٣ إجابات صحيحة) عشان تعدّي المرحلة`;
  if (ok) {
    note = `نجومك كلها: ${ar(totalStars())} من ${ar(MAX_STARS)}`;
    if (won) note = 'ختمت المغامرة! روح استلم كأسك.';
    else if (next && worldDone(w) && !worldOpen(w + 1)) note = `بوابة ${next.name} تبي ${nStars(next.gate)}، وعندك ${ar(totalStars())}. أعد أي مرحلة واجمع نجوم أكثر.`;
    else if (next && worldDone(w) && i === SIZE[w] - 1) note = `انفتحت بوابة ${next.name}!`;
  }
  const coins = ok ? Array.from({ length: 24 }, (_, k) => `<b style="left:${(k * 41) % 100}%;animation-delay:${(k % 8) * 0.14}s"></b>`).join('') : '';
  const map = `<a class="${ok ? 'btn' : 'link'}" id="toMap" href="./#map">${won ? 'استلم كأسك' : ok ? 'كمّل على الخريطة' : 'الخريطة'}</a>`;
  const again = `<button class="btn ${ok ? 'ghost' : ''}" id="again">أعد المرحلة</button>`;
  const end = el('div', 'end', `${coins}<div class="card" role="dialog" aria-modal="true" aria-label="نتيجة المرحلة">
    <p class="who">${world.name}، المرحلة ${ar(i + 1)}</p>
    <h2>${score === ROUND * POINTS ? 'ما شاء الله، كاملة!' : ok ? 'أحسنت، عدّيتها!' : 'قرّبت، حاول مرة ثانية'}</h2>
    ${starRow(stars(score))}
    <p class="big">${ar(score)} <small>من ${ar(ROUND * POINTS)} نقطة</small></p>
    <p class="note">${note}</p>
    ${gift > 0 ? '<p class="gift"><img src="assets/px/bulb.png" alt=""> حصلت على تلميحة جديدة!</p>' : ''}
    ${ok ? map + again : again + map}
  </div>`);
  end.id = 'end';
  document.body.append(end);
  $('#again').onclick = () => start(w, i);
  $(ok ? '#toMap' : '#again').focus();
  hud();
}

function play(w, i) {
  document.body.classList.add('playing');
  const panel = el('div', 'panel hud', `
    <small id="hudWorld"></small>
    <h2 id="hudTitle"></h2>
    <p id="hudTip"></p>
    <ol class="dots" id="dots" aria-label="تقدّمك في المرحلة"></ol>
    <div class="nums">
      <div><small>المسألة</small><b id="qNum"></b></div>
      <div class="main"><small>نقاط المرحلة</small><b id="score"></b></div>
      <div><small>نجومك</small><b id="all"></b></div>
    </div>
    <a class="map" href="./#map">ارجع للخريطة</a>`);
  panel.id = 'hud';
  $('#ctrl').before(panel);
  // زر التلميح جنب السؤال، والتلميح يطلع فوق لوحة الإجابة
  const button = el('button', 'hint-btn', '<img src="assets/px/bulb.png" alt="">تلميح <b id="hintCount"></b>');
  button.type = 'button';
  button.id = 'hintBtn';
  button.onclick = showHint;
  $('#ansp .qrow').append(button);
  const card = el('div', 'hint-card', '<p id="hintText" role="status"></p><button type="button">تمام</button>');
  card.id = 'hintCard';
  card.hidden = true;
  card.querySelector('button').onclick = () => { card.hidden = true; };
  $('#ansp .qrow').after(card);
  window.thabitBusy = () => !!run && !$('#end'); // ما نحدّث الصفحة في نص المرحلة
  start(w, i);
}

const hash = new URLSearchParams(location.hash.slice(1));
const level = +hash.get('level');
if (level >= 1) {
  const id = hash.get('world') || page;
  const w = WORLDS.findIndex((x) => x.id === id && x.page === page);
  if (w >= 0 && level <= SIZE[w] && levelOpen(w, level - 1)) play(w, level - 1);
  else location.replace('./#map');
} else {
  // التدريب: زر يرجّع لقسم التدريب
  const back = el('a', 'hbtn map-link', 'التدريب');
  back.href = './#train';
  $('header').append(back);
}
// رابط مرحلة داخل نفس الصفحة ما يعيد تحميلها
addEventListener('hashchange', () => location.reload());
})();
