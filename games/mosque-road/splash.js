'use strict';

// واجهة البداية: شعار المسجد وطريقه الأخضر، وخطوات تمشي لين الباب وتختفي، وأي ضغطة تودّي للاختيارات
globalThis.Splash = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => {
    const node = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (parent) parent.append(node);
    return node;
  };

  // مكان الشعار على لوحة الرسم (390×720)، وباب المسجد داخل الشعار
  const LX = 45, LY = 70, K = 300 / 390;
  const DOOR = [LX + 187 * K, LY + 262 * K];

  // أثر نعل واحد متجه لفوق
  function sole(parent) {
    const g = el('g', { fill: '#3a1670' }, parent);
    el('path', { d: 'M0 -13C5 -13 7.5 -8 7 -3C6.6 1 4.5 3 4 5L-4 5C-4.5 3 -6.6 1 -7 -3C-7.5 -8 -5 -13 0 -13Z' }, g);
    el('ellipse', { cx: 0, cy: 10.5, rx: 4.4, ry: 4.6 }, g);
  }

  // يوزّع خطوات على خط مستقيم من تحت لفوق: يمين يسار، وكل وحدة لها وقت تطلع فيه
  function walk(steps, layer, fromY, toY, fromX, o) {
    const dx = DOOR[0] - fromX, dy = toY - fromY;
    const length = Math.hypot(dx, dy);
    const heading = Math.atan2(dy, dx);
    for (let i = 0; i < o.count; i++) {
      const part = i / (o.count - 1);
      const side = i % 2 ? 1 : -1;
      const size = o.from + (o.to - o.from) * part;
      const x = fromX + Math.cos(heading) * length * part - Math.sin(heading) * o.side * size * side;
      const y = fromY + Math.sin(heading) * length * part + Math.cos(heading) * o.side * size * side;
      const turn = (heading * 180) / Math.PI + 90 + side * 7;
      const holder = el('g', { transform: `translate(${x} ${y}) rotate(${turn}) scale(${size})`, opacity: 0 }, layer);
      sole(holder);
      steps.push({ holder, at: o.at + i * o.dt });
    }
    return o.at + (o.count - 1) * o.dt;                  // وقت آخر خطوة
  }

  function scene() {
    const svg = el('svg', { viewBox: '0 30 390 720', preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true' });
    const fill = el('radialGradient', { id: 'splash-door' }, el('defs', {}, svg));
    for (const [offset, color, opacity] of [['0', '#fff7b0', 1], ['.45', '#ffd84d', .75], ['1', '#ffd84d', 0]]) {
      el('stop', { offset, 'stop-color': color, 'stop-opacity': opacity }, fill);
    }
    // الطريق ينزل لتحت آخر الشاشة حتى على الجوالات الطويلة
    el('path', { d: `M148 ${LY + 300} L232 ${LY + 300} L449 1100 L-59 1100 Z`, fill: '#98d808' }, svg);
    el('path', { d: `M148 ${LY + 300} L-59 1100 M232 ${LY + 300} L449 1100`, stroke: '#ffffffaa', 'stroke-width': 4, fill: 'none' }, svg);

    const steps = [];
    const under = el('g', {}, svg);
    el('image', { href: 'assets/logo-sticker.png', x: LX + 4 * K, y: LY + 4 * K, width: 383 * K, height: 462 * K }, svg);
    const over = el('g', {}, svg);
    const dt = .42, life = 2.3;
    const last = walk(steps, under, 628, 418, 195, { at: .2, dt, count: 7, from: 1.45, to: .85, side: 13 });
    // وراه الشعار، وبعدها تطلع على طريقه الأخضر لين الباب
    const arrive = walk(steps, over, LY + 302 * K, DOOR[1] + 2, DOOR[0], { at: last + dt * 2, dt, count: 3, from: .55, to: .4, side: 8 });
    const glow = el('circle', { cx: DOOR[0], cy: DOOR[1] - 30, r: 62, fill: 'url(#splash-door)', opacity: 0, style: 'mix-blend-mode:screen' }, over);
    const beam = el('circle', { cx: DOOR[0], cy: LY + 170, r: 210, fill: 'url(#splash-door)', opacity: 0, style: 'mix-blend-mode:screen' }, over);

    const tap = el('g', { class: 'tap', role: 'button', tabindex: 0 }, svg);
    el('rect', { x: 80, y: 650, width: 230, height: 46, rx: 23, fill: '#fff' }, tap);
    el('text', { x: 195, y: 680, 'text-anchor': 'middle', 'font-size': 21, 'font-weight': 900, fill: '#3a1670', direction: 'rtl' }, tap).textContent = 'اضغط للبدء';

    // الدورة: الخطوة تطلع بسرعة وتختفي بهدوء، وإذا وصلت آخر وحدة ينور الباب، وبعد شوي تنعاد
    const cycle = arrive + life + 1.4;
    function draw(seconds) {
      const t = seconds % cycle;
      for (const s of steps) {
        const age = t - s.at;
        s.holder.setAttribute('opacity', age < 0 || age > life ? 0 : Math.min(1, age / .16, (life - age) / .8));
      }
      const u = (t - arrive) / 1.8;
      const k = u < 0 || u > 1 ? 0 : Math.sin(Math.PI * u);
      glow.setAttribute('opacity', k);
      beam.setAttribute('opacity', k * .28);
    }
    return { svg, draw, steps };
  }

  function show(done) {
    const { svg, draw, steps } = scene();
    const box = document.createElement('div');
    box.className = 'splash';
    const title = document.createElement('h1');
    title.textContent = 'الطريق إلى المسجد';
    const back = document.createElement('a');
    back.href = '../../';
    back.textContent = '‹ كل الألعاب';
    const credit = document.createElement('p');
    credit.textContent = 'من إصدارات نادي ثابت · تصميم وإعداد الأستاذ محمد الشافعي';
    box.append(title, svg, back, credit);

    const go = () => { removeEventListener('keydown', onKey); done(); };
    const onKey = (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest?.('a')) { e.preventDefault(); go(); }
    };
    addEventListener('keydown', onKey);
    box.addEventListener('click', (e) => { if (!e.target.closest('a')) go(); });
    document.getElementById('app').replaceChildren(box);

    // اللي موقف الحركة في جهازه يشوف الخطوات ثابتة
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const s of steps) s.holder.setAttribute('opacity', 1);
      return;
    }
    const started = performance.now();
    const tick = (now) => {
      if (!box.isConnected) return;
      draw(Math.max(0, now - started) / 1000);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  return { show };
})();
