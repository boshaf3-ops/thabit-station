/* كتابة عربية بشكل بكسل: نرسم الكلمة صغيرة ثم نكبّرها بدون تنعيم */
window.pixelText = async function (canvas, text, size, color, edge) {
  const font = `900 ${size}px Cairo, sans-serif`;
  try { await document.fonts.load(font, text); } catch { /* نكتبها بالخط الموجود */ }
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = font;
  const w = Math.ceil(probe.measureText(text).width) + 6;
  const h = Math.ceil(size * 1.75);
  const src = document.createElement('canvas');
  src.width = w;
  src.height = h;
  const g = src.getContext('2d', { willReadFrequently: true });
  g.font = font;
  g.direction = 'rtl';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2);
  const data = g.getImageData(0, 0, w, h).data;
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 110;
  canvas.width = w;
  canvas.height = h + 2;
  const out = canvas.getContext('2d');
  const cells = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) cells.push([x, y]);
  if (edge) {
    out.fillStyle = edge;
    cells.forEach(([x, y]) => { out.fillRect(x - 1, y - 1, 3, 3); out.fillRect(x - 1, y + 1, 3, 2); });
  }
  out.fillStyle = color;
  cells.forEach(([x, y]) => out.fillRect(x, y, 1, 1));
  canvas.style.aspectRatio = `${canvas.width} / ${canvas.height}`;
};
