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
