'use strict';
/* مؤثرات صوتية مولَّدة بالكود (بلا ملفات): خطوات، جناح، سقوط، جهلان، شحن، انفجارات */
let _fxOut = null, _nbuf = null;
function fxOut() { // مخرج مشترك مع ضاغط حتى لا تتراكب الأصوات القوية وتتشوّه
  if (!AC) return null; if (_fxOut && _fxOut.ctx === AC) return _fxOut.node;
  const c = AC.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 6; c.attack.value = .004; c.release.value = .2; c.connect(AC.destination); _fxOut = { ctx: AC, node: c }; return c;
}
function nbuf() { if (_nbuf && _nbuf.sampleRate === AC.sampleRate) return _nbuf; const n = AC.sampleRate * 2, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return (_nbuf = b); }
// ضجيج مع فلتر يتحرك: type = lowpass/bandpass/highpass
function nz(d, type, f0, f1, v, q = 1, delay = 0) {
  const out = fxOut(); if (!out) return; const t = AC.currentTime + delay, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = nbuf(); s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.02, d / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + .03);
}
// نغمة مع انزلاق وفلتر اختياري
function tn(f, d, type, v, slide = 0, delay = 0, lp = 0) {
  const out = fxOut(); if (!out) return; const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain(); let last = g;
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(25, f + slide), t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.015, d / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); if (lp) { const f2 = AC.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = lp; g.connect(f2); last = f2; } last.connect(out); o.start(t); o.stop(t + d + .03);
}
let _stepFlip = 0;
const fx = {
  step(run) { _stepFlip ^= 1; const r = .88 + Math.random() * .24 + (_stepFlip ? .1 : 0); nz(.07, 'lowpass', (run ? 900 : 650) * r, 160, run ? .085 : .06, .8); tn(95 * r, .06, 'sine', .05, -35); },
  land() { nz(.1, 'lowpass', 700, 130, .1, .8); tn(110, .1, 'sine', .08, -50); },
  wing() { const out = fxOut(); if (!out) return; const t = AC.currentTime, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), l = AC.createOscillator(), lg = AC.createGain();
    s.buffer = nbuf(); s.loop = true; f.type = 'bandpass'; f.frequency.value = 1500 + Math.random() * 500; f.Q.value = .9;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .16);
    l.frequency.value = 38; lg.gain.value = .035; l.connect(lg); lg.connect(g.gain); // رفرفة سريعة
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); l.start(t); s.stop(t + .18); l.stop(t + .18); },
  tick() { tn(1100, .04, 'triangle', .03, 300); },
  cageFall() { tn(1100, .62, 'sine', .04, -850); nz(.62, 'bandpass', 900, 250, .03, 2); },
  cageCrash() { nz(.5, 'lowpass', 2500, 120, .22, .7); tn(85, .5, 'sine', .22, -55); [410, 623, 877, 1190].forEach((f, i) => tn(f, .55 - i * .08, 'square', .045, -f * .03, i * .008, 3200)); tn(55, .35, 'sawtooth', .08, -20, .02, 260); },
  scrape(d = 1.4) { nz(d, 'bandpass', 420, 260, .05, 3); nz(d, 'highpass', 2600, 1800, .012); },
  thunder() { nz(.07, 'highpass', 3000, 3000, .22); nz(1.6, 'lowpass', 600, 50, .26, .8, .05); tn(48, 1.4, 'sine', .2, -14, .05); },
  jahlanEnter() { // شيء مخيف جاي: رعد + رعشة سفلية + نشاز نازل + ضحكة غليظة
    fx.thunder(); tn(62, 2.2, 'sawtooth', .075, -10, 0, 280); tn(66, 2.2, 'sawtooth', .07, -10, 0, 260);
    tn(185, 1.3, 'sawtooth', .05, -95, .15, 900); tn(262, 1.3, 'sawtooth', .045, -140, .15, 900); // ثلاثي النغم (نشاز)
    nz(1.8, 'bandpass', 160, 90, .09, 4, .1); fx.evilLaugh(.55); },
  evilLaugh(delay = 0) { for (let i = 0; i < 5; i++) { const t = delay + i * .22; tn(150 - i * 7, .17, 'sawtooth', .07, -30, t, 700); tn(158 - i * 7, .17, 'square', .035, -30, t, 600); } },
  jahlanGrowl() { tn(70, .7, 'sawtooth', .1, -25, 0, 360); tn(74, .7, 'sawtooth', .08, -30, 0, 320); nz(.7, 'lowpass', 500, 120, .1, 2); },
  drag() { fx.scrape(2.6); for (let i = 0; i < 6; i++) { nz(.12, 'lowpass', 500, 120, .1, .8, 1.5 + i * .5); tn(70, .12, 'sine', .08, -20, 1.5 + i * .5); } },
  door() { tn(180, .35, 'sawtooth', .04, 90, 0, 600); [523, 659, 784].forEach((f, i) => tn(f, .3, 'triangle', .045, 0, .22 + i * .08)); },
  brick() { nz(.28, 'bandpass', 1800, 500, .16, 1.2); nz(.2, 'lowpass', 900, 150, .12); tn(160, .15, 'square', .05, -90, 0, 900); },
  liftHum(d = 1.8) { tn(70, d, 'sawtooth', .05, 38, 0, 320); nz(d, 'lowpass', 300, 600, .05); tn(1500, .1, 'triangle', .03, 0, d); tn(1000, .12, 'triangle', .035, 0, d + .1); },
  deskTap() { nz(.05, 'bandpass', 1200, 500, .07, 1.5); tn(200, .06, 'sine', .05, -60); },
  // ---- الشحن: يرتفع تدريجياً بقوة ويهتز أسرع كل ما قرب ----
  chargeStart() { fx.chargeStop(true); const out = fxOut(); if (!out) return; const t = AC.currentTime, N = {};
    N.o1 = AC.createOscillator(); N.o1.type = 'sawtooth'; N.o2 = AC.createOscillator(); N.o2.type = 'sawtooth'; N.o3 = AC.createOscillator(); N.o3.type = 'sine';
    N.f = AC.createBiquadFilter(); N.f.type = 'lowpass'; N.f.Q.value = 6; N.g = AC.createGain(); N.g.gain.value = 0; N.lfo = AC.createOscillator(); N.lg = AC.createGain(); N.lfo.connect(N.lg); N.lg.connect(N.g.gain);
    N.o1.connect(N.f); N.o2.connect(N.f); N.f.connect(N.g); N.o3.connect(N.g); N.g.connect(out);
    for (const o of [N.o1, N.o2, N.o3, N.lfo]) o.start(t); fx._chg = N; fx.chargeSet(0); },
  chargeSet(p) { const N = fx._chg; if (!N || !AC) return; const t = AC.currentTime; p = Math.max(0, Math.min(1, p)); const base = 70 + p * p * 330;
    N.o1.frequency.setTargetAtTime(base, t, .05); N.o2.frequency.setTargetAtTime(base * 1.505, t, .05); N.o3.frequency.setTargetAtTime(base * 4, t, .05); N.f.frequency.setTargetAtTime(350 + p * 4200, t, .05);
    N.g.gain.setTargetAtTime(.014 + p * .026, t, .05); N.lfo.frequency.setTargetAtTime(6 + p * 26, t, .05); N.lg.gain.setTargetAtTime(.006 + p * .011, t, .05); },
  chargeFull() { [784, 988, 1175, 1568, 1976].forEach((f, i) => tn(f, .45, 'triangle', .028, 0, i * .05)); tn(110, .5, 'sawtooth', .03, 160, 0, 1500); nz(.4, 'highpass', 3000, 6000, .025); },
  chargeStop(silent) { const N = fx._chg; if (!N) return; fx._chg = null; try { const t = AC.currentTime; N.g.gain.cancelScheduledValues(t); N.g.gain.setTargetAtTime(0, t, .03); for (const o of [N.o1, N.o2, N.o3, N.lfo]) o.stop(t + .2); } catch (e) { } },
  bigWave() { // إطلاق الهلال الكبير: بوووم + تشقق + سحبة قوية
    nz(.06, 'highpass', 4000, 4000, .2); tn(150, .7, 'sine', .3, -118); tn(58, .9, 'sine', .26, -28); nz(.7, 'lowpass', 3500, 120, .22, .7);
    nz(1.1, 'bandpass', 250, 3200, .15, 1.5, .02); tn(220, .55, 'sawtooth', .08, 700, .03, 2500); [523, 784, 1175].forEach((f, i) => tn(f, .6, 'triangle', .05, 0, .04 + i * .03)); },
  wave() { nz(.3, 'bandpass', 700, 2600, .09, 1.2); tn(520, .16, 'triangle', .05, 600); },
  // ---- ضربة النيزك ----
  slamFall() { tn(900, .35, 'sawtooth', .05, -700, 0, 2200); nz(.35, 'highpass', 900, 3500, .06); },
  slamLight() { nz(.14, 'lowpass', 1200, 200, .13); tn(140, .15, 'sine', .12, -80); },
  smoke() { nz(.7, 'bandpass', 500, 2600, .045, .6); nz(.55, 'lowpass', 900, 200, .05); tn(130, .25, 'sine', .05, -70); }, // دخان خفيف
  boom() { // «بوف»: انفجار قوي مع هزة
    nz(.05, 'highpass', 5000, 5000, .24); tn(130, .9, 'sine', .36, -105); tn(48, 1.2, 'sine', .3, -20); nz(1.0, 'lowpass', 2600, 90, .3, .7);
    tn(75, .6, 'sawtooth', .11, -40, .02, 300); nz(.9, 'bandpass', 180, 90, .14, 2, .05); },
  zap() { nz(.18, 'highpass', 2500, 7000, .15); tn(1800, .2, 'sawtooth', .06, -1500, 0, 4000); tn(90, .25, 'sine', .14, -40); },
  crescentBurst() { for (let i = 0; i < 5; i++) { nz(.5, 'bandpass', 500 + i * 160, 2800 + i * 300, .09, 1.3, i * .05); tn(440 + i * 120, .5, 'triangle', .06, 700, i * .05); } tn(1568, .6, 'triangle', .06, 400, .1); nz(.5, 'highpass', 3000, 5500, .08, 1, .1); },
  // موسيقى الهلال المتلألئ (لا يُقهر): أرپيجو لامع سريع يبطؤ ويخفت ويهبط في الثواني الأخيرة
  moonNote(i, vol, pm) { const sc = [523, 659, 784, 1047, 1319, 1047, 784, 659, 587, 740, 880, 1175, 1480, 1175, 880, 740], f = sc[i % sc.length] * pm;
    tn(f, .16, 'square', .035 * vol, 0, 0, 3200); tn(f * 2, .12, 'triangle', .03 * vol, 0, .01); if (i % 4 === 0) { tn(f / 2, .2, 'triangle', .045 * vol); nz(.08, 'highpass', 5000, 8000, .035 * vol); } },
  // بو درياء: شحن بسيط يرتفع ببطء (يُسمع قبل رؤيته) ثم ضربة ليزر
  laserCharge(d, v) { tn(170, d, 'sine', .08 * v, 520); tn(340, d, 'triangle', .035 * v, 900); for (let i = 0; i < 6; i++) tn(900 + i * 140, .06, 'sine', .03 * v, 0, d * .35 + i * d * .1); },
  laserShot(v) { tn(1900, .35, 'sawtooth', .1 * v, -1500, 0, 5000); tn(90, .5, 'sine', .13 * v, -40); tn(720, 2.2, 'sawtooth', .03 * v, 0, .05, 1400); nz(.3, 'highpass', 3500, 7000, .08 * v); },
  airJump() { tn(520, .16, 'triangle', .06, 900); nz(.14, 'highpass', 3000, 6000, .045); tn(1760, .1, 'sine', .035, 500, .05); }
};
