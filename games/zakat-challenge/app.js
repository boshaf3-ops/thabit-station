/* «تحدّي الزكاة»: ٧ مستويات في ٣٥ دقيقة. المؤقت يبدأ أول ما يضغط الطالب «ابدأ التحدي».
 * الخطأ في المستوى ما نقول وين، وكل محاولة خاطئة تخصم ٢٠ ثانية.
 * لكل طالب محاولة واحدة في كل «جولة». فتح التحدي وقفله وتغيير الجولة من ملف status.js.
 * المحاولة تنحفظ على جهاز الطالب، فتحديث الصفحة ما يرجّع الوقت ولا يعطيه محاولة ثانية.
 * افتح الصفحة بـ #teacher للتجربة بدون ما تنحسب محاولة. */
'use strict';
(function () {
const { LEVELS, ar, questionsFor } = globalThis.CHALLENGE;
const $ = (id) => document.getElementById(id);
const TOTAL = 35 * 60 * 1000;
const PENALTY = 20 * 1000;
const KEY = 'thabit-zakat-challenge2';
const N = LEVELS.length;
const ST = Object.assign({ open: false, round: 1 }, globalThis.CHALLENGE_STATUS);
const TEACHER = location.hash === '#teacher';
// الرمز السري: يفتح التحدي على هذا الجهاز لهذه الجولة (يتغيّر الحفظ لو تغيّر الرمز أو الجولة)
const UNLOCK = 'thabit-zakat-unlock';
const digits = (s) => String(s).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/\s+/g, '');
const tag = () => `${ST.round}:${ST.code || ''}`;
const isOpen = () => {
  if (ST.open || TEACHER) return true;
  try { return !!ST.code && localStorage.getItem(UNLOCK) === tag(); } catch (e) { return false; }
};
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- الحفظ: محاولة واحدة لكل جولة ---------- */
let att = null; // { round, seed, deadline, level, end: null | { kind, level, used } }
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (!TEACHER && saved && saved.a && saved.a.round === ST.round) att = saved.a;
} catch { /* ما فيه حفظ */ }
const persist = () => {
  if (TEACHER) return;
  try { localStorage.setItem(KEY, JSON.stringify({ a: att })); } catch { /* المتصفح ما يسمح بالحفظ */ }
};

/* ---------- الحالة ---------- */
let screen = 'home';
let questions = [];
let answers = [];
let tick = 0;
let locked = false;   // أثناء شاشة المبروك
let pausedAt = 0;     // الوقت يتوقف وقت شاشة المبروك

const clockText = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return ar(String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'));
};
const lvlTitle = (i) => `«${LEVELS[i].name}»`;
let introTeardown = null; // يزيل شعار الافتتاح المتوهج لما نطلع من الشاشة الأولى
const show = (name) => {
  screen = name;
  if (name !== 'home' && introTeardown) { introTeardown(); introTeardown = null; }
  for (const id of ['home', 'play', 'end']) $(id).hidden = id !== name;
  window.scrollTo(0, 0);
};
const theme = (i) => { document.body.dataset.lv = i + 1; Sky.set(i); };

/* ---------- الشاشة الأولى ---------- */
function home() {
  if (att && !att.end && att.deadline <= Date.now()) { att.end = { kind: 'lose', level: att.level, used: TOTAL }; persist(); } // انتهى وقته والصفحة مسكّرة
  if (att && !att.end) { play(); return; }           // محاولة جارية: نكمل عليها مباشرة
  if (att && att.end) { showEnd(att.end, false); return; } // انتهت محاولته
  show('home');
  theme(0);
  const open = isOpen();
  $('hStart').hidden = !open;
  $('hLocked').hidden = open;
  $('codeForm').hidden = !ST.code;
  $('lockBtn').hidden = !!ST.code;
  $('teacherTag').hidden = !TEACHER;
  startIntro();
}

/* ---------- واجهة الافتتاح ----------
 * يفتح الطالب الصفحة فيشوف الشعار يدخل بقوة (تشغيل النيون)، تنكتب علامة الصح والعنوان، ثم يُكتب تحته «اضغط أي مكان للبدء».
 * أول ما يضغط ينزاح الشعار لمكانه وتظهر صفحة التعليمات. */
let introDone = false;
function startIntro() {
  const page = $('home'), img = $('logoImg'), hint = $('tapHint');
  const panels = [$('hStart'), $('hLocked')];
  if (introDone || /nointro/.test(location.search)) { page.classList.remove('splash'); img.style.visibility = ''; return; }
  introDone = true;
  page.classList.add('splash');
  let state = 'playing', ctx = null, host = null;

  const showHint = (instant) => {
    hint.hidden = false; state = 'ready';
    if (!instant && !reduce()) hint.animate([{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 900, easing: 'steps(16, end)' });
  };
  const go = () => {
    state = 'gone';
    removeEventListener('pointerdown', onTap, true); removeEventListener('keydown', onKey, true);
    hint.hidden = true;
    const before = img.getBoundingClientRect();
    panels.forEach((p) => p.classList.add('wait'));
    page.classList.remove('splash');
    const after = img.getBoundingClientRect();
    setTimeout(() => panels.forEach((p) => p.classList.remove('wait')), 450); // الشعار ينزاح أول، ثم تظهر التعليمات
    const k = before.width / after.width;
    const frames = [{ transform: `translate(${before.left + before.width / 2 - after.left - after.width / 2}px, ${before.top + before.height / 2 - after.top - after.height / 2}px) scale(${k})` }, { transform: 'none' }];
    const opt = { duration: 850, easing: 'cubic-bezier(.4, 0, .2, 1)' };
    if (ctx && host && host.isConnected) {
      const hr = host.getBoundingClientRect();
      host.style.height = Math.max(document.documentElement.scrollHeight, innerHeight) + 'px';
      Object.assign(ctx.shk.style, { left: after.left - hr.left + 'px', top: after.top - hr.top + 'px', width: after.width + 'px', height: after.height + 'px' });
      ctx.shk.animate(frames, opt).finished.then(() => ctx.resize()).catch(() => {});
    } else {
      img.style.visibility = ''; img.animate(frames, opt);
    }
  };
  introTeardown = () => {
    if (ctx) { try { ctx.stop(); } catch (e) { /* انتهى */ } }
    if (host) host.remove();
    ctx = host = null; state = 'gone';
    removeEventListener('resize', relayout); removeEventListener('pointerdown', onTap, true); removeEventListener('keydown', onKey, true);
    img.style.visibility = '';
  };
  const skip = () => { // لمسة وسط الافتتاح: نقفز لنهايته
    if (ctx) ctx.stop();
    if (host) host.remove();
    ctx = host = null; img.style.visibility = ''; showHint(true);
  };
  const relayout = () => { // إذا تغيّر حجم الشاشة وسط الافتتاح نعيد ضبط الشعار على مكانه
    if (!ctx || !host || !host.isConnected || state === 'gone') return;
    const hr = host.getBoundingClientRect(), r = img.getBoundingClientRect();
    host.style.height = Math.max(document.documentElement.scrollHeight, innerHeight) + 'px';
    Object.assign(ctx.shk.style, { left: r.left - hr.left + 'px', top: r.top - hr.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    ctx.resize();
  };
  addEventListener('resize', relayout);
  const onTap = (e) => { if (e.target.closest && e.target.closest('.back')) return; state === 'playing' ? skip() : state === 'ready' && go(); };
  const onKey = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap({ target: document.body }); } };
  addEventListener('pointerdown', onTap, true); addEventListener('keydown', onKey, true);

  if (reduce() || !globalThis.Intro) { showHint(true); return; }
  img.style.visibility = 'hidden';
  window.scrollTo(0, 0);
  // ننتظر الخط يحمّل عشان التخطيط يثبت، وإلا الشعار يتزحزح بعد ما نحدد مكانه
  const fonts = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise((ok) => setTimeout(ok, 1500))]) : Promise.resolve();
  fonts.then(() => {
    if (state !== 'playing') return;
    host = document.createElement('div');
    host.id = 'introHost';
    host.style.height = Math.max(document.documentElement.scrollHeight, innerHeight) + 'px';
    document.body.append(host);
    ctx = globalThis.Intro.mount(host, { base: 'assets/i-base.webp', check: 'assets/i-check.webp', stars: 'assets/i-stars.webp', text: 'assets/i-text.webp', full: 'assets/logo.webp' }, { anchor: img, noSky: true });
    ctx.play(8, { onTitle: () => showHint(false) });
  });
}

function codeInit() {
  const form = $('codeForm'), input = $('code'), err = $('codeErr');
  form.onsubmit = (e) => {
    e.preventDefault();
    if (digits(input.value) === digits(ST.code || '\u0000')) {
      try { localStorage.setItem(UNLOCK, tag()); } catch (x) { /* بدون حفظ: يدخل هالمرة فقط */ }
      err.hidden = true;
      const lock = $('hLocked');
      lock.classList.add('opening');
      setTimeout(() => {
        lock.classList.remove('opening');
        lock.hidden = true; $('hStart').hidden = false;
        $('hStart').classList.add('wait'); void $('hStart').offsetWidth; $('hStart').classList.remove('wait');
        input.value = '';
      }, 650);
    } else {
      err.hidden = false;
      form.classList.remove('bad'); void form.offsetWidth; form.classList.add('bad');
      input.select();
    }
  };
  input.oninput = () => { err.hidden = true; };
}

function begin() {
  if (!isOpen()) return;
  att = { round: ST.round, seed: 1 + Math.floor(Math.random() * 2 ** 31), deadline: Date.now() + TOTAL, level: 0, end: null };
  persist();
  play();
}

/* ---------- اللعب ---------- */
function play() {
  show('play');
  $('levelup').hidden = true;
  locked = false; pausedAt = 0;
  startLevel();
  clearInterval(tick);
  tick = setInterval(updateClock, 250);
  updateClock();
}

function startLevel() {
  const i = att.level;
  theme(i);
  questions = questionsFor(att.seed, i);
  answers = new Array(questions.length);
  $('emb').innerHTML = Sky.emblem(i, 46);
  $('lvlNo').textContent = `المستوى ${ar(i + 1)} من ${ar(N)}`;
  $('lvlName').textContent = LEVELS[i].name;
  $('pips').innerHTML = LEVELS.map((_, k) => `<li class="${k < i ? 'done' : k === i ? 'now' : ''}"></li>`).join('');
  renderCards();
  hideWarn();
  counter();
  window.scrollTo(0, 0);
}

/* ---------- المؤقت والساعة الرملية ---------- */
// الأرقام بلوحات زجاجية؛ يتحرك الرقم الذي يتغيّر فقط، والساعة تدور دورة كاملة كل دقيقة
const dgs = () => document.querySelectorAll('#time .dg');
let lastTxt = '', lastMin = -1;
function setTime(txt, f) {
  if (txt !== lastTxt) {
    const chars = txt.replace(':', '');
    dgs().forEach((el, k) => {
      if (el.textContent !== chars[k]) { el.textContent = chars[k]; el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip'); }
    });
    lastTxt = txt;
  }
  $('tbar').style.width = (f * 100).toFixed(2) + '%';
  const m = parseInt(txt.slice(0, 2).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)), 10);
  if (lastMin !== -1 && m !== lastMin) { const h = document.querySelector('.hg'); h.classList.remove('spin'); void h.offsetWidth; h.classList.add('spin'); }
  lastMin = m;
}
const TOP_Y = 14, TOP_H = 61, BOT_BASE = 136;
function updateClock() {
  if (!att || att.end || pausedAt) return;
  const left = att.deadline - Date.now();
  if (left <= 0) { lose(); return; }
  const f = left / TOTAL;
  setTime(clockText(left), f);
  $('sandTop').setAttribute('y', (TOP_Y + TOP_H * (1 - f)).toFixed(2));
  $('sandTop').setAttribute('height', (TOP_H * f).toFixed(2));
  const bot = TOP_H * (1 - f);
  $('sandBot').setAttribute('y', (BOT_BASE - bot).toFixed(2));
  $('sandBot').setAttribute('height', bot.toFixed(2));
  $('stream').setAttribute('y2', (BOT_BASE - bot).toFixed(2));
  $('mound').setAttribute('cy', (BOT_BASE - bot).toFixed(2)); $('mound').setAttribute('ry', Math.min(6, bot * 0.35).toFixed(2));
  document.querySelector('.grains').style.setProperty('--fall', Math.max(0, BOT_BASE - bot - 76).toFixed(1) + 'px');
  $('stream').style.opacity = f < 0.004 ? 0 : 1;
  $('clock').classList.toggle('low', left < 5 * 60 * 1000 && left >= 2 * 60 * 1000);
  $('clock').classList.toggle('crit', left < 2 * 60 * 1000);
}

/* ---------- أسئلة السحب والإفلات ---------- */
function buildSort(q, i, body, card) {
  body.className = 'sortq';
  const mk = (cls, title, ph) => {
    const z = document.createElement('div'); z.className = 'zone ' + cls;
    z.innerHTML = `<div class="zhead">${title}</div><div class="zbox" data-ph="${ph}"></div>`;
    return z;
  };
  const pool = mk('pool', 'العبارات', ''), ans = mk('ans', 'صندوق الإجابة', 'اسحب الصحيح إلى هنا');
  const pbox = pool.querySelector('.zbox'), abox = ans.querySelector('.zbox');
  const sync = () => { answers[i] = [...abox.children].map((c) => +c.dataset.k); changed(i, card); };
  const moveTo = (chip, box) => { if (chip.parentNode === box) return; box.append(chip); chip.animate([{ scale: .85, opacity: .5 }, { scale: 1, opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.3,1.6,.5,1)' }); sync(); };
  const zoneAt = (x, y) => { const el = document.elementFromPoint(x, y); const z = el && el.closest && el.closest('.zone'); return z && body.contains(z) ? z : null; };
  q.items.forEach((text, k) => {
    const c = document.createElement('button');
    c.type = 'button'; c.className = 'piece'; c.dataset.k = k; c.textContent = text;
    c.onclick = (e) => { if (e.detail === 0 && !locked) moveTo(c, c.parentNode === abox ? pbox : abox); }; // لوحة المفاتيح
    c.onpointerdown = (e) => {
      if (locked || e.button > 0) return;
      const sx = e.clientX, sy = e.clientY, r = c.getBoundingClientRect(), dx = sx - r.left, dy = sy - r.top;
      let ghost = null, over = null;
      c.setPointerCapture(e.pointerId);
      const mv = (ev) => {
        if (!ghost && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 7) {
          ghost = c.cloneNode(true); ghost.classList.add('ghost'); ghost.style.width = r.width + 'px';
          document.body.append(ghost); c.classList.add('lifting');
        }
        if (!ghost) return;
        ghost.style.transform = `translate(${ev.clientX - dx}px, ${ev.clientY - dy}px) rotate(-3deg) scale(1.04)`;
        const z = zoneAt(ev.clientX, ev.clientY);
        if (z !== over) { over && over.classList.remove('over'); over = z; over && over.classList.add('over'); }
      };
      const up = (ev) => {
        c.removeEventListener('pointermove', mv); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up);
        over && over.classList.remove('over'); c.classList.remove('lifting');
        if (ghost) {
          ghost.remove();
          const z = ev.type === 'pointercancel' ? null : zoneAt(ev.clientX, ev.clientY);
          if (z) moveTo(c, z.querySelector('.zbox'));
        } else if (ev.type === 'pointerup') {
          moveTo(c, c.parentNode === abox ? pbox : abox); // لمسة = نقل
        }
      };
      c.addEventListener('pointermove', mv); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    };
    pbox.append(c);
  });
  body.append(pool, ans);
}

/* ---------- رسم الأسئلة ---------- */
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
const CHIPS = { mc: 'اختيار من متعدد', tf: 'صح أو خطأ', num: 'مسألة حسابية', multi: 'أكثر من إجابة', sort: 'اسحب الصحيح' };
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function renderCards() {
  const box = $('cards');
  const i0 = att.level;
  box.textContent = '';
  const banner = document.createElement('section');
  banner.className = 'banner';
  banner.innerHTML = `${Sky.emblem(i0, 78)}<div><h3>${esc(LEVELS[i0].name)}</h3><p>${esc(Sky.MOODS[i0])}</p>
    <div class="meta"><span>${ar(questions.length)} ${questions.length <= 10 ? 'أسئلة' : 'سؤالًا'}</span><span>${esc(LEVELS[i0].sub)}</span></div></div>`;
  box.append(banner);
  questions.forEach((q, i) => {
    const card = document.createElement('section');
    card.className = 'card';
    card.style.animationDelay = `${Math.min(i + 1, 8) * 40}ms`;
    card.innerHTML = `<div class="qhead"><span class="no">${ar(i + 1)}</span><span class="chip">${CHIPS[q.t]}</span><span class="tick">${TICK}</span></div><p class="q">${esc(q.q)}</p>`;
    if (q.t === 'multi') card.insertAdjacentHTML('beforeend', '<p class="hint">اختر كل ما ينطبق (قد تكون أكثر من إجابة).</p>');
    if (q.t === 'sort') card.insertAdjacentHTML('beforeend', '<p class="hint">اسحب العبارات الصحيحة فقط إلى الصندوق (أو المس العبارة لنقلها). لن يُذكر لك عددها.</p>');
    const body = document.createElement('div');
    if (q.t === 'sort') {
      buildSort(q, i, body, card);
    } else if (q.t === 'mc' || q.t === 'multi') {
      body.className = 'opts' + (q.t === 'multi' ? ' multi' : '');
      q.opts.forEach((text, k) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'opt'; b.textContent = text; b.dataset.l = LETTERS[k] || ''; b.setAttribute('aria-pressed', 'false');
        b.onclick = () => {
          if (locked) return;
          if (q.t === 'mc') {
            answers[i] = k;
            body.querySelectorAll('.opt').forEach((o, x) => o.setAttribute('aria-pressed', String(x === k)));
          } else {
            const set = new Set(answers[i] || []);
            set.has(k) ? set.delete(k) : set.add(k);
            answers[i] = [...set];
            b.setAttribute('aria-pressed', String(set.has(k)));
          }
          changed(i, card);
        };
        body.append(b);
      });
    } else if (q.t === 'tf') {
      body.className = 'opts tf';
      [[true, 'صح ✓'], [false, 'خطأ ✗']].forEach(([val, label]) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'opt'; b.textContent = label; b.setAttribute('aria-pressed', 'false');
        b.onclick = () => {
          if (locked) return;
          answers[i] = val;
          body.querySelectorAll('.opt').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
          changed(i, card);
        };
        body.append(b);
      });
    } else {
      // مسألة زكاة: خياران (لا زكاة عليه / عليه زكاة)، وإذا اختار «عليه زكاة» تنفتح خانة المقدار
      body.className = 'due';
      const pair = document.createElement('div');
      pair.className = 'opts tf';
      const row = document.createElement('div');
      row.className = 'numRow'; row.hidden = true;
      const input = document.createElement('input');
      input.type = 'text'; input.inputMode = 'decimal'; input.autocomplete = 'off'; input.autocapitalize = 'off'; input.spellcheck = false; input.enterKeyHint = 'done';
      input.lang = 'en'; input.placeholder = 'اكتب الرقم فقط';
      input.setAttribute('aria-label', `مقدار الزكاة (${q.unit || ''})`);
      input.oninput = () => { answers[i].val = input.value; changed(i, card); };
      input.onkeydown = (e) => { if (e.key === 'Enter') input.blur(); };
      const unit = document.createElement('span');
      unit.textContent = q.unit || '';
      row.append(input, unit);
      const note = document.createElement('p');
      note.className = 'hint'; note.hidden = true; note.textContent = 'اكتب مقدار الزكاة الواجب إخراجها (الرقم فقط).';
      [[false, 'لا زكاة عليه'], [true, 'عليه زكاة']].forEach(([due, label]) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'opt'; b.textContent = label; b.setAttribute('aria-pressed', 'false');
        b.onclick = () => {
          if (locked) return;
          answers[i] = { due, val: (answers[i] && answers[i].val) || '' };
          pair.querySelectorAll('.opt').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
          row.hidden = note.hidden = !due;
          if (due) setTimeout(() => { input.focus({ preventScroll: true }); input.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'center' }); }, 60);
          changed(i, card);
        };
        pair.append(b);
      });
      body.append(pair, note, row);
    }
    card.append(body);
    box.append(card);
  });
}

// يقبل الأرقام العربية والفارسية والإنجليزية، ويتجاهل الكلمات والمسافات حول الرقم (مثل «٥ شاة»).
// الفاصلة قبل ثلاثة أرقام بالضبط = فاصل آلاف (1,025)، وغير ذلك = فاصلة عشرية (2,5).
const parse = (s) => {
  let t = String(s).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[^\d.,٫،٬]/g, '');
  if (/^\d{1,3}([,،٬]\d{3})+([.٫]\d+)?$/.test(t)) t = t.replace(/[,،٬]/g, '');
  else t = t.replace(/[٬]/g, '').replace(/[٫،,]/g, '.');
  return /^\d+(\.\d+)?$/.test(t) ? parseFloat(t) : NaN;
};
const isAnswered = (i) => {
  const a = answers[i], q = questions[i];
  if (q.t === 'num') return !!a && (a.due === false || (a.due === true && !Number.isNaN(parse(a.val))));
  if (q.t === 'multi' || q.t === 'sort') return Array.isArray(a) && a.length > 0;
  return a !== undefined;
};
const isRight = (i) => {
  const a = answers[i], q = questions[i];
  if (q.t === 'num') return q.ok === 0 ? a.due === false : a.due === true && Math.abs(parse(a.val) - q.ok) < 1e-6;
  if (q.t === 'multi' || q.t === 'sort') { const x = [...a].sort(), y = [...q.ok].sort(); return x.length === y.length && x.every((v, k) => v === y[k]); }
  return a === q.ok;
};

function changed(i, card) {
  card.classList.toggle('done', isAnswered(i));
  hideWarn();
  counter();
}
function counter() {
  const done = questions.filter((_, i) => isAnswered(i)).length;
  $('countTxt').textContent = `${ar(done)} / ${ar(questions.length)}`;
  $('ringBar').style.strokeDasharray = `${(done / questions.length) * 100} 100`;
}
function warn(text, soft) {
  const w = $('warn');
  w.hidden = true; void w.offsetWidth; // يعيد حركة الظهور
  w.textContent = text; w.className = soft ? 'warn soft' : 'warn'; w.hidden = false;
}
function hideWarn() { $('warn').hidden = true; }

/* ---------- زر التالي ---------- */
function next() {
  if (locked || !att || att.end) return;
  const missing = questions.map((_, i) => i).filter((i) => !isAnswered(i));
  if (missing.length) {
    warn(`باقي ${ar(missing.length)} ${missing.length === 1 ? 'سؤال' : missing.length === 2 ? 'سؤالان' : missing.length <= 10 ? 'أسئلة' : 'سؤالًا'} بدون إجابة. أجب عن كل الأسئلة أولًا.`, true);
    $('cards').children[missing[0] + 1].scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'center' });
    return;
  }
  if (questions.every((_, i) => isRight(i))) { passed(); return; }
  // خطأ: ما نقول وين
  att.deadline -= PENALTY;
  persist();
  warn(`يوجد لديك خطأ في هذا المستوى. راجع إجاباتك من جديد. (خُصمت ${ar(20)} ثانية)`);
  const btn = $('next');
  btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake');
  document.body.classList.remove('hit'); void document.body.offsetWidth; document.body.classList.add('hit');
  updateClock();
}

function passed() {
  locked = true;
  hideWarn();
  if (att.level === N - 1) { win(); return; }
  att.level += 1;
  persist();
  const i = att.level;
  pausedAt = Date.now(); // الوقت يوقف وقت الاحتفال
  Sky.set(i);            // الجو الجديد يبدأ يتغيّر خلف الشاشة
  $('luEmb').innerHTML = Sky.emblem(i, 96);
  $('luText').textContent = 'انتقلت إلى المستوى';
  $('luName').textContent = lvlTitle(i);
  $('luMood').textContent = Sky.MOODS[i];
  $('levelup').hidden = false;
  fireworks(3200, 7);
  const go = () => {
    clearTimeout(auto);
    if ($('levelup').hidden) return;
    $('levelup').hidden = true;
    att.deadline += Date.now() - pausedAt; pausedAt = 0; persist();
    locked = false; startLevel(); updateClock();
  };
  const auto = setTimeout(go, 5000);
  $('luGo').onclick = go;
}

/* ---------- النهاية ---------- */
function stop() { clearInterval(tick); tick = 0; }
function finish(kind) {
  const used = Math.min(TOTAL, Math.max(0, TOTAL - (att.deadline - Date.now())));
  att.end = { kind, level: att.level, used: kind === 'lose' ? TOTAL : used, at: Date.now() };
  persist();
  showEnd(att.end, true);
}
function showEnd(e, fresh) {
  stop();
  show('end');
  $('levelup').hidden = true; $('confirm').hidden = true;
  theme(e.kind === 'lose' ? 4 : e.level); // الخسارة: سماء ممطرة
  const h = $('endTitle');
  const lv = lvlTitle(e.level);
  const reached = `${lv} (المستوى ${ar(e.level + 1)} من ${ar(N)})`;
  $('endArt').innerHTML = ART[e.kind] || ART.quit;
  $('getCert').hidden = e.kind !== 'win';
  $('endp').className = 'panel endp ' + e.kind;
  if (e.kind === 'win') {
    h.innerHTML = '<small>مبروك عليك لقب</small>فقيه الزكاة الخارق';
    $('endText').textContent = `أنهيت المستويات السبعة في ${clockText(e.used)} من أصل ${clockText(TOTAL)}. إنجاز قليل من يصل له.`;
    $('endRecord').textContent = '';
    if (fresh) fireworks(9000, 26);
  } else if (e.kind === 'lose') {
    h.textContent = 'انتهى الوقت! خسرت التحدي';
    $('endText').textContent = e.level === 0 ? 'ما أكملت المستوى الأول. راجع دروس الزكاة جيدًا.' : `أنجزت ${ar(e.level)} من ${ar(N)} مستويات. راجع دروس الزكاة جيدًا.`;
    $('endRecord').textContent = `وصلت إلى: ${reached}`;
  } else {
    h.textContent = 'انسحبت من التحدي';
    $('endText').textContent = 'قرارك محترم. راجع دروس الزكاة وكن جاهزًا في المرة القادمة.';
    $('endRecord').textContent = `وقفت عند: ${reached}`;
  }
  h.className = e.kind === 'win' ? 'win' : e.kind === 'lose' ? 'lose' : '';
  $('again').hidden = !TEACHER;
}
/* رسوم شاشة النهاية: عاصفة للخسارة، وشعار وميدالية للفوز */
const ART = {
  lose: `<svg class="stormArt" viewBox="0 0 300 220" role="img" aria-label="غيوم وبرق ووجه حزين">
    <defs><linearGradient id="stSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2540"/><stop offset="1" stop-color="#46587f"/></linearGradient>
    <radialGradient id="stFace" cx=".4" cy=".3"><stop offset="0" stop-color="#ffe98a"/><stop offset="1" stop-color="#f2b73a"/></radialGradient></defs>
    <rect width="300" height="220" rx="26" fill="url(#stSky)"/>
    <rect class="flash" width="300" height="220" rx="26" fill="#fff"/>
    <g class="rain" stroke="#9fc4ec" stroke-width="2.4" stroke-linecap="round" opacity=".8"><path d="M40 110v16M72 120v16M104 105v16M196 108v16M228 120v16M260 104v16M150 112v14"/></g>
    <g class="cloud c1" fill="#2b3857"><circle cx="62" cy="62" r="28"/><circle cx="96" cy="50" r="34"/><circle cx="132" cy="64" r="26"/><rect x="40" y="62" width="112" height="28" rx="14"/></g>
    <g class="cloud c2" fill="#35456a"><circle cx="176" cy="56" r="26"/><circle cx="210" cy="44" r="34"/><circle cx="246" cy="60" r="26"/><rect x="154" y="58" width="116" height="30" rx="15"/></g>
    <path class="bolt b1" d="M92 84 L72 130 L90 130 L76 176 L118 116 L98 116 L112 84z" fill="#ffe27a" stroke="#fff6c2" stroke-width="2" stroke-linejoin="round"/>
    <path class="bolt b2" d="M226 82 L210 118 L224 118 L214 152 L246 106 L232 106 L242 82z" fill="#ffe27a" stroke="#fff6c2" stroke-width="2" stroke-linejoin="round"/>
    <g class="sad"><circle cx="150" cy="150" r="40" fill="url(#stFace)" stroke="#d9972a" stroke-width="3"/>
      <path d="M126 139l20-7M174 139l-20-7" stroke="#6b4210" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="136" cy="148" r="5" fill="#3d2406"/><circle cx="164" cy="148" r="5" fill="#3d2406"/>
      <path d="M133 175q17-17 34 0" fill="none" stroke="#3d2406" stroke-width="5" stroke-linecap="round"/>
      <path class="tear" d="M126 156q6 9 0 14q-7-5 0-14z" fill="#6ad0ff"/></g>
  </svg>`,
  win: `<div class="winArt"><img class="winLogo" src="assets/mark.webp" alt="" width="450" height="400">
    <svg class="medal" viewBox="0 0 220 250" role="img" aria-label="ميدالية">
    <defs><linearGradient id="mdG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2b0"/><stop offset=".5" stop-color="#f0b72f"/><stop offset="1" stop-color="#b5780f"/></linearGradient>
    <linearGradient id="mdR1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b4a"/><stop offset="1" stop-color="#c32b41"/></linearGradient>
    <linearGradient id="mdR2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2ec0e8"/><stop offset="1" stop-color="#1b6fc4"/></linearGradient>
    <clipPath id="mdClip"><circle cx="110" cy="132" r="76"/></clipPath></defs>
    <path d="M62 8h46l24 110-34 12z" fill="url(#mdR1)"/><path d="M158 8h-46l-24 110 34 12z" fill="url(#mdR2)"/>
    <circle cx="110" cy="132" r="84" fill="url(#mdG)"/><circle cx="110" cy="132" r="76" fill="#ffd45a" stroke="#fff3bd" stroke-width="3"/>
    <circle cx="110" cy="132" r="62" fill="none" stroke="#b5780f" stroke-width="3" stroke-dasharray="3 6" opacity=".6"/>
    <path d="M110 84l12 29 31 3-24 21 8 31-27-17-27 17 8-31-24-21 31-3z" fill="url(#mdG)" stroke="#9a620a" stroke-width="3" stroke-linejoin="round"/>
    <text x="110" y="196" text-anchor="middle" font-size="26" font-weight="900" fill="#8a5a00" font-family="Cairo,sans-serif">٧ / ٧</text>
    <g clip-path="url(#mdClip)"><rect class="shine" x="-60" y="40" width="34" height="200" fill="#fff" opacity=".55" transform="rotate(20 110 132)"/></g></svg></div>`,
  quit: '<img class="mark" src="assets/mark.webp" alt="" width="450" height="400">',
};
function win() { finish('win'); }
function lose() { if (att && !att.end) finish('lose'); }

/* ---------- الانسحاب ---------- */
const openConfirm = () => { if (screen !== 'play' || locked) return; $('confirm').hidden = false; $('cfStay').focus(); };
const closeConfirm = () => { $('confirm').hidden = true; };
$('quit').onclick = openConfirm;
$('cfStay').onclick = closeConfirm;
$('cfQuit').onclick = () => { closeConfirm(); if (att && !att.end) finish('quit'); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeConfirm(); $('certv').hidden = true; $('nameBox').hidden = true; } });

/* ---------- الألعاب النارية ---------- */
const COLORS = ['#17b8dc', '#ffc82e', '#ff7a2d', '#12bf86', '#ff5d8f', '#6c8cff'];
let fx = null;
function fireworks(duration, bursts) {
  const canvas = $('fw');
  if (reduce()) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const parts = [];
  const burst = () => {
    const x = innerWidth * (0.15 + Math.random() * 0.7), y = innerHeight * (0.12 + Math.random() * 0.42);
    const color = COLORS[Math.floor(Math.random() * COLORS.length)], alt = COLORS[Math.floor(Math.random() * COLORS.length)];
    const n = 54;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, v = 2 + Math.random() * 4.2;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: .012 + Math.random() * .01, c: k % 3 ? color : alt, r: 2 + Math.random() * 2 });
    }
  };
  const t0 = performance.now();
  let fired = 0;
  const id = (fx = {}).id = Symbol();
  const frame = (now) => {
    if (fx.id !== id) return;
    const t = now - t0;
    while (fired < bursts && t >= (fired / bursts) * duration) { burst(); fired++; }
    g.clearRect(0, 0, innerWidth, innerHeight);
    for (let k = parts.length - 1; k >= 0; k--) {
      const p = parts[k];
      p.x += p.vx; p.y += p.vy; p.vy += .06; p.vx *= .985; p.life -= p.decay;
      if (p.life <= 0) { parts.splice(k, 1); continue; }
      g.globalAlpha = Math.max(p.life, 0); g.fillStyle = p.c;
      g.beginPath(); g.arc(p.x, p.y, p.r * (.5 + p.life / 2), 0, 6.3); g.fill();
    }
    g.globalAlpha = 1;
    if (fired < bursts || parts.length) requestAnimationFrame(frame); else g.clearRect(0, 0, innerWidth, innerHeight);
  };
  requestAnimationFrame(frame);
}

/* ---------- ربط الأزرار ---------- */
$('start').onclick = begin;
$('next').onclick = next;
/* ---------- الشهادة ---------- */
const CERT_DESIGN = 0; // رقم التصميم المعتمد (٠ = الأول)
let certReady = null;
function nameOpen() {
  $('nbInput').value = (att && att.end && att.end.name) || '';
  $('nameBox').hidden = false; $('nbInput').focus();
}
$('getCert').onclick = nameOpen;
$('nbCancel').onclick = () => { $('nameBox').hidden = true; };
$('nameBox').querySelector('form').onsubmit = async (ev) => {
  ev.preventDefault();
  const name = $('nbInput').value.replace(/\s+/g, ' ').trim();
  if (!name) { $('nbInput').focus(); return; }
  att.end.name = name; persist();
  $('nameBox').hidden = true;
  await showCert();
};
async function showCert() {
  certReady = certReady || Cert.load('');
  await certReady;
  Cert.render($('certCanvas'), CERT_DESIGN, { name: att.end.name, date: new Date(att.end.at || Date.now()) });
  $('certv').hidden = false; $('cvSave').focus();
}
$('cvClose').onclick = () => { $('certv').hidden = true; };
$('cvPrint').onclick = () => { document.body.classList.add('printing'); setTimeout(() => { print(); document.body.classList.remove('printing'); }, 50); };
$('cvSave').onclick = () => {
  $('certCanvas').toBlob((b) => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'شهادة-تحدي-الزكاة.png';
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, 'image/png');
};

$('again').onclick = () => { att = null; home(); }; // للمعلم فقط (زره مخفي عن الطلاب)
// ما نحدّث الصفحة وسط التحدي
window.thabitBusy = () => screen === 'play';
codeInit();
home();

})();
