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
