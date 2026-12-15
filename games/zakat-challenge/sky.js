/* أجواء المستويات السبعة وشعار كل مستوى.
 * ١ شمس صافية · ٢ غيوم خفيفة · ٣ غيوم كثيرة · ٤ رياح · ٥ غيوم ثقيلة ومطر خفيف · ٦ عاصفة وبرق · ٧ بركان وحمم.
 * Sky.set(رقم المستوى) يغيّر الجو بانتقال ناعم، وSky.emblem(رقم، حجم) يرجّع شعار المستوى SVG. */
'use strict';
(function () {
const NS = 'http://www.w3.org/2000/svg';
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- نصوص الأجواء ---------- */
const MOODS = [
  'الجو صافي والشمس مشرقة. ابدأ بخطوة واثقة.',
  'ظهرت بعض الغيوم الخفيفة، لكن الجو لطيف.',
  'الغيوم تكثر والشمس تختفي أحيانًا. ركّز!',
  'بدأت الرياح تشتد. أمسك أفكارك جيدًا.',
  'غيوم ثقيلة محمّلة بالمطر، والأسئلة صارت أصعب.',
  'برق ورعد وعاصفة! الوضع صار مخيفًا.',
  'براكين تقذف الحمم والانهيار قريب… هل تصمد؟',
];

/* ---------- شعارات المستويات: كرة زجاجية ثلاثية الأبعاد ومحتواها يتحرك ---------- */
let uid = 0;
const ORB = [
  // [فاتح، وسط، غامق، توهج]
  ['#e9f8ff', '#79cdfa', '#2c86cf', 'rgba(255, 200, 70, .65)'],
  ['#e6f6ff', '#82cff6', '#3a8ccf', 'rgba(90, 190, 255, .6)'],
  ['#eef5f9', '#a3c3d8', '#5b84a6', 'rgba(150, 190, 220, .6)'],
  ['#dffaf6', '#6fd3c8', '#26908a', 'rgba(60, 220, 200, .6)'],
  ['#d3dbe6', '#7c8da6', '#3b4863', 'rgba(130, 160, 210, .6)'],
  ['#8a92d4', '#3d4379', '#171b3c', 'rgba(150, 130, 255, .75)'],
  ['#ffc58a', '#e2491b', '#4a0e06', 'rgba(255, 110, 30, .8)'],
];
const cloudSvg = (x, y, s, fill, stroke, cls) => `<g class="${cls}" transform="translate(${x} ${y}) scale(${s})"><g fill="${fill}" stroke="${stroke}" stroke-width="1.2"><circle cx="8" cy="9" r="6.5"/><circle cx="17" cy="5.5" r="8.5"/><circle cx="25" cy="10" r="6"/><rect x="2" y="8.5" width="29" height="8.5" rx="4.2" stroke="none"/></g></g>`;
function emblem(i, size = 56) {
  const u = `e${++uid}`, [c1, c2, c3, glow] = ORB[i];
  const rays = (cx, cy, r0, r1, n, w, cls) => `<g class="${cls}" stroke="#ffc23a" stroke-width="${w}" stroke-linecap="round">${Array.from({ length: n }, (_, k) => `<line x1="${cx}" y1="${cy - r0}" x2="${cx}" y2="${cy - r1}" transform="rotate(${k * 360 / n} ${cx} ${cy})"/>`).join('')}</g>`;
  const art = [
    // ١ شمس صافية
    `${rays(32, 32, 14, 20, 12, 3.2, 'a-rays')}<circle class="a-sun" cx="32" cy="32" r="11.5" fill="url(#${u}s)"/><circle cx="28" cy="28" r="3.6" fill="#fffbe0" opacity=".8"/>`,
    // ٢ شمس وغيمة
    `${rays(23, 24, 10.5, 15.5, 10, 2.8, 'a-rays')}<circle class="a-sun" cx="23" cy="24" r="8.8" fill="url(#${u}s)"/>${cloudSvg(21, 34, .95, '#fff', '#bfe3f5', 'a-cloudA')}`,
    // ٣ غيوم كثيرة
    `${cloudSvg(9, 17, .95, '#c6d8e6', '#a9c3d6', 'a-cloudB')}${cloudSvg(21, 30, 1.05, '#fff', '#b6d3e6', 'a-cloudA')}`,
    // ٤ رياح
    `<g fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" class="a-wind"><path d="M10 24 H38 a6.5 6.5 0 1 0 -6.5 -6.5"/><path d="M10 33 H46 a6.5 6.5 0 1 1 -6.5 6.5" style="animation-delay:-.7s"/><path d="M10 42 H30 a5 5 0 1 1 -5 5" style="animation-delay:-1.3s"/></g>
     <path class="a-leaf" d="M44 15 q9 1 10 10 q-10 -1 -10 -10z" fill="#5be39f"/><path class="a-leaf" style="animation-delay:-1.6s" d="M12 49 q7 0 8 7 q-8 0 -8 -7z" fill="#a8f0c3"/>`,
    // ٥ غيمة ثقيلة ومطر
    `${cloudSvg(14, 15, 1.1, '#4a5873', '#6a7a99', 'a-cloudA')}<g stroke="#8fe0ff" stroke-width="3" stroke-linecap="round"><line class="a-drop" x1="22" y1="36" x2="20.5" y2="42"/><line class="a-drop" style="animation-delay:-.35s" x1="31" y1="36" x2="29.5" y2="42"/><line class="a-drop" style="animation-delay:-.7s" x1="40" y1="36" x2="38.5" y2="42"/><line class="a-drop" style="animation-delay:-.5s" x1="26" y1="40" x2="24.5" y2="46"/><line class="a-drop" style="animation-delay:-.15s" x1="35" y1="40" x2="33.5" y2="46"/></g>`,
    // ٦ عاصفة وبرق
    `${cloudSvg(13, 12, 1.15, '#2e3558', '#515a89', 'a-cloudA')}<path class="a-bolt" d="M35 29 L24 45 H31.5 L28 58 L43 38 H34.5 Z" fill="url(#${u}b)" stroke="#fff6a8" stroke-width="1.2" stroke-linejoin="round"/>`,
    // ٧ بركان
    `<g class="a-smoke" fill="#b9b2b0"><circle cx="30" cy="16" r="4.6"/><circle cx="36" cy="12" r="3.6" style="animation-delay:-1.1s"/><circle cx="26" cy="19" r="3.2" style="animation-delay:-2s"/></g>
     <path d="M8 56 L23 27 H41 L56 56 Z" fill="#2c0f0a"/><path d="M23 27 H41 L39 31 H25 Z" fill="#ffae3c"/>
     <path class="a-lava" d="M30 31 C29 38 25 45 22 56 M35 31 C37 39 41 47 44 56" stroke="#ff7a1a" stroke-width="3" fill="none" stroke-linecap="round"/>
     <g fill="#ffd24a"><circle class="a-spark" cx="21" cy="22" r="1.5"/><circle class="a-spark" style="animation-delay:-.8s" cx="44" cy="19" r="1.3"/><circle class="a-spark" style="animation-delay:-1.5s" cx="32" cy="20" r="1.1"/></g>`,
  ][i];
  return `<span class="orb" style="--sz:${size}px;--glow:${glow}" aria-hidden="true"><span class="orb-in">
    <svg class="orb-base" viewBox="0 0 64 64"><defs>
      <radialGradient id="${u}g" cx=".36" cy=".28" r=".95"><stop offset="0" stop-color="${c1}"/><stop offset=".55" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/></radialGradient>
      <linearGradient id="${u}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".5" stop-color="#fff" stop-opacity=".15"/><stop offset="1" stop-color="#fff" stop-opacity=".7"/></linearGradient></defs>
      <circle cx="32" cy="32" r="30" fill="url(#${u}g)"/><circle cx="32" cy="32" r="29.2" fill="none" stroke="url(#${u}r)" stroke-width="1.6"/></svg>
    <svg class="orb-art" viewBox="0 0 64 64"><defs>
      <linearGradient id="${u}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1a3"/><stop offset="1" stop-color="#ff9a2a"/></linearGradient>
      <linearGradient id="${u}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff59a"/><stop offset="1" stop-color="#ffb21f"/></linearGradient>
      <clipPath id="${u}c"><circle cx="32" cy="32" r="29"/></clipPath></defs><g clip-path="url(#${u}c)">${art}</g></svg>
    <i class="orb-gloss"></i></span><i class="orb-shadow"></i></span>`;
}

/* ---------- طبقات المشاهد ---------- */
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const cloud = (o) => {
  const c = el('i', 'ck', `<svg viewBox="0 0 200 100"><g fill="currentColor"><circle cx="58" cy="62" r="26"/><circle cx="92" cy="48" r="34"/><circle cx="132" cy="60" r="28"/><circle cx="162" cy="68" r="20"/><rect x="30" y="62" width="150" height="26" rx="13"/></g></svg>`);
  c.style.cssText = `top:${o.y}%;width:${o.w}vmax;color:${o.c};opacity:${o.o ?? .9};animation-duration:${o.d}s;animation-delay:${-o.d * (o.p ?? Math.random())}s`;
  return c;
};
const hills = (top, mid, low) => el('div', 'hills', `<svg viewBox="0 0 1000 300" preserveAspectRatio="none"><path d="M0 120 C 150 60 280 110 420 90 S 700 40 860 90 S 960 100 1000 80 V300 H0Z" fill="${top}"/><path d="M0 190 C 140 140 300 200 470 170 S 760 120 1000 170 V300 H0Z" fill="${mid}"/><path d="M0 250 C 200 215 380 262 560 240 S 860 210 1000 245 V300 H0Z" fill="${low}"/></svg>`);
const sun = (scale, x, y, dim) => { const s = el('div', 'sunx', '<i class="glow"></i><i class="rays"></i><i class="disc"></i>'); s.style.cssText = `--s:${scale};right:${x}%;top:${y}%;opacity:${dim ?? 1}`; return s; };

function scene(i) {
  const L = el('div', 'lay');
  if (i === 0) { // شمس صافية
    L.style.background = 'linear-gradient(180deg,#7fd3ff 0%,#bfeaff 52%,#fff7d8 100%)';
    L.append(sun(1.15, 6, 5), cloud({ y: 14, w: 20, c: '#fff', o: .95, d: 150 }), cloud({ y: 30, w: 13, c: '#fff', o: .8, d: 190 }), hills('#7fd88f', '#4fc277', '#2fa862'));
  } else if (i === 1) { // غيوم خفيفة
    L.style.background = 'linear-gradient(180deg,#85cdf5 0%,#c9e9fa 55%,#f1f8ec 100%)';
    L.append(sun(.9, 10, 8), cloud({ y: 10, w: 24, c: '#fff', d: 120 }), cloud({ y: 22, w: 17, c: '#fff', o: .85, d: 150 }), cloud({ y: 36, w: 21, c: '#f4fbff', o: .8, d: 180 }), cloud({ y: 6, w: 12, c: '#fff', o: .7, d: 95 }), hills('#74cf86', '#48b86f', '#2c9f5c'));
  } else if (i === 2) { // غيوم كثيرة
    L.style.background = 'linear-gradient(180deg,#7fb4d6 0%,#bcd6e6 55%,#e3ecee 100%)';
    L.append(sun(.8, 12, 12, .55), ...[[6, 28, '#f3f8fb', 100, .95], [18, 30, '#e5eef4', 130, .95], [30, 26, '#f3f8fb', 110, .9], [4, 20, '#dfe9f0', 170, .9], [24, 17, '#eef4f8', 90, .9], [40, 22, '#e1ebf2', 150, .85], [12, 14, '#f6fafc', 75, .8]].map(([y, w, c, d, o]) => cloud({ y, w, c, d, o })), hills('#5fbd78', '#3ea363', '#278a4f'));
  } else if (i === 3) { // رياح
    L.style.background = 'linear-gradient(180deg,#6f97b5 0%,#a9c3d3 55%,#d7e1e3 100%)';
    L.append(...[[6, 26, '#e6eef3', 38], [18, 20, '#dbe6ed', 30], [30, 24, '#e6eef3', 44], [2, 15, '#d3e0e8', 26], [26, 14, '#dfe9ef', 34], [40, 18, '#d6e2ea', 40]].map(([y, w, c, d]) => cloud({ y, w, c, d, o: .92 })), hills('#4fae6b', '#378f56', '#237a45'));
    L.classList.add('windy');
  } else if (i === 4) { // غيوم ثقيلة ومطر
    L.style.background = 'linear-gradient(180deg,#46566f 0%,#74869c 55%,#a3b1bf 100%)';
    L.append(...[[0, 40, '#39465d', 90], [8, 34, '#47556e', 120], [16, 38, '#3f4c64', 100], [-4, 30, '#4d5b74', 140], [24, 30, '#56637b', 110], [12, 24, '#2f3b50', 80]].map(([y, w, c, d]) => cloud({ y, w, c, d, o: .96 })), hills('#4a7a6a', '#376556', '#2a5246'));
    L.append(el('div', 'mist'));
  } else if (i === 5) { // عاصفة وبرق
    L.style.background = 'linear-gradient(180deg,#141a30 0%,#252e4b 55%,#394462 100%)';
    L.append(...[[-6, 44, '#1b2238', 60], [4, 38, '#232c46', 75], [14, 40, '#1d2540', 66], [-2, 34, '#2a3552', 85], [20, 32, '#2a3350', 70]].map(([y, w, c, d]) => cloud({ y, w, c, d, o: .98 })), hills('#1d3a38', '#152d2d', '#0e2222'));
    L.append(el('div', 'mist dark'));
  } else { // بركان
    L.style.background = 'linear-gradient(180deg,#210a0a 0%,#5e1a0c 48%,#b23a14 82%,#ff8a2e 100%)';
    L.append(...[[-6, 46, '#180707', 70], [6, 38, '#2a0e0a', 90], [16, 36, '#1f0a08', 80], [-2, 30, '#3a130c', 100]].map(([y, w, c, d]) => cloud({ y, w, c, d, o: .96 })));
    L.append(el('div', 'glowbed'), el('div', 'volc', `<svg viewBox="0 0 1000 700" preserveAspectRatio="xMidYMax slice">
      <defs><linearGradient id="vmt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1510"/><stop offset="1" stop-color="#150605"/></linearGradient>
      <linearGradient id="vlv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a0"/><stop offset=".5" stop-color="#ff9a2a"/><stop offset="1" stop-color="#ff4a12"/></linearGradient>
      <filter id="vbl"><feGaussianBlur stdDeviation="9"/></filter></defs>
      <path d="M0 700 V520 L90 470 L180 520 L270 440 L380 540 V700Z" fill="#1a0807"/><path d="M1000 700 V500 L900 450 L800 510 L720 430 L640 540 V700Z" fill="#1a0807"/>
      <path d="M120 700 L395 345 L440 305 L560 305 L605 345 L880 700Z" fill="url(#vmt)"/>
      <ellipse class="cr" cx="500" cy="306" rx="78" ry="20" fill="#ff9a2a" filter="url(#vbl)"/><ellipse cx="500" cy="307" rx="64" ry="12" fill="#ffd36a"/>
      <g fill="none" stroke-linecap="round"><path class="lv" d="M468 312 C455 380 425 430 398 520 C378 585 350 640 322 700" stroke="#ff7a1a" stroke-width="24" opacity=".35" filter="url(#vbl)"/><path class="lv fl" d="M468 312 C455 380 425 430 398 520 C378 585 350 640 322 700" stroke="url(#vlv)" stroke-width="9"/>
      <path class="lv" d="M520 312 C540 372 575 430 596 500 C612 560 640 640 668 700" stroke="#ff7a1a" stroke-width="22" opacity=".35" filter="url(#vbl)"/><path class="lv fl b" d="M520 312 C540 372 575 430 596 500 C612 560 640 640 668 700" stroke="url(#vlv)" stroke-width="8"/>
      <path class="lv fl c" d="M497 318 C494 400 486 470 470 560 C462 610 455 660 450 700" stroke="url(#vlv)" stroke-width="6"/></g>
      <path d="M0 700 V640 L60 622 L140 650 L240 626 L340 660 L440 640 L560 664 L670 636 L770 662 L870 630 L1000 652 V700Z" fill="#0b0302"/>
      </svg>`), el('div', 'smoke', '<i></i><i></i><i></i><i></i><i></i>'));
  }
  return L;
}

const CSS = `
#sky { position: fixed; inset: 0; z-index: -1; overflow: hidden; background: #8fd8ff; }
#sky .lay { position: absolute; inset: 0; opacity: 0; transition: opacity 1.3s ease; overflow: hidden; }
#sky .lay.in { opacity: 1; }
#sky .ck { position: absolute; left: 0; aspect-ratio: 2 / 1; animation: ckdrift linear infinite; will-change: transform; }
#sky .ck svg { width: 100%; height: 100%; display: block; }
@keyframes ckdrift { from { transform: translateX(-60vmax); } to { transform: translateX(110vw); } }
#sky .windy .ck { animation-name: ckwind; }
@keyframes ckwind { from { transform: translateX(110vw); } to { transform: translateX(-70vmax); } }
#sky .hills { position: absolute; left: 0; right: 0; bottom: 0; height: 30%; }
#sky .hills svg { width: 100%; height: 100%; display: block; }
#sky .sunx { position: absolute; width: calc(34vmax * var(--s)); aspect-ratio: 1; margin-right: calc(-9vmax * var(--s)); margin-top: calc(-9vmax * var(--s)); }
#sky .sunx i { position: absolute; border-radius: 50%; }
#sky .sunx .glow { inset: 0; background: radial-gradient(circle, rgba(255,246,190,.95) 0 22%, rgba(255,226,120,.45) 38%, rgba(255,226,120,0) 66%); animation: sunbeat 6s ease-in-out infinite alternate; }
#sky .sunx .rays { inset: 8%; background: repeating-conic-gradient(rgba(255,236,150,.5) 0 5deg, transparent 5deg 18deg); -webkit-mask: radial-gradient(circle, transparent 0 16%, #000 22%, transparent 66%); mask: radial-gradient(circle, transparent 0 16%, #000 22%, transparent 66%); animation: sunturn 60s linear infinite; }
#sky .sunx .disc { inset: 33%; background: radial-gradient(circle at 38% 36%, #fffbe0, #ffe27a 55%, #ffc43a); box-shadow: 0 0 40px 12px rgba(255,214,90,.6); }
@keyframes sunbeat { to { transform: scale(1.1); opacity: .85; } }
@keyframes sunturn { to { transform: rotate(360deg); } }
#sky .mist { position: absolute; left: 0; right: 0; bottom: 0; height: 40%; background: linear-gradient(0deg, rgba(190,205,220,.55), transparent); animation: mistmove 9s ease-in-out infinite alternate; }
#sky .mist.dark { background: linear-gradient(0deg, rgba(60,80,110,.45), transparent); }
@keyframes mistmove { to { opacity: .6; transform: translateY(6px); } }
#sky .glowbed { position: absolute; left: 0; right: 0; bottom: 0; height: 65%; background: radial-gradient(ellipse at 50% 100%, rgba(255,120,30,.75), rgba(255,80,20,.25) 45%, transparent 72%); animation: lavaglow 3.2s ease-in-out infinite alternate; }
@keyframes lavaglow { from { opacity: .7; } to { opacity: 1; } }
#sky .volc { position: absolute; inset: 0; }
#sky .volc svg { width: 100%; height: 100%; display: block; }
#sky .volc .cr { animation: lavaglow 1.6s ease-in-out infinite alternate; }
#sky .volc .lv { opacity: .95; }
#sky .volc .fl { stroke-dasharray: 46 20; animation: lvflow 2.6s linear infinite; }
#sky .volc .fl.b { animation-duration: 3.1s; } #sky .volc .fl.c { animation-duration: 3.8s; }
@keyframes lvflow { to { stroke-dashoffset: -132; } }
#sky .smoke { position: absolute; left: 50%; bottom: 36%; width: 0; height: 0; }
#sky .smoke i { position: absolute; width: 14vmax; height: 14vmax; margin: -7vmax 0 0 -7vmax; border-radius: 50%; background: radial-gradient(circle, rgba(40,18,14,.85), rgba(40,18,14,0) 70%); animation: smokeup 9s linear infinite; opacity: 0; }
#sky .smoke i:nth-child(2) { animation-delay: -2s; left: 3vmax; } #sky .smoke i:nth-child(3) { animation-delay: -4s; left: -3vmax; } #sky .smoke i:nth-child(4) { animation-delay: -6s; left: 5vmax; } #sky .smoke i:nth-child(5) { animation-delay: -7.5s; left: -5vmax; }
@keyframes smokeup { 0% { transform: translateY(0) scale(.5); opacity: 0; } 15% { opacity: .9; } 100% { transform: translateY(-70vh) scale(2.6); opacity: 0; } }
#skyfx { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
#sky .lflash { position: absolute; inset: 0; background: #dfe8ff; opacity: 0; pointer-events: none; }
#sky .bolt { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
#sky.rumble { animation: rumble .9s linear; }
@keyframes rumble { 10% { transform: translate(2px, -1px); } 25% { transform: translate(-2px, 2px); } 45% { transform: translate(2px, 1px); } 65% { transform: translate(-1px, -2px); } 85% { transform: translate(1px, 1px); } }
/* الشعار كرة زجاجية 3D: تميل بهدوء وفيها طبقات بعمق مختلف، ومحتواها يتحرك */
.orb { position: relative; display: block; flex: none; width: var(--sz); height: var(--sz); perspective: calc(var(--sz) * 4); }
.orb-in { position: absolute; inset: 0; transform-style: preserve-3d; animation: orbTilt 8s ease-in-out infinite; filter: drop-shadow(0 0 calc(var(--sz) * .16) var(--glow)); }
.orb-in > * { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.orb-art { transform: translateZ(calc(var(--sz) * .07)); }
.orb-gloss { border-radius: 50%; transform: translateZ(calc(var(--sz) * .13)); pointer-events: none;
  background: radial-gradient(ellipse 52% 34% at 34% 20%, rgba(255, 255, 255, .95), rgba(255, 255, 255, 0) 72%), radial-gradient(ellipse 60% 22% at 50% 96%, rgba(255, 255, 255, .45), rgba(255, 255, 255, 0) 80%);
  box-shadow: inset 0 calc(var(--sz) * -.05) calc(var(--sz) * .09) rgba(0, 0, 0, .28), inset 0 calc(var(--sz) * .03) calc(var(--sz) * .05) rgba(255, 255, 255, .7); }
.orb-shadow { position: absolute; left: 14%; right: 14%; bottom: calc(var(--sz) * -.1); height: calc(var(--sz) * .12); border-radius: 50%; background: radial-gradient(ellipse, rgba(10, 30, 60, .35), transparent 70%); animation: orbShadow 8s ease-in-out infinite; }
@keyframes orbTilt { 0%, 100% { transform: rotateX(-9deg) rotateY(-16deg); } 50% { transform: rotateX(8deg) rotateY(16deg); } }
@keyframes orbShadow { 0%, 100% { scale: 1; opacity: .9; } 50% { scale: .86; opacity: .6; } }
.a-rays, .a-sun, .a-leaf, .a-smoke circle { transform-box: fill-box; transform-origin: center; }
.a-rays { animation: aSpin 16s linear infinite; }
.a-sun { animation: aPulse 3s ease-in-out infinite; }
.a-cloudA { animation: aDriftA 5s ease-in-out infinite alternate; }
.a-cloudB { animation: aDriftB 6.5s ease-in-out infinite alternate; }
.a-wind path { stroke-dasharray: 34 60; animation: aDash 2.2s linear infinite; }
.a-leaf { animation: aLeaf 3.4s ease-in-out infinite; }
.a-drop { animation: aFall 1s linear infinite; }
.a-bolt { animation: aBolt 2.6s steps(1) infinite; }
.a-lava { animation: aGlow 1.5s ease-in-out infinite alternate; }
.a-smoke circle { animation: aSmoke 3.2s ease-in infinite; }
.a-spark { animation: aSpark 1.8s ease-out infinite; }
@keyframes aSpin { to { rotate: 360deg; } }
@keyframes aPulse { 50% { scale: 1.1; } }
@keyframes aDriftA { from { translate: -3px 0; } to { translate: 3px -1px; } }
@keyframes aDriftB { from { translate: 3px 0; } to { translate: -3px 1px; } }
@keyframes aDash { to { stroke-dashoffset: -94; } }
@keyframes aLeaf { 0%, 100% { translate: 0 0; rotate: 0deg; } 50% { translate: -4px -3px; rotate: 35deg; } }
@keyframes aFall { 0% { translate: 0 -4px; opacity: 0; } 25% { opacity: 1; } 100% { translate: -2px 11px; opacity: 0; } }
@keyframes aBolt { 0%, 62%, 72%, 100% { opacity: 1; } 66%, 80% { opacity: .25; } }
@keyframes aGlow { from { opacity: .65; } to { opacity: 1; filter: brightness(1.4); } }
@keyframes aSmoke { 0% { translate: 0 6px; scale: .5; opacity: 0; } 25% { opacity: .85; } 100% { translate: -2px -10px; scale: 1.5; opacity: 0; } }
@keyframes aSpark { 0% { translate: 0 4px; opacity: 0; } 30% { opacity: 1; } 100% { translate: 2px -9px; opacity: 0; } }
@media (prefers-reduced-motion: reduce) { #sky *, #sky, .orb *, .orb-in { animation: none !important; } #sky .lay { transition: none; } }
`;

/* ---------- الجزيئات: مطر، رياح، جمر ---------- */
const MODE = [null, null, null, 'wind', 'drizzle', 'storm', 'lava'];
let canvas, g, parts = [], mode = null, raf = 0, last = 0, W = 0, Hh = 0, dpr = 1, lightning = 0, rumble = 0, levelNow = -1, layers = [];
function size() { dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; Hh = innerHeight; canvas.width = W * dpr; canvas.height = Hh * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); }
function seed(m) {
  parts = [];
  const n = { wind: 0, drizzle: 70, storm: 170, lava: 0 }[m] || 0;
  for (let i = 0; i < n; i++) parts.push({ k: 'rain', x: rnd(-100, W + 100), y: rnd(0, Hh), v: m === 'storm' ? rnd(18, 28) : rnd(10, 15), l: m === 'storm' ? rnd(16, 28) : rnd(10, 16) });
  if (m === 'wind') {
    for (let i = 0; i < 16; i++) parts.push({ k: 'streak', x: rnd(-300, W), y: rnd(0, Hh * .85), v: rnd(7, 14), l: rnd(120, 300), ph: rnd(0, 6.28), a: rnd(.25, .6) });
    for (let i = 0; i < 10; i++) parts.push({ k: 'leaf', x: rnd(-100, W), y: rnd(Hh * .2, Hh), v: rnd(4, 8), r: rnd(0, 6.28), rv: rnd(-.12, .12), ph: rnd(0, 6.28), c: ['#7ccf6f', '#f0a53a', '#58b86a', '#d9863a'][i % 4] });
  }
  if (m === 'lava') {
    for (let i = 0; i < 80; i++) parts.push(ember(true));
    for (let i = 0; i < 36; i++) parts.push({ k: 'ash', x: rnd(0, W), y: rnd(0, Hh), v: rnd(.4, 1.2), s: rnd(1, 2.6), ph: rnd(0, 6.28) });
  }
}
function ember(init) {
  const cx = W / 2, spread = Math.min(W * .22, 220);
  return { k: 'ember', x: cx + rnd(-spread, spread), y: init ? rnd(Hh * .35, Hh) : Hh * rnd(.5, .62), vy: -rnd(.6, 2.2), vx: rnd(-.5, .5), s: rnd(1, 3.2), ph: rnd(0, 6.28), life: init ? rnd(.2, 1) : 1, bomb: false };
}
function frame(now) {
  raf = requestAnimationFrame(frame);
  if (document.hidden) return;
  const dt = Math.min((now - last) / 16.7, 3); last = now;
  g.clearRect(0, 0, W, Hh);
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (p.k === 'rain') {
      const sl = mode === 'storm' ? .35 : .16;
      p.x += p.v * sl * dt; p.y += p.v * dt;
      if (p.y > Hh) { p.y = -p.l; p.x = rnd(-100, W + 100); }
      g.strokeStyle = mode === 'storm' ? 'rgba(210,225,255,.5)' : 'rgba(215,230,245,.4)'; g.lineWidth = mode === 'storm' ? 1.6 : 1.2;
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.l * sl, p.y - p.l); g.stroke();
    } else if (p.k === 'streak') {
      p.x += p.v * dt; p.ph += .02 * dt;
      if (p.x - p.l > W) { p.x = -rnd(50, 300); p.y = rnd(0, Hh * .85); }
      g.strokeStyle = `rgba(255,255,255,${p.a})`; g.lineWidth = 1.6; g.beginPath();
      for (let k = 0; k <= 12; k++) { const t = k / 12, x = p.x - p.l * (1 - t), y = p.y + Math.sin(p.ph + t * 5) * 8; k ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    } else if (p.k === 'leaf') {
      p.x += p.v * dt; p.ph += .05 * dt; p.r += p.rv * dt; p.y += Math.sin(p.ph) * 1.4 * dt;
      if (p.x > W + 40) { p.x = -40; p.y = rnd(Hh * .2, Hh); }
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.beginPath(); g.ellipse(0, 0, 8, 3.6, 0, 0, 6.3); g.fill(); g.restore();
    } else if (p.k === 'ember') {
      p.ph += .06 * dt; p.x += (p.vx + Math.sin(p.ph) * .5) * dt; p.y += p.vy * dt; if (p.bomb) p.vy += .06 * dt; p.life -= (p.bomb ? .004 : .0045) * dt;
      if (p.life <= 0 || p.y < -20) { parts[i] = ember(false); continue; }
      const a = Math.min(p.life * 1.5, 1);
      g.fillStyle = `rgba(255,${150 + Math.floor(rnd(0, 80))},${Math.floor(rnd(30, 90))},${a})`; g.shadowColor = 'rgba(255,140,40,.9)'; g.shadowBlur = p.bomb ? 18 : 8;
      g.beginPath(); g.arc(p.x, p.y, p.s, 0, 6.3); g.fill(); g.shadowBlur = 0;
    } else if (p.k === 'ash') {
      p.y += p.v * dt; p.ph += .02 * dt; p.x += Math.sin(p.ph) * .5 * dt;
      if (p.y > Hh) { p.y = -4; p.x = rnd(0, W); }
      g.fillStyle = 'rgba(60,40,36,.55)'; g.fillRect(p.x, p.y, p.s, p.s);
    }
  }
}
function start() { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); }

/* ---------- البرق والاهتزاز ---------- */
function strike(host) {
  const f = host.querySelector('.lflash'); if (!f) return;
  const w = innerWidth, h = innerHeight, x0 = rnd(.15, .85) * w;
  let x = x0, y = 0; const pts = [[x, y]], branch = [];
  while (y < h * rnd(.55, .8)) { y += rnd(30, 70); x += rnd(-45, 45); pts.push([x, y]); if (Math.random() < .25) branch.push([x, y, x + rnd(-120, 120), y + rnd(60, 150)]); }
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'bolt'); svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const d = 'M' + pts.map((p) => p.join(' ')).join(' L');
  const add = (dd, sw, col, op) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', dd); p.setAttribute('fill', 'none'); p.setAttribute('stroke', col); p.setAttribute('stroke-width', sw); p.setAttribute('stroke-linejoin', 'round'); p.setAttribute('opacity', op); svg.append(p); };
  add(d, 16, '#8fb0ff', .35); add(d, 4.5, '#ffffff', 1);
  branch.forEach((b) => { const bd = `M${b[0]} ${b[1]} L${b[2]} ${b[3]}`; add(bd, 8, '#8fb0ff', .3); add(bd, 2.5, '#ffffff', .95); });
  host.append(svg);
  f.animate([{ opacity: 0 }, { opacity: .75 }, { opacity: .15 }, { opacity: .55 }, { opacity: 0 }], { duration: 650 });
  svg.animate([{ opacity: 1 }, { opacity: .2 }, { opacity: 1 }, { opacity: 0 }], { duration: 520 }).finished.then(() => svg.remove());
}
function weather(i) {
  clearTimeout(lightning); clearTimeout(rumble);
  if (reduce()) return;
  const sky = document.getElementById('sky');
  if (i === 5) { const go = () => { lightning = setTimeout(() => { if (levelNow === 5) { const lay = layers[layers.length - 1]; if (lay) strike(lay); setTimeout(() => { if (levelNow === 5 && Math.random() < .45) strike(layers[layers.length - 1]); }, 260); } go(); }, rnd(2200, 5200)); }; go(); }
  if (i === 6) {
    const go = () => { rumble = setTimeout(() => {
      if (levelNow !== 6) return;
      sky.classList.remove('rumble'); void sky.offsetWidth; sky.classList.add('rumble');
      for (let k = 0; k < 7; k++) { const b = ember(false); b.bomb = true; b.vy = -rnd(5, 9); b.vx = rnd(-2, 2); b.s = rnd(3, 6); b.life = 1.4; b.y = Hh * .58; parts.push(b); }
      go();
    }, rnd(4200, 7500)); };
    go();
  }
}

/* ---------- الواجهة العامة ---------- */
function init() {
  if (canvas) return;
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const sky = document.createElement('div'); sky.id = 'sky'; sky.setAttribute('aria-hidden', 'true');
  canvas = document.createElement('canvas'); canvas.id = 'skyfx'; sky.append(canvas);
  document.body.prepend(sky);
  g = canvas.getContext('2d'); size();
  addEventListener('resize', () => { size(); seed(mode); });
}
function set(i) {
  init();
  if (i === levelNow) return;
  levelNow = i;
  const sky = document.getElementById('sky');
  const lay = scene(i); lay.append(el('div', 'lflash'));
  sky.insertBefore(lay, canvas);
  void lay.offsetWidth; lay.classList.add('in');
  layers.push(lay);
  while (layers.length > 2) layers.shift().remove();
  setTimeout(() => { layers.slice(0, -1).forEach((l) => l.remove()); layers = layers.slice(-1); }, 1500);
  mode = reduce() ? null : MODE[i];
  seed(mode);
  if (mode) start(); else { cancelAnimationFrame(raf); g.clearRect(0, 0, W, Hh); }
  weather(i);
}
globalThis.Sky = { set, emblem, MOODS };
})();
