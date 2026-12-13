/* قواعد «الطريق إلى المسجد». لا شبكة ولا واجهة هنا.
 *
 * الموضع: HOME (-1) = البيت، 0..43 = دائرة على الطريق، 100..102 = المحطات 1..3.
 * المقعد: 0 اللؤلؤ، 1 الصحراء، 2 الغابة، 3 الثلج. الفريقان: (0،2) و(1،3).
 * يحتاج BOARD و QUESTIONS من data.js.
 */
'use strict';

(() => {
  const BOARD = globalThis.BOARD;
  const QUESTIONS = globalThis.QUESTIONS;

  const N = BOARD.ring.length;
  const STARTS = BOARD.starts;
  const QCELLS = new Set(BOARD.qcells);
  const HOME = -1;
  const LANE = 100;
  const LANE_N = 3;
  const NAMES = BOARD.names;

  const DECK = [['A', 4], ['K', 4], ['X', 4], ['C', 3], ['J', 4], ['2', 6], ['3', 6],
    ['4', 4], ['5', 4], ['6', 3], ['7', 4], ['8', 3], ['9', 3]];
  const FULL_DECK = DECK.flatMap(([key, count]) => Array(count).fill(key));
  const STEP_CARDS = { 2: 2, 3: 3, 6: 6, 8: 8, 9: 9 };
  // جزاء الغلط وانتهاء الوقت (نفس الشي) حسب صف السؤال: خطوات الرجوع، وnull = للبيت
  const STATION_BACK = { 1: 1, 2: 1, 3: 1, 4: 2, 5: 4, 6: null };
  const DUEL_BACK = { 1: 1, 2: 1, 3: 1, 4: null, 5: null, 6: null };   // بطاقة «أتحداك»

  const mod = (a, n) => ((a % n) + n) % n;
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const partner = (seat) => (seat + 2) % 4;
  // الدور عكس عقارب الساعة: اللي على يمينك هو اللي بعدك
  const rightOf = (seat) => (seat + 3) % 4;
  const team = (seat) => seat % 2;
  const copy = (pos) => pos.map((row) => row.slice());
  const same = (a, s, i) => a[0] === s && a[1] === i;
  const id = ([s, i]) => `${s}-${i}`;

  const CARD_NAMES = { A: 'الآس', K: 'انطلق', X: 'تخلّص', C: 'أتحداك', J: 'غيّر مكانك',
    4: 'للخلف در', 5: 'خمسة بكيفك', 7: 'سبعة وقسّمها' };
  const cardName = (key) => CARD_NAMES[key] || `تقدّم ${key}`;

  class Game {
    constructor({ grades = [], exact = true, level = 2, ready = false, random = Math.random } = {}) {
      this.setRandom(random);
      this.exact = exact;                     // خانات النهاية مثل الجاكارو: ما تقفز فوق أي قطعة
      this.grades = grades;                   // صفوف الأسئلة، والفاضي = كل الصفوف
      this.pos = range(4).map(() => [HOME, HOME, HOME]);
      this.hands = [[], [], [], []];
      this.deck = [];
      this.starter = this.randrange(4);       // من يبدأ: عشوائي
      this.turn = this.starter;
      this.round = 0;                         // الراوند = كومة كاملة (52 بطاقة)
      this.hand_no = 0;                       // رقم التوزيعة داخل الراوند
      this.deals = 0;
      this.dealt_turn = 0;
      this.trick = 0;
      this.table = [];                        // البطاقات المرمية في الجولة الحالية
      this.history = [];                      // آخر بطاقة انرمت
      this.trick_done = true;
      this.answers = 0;
      this.pending = [];                      // أسئلة تنتظر
      this.winner = null;
      this.log = [];
      this.last_q = null;
      this.turns_played = 0;
      this.names = NAMES.slice();
      this.bots = [false, false, false, false];
      this.levels = [level, level, level, level];   // 1 سهل، 2 وسط، 3 صعب
      this.last_move = null;
      this._qpool = [];
      if (ready) for (let s = 0; s < 4; s++) this.pos[s][0] = STARTS[s];
      this.deal();
    }

    // مصدر العشوائية ما ينحفظ مع اللعبة
    setRandom(random) {
      Object.defineProperty(this, 'random', { value: random, writable: true, enumerable: false, configurable: true });
    }

    static restore(data, random = Math.random) {
      const game = Object.assign(Object.create(Game.prototype), data);
      game.setRandom(random);
      return game;
    }

    // ---------- أدوات ----------
    randrange(n) { return Math.floor(this.random() * n); }

    shuffle(list) {
      for (let i = list.length - 1; i > 0; i--) {
        const j = this.randrange(i + 1);
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    }

    say(text) {
      this.log.push(text);
      this.log = this.log.slice(-12);
    }

    deal() {
      if (this.deck.length < 16) {            // خلصت الكومة: اللي بقى ينخلط مع الجديد
        this.deck = this.shuffle(FULL_DECK.slice());
        this.round += 1;
        this.hand_no = 0;
      }
      this.hand_no += 1;
      this.deals += 1;
      this.dealt_turn = this.turns_played;
      for (let s = 0; s < 4; s++) this.hands[s] = range(4).map(() => this.deck.pop());
    }

    occupant(pos, cell) {
      for (let s = 0; s < 4; s++) {
        for (let i = 0; i < 3; i++) if (pos[s][i] === cell) return [s, i];
      }
      return null;
    }

    finished(seat, pos = this.pos) {
      return pos[seat].every((p) => p >= LANE);
    }

    // من خلّص يلعب لشريكه
    controlled(seat, pos = this.pos) {
      return this.finished(seat, pos) ? partner(seat) : seat;
    }

    ringPieces(pos) {
      const out = [];
      for (let s = 0; s < 4; s++) {
        for (let i = 0; i < 3; i++) if (pos[s][i] >= 0 && pos[s][i] < N) out.push([s, i]);
      }
      return out;
    }

    // ---------- الحركة (دوال نقية على نسخة من المواضع) ----------
    // «باب مقفل»: قطعة واقفة على بداية صاحبها ما تنعدّى ولا تنوكل. على بداية غيرها مثل أي خانة.
    shut(pos, cells, mover) {
      for (let s = 0; s < 4; s++) {
        if (!cells.includes(STARTS[s])) continue;
        for (let i = 0; i < 3; i++) {
          if (!same(mover, s, i) && pos[s][i] === STARTS[s]) return true;
        }
      }
      return false;
    }

    // المحطة اللي تقف فيها القطعة، أو null إذا ما يصير. cur = -1 للداخل من الطريق.
    laneStop(pos, s, cur, target) {
      const free = [];
      for (let k = cur + 1; k < LANE_N; k++) if (!pos[s].includes(LANE + k)) free.push(k);
      if (this.exact) {
        let clear = true;
        for (let k = cur + 1; k < Math.min(target, LANE_N); k++) if (pos[s].includes(LANE + k)) clear = false;
        return free.includes(target) && clear ? target : null;
      }
      return free.includes(target) ? target : null;
    }

    // تقدّم القطعة n خطوة. يرجع المواضع الجديدة أو null إذا الحركة ممنوعة.
    advance(pos, s, i, n, { enter = true, lethal = false } = {}) {
      const p = pos[s][i];
      if (p === HOME) return null;
      const next = copy(pos);
      if (p >= LANE) {
        const target = this.laneStop(pos, s, p - LANE, p - LANE + n);
        if (target === null) return null;
        next[s][i] = LANE + target;
        return next;
      }
      let path = [];
      let dest = null;
      if (enter) {
        const progress = mod(p - STARTS[s], N);
        const total = progress + n;
        if (total >= N) {
          const k = this.laneStop(pos, s, -1, total - N);
          if (k === null) return null;
          for (let x = progress + 1; x < N; x++) path.push((STARTS[s] + x) % N);
          dest = LANE + k;
        }
      }
      if (dest === null) {
        path = range(n).map((x) => (p + x + 1) % N);
        dest = path[path.length - 1];
      }
      if (this.shut(pos, path, [s, i])) return null;
      if (dest < LANE) {
        const occ = this.occupant(pos, dest);
        if (occ && !same(occ, s, i)) {
          // [افتراض] ما تقف على قطعتك ولا على قطعة شريكك
          if (team(occ[0]) === team(s) && !lethal) return null;
          next[occ[0]][occ[1]] = HOME;
        }
      }
      if (lethal) {
        for (const cell of path) {
          const occ = this.occupant(pos, cell);
          if (occ && !same(occ, s, i)) next[occ[0]][occ[1]] = HOME;
        }
      }
      next[s][i] = dest;
      return next;
    }

    retreat(pos, s, i, n, owner) {
      const p = pos[s][i];
      if (p < 0 || p >= N || (s !== owner && p === STARTS[s])) return null;   // قطعة غيرك على بدايتها ما تنلمس
      if (this.shut(pos, range(n).map((x) => mod(p - x - 1, N)), [s, i])) return null;
      const dest = mod(p - n, N);
      const occ = this.occupant(pos, dest);
      const next = copy(pos);
      if (occ) {
        if (team(occ[0]) === team(s)) return null;
        next[occ[0]][occ[1]] = HOME;
      }
      next[s][i] = dest;
      return next;
    }

    bringOut(pos, s) {
      const occ = this.occupant(pos, STARTS[s]);
      if (!pos[s].includes(HOME) || (occ && team(occ[0]) === team(s))) return null;
      const next = copy(pos);
      if (occ) next[occ[0]][occ[1]] = HOME;   // خصم واقف على بدايتك: يرجع بيته
      next[s][next[s].indexOf(HOME)] = STARTS[s];
      return next;
    }

    // ---------- الحركات المسموحة ----------
    legalMoves(seat = this.turn) {
      if (this.winner !== null || this.pending.length || seat !== this.turn) return [];
      const moves = [];
      const me = this.controlled(seat);
      const pos = this.pos;
      const hand = this.hands[seat];

      const add = (card, kind, label, next, picks = [], moved = []) => {
        if (next === null) return;
        moves.push({ card, key: hand[card], kind, label, picks: picks.map(id),
          to: picks.map(([s, i]) => next[s][i]), new: next, moved });
      };
      const steps = (card, n, { lethal = false, label = null } = {}) => {
        for (let i = 0; i < 3; i++) {
          add(card, 'step', label || `تقدّم ${n}`, this.advance(pos, me, i, n, { lethal }), [[me, i]], [[me, i]]);
        }
      };

      const seen = new Set();
      hand.forEach((key, c) => {
        if (seen.has(key)) return;
        seen.add(key);
        if (key === 'A' || key === 'K') add(c, 'out', 'طلّع قطعة للبداية', this.bringOut(pos, me));
        if (key === 'A') {
          steps(c, 10, { lethal: true, label: '10 خطوات قاتلة' });
        } else if (key in STEP_CARDS) {
          steps(c, STEP_CARDS[key]);
        } else if (key === 'X') {
          if (this.hands[rightOf(seat)].length) {
            add(c, 'discard', `احرق بطاقة ${this.names[rightOf(seat)]} ويروح دوره`, pos);
          }
          steps(c, 3);
        } else if (key === 'C') {
          if (this.duelTargets(pos, rightOf(seat)).length) add(c, 'duel', `تحدَّ ${this.names[rightOf(seat)]}`, pos);
        } else if (key === 'J') {
          for (let i = 0; i < 3; i++) {
            const a = pos[me][i];
            if (a < 0 || a >= N || a === STARTS[me]) continue;
            for (const [s, j] of this.ringPieces(pos)) {
              if (s === me || pos[s][j] === STARTS[s]) continue;
              const next = copy(pos);
              [next[me][i], next[s][j]] = [next[s][j], next[me][i]];
              add(c, 'swap', 'بدّل المكانين', next, [[me, i], [s, j]]);
            }
          }
        } else if (key === '4') {
          for (const [s, i] of this.ringPieces(pos)) {
            add(c, 'back', 'ارجع 4', this.retreat(pos, s, i, 4, me), [[s, i]], [[s, i]]);
          }
        } else if (key === '5') {
          const mine = range(3).filter((i) => pos[me][i] >= LANE).map((i) => [me, i]);
          for (const [s, i] of [...this.ringPieces(pos), ...mine]) {
            if (s !== me && pos[s][i] === STARTS[s]) continue;
            // [افتراض] قطعة غيرك تكمل على الطريق ولا تدخل ممرها
            add(c, 'push', 'حرّك 5 خطوات', this.advance(pos, s, i, 5, { enter: s === me }), [[s, i]], [[s, i]]);
          }
        } else if (key === '7') {
          steps(c, 7);
          for (let a = 1; a < 7; a++) {
            for (let i = 0; i < 3; i++) {
              const first = this.advance(pos, me, i, a);
              if (first === null) continue;
              const other = this.controlled(seat, first);
              for (let j = 0; j < 3; j++) {
                if (other === me && j === i) continue;
                add(c, 'split', `الأولى ${a} والثانية ${7 - a}`, this.advance(first, other, j, 7 - a),
                  [[me, i], [other, j]], [[me, i], [other, j]]);
              }
            }
          }
        }
      });

      if (!moves.length) {                    // ما فيه حركة: ترمي بطاقة وحدة بدون ما تنلعب
        const burnt = new Set();
        hand.forEach((key, c) => {
          if (burnt.has(key)) return;
          burnt.add(key);
          moves.push({ card: c, key, kind: 'burn', label: 'ارمها', picks: [], to: [], new: pos, moved: [] });
        });
      }
      return moves;
    }

    duelTargets(pos, seat) {
      const s = this.controlled(seat, pos);
      return range(3).filter((i) => pos[s][i] >= 0 && pos[s][i] < N && pos[s][i] !== STARTS[s]).map((i) => [s, i]);
    }

    // ---------- تنفيذ ----------
    play(index) {
      const moves = this.legalMoves();
      if (!Number.isInteger(index) || index < 0 || index >= moves.length) throw new Error('حركة غير مسموحة');
      const move = moves[index];
      const seat = this.turn;
      const me = this.controlled(seat);
      const name = this.names[seat];
      this.turns_played += 1;
      if (this.trick_done) {                  // جولة جديدة: نشيل البطاقات من الوسط
        this.table = [];
        this.trick = this.history.some((t) => t.deal === this.deals) ? this.trick + 1 : 1;
        this.trick_done = false;
      }
      const thrown = move.kind === 'burn' ? null : this.hands[seat][move.card];
      const entry = { n: this.turns_played, seat, key: thrown, deal: this.deals };
      this.table.push(entry);
      this.history = [entry];
      if (move.kind === 'burn') {
        const [burnt] = this.hands[seat].splice(move.card, 1);
        this.last_move = { n: this.turns_played, seat, key: null, label: 'رمى بطاقة' };
        this.say(`${name} ما له حركة، رمى «${cardName(burnt)}»`);
        this.endTurn();
        return;
      }
      const [key] = this.hands[seat].splice(move.card, 1);
      let sentHome = 0;
      for (let s = 0; s < 4; s++) {
        for (let i = 0; i < 3; i++) if (this.pos[s][i] !== HOME && move.new[s][i] === HOME) sentHome += 1;
      }
      this.pos = copy(move.new);
      const card = cardName(key);
      const label = move.label;
      this.last_move = { n: this.turns_played, seat, key, label };
      this.say(`${name}: ${card === label ? label : `${card}، ${label}`}`);
      if (sentHome) this.say(`رجعت ${sentHome === 1 ? 'قطعة' : `${sentHome} قطع`} للبيت`);
      if (this.checkWin()) return;
      let skip = null;
      if (move.kind === 'discard') {            // البطاقة المحروقة هي دوره: ما يلعب هالمرة
        skip = rightOf(seat);
        this.hands[skip].splice(this.randrange(this.hands[skip].length), 1);
        if (!this.table.some((t) => t.seat === skip)) {       // تبين مقلوبة على المسجد
          this.table.push({ n: this.turns_played + 0.5, seat: skip, key: null, deal: this.deals });
        }
        this.burned = { n: this.turns_played, by: seat, seat: skip };
        this.say(`🔥 احترقت بطاقة ${this.names[skip]} وراح دوره`);
      } else if (move.kind === 'duel') {
        this.ask('duel', rightOf(seat));
      }
      // دوائر «؟»: قطع فريقك اللي انتهت حركتها عليها
      for (const [s, i] of move.moved) {
        if (team(s) === team(me) && QCELLS.has(this.pos[s][i])) this.ask('station', seat, [s, i]);
      }
      if (!this.pending.length) this.endTurn(skip);
    }

    drawQuestion() {
      if (!this._qpool.length) {
        this._qpool = this.shuffle(range(QUESTIONS.length)
          .filter((k) => !this.grades.length || this.grades.includes(QUESTIONS[k].grade)));
      }
      return this._qpool.pop();
    }

    ask(type, answerer, piece = null) {
      // order: ترتيب الخيارات على الشاشة، والصفر هو الصحيح
      this.pending.push({ type, q: this.drawQuestion(), answerer, piece, stage: 'answer',
        picker: null, penalty: null, order: this.shuffle([0, 1, 2]) });
    }

    options(item) {
      const q = QUESTIONS[item.q];
      const texts = [q.c, ...q.x];
      return item.order.map((k) => texts[k]);
    }

    answer(choice) {
      const item = this.pending[0];
      if (!item || item.stage !== 'answer' || ![0, 1, 2].includes(choice)) throw new Error('ما فيه سؤال ينتظر جواب');
      this.resolve(item.order[choice] === 0, choice);
    }

    timeout() {
      const item = this.pending[0];
      if (!item || item.stage !== 'answer') throw new Error('ما فيه سؤال ينتظر جواب');
      this.resolve(false, null);
    }

    resolve(correct, choice) {
      const item = this.pending[0];
      const q = QUESTIONS[item.q];
      const seat = item.answerer;
      const who = this.names[seat];
      const late = choice === null;
      this.answers += 1;
      this.last_q = { id: this.answers, turn: this.turns_played, seat, name: who, type: item.type,
        q: q.q, subject: q.subject, grade: q.grade, options: this.options(item),
        right: item.order.indexOf(0), chosen: choice, correct, timeout: late, ruling: null };
      this.say(late ? `انتهى وقت ${who} ⏰` : `${who} جاوب ${correct ? 'صح ✓' : 'غلط ✗'}`);
      if (item.type === 'duel') {
        const targets = this.duelTargets(this.pos, seat);
        if (correct || !targets.length) { this.last_q.ruling = { kind: 'safe' }; this.nextPending(); return; }
        Object.assign(item, { stage: 'pick', picker: this.turn, penalty: DUEL_BACK[q.grade] });
        this.last_q.ruling = { kind: 'pick', picker: this.turn, steps: item.penalty };
        if (targets.length === 1) {             // ما فيه إلا قطعة وحدة
          this.last_q.ruling = this.penalize(...targets[0], item.penalty);
          this.nextPending();
        }
        return;
      }
      const [s, i] = item.piece;
      const grade = q.grade;
      if (!correct) {
        this.last_q.ruling = this.penalize(s, i, STATION_BACK[grade]);
      } else if (grade === 5) {
        this.last_q.ruling = { kind: 'choose' };
        item.stage = 'choose';
        return;
      } else {
        const next = this.advance(this.pos, s, i, grade, { lethal: grade === 6 });
        // [افتراض] إذا حركة المكافأة ممنوعة تسقط، وما فيه سؤال ثاني من نفس الحركة
        if (next !== null) this.pos = next;
        this.last_q.ruling = next === null ? { kind: 'blocked' }
          : { kind: 'forward', steps: grade, lethal: grade === 6 };
      }
      this.nextPending();
    }

    // جزاء إجباري: ترجع خطوات (أو للبيت). إذا الدائرة مشغولة ترجع أبعد.
    penalize(s, i, steps) {
      const p = this.pos[s][i];
      if (p < 0 || p >= N) return { kind: 'safe' };
      if (steps !== null) {
        const from = mod(p - STARTS[s], N);
        for (let progress = from - steps; progress >= 0; progress -= 1) {
          const cell = (STARTS[s] + progress) % N;
          if (!this.occupant(this.pos, cell)) {
            this.pos[s][i] = cell;
            this.say(`رجعت قطعة ${this.names[s]} للخلف`);
            return { kind: 'back', steps: from - progress };
          }
        }
      }
      this.pos[s][i] = HOME;                  // ما بقى مكان ورا: للبيت
      this.say(`رجعت قطعة ${this.names[s]} للبيت`);
      return { kind: 'home' };
    }

    // هل مكافأة «5 خطوات» ممكنة، ولا الطريق مقفول
    canReward(item) {
      return this.advance(this.pos, item.piece[0], item.piece[1], 5) !== null;
    }

    choose(option) {
      const item = this.pending[0];
      if (!item || item.stage !== 'choose' || !['move', 'draw'].includes(option)) throw new Error('اختيار غير صحيح');
      if (option === 'draw') {
        if (!this.deck.length) this.deck = this.shuffle(FULL_DECK.slice());
        this.hands[item.answerer].push(this.deck.pop());
      } else {
        const next = this.advance(this.pos, item.piece[0], item.piece[1], 5);
        if (next !== null) this.pos = next;
      }
      this.nextPending();
    }

    pick(piece) {
      const item = this.pending[0];
      if (!item || item.stage !== 'pick') throw new Error('ما فيه اختيار');
      const chosen = this.duelTargets(this.pos, item.answerer).find((t) => id(t) === piece);
      if (!chosen) throw new Error('هذي القطعة ما تنختار');
      this.penalize(chosen[0], chosen[1], item.penalty);
      this.nextPending();
    }

    nextPending() {
      this.pending.shift();
      if (this.checkWin()) { this.pending = []; return; }
      // قطعة تحركت من دائرة «؟» قبل دور سؤالها يسقط سؤالها
      this.pending = this.pending.filter((p) => !p.piece || QCELLS.has(this.pos[p.piece[0]][p.piece[1]]));
      if (!this.pending.length) this.endTurn();
    }

    checkWin() {
      for (const t of [0, 1]) {
        if (this.finished(t) && this.finished(t + 2)) {
          this.winner = t;
          this.say(`فاز فريق ${this.names[t]} و${this.names[t + 2]} 🎉`);
          return true;
        }
      }
      return false;
    }

    endTurn(skip = null) {
      const thrown = new Set(this.table.map((t) => t.seat));
      this.trick_done = [0, 1, 2, 3].every((s) => thrown.has(s) || !this.hands[s].length);
      if (!this.hands.some((h) => h.length)) {
        if (this.deck.length < 16) this.starter = rightOf(this.starter);   // راوند جديد
        this.turn = this.starter;
        const old = this.round;
        this.deal();
        this.say(this.round !== old ? 'راوند جديد' : 'توزيعة جديدة');
        return;
      }
      for (let step = 1; step < 5; step++) {
        const s = mod(this.turn - step, 4);   // عكس عقارب الساعة
        if (s !== skip && this.hands[s].length) {
          if (thrown.has(s)) this.trick_done = true;
          this.turn = s;
          return;
        }
      }
      if (skip !== null && this.hands[skip].length) this.turn = skip;   // ما بقى أحد غيره عنده بطاقات
    }

    // خلص وقت اللاعب: اللعبة تختار بداله
    auto() {
      if (this.winner !== null) return;
      if (this.pending.length) {
        const item = this.pending[0];
        if (item.stage === 'choose') this.choose(this.canReward(item) ? 'move' : 'draw');
        else if (item.stage === 'pick') this.pick(this.bestTarget(item));
        return;
      }
      this.say(`${this.names[this.turn]} تأخر، انلعبت له بطاقة ⏰`);
      this.play(this.botChoice());
    }

    bestTarget(item) {
      const value = ([s, i]) => mod(this.pos[s][i] - STARTS[s], N);
      return id(this.duelTargets(this.pos, item.answerer).reduce((a, b) => (value(b) > value(a) ? b : a)));
    }

    // ---------- لاعب آلي ----------
    score(pos, seat) {
      const value = (s) => pos[s].reduce((total, p) => {
        if (p >= LANE) return total + 70 + 9 * (p - LANE);   // الأعمق أحسن عشان ما تسد على اللي وراها
        if (p === HOME) return total;
        return total + 15 + mod(p - STARTS[s], N) + (p === STARTS[s] ? 8 : 0);
      }, 0);
      const mine = team(seat);
      return value(mine) + value(mine + 2) - value(1 - mine) - value(3 - mine);
    }

    botStep() {
      if (this.winner !== null) return false;
      if (this.pending.length) {
        const item = this.pending[0];
        const seat = item.answerer;
        if (item.stage === 'pick') {
          if (!this.bots[item.picker]) return false;
          this.pick(this.bestTarget(item));
          return true;
        }
        if (!this.bots[seat]) return false;
        if (item.stage === 'choose') {
          this.choose(this.canReward(item) ? 'move' : 'draw');
        } else {
          const accuracy = { 1: 0.45, 2: 0.65, 3: 0.85 }[this.levels[seat]];
          const right = item.order.indexOf(0);
          const wrong = [0, 1, 2].filter((k) => k !== right);
          this.answer(this.random() < accuracy ? right : wrong[this.randrange(wrong.length)]);
        }
        return true;
      }
      if (!this.bots[this.turn]) return false;
      this.play(this.botChoice());
      return true;
    }

    botChoice() {
      const seat = this.turn;
      const level = this.levels[seat];
      const moves = this.legalMoves();
      if (level === 1 && this.random() < 0.6) return this.randrange(moves.length);
      const bonus = { discard: 6, duel: 10 };
      let best = 0;
      let bestValue = -Infinity;
      moves.forEach((move, k) => {
        let value = this.score(move.new, seat) + (bonus[move.kind] || 0) + this.random();
        if (level === 3) {
          value -= this.danger(move.new, seat);
          if ((move.key === 'A' || move.key === 'K') && move.kind !== 'out') value -= 6;   // يحتفظ ببطاقات الطلوع
          // دائرة «؟» فرصة إذا السؤال يقدر يجاوبه
          value += 4 * move.moved.filter(([s, i]) => team(s) === team(seat) && QCELLS.has(move.new[s][i])).length;
        }
        if (value > bestValue) { best = k; bestValue = value; }
      });
      return best;
    }

    // تقدير الخطر على قطع الفريق من البطاقات اللي ممكن تكون عند الخصم
    danger(pos, seat) {
      // المسافة -> عدد البطاقات اللي توصلها (سالب = بطاقة الرجوع 4)
      const reach = [[2, 6], [3, 10], [5, 4], [6, 3], [7, 4], [8, 3], [9, 3], [10, 4], [-4, 4]];
      const enemies = [];
      for (let s = 0; s < 4; s++) {
        if (team(s) !== team(seat)) enemies.push(...pos[s].filter((p) => p >= 0 && p < N));
      }
      let total = 0;
      for (const s of [team(seat), team(seat) + 2]) {
        for (const p of pos[s]) {
          if (p < 0 || p >= N || p === STARTS[s]) continue;
          let safe = 1;
          for (const enemy of enemies) {
            for (const [distance, copies] of reach) {
              if (mod(enemy + distance, N) === p) safe *= (1 - copies / 52) ** 4;
            }
          }
          total += (1 - safe) * (15 + mod(p - STARTS[s], N));
        }
      }
      return total;
    }
  }

  globalThis.Engine = { Game, QUESTIONS, BOARD, N, STARTS, QCELLS, HOME, LANE, NAMES, FULL_DECK };
})();
