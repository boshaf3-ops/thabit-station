// قوانين «سلامو» بدون أي شاشة، حسب ورقة القوانين v14 ومعها بطاقة «أتحداك»
(() => {
  // [الاسم، المعنى، اللون]
  const VALUES = [null,
    ['الأمانة', 'أحفظُ ما اؤتُمِنتُ عليه وأردُّه لصاحبه', '#0F5C57'],
    ['الصدق', 'أقولُ الحقَّ في قولي وفعلي', '#1F8A4C'],
    ['الحِلم', 'أملكُ نفسي عند الغضب', '#5E8A1E'],
    ['التقوى', 'أراقبُ اللهَ في السرِّ والعلن', '#D29A12'],
    ['الصبر', 'أصبرُ على الطاعة وعند الشدّة', '#E07A1F'],
    ['الكرم', 'أبذلُ الخيرَ وأعطي بطيبِ نفس', '#A8701A'],
    ['الرحمة', 'أرفُقُ بمَن حولي وأعطفُ عليهم', '#D94A34'],
    ['التواضع', 'لا أتكبّرُ على أحد', '#B3262B'],
    ['برّ الوالدين', 'أُطيعُ والديَّ وأُحسِنُ إليهما', '#7C1E2E'],
  ];
  const ACTIONS = {
    plus2: { n: 8, title: 'ما قصّرت!', text: 'أنت شخصٌ كريم، دَعْ صديقك يسحب بطاقتين في هذه الجولة' },
    skip: { n: 8, title: 'أوقِفْ دورَه', text: 'أوقِفْ دور صديقك في هذه الجولة' },
    reverse: { n: 8, title: 'اقلب الجولة', text: 'ينعكسُ اتجاهُ اللعب ابتداءً من هذه البطاقة' },
    minus2: { n: 4, title: 'حظًّا أوفر!', text: 'انزعْ بطاقتين من لوحتك' },
    minus4: { n: 4, title: 'لا تيأس!', text: 'انزعْ أربعَ بطاقاتٍ من لوحتك' },
    challenge: { n: 12, title: 'أتحدّاك!', text: 'أجبْ في ٧ ثوانٍ: صحّ ينزع صديقك، وغلط تنزع أنت' },
  };
  // أسماء اللي يلعبون ضدك: الأساتذة
  const NAMES = [
    'أ. محمد الشافعي', 'د. عبد العزيز السعدي', 'أ. عبد الله حسيني', 'أ. عبد الله عدنان', 'أ. مروان علي',
    'أ. أحمد سالم', 'أ. عامر يوسف', 'أ. إبراهيم طارق', 'أ. صالح الخطيب', 'أ. رشيد السالمي',
    'أ. نضال أبو الحسن', 'أ. محمد بوجيري', 'أ. أحمد عوض', 'أ. أحمد موسى', 'أ. ناصر حمادي',
  ];
  // [افتراض] الصعوبة: نسيان الكمبيوتر لـ«سلامو!»، ومهلتك أنت، ومن يختار لبطاقة +٢، وكم يعرف من الأسئلة
  const LEVELS = { 1: { forget: .35, shout: 6, aim: 0, know: .5 }, 2: { forget: .2, shout: 4, aim: .6, know: .7 }, 3: { forget: .05, shout: 2.5, aim: 1, know: .85 } };
  const ASK_SECONDS = 7;                 // لكل الصفوف

  class Salamo {
    constructor({ players = 3, level = 2, random = Math.random } = {}) {
      this.random = random;
      this.level = level;
      const names = this.shuffle(NAMES.slice()).slice(0, players - 1);
      this.seats = ['البطل', ...names].map((name) => ({ name, cards: Array(10).fill(false) }));
      const deck = [];
      for (let v = 1; v <= 9; v++) for (let k = 0; k < 8; k++) deck.push(v);
      for (const [kind, { n }] of Object.entries(ACTIONS)) if (kind !== 'challenge') for (let k = 0; k < n; k++) deck.push(kind);
      this.pile = this.spread(this.shuffle(deck), 'challenge', ACTIONS.challenge.n);   // أول المصفوفة هو أعلى الكومة
      this.table = [];                      // البطاقات المرمية بالنص، فوق بعض
      this.thrown = 0;
      this.bag = [];                        // أسئلة ما انسألت
      this.question = null;
      this.result = null;
      this.remover = 0;                     // من اللي ينزع من لوحته
      this.used = [];
      this.turn = 0;                        // [افتراض] اللاعب (الطالب) يبدأ
      this.way = 1;
      this.left = 1;                        // كم سحبة باقية في هذا الدور
      this.due = Array(players).fill(0);    // سحبتين «ما قصّرت» تنتظر دور صاحبها
      this.skipped = Array(players).fill(false);
      this.stage = 'draw';                  // draw · show · gift · remove · salamo · over
      this.card = null;
      this.count = 0;                       // كم بطاقة تنزع
      this.winner = null;
      this.idle = 0;                        // سحبات ورا بعض ما تغيّر فيها شي
      this.turns = 0;                       // كم مرة انتقل الدور
      this.out = Array(players).fill(false);   // طاف دوره، لين يرجع له الدور
      this.event = { id: 0, type: 'start', seat: 0 };
    }

    static restore(data) {
      return Object.assign(Object.create(Salamo.prototype), data, { random: Math.random });
    }

    toJSON() {
      const { random, ...rest } = this;
      return rest;
    }

    shuffle(list) {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    }

    // يوزّع بطاقة التحدي على الكومة بالتساوي: وحدة كل فترة، مو كلها ورا بعض
    spread(deck, card, n) {
      const size = deck.length / n;
      return Array.from({ length: n }, (_, k) => {
        const part = deck.slice(Math.round(k * size), Math.round((k + 1) * size));
        part.splice(1 + Math.floor(this.random() * part.length), 0, card);
        return part;
      }).flat();
    }

    actor() { return this.stage === 'remove' ? this.remover : this.turn; }

    values(seat) { return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => this.seats[seat].cards[v]); }
    filled(seat) { return this.values(seat).length; }
    others() { return this.seats.map((_, s) => s).filter((s) => s !== this.turn); }
    nextSeat() { return (this.turn + this.way + this.seats.length) % this.seats.length; }

    say(type, more = {}) { this.event = { id: this.event.id + 1, type, seat: this.turn, ...more }; }

    draw() {
      if (this.stage !== 'draw') return null;
      if (!this.pile.length) { this.pile = this.shuffle(this.used); this.used = []; }
      this.card = this.pile.shift();
      this.stage = 'show';
      this.thrown += 1;
      this.table.push({ id: this.thrown, card: this.card, seat: this.turn, tilt: Math.round(this.random() * 26 - 13), x: this.random() - .5, y: this.random() - .5 });
      if (this.table.length > 7) this.table.shift();
      this.say('draw', { card: this.card });
      return this.card;
    }

    // ينفّذ البطاقة المكشوفة
    resolve() {
      if (this.stage !== 'show') return;
      const card = this.card;
      const me = this.seats[this.turn];
      if (typeof card === 'number') {
        if (me.cards[card]) {
          this.pile.push(card);             // الخانة ممتلئة: ترجع أسفل الكومة
          this.say('full', { card });
          // [إضافة] إذا دارت الكومة كلها وما أحد حط شي، تنخلط. بدونها ممكن ما تنتهي المباراة أبداً
          this.idle += 1;
          if (this.idle >= this.pile.length) { this.shuffle(this.pile); this.idle = 0; this.event.shuffled = true; }
          return this.done();
        }
        this.idle = 0;
        this.table.pop();                   // راحت للوحة
        me.cards[card] = true;
        this.say('placed', { card });
        const n = this.filled(this.turn);
        if (n === 9) { this.winner = this.turn; this.stage = 'over'; return; }
        if (n === 8) { this.stage = 'salamo'; return; }
        return this.done();
      }
      if (card === 'challenge') {
        this.pile.push(card);               // ترجع أسفل الكومة، فتتكرر طول المباراة
        if (!this.bag.length) this.bag = this.shuffle(globalThis.QUESTIONS.map((_, i) => i));
        this.question = { i: this.bag.pop(), order: this.shuffle([0, 1, 2]) };
        this.stage = 'ask';
        this.say('ask');
        return;
      }
      this.used.push(card);
      if (card === 'plus2') { this.stage = 'gift'; return; }
      if (card === 'skip') {
        const target = this.nextSeat();     // [حسب ملف التصميم] اللاعب التالي يفقد دوره
        this.skipped[target] = true;
        this.say('skip', { target });
      } else if (card === 'reverse') {
        this.way = -this.way;
        this.say('reverse');
      } else {
        const want = card === 'minus2' ? 2 : 4;
        const have = this.values(this.turn);
        if (!have.length) this.say('nothing', { card });
        else if (have.length <= want) this.take(this.turn, have, card);
        else { this.remover = this.turn; this.count = want; this.stage = 'remove'; return; }
      }
      this.done();
    }

    gift(seat) {
      if (this.stage !== 'gift' || !this.others().includes(seat)) return;
      this.due[seat] += 2;
      this.say('gift', { target: seat });
      this.done();
    }

    // choice رقم الخيار كما ظهر، أو null إذا خلص الوقت
    answer(choice) {
      if (this.stage !== 'ask') return;
      const right = this.question.order.indexOf(0);
      const correct = choice === right;
      this.result = { right, chosen: choice, correct, timeout: choice === null, target: correct ? this.nextSeat() : this.turn };
      this.stage = 'result';
      this.say('answered', this.result);
    }

    timeout() { this.answer(null); }

    // بعد ما يبان الجواب: ينزع صاحب الدور أو اللي بعده بطاقة
    penalty() {
      if (this.stage !== 'result') return;
      const seat = this.result.target;
      const have = this.values(seat);
      this.question = null;
      this.result = null;
      if (!have.length) this.say('nothing', { seat, card: 'challenge' });
      else if (have.length === 1) this.take(seat, have, 'challenge');
      else { this.remover = seat; this.count = 1; this.stage = 'remove'; return; }
      this.done();
    }

    take(seat, values, card) {
      this.idle = 0;
      for (const v of values) { this.seats[seat].cards[v] = false; this.pile.push(v); }
      this.say('removed', { values, card, seat });
    }

    remove(values) {
      const have = this.values(this.remover);
      const chosen = [...new Set(values)].filter((v) => have.includes(v));
      if (this.stage !== 'remove' || chosen.length !== this.count) return;
      this.take(this.remover, chosen, this.card);
      this.done();
    }

    shout() {
      if (this.stage !== 'salamo') return;
      this.say('salamo');
      this.done();
    }

    forget() {
      if (this.stage !== 'salamo') return;
      const have = this.values(this.turn);
      const value = have[Math.floor(this.random() * have.length)];
      this.seats[this.turn].cards[value] = false;
      this.pile.push(value);
      this.idle = 0;
      this.say('forgot', { values: [value] });
      this.done();
    }

    // خلصت سحبة: إما سحبة ثانية لنفس اللاعب، أو ينتقل الدور
    done() {
      this.left -= 1;
      if (this.left > 0) { this.stage = 'draw'; return; }
      this.stage = 'draw';
      this.turn = this.nextSeat();
      const jumped = [];
      while (this.skipped[this.turn]) {
        this.skipped[this.turn] = false;
        jumped.push(this.turn);
        this.turn = this.nextSeat();
      }
      if (jumped.length) this.event.jumped = jumped;
      this.turns = (this.turns || 0) + 1;
      this.out ||= Array(this.seats.length).fill(false);
      for (const s of jumped) this.out[s] = true;
      this.out[this.turn] = false;
      this.left = this.due[this.turn] || 1;   // «ما قصّرت»: يسحب بطاقتين بدل وحدة
      this.due[this.turn] = 0;
    }

    // ---------- الكمبيوتر ----------
    botGift() {
      const others = this.others();
      if (this.random() >= LEVELS[this.level].aim) return others[Math.floor(this.random() * others.length)];
      // يعطي أضعف واحد، عشان ما يساعد المتصدر
      return others.reduce((low, s) => (this.filled(s) < this.filled(low) ? s : low), others[0]);
    }

    botStep() {
      if (this.stage === 'draw') this.draw();
      else if (this.stage === 'show') this.resolve();
      else if (this.stage === 'gift') this.gift(this.botGift());
      else if (this.stage === 'remove') this.remove(this.shuffle(this.values(this.remover)).slice(0, this.count));
      else if (this.stage === 'ask') {
        const right = this.question.order.indexOf(0);
        this.answer(this.random() < LEVELS[this.level].know ? right : (right + 1 + Math.floor(this.random() * 2)) % 3);
      } else if (this.stage === 'result') this.penalty();
      else if (this.stage === 'salamo') this.random() < LEVELS[this.level].forget ? this.forget() : this.shout();
    }
  }

  globalThis.Salamo = Object.assign(Salamo, { VALUES, ACTIONS, LEVELS, ASK_SECONDS });
})();
