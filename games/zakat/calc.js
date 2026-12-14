/* حاسبة زكاة الذهب والفضة والنقود
 * من كتاب العلوم الشرعية للصف السادس: نصاب الذهب ٨٥ جرامًا، والفضة ٥٩٥ جرامًا،
 * والنقود بقيمة النصاب، والواجب ربع العشر (المال ÷ ٤٠) بعد مضي الحول. */
(function () {
'use strict';
const $ = (s) => document.querySelector(s);
const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/\d/g, (d) => AR[d]);
const fmt = (n) => {
  const [whole, part] = String(Math.round(n * 1000) / 1000).split('.');
  return ar(whole.replace(/\B(?=(\d{3})+(?!\d))/g, '٬') + (part ? '٫' + part : ''));
};
// يقبل الأرقام العربية والإنجليزية، والفاصلة العشرية ٫ أو .
const parse = (s) => parseFloat(String(s).replace(/[٠-٩]/g, (d) => AR.indexOf(d)).replace(/٫/g, '.').replace(/[^0-9.]/g, ''));
const pick = (a) => a[Math.floor(Math.random() * a.length)];

const GOLD = 85;
const SILVER = 595;

/* ---------- الرسوم ---------- */
const ICON = {
  cash: '<img src="assets/px/cash.png" alt="">',
  gold: '<img src="assets/px/gold.png" alt="">',
  silver: '<img src="assets/px/silver.png" alt="">',
};

const KINDS = {
  cash: { name: 'النقود', unit: 'دينار', label: 'المبلغ (دينار)', def: 6000, chips: [1000, 3000, 4080, 6000, 12000] },
  gold: { name: 'الذهب', unit: 'جرام', label: 'وزن الذهب المدّخر (جرام)', def: 100, nis: GOLD, chips: [50, 84, 85, 100, 200] },
  silver: { name: 'الفضة', unit: 'جرام', label: 'وزن الفضة (جرام)', def: 800, nis: SILVER, chips: [500, 594, 595, 800, 1000] },
};

const first = Object.keys(KINDS)[0];
const st = { kind: first, price: 48, amt: KINDS[first].def, muslim: 1, own: 1, months: 12, level: 1, none: false, fb: null };
let timers = [];

/* ---------- الحكم والحساب ---------- */
const K = () => KINDS[st.kind];
const byPrice = () => !K().nis; // النقود: النصاب بسعر الذهب
const nisab = () => K().nis || Math.round(st.price * GOLD * 1000) / 1000;
const zakat = () => st.amt / 40;
const unit = () => K().unit;

function monthsTxt(m) {
  if (m >= 12) return 'مضى عليها حول كامل (سنة)';
  if (m === 0) return 'ملكها للتوّ';
  return `مضى عليها ${ar(m)} ${m === 1 ? 'شهر' : m === 2 ? 'شهران' : m <= 10 ? 'أشهر' : 'شهرًا'}`;
}

function judge() {
  const nis = nisab();
  const list = [
    { ok: !!st.muslim, name: 'الإسلام', sub: st.muslim ? 'مسلم' : 'غير مسلم', why: 'المالك غير مسلم، فلم يتحقق شرط الإسلام' },
    { ok: !!st.own, name: 'تمام الملك', sub: st.own ? 'ملكه' : 'أمانة', why: 'المال أمانة لغيره، فليس ملكًا تامًّا له (زكاته على صاحبه)' },
    { ok: st.amt >= nis, name: 'النصاب', sub: `${fmt(st.amt)} / ${fmt(nis)}`, why: `${fmt(st.amt)} ${unit()} دون النصاب، والنصاب ${fmt(nis)} ${unit()}` },
    { ok: st.months >= 12, name: 'الحول', sub: `${ar(st.months)} / ١٢ شهرًا`, why: `لم يتم الحول: مرّ ${ar(st.months)} من ١٢ شهرًا` },
  ];
  return { list, due: list.every((c) => c.ok), why: list.filter((c) => !c.ok).map((c) => c.why) };
}

function nisabLine() {
  if (!byPrice()) return `نصاب ${K().name}: <b>${fmt(K().nis)} جرامًا</b>`;
  return `النصاب = ${ar(GOLD)} جرام ذهب × ${fmt(st.price)} = <b>${fmt(nisab())} دينار</b>`;
}

function story() {
  const amount = `<b>${fmt(st.amt)} ${unit()}</b>`;
  const price = byPrice() ? ` وسعر جرام الذهب اليوم <b>${fmt(st.price)}</b> دينار.` : '';
  const who = st.muslim ? '<b>مسلم</b>' : '<b>غير مسلم</b>';
  if (st.kind === 'cash') return `رجل ${who} عنده ${amount}${st.own ? '' : ' أمانة لغيره'}، ${monthsTxt(st.months)}.${price}`;
  return `رجل ${who} عنده ${amount} من ${K().name}${st.own ? '' : ' أمانة لغيره'}، ${monthsTxt(st.months)}.`;
}

function steps() {
  const J = judge();
  const nis = nisab();
  const out = [];
  out.push(byPrice()
    ? `<li><b>احسب النصاب:</b> ${ar(GOLD)} جرام ذهب × ${fmt(st.price)} (سعر الجرام) = ${fmt(nis)} دينار</li>`
    : `<li><b>النصاب:</b> ${fmt(nis)} جرامًا من ${K().name}</li>`);
  out.push(`<li><b>قارن:</b> ${fmt(st.amt)} ${st.amt >= nis ? 'بلغ النصاب ✓' : `أقل من ${fmt(nis)} ✗`}</li>`);
  if (!J.due) {
    out.push(`<li><b>الحكم:</b> لا زكاة عليه؛ ${J.why.join('، و')}.</li>`);
  } else {
    out.push(`<li><b>الشروط:</b> ${J.list.map((c) => c.name).join('، ')} ✓</li>`);
    out.push(`<li><b>الطريقة الأولى:</b> ${fmt(st.amt)} ÷ ${ar(40)} = <b>${fmt(zakat())} ${unit()}</b></li>`);
    out.push(`<li><b>الطريقة الثانية:</b> ${fmt(st.amt)} × ٢٫٥ ÷ ١٠٠ = <b>${fmt(zakat())} ${unit()}</b></li>`);
  }
  return `<ol>${out.join('')}</ol>`;
}

/* ---------- الرسم ---------- */
function renderScene() {
  const n = Math.max(1, Math.min(9, Math.round((st.amt / nisab()) * 3) || 1));
  $('#hoard').innerHTML = ICON[st.kind].repeat(n);
  $('#story').innerHTML = story();
  $('#badge').innerHTML = `${fmt(st.amt)}<small>${unit()}</small>`;
  const hidden = st.level === 2;
  $('#meter').hidden = hidden;
  const reached = st.amt >= nisab();
  $('#fill').style.width = `${Math.min(100, (st.amt / (nisab() * 2)) * 100)}%`;
  $('#meter').classList.toggle('ok', reached);
  $('#mtext').textContent = reached ? 'بلغ النصاب' : 'لم يبلغ النصاب';
}

function renderAnswer() {
  const hidden = st.level === 2;
  $('#conds').hidden = hidden;
  $('#conds').innerHTML = judge().list.map((c) => `<div class="cond ${c.ok ? 'ok' : 'bad'}"><i>${c.ok ? '✓' : '✗'}</i>${c.name}<small>${c.sub}</small></div>`).join('');
  $('#nisab').innerHTML = hidden
    ? (byPrice() ? 'احسب النصاب بنفسك أولًا، ثم احكم.' : 'تذكّر النصاب أولًا، ثم احكم.')
    : nisabLine();
  $('#unit').textContent = unit();
  $('#none').setAttribute('aria-pressed', st.none);
}

function renderFb() {
  const f = $('#fb');
  const b = st.fb;
  if (!b) { f.hidden = true; f.className = 'fb'; return; }
  f.hidden = false;
  f.className = `fb ${b.type}`;
  const title = { ok: '✓ أحسنت، جزاك الله خيرًا', no: '✗ ليست الإجابة الصحيحة', how: 'طريقة الحساب' }[b.type];
  f.innerHTML = `<h3>${title}</h3>
    ${b.type === 'no' ? `<div class="ln wrong"><b>إجابتك</b><span class="t">${b.given}</span></div>` : ''}
    ${b.type === 'how' ? '' : `<div class="ln right"><b>الإجابة الصحيحة</b>${b.correct}</div>`}
    <div class="why">${b.hint || ''}${steps()}</div>
    <button id="fbBtn">${b.type === 'no' ? 'حاول من جديد' : 'متابعة'}</button>`;
  $('#fbBtn').onclick = () => {
    if (b.type !== 'how') clearAnswer();
    st.fb = null;
    $('#house').classList.remove('glow');
    renderAnswer();
    renderFb();
  };
}

function render() {
  const k = K();
  document.querySelectorAll('.kind').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === st.kind));
  document.querySelectorAll('#lv button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.l === st.level));
  $('#priceRow').hidden = !byPrice();
  $('#amtName').textContent = k.label;
  if (document.activeElement !== $('#price')) $('#price').value = fmt(st.price);
  if (document.activeElement !== $('#amt')) $('#amt').value = fmt(st.amt);
  $('#chips').innerHTML = k.chips.map((v) => `<button class="chip" data-v="${v}" aria-pressed="${v === st.amt}">${fmt(v)}</button>`).join('');
  $('#swMuslim').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.v === st.muslim));
  $('#swSecond').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.v === st.own));
  $('#months').value = st.months;
  $('#mtxt').textContent = st.months >= 12 ? 'سنة كاملة' : st.months === 0 ? 'لا شيء' : ar(st.months) + (st.months === 1 ? ' شهر' : st.months === 2 ? ' شهران' : st.months <= 10 ? ' أشهر' : ' شهرًا');
  renderScene();
  renderAnswer();
  renderFb();
}

function clearAnswer() { st.none = false; $('#ans').value = ''; }
function changed() {
  timers.forEach(clearTimeout);
  timers = [];
  document.querySelectorAll('#scene .coin').forEach((c) => c.remove());
  $('#house').classList.remove('glow');
  clearAnswer();
  st.fb = null;
  $('#toast').hidden = true;
  render();
}

function giveZakah() {
  const house = $('#house');
  house.classList.add('glow');
  for (let i = 0; i < 8; i++) {
    const c = document.createElement('div');
    c.className = 'coin';
    c.style.left = `${house.offsetLeft + house.offsetWidth / 2 - 10 + (i - 4) * 14}px`;
    c.style.top = `${house.offsetTop + 8 + (i % 2) * 8}px`;
    c.style.animationDelay = `${i * 70}ms`;
    $('#scene').appendChild(c);
    timers.push(setTimeout(() => c.remove(), 1900));
  }
}

function toast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.hidden = false;
  timers.push(setTimeout(() => { t.hidden = true; }, 2600));
}

/* ---------- التصحيح ---------- */
function check() {
  const value = parse($('#ans').value);
  if (!st.none && isNaN(value)) { toast('اكتب مقدار الزكاة، أو اضغط «لا زكاة عليه»'); return; }
  const J = judge();
  const ok = J.due ? !st.none && Math.abs(value - zakat()) < 0.0011 : st.none || value === 0;
  let hint = '';
  if (!ok && J.due) hint = st.none ? '<p><b>تجب الزكاة لأن الشروط كلها تحققت.</b></p>' : '<p><b>الواجب ربع العشر: اقسم المال على ٤٠.</b></p>';
  st.fb = {
    type: ok ? 'ok' : 'no',
    given: st.none ? 'لا زكاة عليه' : `${fmt(value)} ${unit()}`,
    correct: J.due ? `${fmt(zakat())} ${unit()}` : 'لا زكاة عليه',
    hint,
  };
  renderFb();
  if (ok && J.due) giveZakah();
  window.zkDone?.(ok);
}

/* ---------- مسألة عشوائية ---------- */
function random() {
  st.kind = pick(Object.keys(KINDS));
  st.price = pick([40, 42, 45, 48, 50, 52]);
  const nis = nisab();
  if (byPrice()) {
    // مبالغ تقبل القسمة على ٤٠، وأحيانًا النصاب نفسه
    const near = Math.round((nis * pick([0.5, 0.8, 1.5, 2, 3, 5, 10])) / 40) * 40;
    st.amt = Math.random() < 0.12 ? nis : near;
  } else {
    st.amt = pick(st.kind === 'gold' ? [40, 60, 80, 84, 85, 100, 120, 160, 200, 400] : [200, 400, 500, 594, 595, 600, 800, 1000, 2000]);
  }
  st.muslim = Math.random() < 0.9 ? 1 : 0;
  st.own = Math.random() < 0.85 ? 1 : 0;
  st.months = Math.random() < 0.82 ? 12 : 3 + Math.floor(Math.random() * 7);
  changed();
}

/* ---------- الأحداث ---------- */
Object.keys(KINDS).forEach((k) => {
  const b = document.createElement('button');
  b.className = 'kind';
  b.dataset.k = k;
  b.innerHTML = ICON[k] + KINDS[k].name;
  b.onclick = () => { st.kind = k; st.amt = KINDS[k].def; changed(); };
  $('#kinds').appendChild(b);
});
const sw = (el, key) => {
  el.onclick = (e) => { const b = e.target.closest('button'); if (b) { st[key] = +b.dataset.v; changed(); } };
};
sw($('#swMuslim'), 'muslim');
sw($('#swSecond'), 'own');
for (const [id, key, max] of [['price', 'price', 1000], ['amt', 'amt', 99999999]]) {
  const input = $('#' + id);
  input.onfocus = () => input.select();
  input.oninput = () => { const v = parse(input.value); if (!isNaN(v)) { st[key] = Math.min(max, v); changed(); } };
  input.onblur = () => { input.value = fmt(st[key]); };
  input.onkeydown = (e) => { if (e.key === 'Enter') input.blur(); };
}
$('#chips').onclick = (e) => { const b = e.target.closest('.chip'); if (b) { st.amt = +b.dataset.v; changed(); } };
$('#months').oninput = (e) => { st.months = +e.target.value; changed(); };
$('#lv').onclick = (e) => { const b = e.target.closest('button'); if (b) { st.level = +b.dataset.l; changed(); } };
$('#ans').oninput = () => { st.none = false; renderAnswer(); };
$('#ans').onkeydown = (e) => { if (e.key === 'Enter') { e.target.blur(); check(); } };
$('#none').onclick = () => { st.none = !st.none; if (st.none) $('#ans').value = ''; renderAnswer(); };
$('#give').onclick = check;
$('#show').onclick = () => { st.fb = { type: 'how' }; renderFb(); };
$('#rnd').onclick = random;

/* المنصة ٤:٣ على الشاشات الكبيرة (في الجوال يلغيها zakat.css) */
const fit = () => { $('#stage').style.transform = `translate(-50%,-50%) scale(${Math.min(innerWidth / 1024, innerHeight / 768)})`; };
addEventListener('resize', fit);
fit();
render();
window.zk = { load(q) { Object.assign(st, q); changed(); } };
})();
