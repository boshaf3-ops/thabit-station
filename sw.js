/* يخلي المحطة تشتغل بدون نت.
 * أول زيارة تحفظ الصفحة الرئيسية بس، وكل لعبة تنحفظ كاملة أول ما يفتحها اللاعب.
 * ملفات اللعبة مكتوبة في offline.json داخل مجلدها، وإذا تغيّر منها شي زيد رقم version فيه.
 * إذا تغيّر شي من ملفات الصفحة الرئيسية: زيد رقم VERSION هني. */
'use strict';

const VERSION = 'thabit-station-16';
const FILES = [
  './', 'index.html', 'pwa.js', 'manifest.webmanifest',
  'assets/mark.png', 'assets/thabit.png', 'assets/cairo.ttf', 'assets/icon-192.png',
];
const ROOT = new URL(self.registration.scope);
// من النت مباشرة، مو من ذاكرة المتصفح المؤقتة اللي ممكن فيها نسخة قديمة
const fresh = (url) => new Request(url, { cache: 'reload' });
const gameCache = (name) => `thabit-game-${name}`;
const gameOf = (url) => (url.pathname.startsWith(`${ROOT.pathname}games/`)
  ? url.pathname.slice(ROOT.pathname.length).split('/')[1] : '');

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(FILES.map(fresh))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    // ما نمس إلا نسخ الصفحة الرئيسية القديمة: الألعاب المحفوظة تبقى، والعنوان تشاركه مواقع ثانية
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('thabit-station-') && k !== VERSION)
      .map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// يحفظ اللعبة كلها أو لا شي (addAll)، عشان ما تنحفظ ناقصة
async function storeGame(name) {
  const base = new URL(`games/${name}/`, ROOT);
  const listUrl = new URL('offline.json', base).href;
  const response = await fetch(listUrl, { cache: 'no-cache' });
  if (!response.ok) return;
  const list = await response.clone().json();
  const cache = await caches.open(gameCache(name));
  const old = await cache.match(listUrl);
  if (old && (await old.json()).version === list.version) return;
  const urls = list.files.map((file) => new URL(file, base).href);
  await cache.addAll(urls.map(fresh));
  const wanted = new Set(urls);
  await Promise.all((await cache.keys()).filter((key) => !wanted.has(key.url)).map((key) => cache.delete(key)));
  await cache.put(listUrl, response);
}

const saving = new Map();
function keepGame(name) {
  // إذا انقطع النت في النص نعيد المحاولة في الفتحة الجاية
  if (!saving.has(name)) saving.set(name, storeGame(name).catch(() => {}).finally(() => saving.delete(name)));
  return saving.get(name);
}

// صور الصفحة الرئيسية (ومنها أغلفة الألعاب) عشان ما تحتاج تعدّل هالملف لكل لعبة جديدة
async function keepImages(urls) {
  const cache = await caches.open(VERSION);
  await Promise.all(urls.filter((url) => url.startsWith(ROOT.href)).map(async (url) => {
    if (!(await cache.match(url))) await cache.add(fresh(url)).catch(() => {});
  }));
}

self.addEventListener('message', (event) => {
  const { game, images } = event.data || {};
  if (/^[\w-]+$/.test(game || '')) event.waitUntil(keepGame(game));
  if (Array.isArray(images)) event.waitUntil(keepImages(images));
});

async function save(request, response) {
  if (!response.ok) return response;
  const name = gameOf(new URL(request.url));
  const cache = await caches.open(name ? gameCache(name) : VERSION);
  // ملفات اللعبة نحدّثها بس إذا كانت محفوظة من قبل
  if (!name || await cache.match(request)) cache.put(request, response.clone());
  return response;
}

function offlinePage() {
  return new Response(`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>بدون نت · محطة ثابت</title>
<body style="margin:0;min-height:100vh;display:grid;place-content:center;gap:12px;padding:24px;text-align:center;background:#10151b;color:#fff;font:1.1rem/1.8 system-ui,sans-serif">
<strong>هالصفحة ما انحفظت على جهازك للحين</strong>
<span>افتحها مرة وفيه نت، وبعدها تشتغل بدون نت.</span>
<a href="${ROOT.href}" style="color:#f8b818">ارجع للمحطة</a>`,
  { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  // no-cache: يتأكد من السيرفر كل مرة، وإلا ذاكرة المتصفح تعرض الصفحة القديمة لين ١٠ دقايق بعد التحديث
  const fromNet = () => fetch(request, { cache: 'no-cache' }).then((response) => save(request, response));
  // الصور والخطوط من الجهاز أول. الباقي من النت أول عشان التحديثات توصل، وإذا تأخر فمن الجهاز.
  if (/\.(jpg|png|webp|ttf)$/.test(url.pathname)) {
    event.respondWith(caches.match(request).then((hit) => hit || fromNet()));
    return;
  }
  event.respondWith((async () => {
    const hit = await caches.match(request, { ignoreSearch: true });
    if (!hit) {
      return fromNet().catch((error) => {
        if (request.mode === 'navigate') return offlinePage();
        throw error;
      });
    }
    // ننتظر النت ٤ ثواني (بدل ٢٫٥) عشان الجوال البطيء ما يعرض النسخة القديمة، وإذا النت مقطوع نعرض اللي محفوظ على طول
    const slow = new Promise((resolve) => setTimeout(() => resolve(hit), navigator.onLine === false ? 0 : 4000));
    return Promise.race([fromNet().then((r) => (r.ok ? r : hit)).catch(() => hit), slow]);
  })());
});
