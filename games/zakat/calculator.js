/* آلة حاسبة لمسائل الفضة والذهب والنقود: جمع وطرح وضرب وقسمة.
 * تنفتح على نص الشاشة، والطالب يحسب وبعدين يحط الناتج في خانة الزكاة. */
(function () {
'use strict';
const $ = (s) => document.querySelector(s);
const AR = '٠١٢٣٤٥٦٧٨٩';
const OPS = ['+', '−', '×', '÷'];

// رقم مكتوب («8520.5») بشكل عربي: ٨٬٥٢٠٫٥
const show = (t) => {
  const [whole, part] = t.split('.');
  const out = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '٬') + (part === undefined ? '' : '٫' + part);
  return out.replace('-', '−').replace(/\d/g, (d) => AR[d]);
};
const round = (n) => Math.round(n * 1000) / 1000;

let tokens = []; // أرقام وعمليات بالتناوب
let done = false; // انضغطت «=»

const isNum = (t) => t !== undefined && !OPS.includes(t);

// الضرب والقسمة أول، ثم الجمع والطرح
function result() {
  const list = OPS.includes(tokens[tokens.length - 1]) ? tokens.slice(0, -1) : tokens;
  if (!list.length) return null;
  const sum = [Number(list[0])];
  for (let k = 1; k < list.length; k += 2) {
    const op = list[k], n = Number(list[k + 1]);
    if (op === '×') sum[sum.length - 1] *= n;
    else if (op === '÷') sum[sum.length - 1] /= n;
    else sum.push(op === '−' ? -n : n);
  }
  const total = sum.reduce((a, b) => a + b, 0);
  return Number.isFinite(total) ? round(total) : NaN;
}

function press(key) {
  const last = tokens[tokens.length - 1];
  if (key === 'clear') { tokens = []; done = false; }
  else if (key === '=') { done = tokens.length > 0; }
  else if (key === 'back') {
    if (done) { tokens = []; done = false; }
    else if (isNum(last) && last.length > 1) tokens[tokens.length - 1] = last.slice(0, -1);
    else tokens.pop();
  } else if (OPS.includes(key)) {
    if (done) { const r = result(); tokens = Number.isNaN(r) ? [] : [String(r)]; done = false; }
    if (!tokens.length) return draw();
    if (OPS.includes(tokens[tokens.length - 1])) tokens[tokens.length - 1] = key;
    else tokens.push(key);
  } else { // رقم أو فاصلة
    if (done) { tokens = []; done = false; }
    const t = tokens[tokens.length - 1];
    if (!isNum(t)) tokens.push(key === '.' ? '0.' : key);
    else if (key === '.') { if (!t.includes('.')) tokens[tokens.length - 1] = t + '.'; }
    else if (t.length < 12) tokens[tokens.length - 1] = t === '0' ? key : t + key;
  }
  draw();
}

/* ---------- الشكل ---------- */
const KEYS = [
  ['clear', 'مسح', 'clear'], ['back', '⌫', 'clear'], ['÷', '÷', 'op'], ['×', '×', 'op'],
  ['7', '٧'], ['8', '٨'], ['9', '٩'], ['−', '−', 'op'],
  ['4', '٤'], ['5', '٥'], ['6', '٦'], ['+', '+', 'op'],
  ['1', '١'], ['2', '٢'], ['3', '٣'], ['=', '=', 'eq'],
  ['0', '٠', 'zero'], ['.', '٫'],
];
const LABEL = { back: 'امسح آخر رقم', '÷': 'قسمة', '×': 'ضرب', '−': 'ناقص', '+': 'زائد', '=': 'يساوي', '.': 'فاصلة' };

const panel = document.createElement('div');
panel.className = 'calc';
panel.id = 'calc';
panel.hidden = true;
panel.tabIndex = -1;
panel.setAttribute('role', 'group');
panel.setAttribute('aria-label', 'الآلة الحاسبة');
panel.innerHTML = `
  <div class="calc-head"><b>الآلة الحاسبة</b><button type="button" id="calcClose">إغلاق</button></div>
  <div class="calc-screen" dir="ltr" aria-live="polite"><small id="calcSmall"></small><output id="calcMain"></output></div>
  <div class="calc-keys" dir="ltr">${KEYS.map(([k, text, cls]) => `<button type="button" class="${cls || ''}" data-k="${k}"${LABEL[k] ? ` aria-label="${LABEL[k]}"` : ''}>${text}</button>`).join('')}</div>
  <button type="button" class="calc-put" id="calcPut">حط الناتج في خانة الزكاة</button>`;
$('#farm').append(panel);

const opener = document.createElement('button');
opener.type = 'button';
opener.className = 'calc-btn';
opener.id = 'calcOpen';
opener.innerHTML = '<img src="assets/px/calc.png" alt="">الآلة الحاسبة';
opener.setAttribute('aria-expanded', 'false');
$('#ans').closest('label').after(opener);

function draw() {
  const line = tokens.map((t) => (OPS.includes(t) ? t : show(t))).join(' ');
  const r = result();
  const bad = Number.isNaN(r);
  $('#calcSmall').textContent = done ? `${line} =` : '';
  const main = $('#calcMain');
  main.textContent = done ? (bad ? 'ما ينقسم على صفر' : show(String(r))) : line || '٠';
  main.classList.toggle('long', main.textContent.length > 14);
  main.scrollLeft = main.scrollWidth;
  $('#calcPut').disabled = !(r >= 0); // الزكاة ما تكون بالسالب
}

const narrow = matchMedia('(max-width:900px),(max-height:560px)');
function open() {
  panel.hidden = false;
  document.body.classList.add('calc-open');
  opener.setAttribute('aria-expanded', 'true');
  // في الشاشة الصغيرة: نطلّع المسألة فوق عشان تنقرا وهو يحسب
  if (narrow.matches) $('#story').scrollIntoView({ block: 'start', behavior: 'smooth' });
  panel.focus({ preventScroll: true });
}
function close() {
  panel.hidden = true;
  document.body.classList.remove('calc-open');
  opener.setAttribute('aria-expanded', 'false');
}

opener.onclick = () => (panel.hidden ? open() : close());
$('#calcClose').onclick = () => { close(); opener.focus({ preventScroll: true }); };
panel.querySelector('.calc-keys').onclick = (e) => { const b = e.target.closest('button'); if (b) press(b.dataset.k); };
$('#calcPut').onclick = () => {
  const r = result();
  if (!(r >= 0)) return;
  const input = $('#ans');
  input.value = show(String(r));
  input.dispatchEvent(new Event('input'));
  close();
  $('#give').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
};
$('#give').addEventListener('click', close);

// لوحة المفاتيح
addEventListener('keydown', (e) => {
  const at = e.target instanceof Element ? e.target : document.body;
  if (panel.hidden || at.closest('input') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Enter' && at.closest('#calcClose, #calcPut, #calcOpen')) return;
  const digit = AR.indexOf(e.key);
  const key = e.key.length === 1 && digit >= 0 ? String(digit) : e.key;
  const map = { '-': '−', '*': '×', x: '×', '/': '÷', Enter: '=', Backspace: 'back', Delete: 'clear', ',': '.', '٫': '.' };
  if (e.key === 'Escape') close();
  else if (/^[0-9.+=]$/.test(key)) press(key);
  else if (map[key]) press(map[key]);
  else return;
  e.preventDefault();
});

// مسألة جديدة = آلة فاضية
const load = window.zk.load;
window.zk.load = (q) => { tokens = []; done = false; draw(); close(); load(q); };
draw();
})();
