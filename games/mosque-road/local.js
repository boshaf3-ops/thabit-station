/* بدل السيرفر: المباراة كلها على الجهاز، والحفظ في localStorage. ما يطلع منه أي شي. */
'use strict';

const Local = (() => {
  const { Game, QUESTIONS, N, LANE } = globalThis.Engine;
  const SAVE = 'thabit.mosque-road.game';
  const STATS = 'thabit.mosque-road.stats';

  const BOT_DELAY = 2.0;
  const QUESTION_DELAY = 4.0;       // متى يجاوب الكمبيوتر
  // ثواني الجواب حسب صف السؤال: الأول والثاني قراءتهم أبطأ
  const limitFor = (q) => (QUESTIONS[q].grade <= 2 ? 12.0 : 7.0);
  const GRACE = 0.3;
  const REVEAL = 2.8;               // عرض نتيجة السؤال اللي قبله
  const IDLE = 15.0;
  const TURN = 15.0;                // ثواني التفكير في البطاقة
  const CARD = 0.6;                 // ثواني طيران البطاقة للمسجد
  const HOP = 0.3;                  // ثانية لكل قفزة قطعة
  const DEAL = 4.0;                 // حركة توزيع البطاقات
  const PLAYER = 'البطل';
  // أسماء اللي يلعبون وياك وضدك: الأساتذة
  const BOT_NAMES = [
    'أ. محمد الشافعي', 'د. عبد العزيز السعدي', 'أ. عبد الله حسيني', 'أ. عبد الله عدنان', 'أ. مروان علي',
    'أ. أحمد سالم', 'أ. عامر يوسف', 'أ. إبراهيم طارق', 'أ. صالح الخطيب', 'أ. رشيد السالمي',
    'أ. نضال أبو الحسن', 'أ. محمد بوجيري', 'أ. أحمد عوض', 'أ. أحمد موسى', 'أ. ناصر حمادي',
  ];
  // البطل ومعه ثلاثة أساتذة، يتغيرون كل لعبة
  const table = () => [PLAYER, ...[...BOT_NAMES].sort(() => Math.random() - .5).slice(0, 3)];
  const REWARD = {
    1: ['تقدّم خطوة واحدة', 'ترجع قطعتك خطوة'], 2: ['تقدّم خطوتين', 'ترجع قطعتك خطوة'],
    3: ['تقدّم 3 خطوات', 'ترجع قطعتك خطوة'], 4: ['تقدّم 4 خطوات', 'ترجع قطعتك خطوتين'],
    5: ['اختر: 5 خطوات أو بطاقة من الحزمة', 'ترجع قطعتك 4 خطوات'],
    6: ['تقدّم 6 خطوات قاتلة', 'ترجع قطعتك للبيت'],
  };

  let room = null;
  const now = () => Date.now() / 1000;
  const refuse = (message, status = 400) => Object.assign(new Error(message), { status });

  function load(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }
  function store(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* التخزين مقفل */ }
  }

  class Room {
    constructor({ grades, level }) {
      this.grades = grades;
      this.level = level;
      this.version = 0;
      this.game = null;
      this.clock = null;
      this.shown = null;
      this.moving = 0;
      this.changed = now();
      this.recorded = false;
      this.start();
    }

    start() {
      this.names = table();
      const game = new Game({ grades: this.grades, level: this.level });
      game.bots = [false, true, true, true];
      game.levels = [2, this.level, 2, this.level];   // شريكك وسط دايماً، والخصمين على اختيارك
      game.names = this.names.slice();
      this.game = game;
      this.clock = null;
      this.shown = null;
      this.recorded = false;
    }

    static restore(data) {
      const saved = Object.assign(Object.create(Room.prototype), data);
      saved.game = Game.restore(data.game);
      saved.game.exact = true;               // الألعاب المحفوظة من قبل تمشي على القاعدة الجديدة
      saved.game.pending.forEach((p) => { delete p.due; delete p.extra; delete p.seen; });
      // لعبة محفوظة بالأسماء القديمة: تاخذ أسماء من القائمة
      if (saved.game.names.slice(1).some((n) => !BOT_NAMES.includes(n))) saved.names = saved.game.names = table();
      saved.clock = null;
      saved.moving = 0;
      saved.changed = now();
      return saved;
    }

    persist() {
      const { clock, ...rest } = this;
      store(SAVE, rest);
    }

    bump() {
      this.version += 1;
      this.animation();
      this.changed = now();
      this.question();
      this.decision();
      this.record();
      this.persist();
    }

    // نتيجة المباراة تنحفظ مرة وحدة
    record() {
      if (this.game.winner === null || this.recorded) return;
      this.recorded = true;
      const stats = load(STATS) || {};
      const row = stats[this.level] || { played: 0, won: 0 };
      row.played += 1;
      if (this.game.winner === 0) row.won += 1;
      stats[this.level] = row;
      store(STATS, stats);
    }

    // القطع تقفز خانة خانة على الشاشة، فالعدادات ولاعبو الكمبيوتر ينتظرونها
    animation() {
      const next = this.game.pos.map((row) => row.slice());
      const steps = [];
      for (let s = 0; this.shown && s < 4; s++) {
        next[s].forEach((value, i) => {
          const old = this.shown[s][i];
          if (old === value) return;
          if (old >= 0 && old < LANE && value >= LANE) steps.push(4);      // وقت الألعاب النارية
          if (old < 0 || value < 0) steps.push(2);
          else if (old >= LANE || value >= LANE) steps.push(10);
          else {
            const ahead = (value - old + N) % N;
            steps.push(Math.min(ahead, N - ahead, 10));
          }
        });
      }
      this.moving = steps.length ? CARD + HOP * steps.reduce((a, b) => a + b, 0) : 0;
      this.shown = next;
    }

    // السؤال اللي ينتظر جواب (إن وجد)، ويبدأ عدّاده أول ما يصير دوره
    question() {
      const g = this.game;
      if (!g.pending.length || g.winner !== null || g.pending[0].stage !== 'answer') return null;
      const item = g.pending[0];
      if (item.due === undefined) {
        const after = !!g.last_q && g.last_q.turn === g.turns_played;
        Object.assign(item, { extra: (after ? REVEAL : 0) + this.moving, seen: false,
          due: now() + limitFor(item.q) + GRACE + IDLE });
      }
      return item;
    }

    // مؤقت القرار: لعب بطاقة، أو اختيار المكافأة، أو اختيار القطعة
    decision() {
      const g = this.game;
      if (g.winner !== null || (g.pending.length && g.pending[0].stage === 'answer')) return null;
      let who;
      let key;
      if (g.pending.length) {
        const item = g.pending[0];
        who = item.stage === 'choose' ? item.answerer : item.picker;
        key = `${g.turns_played}/${g.answers}/${item.stage}`;
      } else {
        who = g.turn;
        key = `${g.turns_played}/${g.deals}/move`;
      }
      if (!this.clock || this.clock.key !== key) {
        let extra = (g.last_q && g.last_q.turn === g.turns_played ? REVEAL : 0) + this.moving;
        if (!g.pending.length && g.dealt_turn === g.turns_played) extra += DEAL;
        this.clock = { key, extra, seen: false, due: now() + TURN + GRACE + extra + IDLE };
      }
      this.clock.who = who;
      return this.clock;
    }

    tick() {
      const g = this.game;
      const item = this.question();
      const clock = this.decision();
      if (item && !g.bots[item.answerer]) {
        if (now() > item.due) { g.timeout(); this.bump(); }
        return;
      }
      if (clock && !g.bots[clock.who]) {
        if (now() > clock.due) { g.auto(); this.bump(); }
        return;
      }
      const delay = item ? QUESTION_DELAY + this.moving : BOT_DELAY + (clock ? clock.extra : 0);
      if (now() - this.changed >= delay && g.botStep()) this.bump();
    }

    act(body) {
      const g = this.game;
      const seat = 0;
      const { type } = body;
      if (type === 'again' && g.winner !== null) this.start();
      else if (body.v !== this.version) throw refuse('تغيّر الوضع، جرّب مرة ثانية');
      else if (type === 'move' && g.turn === seat && !g.pending.length) g.play(body.id);
      else if (type === 'answer' && this.question() && g.pending[0].answerer === seat) {
        if (now() > g.pending[0].due) g.timeout();
        else g.answer(body.choice);
      } else if (type === 'choose' && g.pending.length && g.pending[0].answerer === seat) g.choose(body.option);
      else if (type === 'pick' && g.pending.length && g.pending[0].picker === seat) g.pick(body.piece);
      else throw refuse('مو دورك');
      this.bump();
    }

    view() {
      const g = this.game;
      const seat = 0;
      const out = {
        v: this.version, you: seat, grades: this.grades, level: this.level, exact: g.exact,
        seats: g.names.map((name, i) => ({ name, bot: g.bots[i], cards: g.hands[i].length })),
        phase: g.winner === null ? 'play' : 'over',
        turn: g.turn, pos: g.pos, log: g.log, winner: g.winner, hand: g.hands[seat],
        controls: g.controlled(seat), last: g.last_q, table: g.table, round: g.round,
        trick: g.trick, trick_done: g.trick_done, moves: [], question: null, burned: g.burned || null,
        deals: g.deals, hand_no: g.hand_no, starter: g.starter, clock: null,
      };
      const clock = this.decision();
      if (clock) {
        const t = now();
        if (seat === clock.who && !clock.seen) Object.assign(clock, { seen: true, due: t + TURN + GRACE + clock.extra });
        const left = clock.seen ? clock.due - t - GRACE : TURN + clock.extra;
        out.clock = { seat: clock.who, limit: TURN, left: Math.max(0, Math.min(left, TURN + clock.extra)) };
      }
      if (g.pending.length && g.winner === null) {
        const item = g.pending[0];
        const q = QUESTIONS[item.q];
        const question = { type: item.type, stage: item.stage, q: q.q, subject: q.subject, grade: q.grade,
          answerer: item.answerer, picker: item.picker };
        if (item.type === 'station') {
          [question.right, question.wrong] = REWARD[q.grade];
        } else {
          question.right = 'ما عليه شي';
          question.wrong = q.grade <= 3 ? 'ترجع قطعة منه خطوة' : 'ترجع قطعة منه للبيت';
        }
        if (this.question()) {
          const t = now();
          const limit = limitFor(item.q);
          if (seat === item.answerer && !item.seen) Object.assign(item, { seen: true, due: t + limit + GRACE + item.extra });
          const left = item.seen ? item.due - t - GRACE : limit + item.extra;
          Object.assign(question, { options: g.options(item), limit,
            left: Math.max(0, Math.min(left, limit + item.extra)) });
        }
        if (item.stage === 'choose') question.canMove = g.canReward(item);
        if (item.stage === 'pick' && seat === item.picker) {
          question.targets = g.duelTargets(g.pos, item.answerer).map(([s, i]) => `${s}-${i}`);
        }
        out.question = question;
      }
      out.moves = g.legalMoves(seat).map((m, k) => ({
        id: k, card: m.card, kind: m.kind, label: m.label, picks: m.picks, to: m.to,
      }));
      return out;
    }

    // رجع للعبة بعد ما طلع من الشاشة: العدادات تبدأ من جديد
    resume() {
      this.clock = null;
      this.game.pending.forEach((p) => { delete p.due; delete p.extra; delete p.seen; });
      this.moving = 0;
      this.changed = now();
      this.version += 1;
    }
  }

  function current() {
    if (!room) {
      const data = load(SAVE);
      if (data && data.game && data.game.grades) room = Room.restore(data);
    }
    return room;
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && room) room.resume();
  });

  return {
    saved() {
      const found = current();
      return !!found && found.game.winner === null;
    },
    stats: () => load(STATS) || {},
    // نفس طلبات السيرفر القديم، بس تنفّذ هنا. النتيجة نسخة مستقلة عن اللعبة.
    async request(path, body) {
      const url = new URL(path, location.href);
      let out;
      if (url.pathname.endsWith('/api/create')) {
        room = new Room(body);
        room.bump();
        out = { ok: true };
      } else {
        const found = current();
        if (!found) throw refuse('ما فيه لعبة محفوظة', 403);
        if (url.pathname.endsWith('/api/act')) {
          try { found.act(body); } catch (err) { throw refuse(err.message); }
          out = found.view();
        } else {
          if (!document.hidden) found.tick();
          out = url.searchParams.get('v') === String(found.version) ? { same: true } : found.view();
        }
      }
      return JSON.parse(JSON.stringify(out));
    },
  };
})();
