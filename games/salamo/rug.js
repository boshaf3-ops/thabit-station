// سجادة «الزولية» مرسومة بالكود، تنرسم على مقاس الشاشة بالضبط
// Rug.draw(العرض، الطول، مستطيل الوسط البيج) ← نص SVG
(() => {
  const GREEN = '#0f5c57', DEEP = '#0a433f', GOLD = '#c9a04a', GOLDL = '#e3c47a';
  const BEIGE = '#f2e4c4', BEIGEL = '#faf2de', BEIGED = '#e3cf9e', WINE = '#7c1e2e';

  const rect = (x, y, w, h, more) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(0, w).toFixed(1)}" height="${Math.max(0, h).toFixed(1)}" ${more}/>`;
  const inset = (d, W, H, more) => rect(d, d, W - 2 * d, H - 2 * d, more);
  const pattern = (id, s, body, more = '') => `<pattern id="${id}" width="${s}" height="${s}" patternUnits="userSpaceOnUse" ${more}>${body}</pattern>`;

  // شريط من أربع جهات، يتعبّى بنقشة
  const ring = (d, size, W, H, fill) =>
    `<path fill-rule="evenodd" fill="${fill}" d="M${d},${d}H${W - d}V${H - d}H${d}Z M${d + size},${d + size}V${H - d - size}H${W - d - size}V${d + size}Z"/>`;

  let count = 0;
  function draw(W, H, f) {
    count += 1;
    const id = `rug${count}`;
    const b = Math.max(10, Math.min(24, Math.min(W, H) * .045));
    const cx = f.x + f.w / 2, cy = f.y + f.h / 2;
    const m = Math.min(f.w, f.h);
    const field = (more, r = 18) => rect(f.x, f.y, f.w, f.h, `rx="${r}" ${more}`);
    const line = (d, color, width) => rect(f.x + d, f.y + d, f.w - 2 * d, f.h - 2 * d, `rx="${Math.max(4, 18 - d)}" fill="none" stroke="${color}" stroke-width="${width}"`);

    const s = b * 1.15;
    const rx = f.w * .36, ry = f.h * .36;
    const lozenge = (k) => `M${cx},${cy - ry * k} Q${cx + rx * .35 * k},${cy - ry * .45 * k} ${cx + rx * k},${cy} Q${cx + rx * .35 * k},${cy + ry * .45 * k} ${cx},${cy + ry * k} Q${cx - rx * .35 * k},${cy + ry * .45 * k} ${cx - rx * k},${cy} Q${cx - rx * .35 * k},${cy - ry * .45 * k} ${cx},${cy - ry * k}Z`;
    const corner = (x, y, sx, sy) => `<path d="M${x},${y} h${sx * m * .26} q${-sx * m * .04},${sy * m * .2} ${-sx * m * .26},${sy * m * .26} z" fill="${GREEN}" opacity=".85"/><path d="M${x + sx * 7},${y + sy * 7} h${sx * m * .15} q${-sx * m * .03},${sy * m * .12} ${-sx * m * .15},${sy * m * .15} z" fill="none" stroke="${GOLDL}" stroke-width="1.5"/>`;
    const fringe = Array.from({ length: Math.floor((W - 16) / 7) }, (_, i) => `M${10 + i * 7},1v${b * .55}M${10 + i * 7},${H - 1}v${-b * .55}`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${pattern(`${id}g`, s, `<path d="M${s / 2},1 L${s - 1},${s / 2} L${s / 2},${s - 1} L1,${s / 2}Z" fill="${GREEN}"/><circle cx="${s / 2}" cy="${s / 2}" r="${s * .13}" fill="${GOLD}"/>`)}
      ${pattern(`${id}m`, 26, `<circle cx="13" cy="13" r="2.4" fill="${BEIGEL}"/><path d="M13,6v3M13,17v3M6,13h3M17,13h3" stroke="${BEIGEL}" stroke-width="1.2"/>`)}</defs>
      ${rect(0, 0, W, H, `fill="${BEIGE}"`)}<path d="${fringe}" stroke="${BEIGED}" stroke-width="2.5" stroke-linecap="round"/>
      ${rect(3, b * .65, W - 6, H - b * 1.3, `fill="${DEEP}"`)}
      ${rect(8, b * .65 + 5, W - 16, H - b * 1.3 - 10, `fill="${BEIGEL}"`)}
      ${ring(10, s, W, H, `url(#${id}g)`)}
      ${rect(12 + s, 12 + s, W - 24 - 2 * s, H - 24 - 2 * s, `fill="${GREEN}" stroke="${GOLD}" stroke-width="2.5"`)}
      ${rect(12 + s, 12 + s, W - 24 - 2 * s, H - 24 - 2 * s, `fill="url(#${id}m)" opacity=".16"`)}
      ${field(`fill="${BEIGE}" stroke="${GOLD}" stroke-width="4"`, 6)}${line(7, WINE, 2)}
      ${corner(f.x + 9, f.y + 9, 1, 1)}${corner(f.x + f.w - 9, f.y + 9, -1, 1)}${corner(f.x + 9, f.y + f.h - 9, 1, -1)}${corner(f.x + f.w - 9, f.y + f.h - 9, -1, -1)}
      <path d="${lozenge(1.12)}" fill="none" stroke="${WINE}" stroke-width="2" opacity=".5"/><path d="${lozenge(1)}" fill="${BEIGED}" stroke="${GREEN}" stroke-width="3" opacity=".75"/><path d="${lozenge(.62)}" fill="${BEIGEL}" stroke="${GOLD}" stroke-width="2"/></svg>`;
  }

  globalThis.Rug = { draw };
})();
