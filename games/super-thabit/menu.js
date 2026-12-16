'use strict';
/* الواجهة: شاشة البداية ← (إكمال | لعبة جديدة) ← المستوى ← اللعب. الحفظ على الجهاز فقط */
const SAVE_KEY = 'super-thabit-save-v1', DONE_KEY = 'super-thabit-done-v1';
function readSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return null; } }
function saveProgress() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ lv: curLv, diff, pens: penCount, lives, big: !!(P && P.big), hoop: hasHoop, easy })); } catch (e) { } }
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }
function initAudio() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); } catch (e) { } }
// الواجهة كلها فوق نفس الشعار: title (اضغط للبدء) ← menu (لعبة جديدة/إكمال) ← diff (المستوى)
let panel = 'title';
function showPanel(id) {
  panel = id; $('title').hidden = false; $('menu').hidden = id !== 'menu'; $('diff').hidden = id !== 'diff'; $('opts').hidden = true;
  if (id === 'title') { titleStart(); } else if (!tRun) titleStart();
  titleMode(id === 'title' ? 'title' : 'menu');
}
function leaveMenu() { $('menu').hidden = true; $('diff').hidden = true; $('opts').hidden = true; $('title').hidden = true; titleStop(); }
function showTitle() { state = 'menu'; showPanel('title'); }
function finishedOnce() { try { return !!localStorage.getItem(DONE_KEY); } catch (e) { return false; } }
function refreshMenu() { $('lvRow').hidden = !finishedOnce(); const s = readSave(); $('cont').hidden = !s; try { $('doneBadge').hidden = !localStorage.getItem(DONE_KEY); } catch (e) { } }
function goFull() { // أندرويد: شاشة كاملة (الطول والعرض كلاهما مدعوم)
  try { const d = document.documentElement; if (isTouch && !document.fullscreenElement && d.requestFullscreen) d.requestFullscreen({ navigationUI: 'hide' }).catch(() => { }); } catch (e) { }
}
function openMenu() { initAudio(); goFull(); refreshMenu(); showPanel('menu'); }
function titlePress() { if (panel !== 'title') return; if (!titleReady()) { initAudio(); titleSkip(); return; } openMenu(); }
$('tcv').addEventListener('click', titlePress);
$('title').addEventListener('click', e => { if (e.target === $('title')) titlePress(); });
addEventListener('keydown', e => {
  if ($('title').hidden || (e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault();
  if (panel === 'title') titlePress(); else if (panel === 'menu') ($('cont').hidden ? $('newg') : $('cont')).click();
});
$('newg').addEventListener('click', () => showPanel('diff'));
$('back').addEventListener('click', () => showPanel('menu'));
$('optb').addEventListener('click', () => { $('opts').hidden = false; });
$('optx').addEventListener('click', () => { $('opts').hidden = true; });
$('cont').addEventListener('click', () => {
  const s = readSave(); if (!s) return; initAudio(); leaveMenu(); diff = s.diff | 0; easy = !!s.easy; window.__save = true;
  startGame(Math.min(LEVELS.length - 1, s.lv | 0)); lives = Math.max(3, s.lives | 0); penCount = s.pens | 0; hasHoop = !!s.hoop; if (s.big) P.big = true;
});
for (const b of document.querySelectorAll('.dbtn')) b.addEventListener('click', () => {
  initAudio(); diff = +b.dataset.d; easy = $('easy').checked; clearSave(); window.__save = true; leaveMenu(); // تعريف الوحوش ما يتصفّر: كل وحش يتعرّف عليه مرة وحدة بس في كل المراحل
  const sel = (finishedOnce() && !$('lvRow').hidden) ? +$('lv').value : 0; if (sel === 0) beginStory(); else startGame(sel); // اختيار المرحلة لمن ختم اللعبة مرة فقط
});
// انتهت اللعبة: نحفظ أنه أنهى، ونرجع للواجهة (لعبة جديدة فقط)
function finishGame() {
  try { localStorage.setItem(DONE_KEY, '1'); } catch (e) { } clearSave(); window.__save = false; diff = 0;
  startTrans(() => { goLevel(0, true); state = 'menu'; particles = []; refreshMenu(); $('cont').hidden = true; showPanel('title'); }, .6);
}
cv.addEventListener('pointerdown', finalePress); addEventListener('pointerup', finaleRelease);
addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && (state === 'credits' || state === 'success')) finalePress(); });
addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') finaleRelease(); });

if (!$('title').hidden) { titleStart(); panel = 'title'; }

/* ---------- زر الخطوط الثلاثة: إيقاف مؤقت ثم متابعة أو خروج للقائمة الرئيسية ---------- */
function setPause(v) { paused = v; $('pause').hidden = !v; if (v) { fx.chargeStop(); for (const k in keys) keys[k] = false; } }
function exitToMenu() {
  setPause(false); fx.chargeStop(); for (const k in keys) keys[k] = false; waves.length = 0; particles = [];
  goLevel(0, true); state = 'menu'; refreshMenu(); showPanel('menu');
}
cv.addEventListener('pointerdown', e => {
  if (!hambOn() || paused) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
  if (x >= HAMB.x - 6 && x <= HAMB.x + HAMB.w + 6 && y >= HAMB.y - 6 && y <= HAMB.y + HAMB.h + 6) { e.stopImmediatePropagation(); e.preventDefault(); initAudio(); setPause(true); }
}, true);
addEventListener('keydown', e => { if (e.key === 'Escape' && (paused || (hambOn() && state !== 'story'))) { e.preventDefault(); setPause(!paused); } });
$('presume').addEventListener('click', () => setPause(false));
$('pexit').addEventListener('click', exitToMenu);

$('ctlSel').addEventListener('change', e => setCtl(e.target.value));
$('pctl').addEventListener('click', () => setCtl(getCtl() === 'btn' ? 'slide' : 'btn'));
$('pedit').addEventListener('click', () => layOpen('pause'));
$('lopen').addEventListener('click', () => layOpen('opts'));

/* ---------- يد التحكم (بلايستيشن/إكسبوكس بالبلوتوث): نفس تحكم اللمس ---------- */
/* ✕ قفز · ◻ الهلال · ○ جري · △ إيقاف · الأسهم أو العصا اليسار للحركة (تحت ينحني، وأعلى الأسهم قفز).
   R1/R2 جري و L1/L2 ضربة، Options إيقاف. بالقوائم: الأسهم تنقّل، ✕ تختار، ○ رجوع. */
(function () {
  const html = document.documentElement, gk = {}, prev = {}; let gpActive = false, focusEl = null, toastEl = null, toastT = 0;
  const pads = () => (navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []);
  function toast(t) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.style.cssText = 'position:absolute;top:10px;left:50%;transform:translateX(-50%);z-index:20;background:rgba(16,33,58,.92);color:#fff;border:2px solid #ffd24a;border-radius:12px;padding:6px 16px;font:800 15px Cairo,sans-serif;pointer-events:none;white-space:nowrap'; $('stage').appendChild(toastEl); }
    toastEl.textContent = t; toastEl.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => { toastEl.style.display = 'none'; }, 3000);
  }
  addEventListener('gamepadconnected', () => toast('🎮 تم توصيل يد التحكم'));
  addEventListener('gamepaddisconnected', () => { toast('انفصلت يد التحكم'); html.classList.remove('gp'); gpActive = false; for (const k of ['left', 'right', 'down', 'jump', 'run', 'atk']) if (gk[k]) { gk[k] = false; setKey(k, false); } });
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && gpActive) { gpActive = false; html.classList.remove('gp'); } }, true);
  const set = (k, v) => { if (gk[k] !== v) { gk[k] = v; setKey(k, v); } };
  const edge = (n, v) => { const r = v && !prev[n]; prev[n] = v; return r; };
  const inMenuUI = () => !$('pause').hidden || (state === 'menu' && panel !== 'title');
  function uiItems() {
    const root = !$('pause').hidden ? $('pause') : $('title');
    return [...root.querySelectorAll('button, a.pill, input[type=checkbox]')].filter(e => e.offsetParent !== null);
  }
  let held = false;
  function step() {
    const p = pads().find(x => x.connected); if (!p) return;
    const b = i => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .5)), ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    const L = b(14) || ax < -.45, R = b(15) || ax > .45, D = b(13) || ay > .6, U = b(12), X = b(0), O = b(1), SQ = b(2), TRI = b(3), OPT = b(9);
    const run = O || b(5) || b(7), atk = SQ || b(4) || b(6);
    if ((L || R || D || U || X || O || SQ || TRI || OPT || b(4) || b(5) || b(6) || b(7)) && !gpActive) { gpActive = true; html.classList.add('gp'); }
    if (inMenuUI()) { // القوائم: أسهم + ✕ اختيار + ○ رجوع
      for (const k of ['left', 'right', 'down', 'jump', 'run', 'atk']) set(k, false);
      const items = uiItems(); if (!items.includes(focusEl)) focusEl = items[0] || null;
      const stp = (edge('l', L) ? -1 : 0) + (edge('r', R) ? 1 : 0) + (edge('u', U) ? -1 : 0) + (edge('d', D) ? 1 : 0);
      if (stp && items.length) focusEl = items[(items.indexOf(focusEl) + stp + items.length) % items.length];
      for (const e of document.querySelectorAll('.gpf')) e.classList.remove('gpf'); if (focusEl) focusEl.classList.add('gpf');
      if (edge('x', X) && focusEl) focusEl.click();
      if (edge('o', O)) { const back = !$('pause').hidden ? $('presume') : ($('opts').hidden ? $('back') : $('optx')); if (back && back.offsetParent !== null) back.click(); }
      if (edge('t', TRI) | edge('p', OPT)) { if (!$('pause').hidden) setPause(false); }
      return;
    }
    for (const e of document.querySelectorAll('.gpf')) e.classList.remove('gpf'); focusEl = null;
    if (state === 'menu' && panel === 'title') { if (edge('x', X)) titlePress(); return; }
    set('left', L); set('right', R && !L); set('down', D); set('jump', X || U); set('run', run); set('atk', atk); // اللعب: مفاتيح مثل اللمس
    if (['story', 'gift', 'monIntro', 'card', 'credits', 'success'].includes(state)) { // المشاهد والبطاقات والنهاية: ✕ مثل لمسة الشاشة
      if (X && !held) cv.dispatchEvent(new PointerEvent('pointerdown')); if (!X && held) dispatchEvent(new PointerEvent('pointerup')); held = X;
    } else held = false;
    if (edge('t', TRI) | edge('p', OPT)) { if (state === 'story') startGame(0); else if (paused || (hambOn() && state !== 'story')) setPause(!paused); }
  }
  (function tick() { try { step(); } catch (e) { } requestAnimationFrame(tick); })();
})();
