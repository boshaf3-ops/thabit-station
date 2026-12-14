'use strict';

const $ = (id) => document.getElementById(id);
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const make = (tag, className, ...children) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...children);
  return element;
};
const rand = (n) => Math.floor(Math.random() * n);
const shuffle = (list) => {
  for (let i = list.length - 1; i > 0; i--) { const j = rand(i + 1); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
};

const LEVELS = ['المبتدئ', 'المجتهد', 'المتقدّم', 'المتميّز', 'المتقن', 'البطل', 'الخارق'];
const SUBJECTS = [['fiqh', 'الفقه'], ['aqeeda', 'العقيدة'], ['hadith', 'الحديث'], ['seerah', 'السيرة والشخصيات']];
const SUBJECT = Object.fromEntries(SUBJECTS);
const GRADES = { 4: 'الرابع', 5: 'الخامس', 6: 'السادس' };
const LESSON = new Map(Object.values(REVIEW).flat().map((lesson) => [lesson.id, lesson]));

const KEY = (name) => `thabit.super-review.${name}`;
const load = (name, fallback) => {
  try { return JSON.parse(localStorage.getItem(KEY(name))) || fallback; } catch { return fallback; }
};
const save = (name, value) => {
  try { localStorage.setItem(KEY(name), JSON.stringify(value)); } catch { /* التخزين مقفول: نكمل بدونه */ }
};
const drop = (name) => { try { localStorage.removeItem(KEY(name)); } catch { /* نفس الشي */ } };

/* كم سؤال؟ على حسب عدد الدروس، والكتاب كامل ١٠٠ */
function howMany(lessons, all) {
  if (lessons === all) return 100;
  if (lessons <= 5) return 5 + lessons * 5;          // ١٠، ١٥، ٢٠، ٢٥، ٣٠
  if (lessons <= 10) return Math.max(30, lessons * 5); // ٣٠، ٣٥، ٤٠، ٤٥، ٥٠
  return Math.min(90, 50 + Math.round((lessons - 10) * 0.8) * 5);
}

/* الأسئلة الأقل ظهوراً أول، عشان تتغيّر كل مرة */
function draw(ids, total) {
  const seen = load('seen', {});
  const uses = (id) => seen[id] || (seen[id] = LESSON.get(id).q.map(() => 0));
  const worn = (id) => uses(id).reduce((sum, n) => sum + n, 0);
  const quota = new Map(ids.map((id) => [id, Math.floor(total / ids.length)]));
  shuffle([...ids]).sort((a, b) => worn(a) - worn(b)).slice(0, total % ids.length)
    .forEach((id) => quota.set(id, quota.get(id) + 1));
  const picked = ids.flatMap((id) => {
    const order = shuffle(uses(id).map((_, i) => i)).sort((a, b) => seen[id][a] - seen[id][b]);
    return order.slice(0, quota.get(id)).map((i) => ({ l: id, i }));
  });
  // الصح والخطأ يميل لأول المستويات، والاختيار من متعدد لآخرها
  return picked.map((item) => [Math.random() + (LESSON.get(item.l).q[item.i].length > 2 ? 0.35 : 0), item])
    .sort((a, b) => a[0] - b[0]).map(([, item]) => item);
}

/* ---------- الصوت ---------- */
let muted = load('muted', false);
let audio = null;
function tone(notes, type = 'triangle') {
  if (muted) return;
  try {
    audio = audio || new AudioContext();
    audio.resume();
    notes.forEach(([freq, at, long]) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + at;
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.16, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + long);
      osc.connect(gain).connect(audio.destination);
      osc.start(start);
      osc.stop(start + long + 0.02);
    });
  } catch { /* بدون صوت */ }
}
const SOUND = {
  right: () => tone([[660, 0, 0.12], [990, 0.09, 0.18]]),
  wrong: () => tone([[220, 0, 0.2], [180, 0.12, 0.28]], 'sine'),
  level: () => tone([[523, 0, 0.14], [659, 0.1, 0.14], [784, 0.2, 0.14], [1047, 0.3, 0.3]]),
  win: () => tone([[523, 0, 0.18], [659, 0.14, 0.18], [784, 0.28, 0.18], [1047, 0.42, 0.5], [784, 0.62, 0.14], [1047, 0.76, 0.6]]),
};
function paintSound() {
  document.querySelectorAll('.sound').forEach((button) => {
    button.textContent = muted ? 'الصوت مقفول' : 'الصوت شغّال';
    button.setAttribute('aria-pressed', String(!muted));
  });
}

/* ---------- الشاشات ---------- */
let screen = 'home';
function show(name) {
  screen = name;
  document.querySelectorAll('.screen').forEach((section) => { section.hidden = section.id !== name; });
  $('levelup').hidden = true;
  window.scrollTo(0, 0);
}

const pick = { grade: 4, mode: 'skills', skills: new Set(), lessons: new Set() };
const book = () => REVIEW[pick.grade];

function chosen() {
  if (pick.mode === 'book') return book().map((l) => l.id);
  if (pick.mode === 'skills') return book().filter((l) => pick.skills.has(l.s)).map((l) => l.id);
  return book().filter((l) => pick.lessons.has(l.id)).map((l) => l.id);
}

const countLessons = (n) => (n === 1 ? 'درس واحد' : n === 2 ? 'درسين' : `${AR(n)} ${n <= 10 ? 'دروس' : 'درس'}`);

function drawHome() {
  const run = load('run', null);
  const ok = run && REVIEW[run.grade] && run.queue.every((item) => LESSON.has(item.l));
  $('resume').hidden = !ok;
  if (ok) $('resume').textContent = `كمّل مراجعتك (${AR(run.done)} من ${AR(run.total)})`;
  show('home');
}

function drawGrades() {
  $('grades').replaceChildren(...Object.keys(GRADES).map((grade) => {
    const card = make('button', 'pick grade', make('em', '', AR(grade)), make('b', '', `الصف ${GRADES[grade]}`),
      make('small', '', countLessons(REVIEW[grade].length)));
    card.onclick = () => {
      if (pick.grade !== Number(grade)) { pick.skills.clear(); pick.lessons.clear(); }
      pick.grade = Number(grade);
      drawMode();
    };
    return card;
  }));
  show('grade');
}

function drawMode() {
  $('modeGrade').textContent = `الصف ${GRADES[pick.grade]}، العلوم الشرعية، الجزء الأول`;
  $('bookInfo').textContent = `${countLessons(book().length)}، ١٠٠ سؤال`;
  show('mode');
}

function toggle(set, value, on) { if (on) set.add(value); else set.delete(value); }

function tally() {
  const n = chosen().length;
  $('tally').textContent = n ? `اخترت ${countLessons(n)}: ${AR(howMany(n, book().length))} سؤال` : 'اختر واحد على الأقل';
  $('next').disabled = !n;
}

function box(label, note, checked, onchange, className = 'check') {
  const input = make('input', '');
  input.type = 'checkbox';
  input.checked = checked;
  input.onchange = () => onchange(input.checked);
  return make('label', className, input, make('span', '', make('b', '', label), ...(note ? [make('small', '', note)] : [])));
}

function drawChoose() {
  const skills = pick.mode === 'skills';
  $('chooseTitle').textContent = skills ? 'اختر الكفايات' : 'اختر الدروس';
  if (skills) {
    $('choices').replaceChildren(make('div', 'skills', ...SUBJECTS.map(([key, name]) => box(name,
      countLessons(book().filter((l) => l.s === key).length), pick.skills.has(key),
      (on) => { toggle(pick.skills, key, on); tally(); }, `check skill ${key}`))));
  } else {
    $('choices').replaceChildren(...SUBJECTS.map(([key, name]) => {
      const list = book().filter((l) => l.s === key);
      const rows = list.map((lesson) => box(lesson.t, '', pick.lessons.has(lesson.id),
        (on) => { toggle(pick.lessons, lesson.id, on); sync(); tally(); }));
      const whole = box(name, 'اختر الكل', false, (on) => {
        list.forEach((lesson, k) => { toggle(pick.lessons, lesson.id, on); rows[k].firstChild.checked = on; });
        tally();
      }, `check head ${key}`);
      function sync() {
        const n = list.filter((l) => pick.lessons.has(l.id)).length;
        whole.firstChild.checked = n === list.length;
        whole.firstChild.indeterminate = n > 0 && n < list.length;
      }
      sync();
      return make('section', 'group', whole, ...rows);
    }));
  }
  tally();
  show('choose');
}

/* ---------- قبل الانطلاق ---------- */
let plan = null; // { grade, ids, label }
const recordKey = (ids) => ids.join(',');

function describe() {
  const ids = chosen();
  const grade = `الصف ${GRADES[pick.grade]}`;
  if (ids.length === book().length) return `${grade}، الكتاب كامل`;
  if (pick.mode === 'skills') return `${grade}، ${SUBJECTS.filter(([k]) => pick.skills.has(k)).map(([, n]) => n).join(' و')}`;
  return `${grade}، ${countLessons(ids.length)}`;
}

function drawReady() {
  plan = { grade: pick.grade, ids: chosen(), label: describe() };
  const total = howMany(plan.ids.length, book().length);
  $('readyWhat').textContent = plan.label;
  $('readyCount').textContent = `${AR(total)} سؤال، ٧ مستويات`;
  $('readyLadder').replaceChildren(...LEVELS.map((name, k) => make('li', `l${k}`, make('i', '', AR(k + 1)), name)));
  const best = load('best', {})[recordKey(plan.ids)];
  $('readyBest').textContent = best ? `رقمك في هالمراجعة: ${timeWords(best)}` : 'أول مرة لك على هالاختيار، سجّل رقمك';
  show('ready');
}

/* ---------- المراجعة ---------- */
let run = null;
let since = 0;      // متى اشتغل العداد آخر مرة، وصفر يعني واقف
let locked = false;
let shownAt = 0;
let timer = 0;
let pending = 0;

const clockText = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
function timeWords(seconds) {
  const say = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : `${AR(n)} ${n <= 10 ? few : many}`);
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return [m && say(m, 'دقيقة', 'دقيقتين', 'دقايق', 'دقيقة'), s && say(s, 'ثانية', 'ثانيتين', 'ثواني', 'ثانية')]
    .filter(Boolean).join(' و');
}
const elapsed = () => run.ms + (since ? performance.now() - since : 0);
function hold() { if (since) { run.ms += performance.now() - since; since = 0; } }
function go() { if (!since && !document.hidden) since = performance.now(); }
const level = () => Math.min(6, Math.floor((run.done * 7) / run.total));

function start(from) {
  const queue = draw(from.ids, howMany(from.ids.length, REVIEW[from.grade].length));
  run = { grade: from.grade, ids: from.ids, label: from.label, total: queue.length, queue, done: 0, first: 0, ms: 0, missed: [] };
  open();
}

function open() {
  clearTimeout(pending);
  $('steps').replaceChildren(...LEVELS.map((_, k) => make('li', `l${k}`, make('i', ''))));
  clearInterval(timer);
  timer = setInterval(() => { if (run) $('clock').textContent = clockText(elapsed() / 1000); }, 250);
  show('play');
  ask();
}

function paintProgress() {
  const now = level();
  $('levelName').textContent = `المستوى ${AR(now + 1)}: ${LEVELS[now]}`;
  $('levelName').className = `l${now}`;
  $('doneCount').textContent = `أتقنت ${AR(run.done)} من ${AR(run.total)}`;
  [...$('steps').children].forEach((step, k) => {
    const from = Math.ceil((k * run.total) / 7);
    const to = Math.ceil(((k + 1) * run.total) / 7);
    const full = to > from ? Math.max(0, Math.min(1, (run.done - from) / (to - from))) : Number(k < now);
    step.firstChild.style.width = `${full * 100}%`;
    step.classList.toggle('now', k === now);
  });
}

function ask() {
  const item = run.queue[0];
  const lesson = LESSON.get(item.l);
  const q = lesson.q[item.i];
  const truth = q.length === 2;
  // صار له وقت يظهر، فالمرة الجاية نقدّم غيره
  if (!item.seen) {
    item.seen = true;
    const seen = load('seen', {});
    (seen[item.l] || (seen[item.l] = lesson.q.map(() => 0)))[item.i] += 1;
    save('seen', seen);
  }
  $('tag').textContent = `${SUBJECT[lesson.s]}: ${lesson.t}`;
  $('qtext').textContent = q[0];
  const answers = truth
    ? [['صح', q[1] === 1, 'yes'], ['خطأ', q[1] === 0, 'no']]
    : shuffle(q.slice(1).map((text, k) => [text, k === 0, '']));
  $('options').className = truth ? 'options truth' : 'options';
  $('options').replaceChildren(...answers.map(([text, right, kind]) => {
    const button = make('button', `opt ${kind}`, text);
    button.dataset.right = right ? '1' : '';
    button.onclick = () => answer(button);
    return button;
  }));
  $('after').hidden = true;
  $('qcard').classList.remove('in');
  void $('qcard').offsetWidth; // يعيد حركة الدخول
  $('qcard').classList.add('in');
  paintProgress();
  $('clock').textContent = clockText(elapsed() / 1000);
  locked = false;
  shownAt = performance.now();
  go();
  save('run', run);
}

function answer(button) {
  if (locked || performance.now() - shownAt < 350) return; // ضغطة مزدوجة من السؤال اللي قبل
  locked = true;
  const item = run.queue.shift();
  const right = button.dataset.right === '1';
  [...$('options').children].forEach((other) => {
    other.disabled = true;
    if (other.dataset.right) other.classList.add('good');
  });
  if (right) {
    const before = level();
    run.done += 1;
    if (!item.missed) run.first += 1;
    SOUND.right();
    paintProgress();
    save('run', run);
    if (!run.queue.length) { hold(); pending = setTimeout(finish, 700); return; }
    pending = setTimeout(level() > before ? levelUp : ask, 750);
    return;
  }
  hold();
  button.classList.add('bad');
  SOUND.wrong();
  if (!item.missed) run.missed.push({ l: item.l, i: item.i });
  item.missed = true;
  // يرجع بعد كم سؤال
  run.queue.splice(Math.min(run.queue.length, 3 + rand(3)), 0, item);
  save('run', run);
  $('verdict').textContent = run.queue.length > 1 ? 'الصح هو المظلّل بالأخضر. بيرجع لك هالسؤال بعد شوي.' : 'الصح هو المظلّل بالأخضر. جرّب مرة ثانية.';
  $('after').hidden = false;
  $('cont').focus({ preventScroll: true });
  $('after').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function levelUp() {
  hold();
  const now = level();
  const banner = $('levelup');
  banner.querySelector('b').textContent = `صرت «${LEVELS[now]}»`;
  banner.className = `levelup l${now}`;
  banner.hidden = false;
  SOUND.level();
  const close = () => {
    clearTimeout(pending);
    banner.onclick = null;
    banner.hidden = true;
    if (screen === 'play') ask();
  };
  banner.onclick = close;
  pending = setTimeout(close, 1500);
}

function leave() {
  clearTimeout(pending);
  clearInterval(timer);
  hold();
  if (run && run.queue.length) save('run', run);
  run = null;
  drawHome();
}

function finish() {
  clearInterval(timer);
  const seconds = Math.max(1, Math.floor(run.ms / 1000));
  const bests = load('best', {});
  const key = recordKey(run.ids);
  const old = bests[key];
  const broke = old && seconds < old;
  if (!old || broke) { bests[key] = seconds; save('best', bests); }
  const stats = load('stats', {});
  const row = stats.review || { played: 0, won: 0 };
  save('stats', { review: { played: row.played + 1, won: row.won + 1 } });
  drop('run');

  $('finishTime').textContent = `في ${timeWords(seconds)}`;
  const record = $('record');
  record.className = broke ? 'record broke' : 'record';
  if (broke) record.textContent = `كسرت رقمك القديم! كان ${timeWords(old)}، وصار ${timeWords(seconds)}`;
  else if (!old) record.textContent = 'هذا أول رقم لك. عيدها وحاول تكسره';
  else if (seconds === old) record.textContent = `تعادلت مع رقمك. ثانية وحدة أسرع وتكسره`;
  else record.textContent = `رقمك الأفضل ${timeWords(old)}. عيدها وحاول تكسره`;
  $('stats').textContent = `جاوبت ${AR(run.first)} من ${AR(run.total)} صح من أول مرة، ووصلت مستوى «الخارق»`;

  const misses = $('misses');
  misses.hidden = !run.missed.length;
  misses.open = false;
  misses.firstElementChild.textContent = `راجع اللي غلطت فيه (${AR(run.missed.length)})`;
  $('missList').replaceChildren(...run.missed.map(({ l, i }) => {
    const q = LESSON.get(l).q[i];
    return make('li', '', make('small', '', LESSON.get(l).t), make('p', '', q[0]),
      make('b', '', q.length === 2 ? (q[1] ? 'صح' : 'خطأ') : q[1]));
  }));

  const done = { grade: run.grade, ids: run.ids, label: run.label };
  $('again').onclick = () => start(done);
  run = null;

  $('confetti').replaceChildren(...Array.from({ length: 60 }, (_, k) => {
    const bit = make('i', `l${k % 7}`);
    bit.style.cssText = `left:${rand(100)}%;animation-delay:${rand(18) / 10}s;animation-duration:${2.4 + rand(20) / 10}s`;
    return bit;
  }));
  show('finish');
  SOUND.win();
}

/* ---------- الأزرار ---------- */
$('go').onclick = drawGrades;
$('resume').onclick = () => {
  run = load('run', null);
  if (!run) return drawHome();
  since = 0;
  if (!run.queue.length) return finish();
  open();
};
$('next').onclick = drawReady;
$('readyBack').onclick = () => (pick.mode === 'book' ? drawMode() : drawChoose());
$('start').onclick = () => start(plan);
$('cont').onclick = () => { if (screen === 'play') ask(); };
$('quit').onclick = leave;
$('fresh').onclick = drawGrades;
document.querySelectorAll('[data-go]').forEach((button) => {
  button.onclick = () => ({ home: drawHome, grade: drawGrades, mode: drawMode })[button.dataset.go]();
});
document.querySelectorAll('[data-mode]').forEach((button) => {
  button.onclick = () => {
    pick.mode = button.dataset.mode;
    if (pick.mode === 'book') drawReady(); else drawChoose();
  };
});
document.querySelectorAll('.sound').forEach((button) => {
  button.onclick = () => { muted = !muted; save('muted', muted); paintSound(); };
});

// الوقت يوقف إذا طلع من الصفحة، ويرجع إذا كان في سؤال ينتظر جواب
/* ---------- شرارات الشعار: خط متكسّر جديد كل ومضة ---------- */
const SPARK_FROM = [[352, 55], [300, 140], [345, 110], [305, 190], [368, 108], [290, 135]];
const SPARK_TO = [[250, 30], [155, 75], [460, 35], [540, 110], [120, 205], [520, 215], [212, 118], [440, 125], [190, 520], [455, 505]];
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)');
function sparkPaths() {
  const a = SPARK_FROM[Math.floor(Math.random() * SPARK_FROM.length)];
  const near = SPARK_TO.filter((p) => Math.hypot(p[0] - a[0], p[1] - a[1]) < 260);
  const b = near[Math.floor(Math.random() * near.length)] || SPARK_TO[0];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = Math.hypot(dx, dy) || 1;
  const points = [a];
  for (let k = 1; k < 7; k++) {
    const t = k / 7;
    const off = (Math.random() - 0.5) * 42 * Math.sin(Math.PI * t) + (Math.random() - 0.5) * 8;
    points.push([a[0] + dx * t - (dy / length) * off, a[1] + dy * t + (dx / length) * off]);
  }
  points.push(b);
  const d = 'M' + points.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' L');
  return ['halo', 'core'].map((name) => {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('class', name);
    path.setAttribute('d', d);
    return path;
  });
}
let sparkTick = 0;
setInterval(() => {
  if (screen !== 'home' || document.hidden) return;
  sparkTick = (sparkTick + 1) % 24;       // دورة ٢٫٤ ثانية مثل الومضات
  const on = !calmMotion.matches && ((sparkTick >= 2 && sparkTick <= 5) || (sparkTick >= 13 && sparkTick <= 15));
  $('arcs').replaceChildren(...(on ? [...sparkPaths(), ...sparkPaths()] : []));
}, 100);

document.addEventListener('visibilitychange', () => {
  if (!run) return;
  if (document.hidden) { hold(); save('run', run); } else if (screen === 'play' && !locked) go();
});
addEventListener('pagehide', () => { if (run && run.queue.length) { hold(); save('run', run); } });
window.thabitBusy = () => screen !== 'home';

paintSound();
drawHome();
