'use strict';

// يسجّل sw.js اللي جنب هالملف، ويقول له وش يحفظ: اللعبة المفتوحة، أو صور الصفحة الرئيسية
if ('serviceWorker' in navigator) {
  const root = new URL('./', document.currentScript.src);
  const game = location.pathname.startsWith(`${root.pathname}games/`)
    ? location.pathname.slice(root.pathname.length).split('/')[1] : '';
  const tell = async () => {
    const { active } = await navigator.serviceWorker.ready;
    active.postMessage(game ? { game } : { images: [...document.images].map((image) => image.src) });
  };
  addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register(new URL('sw.js', root));
      await tell();
      // إذا استلمت نسخة جديدة نعيد عليها نفس الطلب
      navigator.serviceWorker.addEventListener('controllerchange', tell);
    } catch { /* يشتغل بدونها */ }
  });
}

/* تحديث من نفسه: كل نشر على الموقع يغيّر تاريخ ملفاته. إذا انتشر جديد والصفحة مفتوحة نحدّثها،
 * وإذا الطالب في نص لعبة نعرض له زر بدل ما نقطع عليه. اللعبة تقدر تعرّف window.thabitBusy. */
(function () {
  const inGame = location.pathname.startsWith(`${new URL('./', document.currentScript.src).pathname}games/`);
  const loaded = Date.parse(document.lastModified); // تاريخ النسخة المفتوحة
  let touched = false;
  let checking = false;
  ['pointerdown', 'keydown'].forEach((type) => addEventListener(type, () => { touched = true; }, { capture: true, once: true }));

  function offer() {
    if (document.getElementById('thabitUpdate')) return;
    const bar = document.createElement('div');
    bar.id = 'thabitUpdate';
    bar.dir = 'rtl';
    bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:2147483647;display:flex;align-items:center;gap:10px;white-space:nowrap;background:#10151b;color:#fff;border:2px solid #f8b818;border-radius:12px;padding:6px 12px;font:700 15px/1.6 Cairo,system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.4)';
    bar.innerHTML = 'فيه تحديث جديد <button type="button" style="font:inherit;background:#f8b818;color:#10151b;border:0;border-radius:8px;padding:0 14px;cursor:pointer">حدّث</button>';
    bar.querySelector('button').onclick = () => location.reload();
    document.body.append(bar);
  }

  let pending = 0;     // تاريخ النسخة الجديدة اللي لقيناها وننتظر وقتها المناسب
  let lastCheck = 0;
  const busyNow = () => (window.thabitBusy ? window.thabitBusy() : inGame && touched);

  function apply(stamp) {
    // مرة وحدة لكل نشر، عشان ما تتكرر إذا السيرفر لسه يرجّع القديم
    if (sessionStorage.getItem('thabit.updated') === String(stamp)) return;
    sessionStorage.setItem('thabit.updated', String(stamp));
    location.reload();
  }

  async function check() {
    if (checking || document.visibilityState !== 'visible' || !navigator.onLine) return;
    checking = true; lastCheck = Date.now();
    try {
      // نخلي الجهاز يفحص ملف sw.js نفسه (بدون انتظار)، وعنوان الفحص يتغير كل مرة عشان ما يرد من ذاكرة مؤقتة
      if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistration().then((reg) => reg && reg.update()).catch(() => {});
      const response = await fetch(`${location.pathname}?u=${Date.now()}`, { method: 'HEAD', cache: 'no-store' });
      const stamp = Date.parse(response.headers.get('last-modified'));
      if (!response.ok || !(stamp > loaded + 1000)) return;
      pending = stamp;
      if (busyNow()) offer(); else apply(stamp);
    } catch { /* بدون نت: نكمل على اللي عندنا */ } finally {
      checking = false;
    }
  }

  // فيه نسخة جديدة وإنت في نص اللعب: أول ما توصل لقائمة أو شاشة هادية تتحدّث من نفسها
  setInterval(() => { if (pending && !busyNow()) apply(pending); }, 2000);

  addEventListener('load', () => setTimeout(check, 1500));
  addEventListener('online', check);
  addEventListener('focus', check);
  addEventListener('pageshow', (event) => { if (event.persisted) check(); });
  document.addEventListener('visibilitychange', check); // رجع للصفحة أو للتطبيق
  // أي لمسة بعد ما مرّ على آخر فحص ٣٠ ثانية تفحص (الجوال يوقف المؤقتات لما الشاشة تنام)
  ['pointerdown', 'keydown'].forEach((type) => addEventListener(type, () => { if (Date.now() - lastCheck > 30000) check(); }, { capture: true, passive: true }));
  setInterval(check, 60 * 1000);
})();
