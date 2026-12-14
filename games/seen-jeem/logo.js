/* الشعار، والأيقونات والكأس وخلفية المسرح (رسم من عندنا) */
'use strict';

(function () {
  // شعار المسابقة: الصورة، وفوقها طبقتين لكل فقاعة (توهج وطافي) عشان النيون يولع ويطفي.
  // علامة الاستفهام فوق الكل فما تنطفي
  const layer = (name, cls = '') => `<img class="${cls}" src="assets/logo${name}.webp" alt="">`;
  globalThis.logoHTML = () => '<div class="neon"><img src="assets/logo.png" width="763" height="682" alt="مسابقة سين جيم الشرعيات">'
    + layer('-purple', 'glow purple') + layer('-yellow', 'glow yellow') + layer('-purple', 'off purple') + layer('-yellow', 'off yellow')
    + layer('-mark') + '</div>';

  const ICONS = {
    book: '<path d="M4 6c5-2 9-1 12 2 3-3 7-4 12-2v19c-5-2-9-1-12 2-3-3-7-4-12-2ZM16 8v19"/>',
    lens: '<circle cx="14" cy="14" r="8"/><path d="m20 20 8 8M11 14h6"/>',
    ship: '<path d="M4 21h24l-4 7H8ZM16 4v14M16 6l9 11h-9M13 9l-6 8h6"/>',
    scroll: '<path d="M8 5h18v4h-4v18H6v-4h4V5ZM13 11h6M13 16h6M13 21h6"/>',
    sound: '<path d="M5 12h5l8-7v22l-8-7H5ZM22 11q5 5 0 10M25 7q9 9 0 18"/>',
    picture: '<rect x="4" y="6" width="24" height="20" rx="3"/><circle cx="11" cy="13" r="2.5"/><path d="m5 24 8-8 5 5 4-4 6 6"/>',
    eye: '<path d="M2 16c4-7 9-10 14-10s10 3 14 10c-4 7-9 10-14 10S6 23 2 16Z"/><circle cx="16" cy="16" r="4.5"/>',
    puzzle: '<path d="M6 10h6c-2-5 8-5 6 0h8v7c5-2 5 8 0 6v5H6v-7c5 2 5-8 0-6Z"/>',
    key: '<circle cx="11" cy="11" r="7"/><circle cx="11" cy="11" r="2"/><path d="m16 16 12 12M22 22l4-4M26 26l3-3"/>',
    drop: '<path d="M16 4c6 9 9 13 9 17a9 9 0 0 1-18 0c0-4 3-8 9-17ZM12 22q1 4 5 4"/>',
    mosque: '<path d="M7 28V18q0-6 9-10 9 4 9 10v10ZM16 8V3M3 28V12M29 28V12M2 28h28M13 28v-5q3-4 6 0v5"/>',
    moon: '<path d="M22 5a12 12 0 1 0 5 17A10 10 0 0 1 22 5ZM25 4v6M22 7h6"/>',
    quote: '<path d="M5 7h22v15H15l-7 6v-6H5ZM11 13h10M11 17h7"/>',
    camel: '<path d="M16 29c-6-8-9-12-9-16a9 9 0 0 1 18 0c0 4-3 8-9 16Z"/><circle cx="16" cy="13" r="3.5"/>',
    people: '<circle cx="11" cy="11" r="4"/><circle cx="22" cy="12" r="3.5"/><path d="M3 27q1-9 8-9t8 9M19 19q9-2 10 8"/>',
    heart: '<path d="M16 27C6 21 4 15 5 11c2-6 9-6 11-1 2-5 9-5 11 1 1 4-1 10-11 16Z"/>',
  };
  globalThis.iconSVG = (name) => `<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.key}</svg>`;

  // [الرمز، من اليسار %، من فوق %، الحجم، اللون، لون العمق، الميلان]
  const Y = ['#ffd417', '#a87400'];
  const P = ['#e0447e', '#8c1d4c'];
  const L = ['#c79bff', '#5b2a9a'];
  const FLOATERS = [
    ['؟', 6, 14, 92, ...Y, -14], ['س', 88, 9, 70, ...L, 10],
    ['ج', 4, 62, 76, ...P, 12], ['؟', 91, 56, 100, ...L, 14],
    ['✦', 77, 84, 58, ...Y, -10], ['✦', 16, 87, 62, ...Y, 8],
    ['؟', 70, 4, 44, ...P, 18], ['✦', 26, 5, 38, ...Y, -18],
  ];
  globalThis.backdrop = function () {
    const stage = document.createElement('div');
    stage.className = 'backdrop';
    stage.setAttribute('aria-hidden', 'true');
    stage.innerHTML = '<i class="beam left"></i><i class="beam right"></i><i class="floor"></i>' + FLOATERS.map(([text, x, y, size, face, side, tilt], i) => {
      const depth = Array.from({ length: 7 }, (_, d) => `0 ${d + 1}px 0 ${side}`).join(',');
      return `<b style="left:${x}%;top:${y}%;font-size:${size}px;color:${face};text-shadow:${depth},0 16px 22px rgba(0,0,0,.4);--tilt:${tilt}deg;animation-delay:-${i * 0.9}s">${text}</b>`;
    }).join('');
    return stage;
  };

  globalThis.trophySVG = () => `<svg viewBox="0 0 200 210" aria-hidden="true">
<defs><linearGradient id="tr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b86f08"/><stop offset=".35" stop-color="#ffe680"/><stop offset=".65" stop-color="#f3ad17"/><stop offset="1" stop-color="#9c5c05"/></linearGradient></defs>
<path d="M45 40H18q0 52 42 56M155 40h27q0 52-42 56" fill="none" stroke="url(#tr)" stroke-width="13" stroke-linecap="round"/>
<path d="M42 18h116v46q0 56-58 70-58-14-58-70Z" fill="url(#tr)"/>
<ellipse cx="100" cy="18" rx="58" ry="10" fill="#ffe99a"/>
<path d="M88 130h24l6 36H82Z" fill="url(#tr)"/>
<path d="M62 164h76l8 30H54Z" fill="url(#tr)"/>
<rect x="46" y="192" width="108" height="14" rx="5" fill="#6d4206"/>
<path d="m100 40 9 19 21 3-15 14 4 21-19-10-19 10 4-21-15-14 21-3Z" fill="#fff" opacity=".9"/>
</svg>`;
})();
