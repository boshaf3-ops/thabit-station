'use strict';
/* قصة البداية (تُعرض قبل المرحلة الأولى) */
const STORY = [
  { sc: 'run', who: '', text: 'استيقظ ثابت متأخراً.. فركض إلى المدرسة بأقصى سرعته!' },
  { sc: 'class', who: 'الأستاذ نور الدين', text: 'السلام عليكم يا تلاميذ.. صباح الخير!', talk: 't' },
  { sc: 'class', who: 'التلاميذ', text: 'وعليكم السلام يا أستاذ!', talk: 'k' },
  { sc: 'class', who: 'الأستاذ نور الدين', text: 'اليوم سنتعلّم أشياء جميلة عن ديننا ووطننا..', talk: 't' },
  { sc: 'dark', who: 'جهلان', text: 'هاهاهاها! لن يتعلّم أحد بعد اليوم!' },
  { sc: 'cage', who: 'جهلان', text: 'أنا جهلان! سأحبسكم جميعاً في أقفاصي السحرية!' },
  { sc: 'caged', who: 'التلاميذ', text: 'ساعدونا.. أخرجونا من هنا!' },
  { sc: 'drag', who: 'جهلان', text: 'إلى عرين الجهل! لن يُنقذكم أحد.. هاهاهاها!', dur: 6.5 },
  { sc: 'empty', who: 'فهيم', text: 'رأيت كل شيء من النافذة! يجب أن أخبر ثابت بسرعة..', talk: 'f', dur: 7 },
  { sc: 'enter', who: 'ثابت', text: 'السلام عليكم.. أين الأستاذ نور الدين والتلاميذ؟', dur: 7 },
  { sc: 'talk', who: 'فهيم', text: 'يا ثابت! جهلان حبس الأستاذ والتلاميذ في أقفاص سحرية، وسحبهم إلى عرينه البعيد!', talk: 'f' },
  { sc: 'talk', who: 'فهيم', text: 'علينا أن نعبر المدينة والقلاع والجسر وقاع البحر والغابة والثلوج حتى نصل إليه ونحرّرهم!', talk: 'f' },
  { sc: 'talk', who: 'فهيم', text: 'خذ الكتاب والهلال واجمع الأقلام.. العلم يهزم الجهل!', talk: 'f' },
  { sc: 'talk', who: 'ثابت', text: 'حسناً يا فهيم.. هيا بنا!', talk: 't' },
  { sc: 'leave', who: '', text: 'وهكذا بدأت مغامرة ثابت..', dur: 3 }
];
let storyI = 0, storyT = 0, storyBG = null;
function beginStory() {
  storyI = 0; storyT = 0; state = 'story';
  if (!storyBG) storyBG = { city: BG.build(1600, 'manama'), cls: BG.build(W, 'class') };
}
function storyNext() { if (storyT < .35) return; fx.tick(); storyI++; storyT = 0; if (storyI >= STORY.length) { startGame(0); } }
function stepStory(dt) { const p = storyT; storyT += dt; storySound(p, storyT, STORY[storyI]); if (storyT > (STORY[storyI].dur || 9)) storyNext(); }
function storySound(p, t, b) { // مؤثرات كل مشهد (p الوقت السابق، t الحالي)
  const first = p === 0, at = a => p < a && t >= a, every = (per, off, to) => t > off && t < to && Math.floor((t - off) / per) !== Math.floor((p - off) / per), sc = b.sc;
  if (sc === 'run') { if (every(.19, 0, 99)) fx.step(true); }
  else if (sc === 'dark') { if (first) fx.jahlanEnter(); }
  else if (sc === 'cage') { if (first) fx.cageFall(); if (at(.71)) { fx.cageCrash(); } if (at(1.6)) fx.evilLaugh(0); }
  else if (sc === 'caged') { if (first) { fx.cageCrash(); } if (every(.5, .3, 99)) nz(.07, 'bandpass', 1400, 900, .05, 3); }
  else if (sc === 'drag') { if (first) fx.jahlanGrowl(); if (at(1.4)) fx.drag(); if (at(1.4)) fx.evilLaugh(.3); }
  else if (sc === 'empty') { if (every(.26, 0, 1.8)) fx.wing(); }
  else if (sc === 'enter') { if (every(.19, 0, 1.7)) fx.step(false); if (every(.21, 0, 1.4)) fx.wing(); if (at(1.4)) fx.deskTap(); }
  else if (sc === 'leave') { if (every(.17, 0, 3)) fx.step(true); if (at(.5)) fx.deskTap(); if (every(.2, .5, 3)) fx.wing(); }
}
function blitS(name, cx, bottom, k, flip, alpha) {
  const a = A[name]; if (!a) return; const w = a[2] * k, h = a[3] * k; ctx.save(); if (alpha !== undefined) ctx.globalAlpha = alpha;
  if (flip) { ctx.translate(Math.round(cx + w / 2), Math.round(bottom - h)); ctx.scale(-1, 1); ctx.drawImage(atlas, a[0], a[1], a[2], a[3], 0, 0, w, h); }
  else ctx.drawImage(atlas, a[0], a[1], a[2], a[3], Math.round(cx - w / 2), Math.round(bottom - h), w, h);
  ctx.restore();
}
function drawStory() {
  const b = STORY[storyI], t = storyT, F = 318, K = 2.3; const tk = Math.floor(time * 5) % 2;
  if (b.sc === 'run') {
    BG.use(storyBG.city); BG.draw(ctx, time * 150 % 900, time);
    ctx.fillStyle = '#46b04a'; ctx.fillRect(0, 300, W, 8); ctx.fillStyle = '#2f8a3a'; ctx.fillRect(0, 300, W, 3); ctx.fillStyle = '#96622e'; ctx.fillRect(0, 308, W, 52);
    blitS('s_run' + (Math.floor(time * 10) % 3), 240, 306, 2.4, false);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(170 - i * 24 - ((time * 200) % 24), 292 - i * 6, 14, 3); }
  } else {
    BG.use(storyBG.cls); BG.draw(ctx, 0, time);
    const sc = b.sc;
    const dark = sc === 'dark' || sc === 'cage' || sc === 'caged' || sc === 'drag';
    const people = sc === 'class' || sc === 'dark' || sc === 'cage' || sc === 'caged' || sc === 'drag';
    const scared = sc !== 'class';
    const off = sc === 'drag' ? Math.pow(Math.max(0, t - 1.4), 1.4) * 95 : 0;
    const P3 = [['ka', 150], ['kb', 218], ['kc', 480]];
    if (people) {
      for (const [k, x] of P3) { const cheer = (sc === 'class' && b.talk === 'k' && tk); blitS(k + (scared ? '_scared' : cheer ? '_cheer' : '_idle'), x + off, F, K, k === 'kc'); }
      const tf = sc === 'class' ? (b.talk === 't' && tk ? 'te_talk' + 0 : 'te_idle' + (Math.floor(time * 2) % 2)) : ((sc === 'caged' || sc === 'drag') ? 'te_cage' + tk : 'te_idle0');
      blitS(tf, 340 + off, F, K, false);
    }
    if (sc === 'cage' || sc === 'caged' || sc === 'drag') {
      const drop = sc === 'cage' ? Math.max(0, 1 - t * 1.4) * -330 : 0;
      for (const [x, w, h] of [[150, 86, 112], [218, 86, 112], [340, 120, 168], [480, 86, 112]]) cageBars(x + off - w / 2, F - h + drop, w, h, 1, time);
    }
    if (dark) {
      ctx.fillStyle = 'rgba(40,0,70,.55)'; ctx.fillRect(0, 0, W, H);
      if ((sc === 'dark' && t < 1.2 && Math.floor(time * 14) % 4 === 0)) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(0, 0, W, H); }
    }
    if (sc === 'dark' || sc === 'cage' || sc === 'caged') { const x = sc === 'dark' ? 760 - Math.min(1, t * 1.3) * 240 : 530; blitS('j_laugh' + tk, x, 338, 1.9, false); }
    if (sc === 'drag') { const x = 560 + off; blitS(t < 1.4 ? 'j_laugh' + tk : 'j_idle' + (Math.floor(time * 4) % 3), x, 338 + Math.abs(Math.sin(time * 6)) * -5, 1.9, t >= 1.4); }
    // الهدهد وثابت
    const FK = 2.4;
    if (sc === 'empty') {
      const x = 640 - Math.min(1, t / 1.8) * 270, y = 150 + Math.sin(time * 4) * 4;
      blitS(t < 1.8 ? 'fh_fly' + (Math.floor(time * 12) % 4) : 'fh_talk' + (b.talk === 'f' && tk ? 1 : 0), x, y + 30, FK, t < 1.8 || true);
    }
    if (sc === 'enter' || sc === 'talk' || sc === 'leave') drawDesk(450, 262); // الطاولة اللي يقف عليها الهدهد
    if (sc === 'enter' || sc === 'talk') {
      const tx = sc === 'enter' ? -50 + Math.min(1, t / 1.7) * 260 : 210, walking = sc === 'enter' && t < 1.7;
      blitS(walking ? 's_run' + (Math.floor(time * 10) % 3) : 's_idle', tx, F, 2.4, false);
      if (sc === 'enter' && t < 1.4) { // يهبط من النافذة ويقف على الطاولة
        const k = Math.min(1, t / 1.4), e = k * k * (3 - 2 * k), hx = 370 + 80 * e, hb = 180 + (266 - 180) * e - Math.sin(k * Math.PI) * 26;
        blitS('fh_fly' + (Math.floor(time * 14) % 4), hx, hb, FK, true);
      } else blitS(sc === 'talk' && b.talk === 'f' ? 'fh_talk' + (tk ? 1 : 0) : 'fh_idle' + tk, 450, 266, FK, true);
    }
    if (sc === 'leave') {
      const kx = 210 + Math.pow(t, 1.6) * 230;
      blitS('s_run' + (Math.floor(time * 12) % 3), kx, F, 2.4, false);
      if (t < .5) blitS('fh_idle' + tk, 450, 266, FK, true); // ما زال على الطاولة لحظة قبل الإقلاع
      else { const u = t - .5; blitS('fh_fly' + (Math.floor(time * 14) % 4), 450 + Math.pow(u, 1.5) * 260, 266 - Math.pow(u, 1.2) * 90 + Math.sin(time * 6) * 6, FK, false); }
      if (t > 2) { ctx.fillStyle = 'rgba(6,12,28,' + Math.min(1, (t - 2) / 1) + ')'; ctx.fillRect(0, 0, W, H); }
    }
  }
  // لوحة الحوار
  ctx.fillStyle = 'rgba(12,24,52,.9)'; ctx.fillRect(30, 288, W - 60, 56); ctx.fillStyle = '#ffe27a'; ctx.fillRect(30, 288, W - 60, 2);
  if (b.who) text(b.who, W - 46, 303, 13, b.who === 'جهلان' ? '#d8a8ff' : '#ffe27a', 'right', null);
  text(b.text, W / 2, b.who ? 326 : 318, fitSize(b.text, b.text.length > 40 ? 15 : 17, 540), '#fff', 'center', null);
  if (t > .5) text('◂ اضغط للمتابعة', 48, 303, 11, '#9fc4f0', 'left', null);
  text('تخطي القصة: Esc', W - 46, 24, 13, 'rgba(255,255,255,.75)', 'right', '#10213a');
}
