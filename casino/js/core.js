(function (global) {
  "use strict";

  const STORE_KEY = "grand-casino-v1";
  const START_BANK = 2500;
  const REBUY = 1000;
  const VIP_RANKS = [
    { name: "Bronze", min: 0 },
    { name: "Silver", min: 40 },
    { name: "Gold", min: 120 },
    { name: "Platinum", min: 280 },
    { name: "High Roller", min: 500 },
  ];

  const SUITS = ["♠", "♥", "♦", "♣"];
  const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

  function defaultStats() {
    return {
      hands: 0,
      biggestWin: 0,
      net: { holdem: 0, blackjack: 0, craps: 0, roulette: 0, slots: 0 },
      played: { holdem: 0, blackjack: 0, craps: 0, roulette: 0, slots: 0 },
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return { bankroll: START_BANK, sound: true, stats: defaultStats() };
      const data = JSON.parse(raw);
      return {
        bankroll: Number.isFinite(data.bankroll) ? data.bankroll : START_BANK,
        sound: data.sound !== false,
        stats: Object.assign(defaultStats(), data.stats || {}, {
          net: Object.assign(defaultStats().net, (data.stats && data.stats.net) || {}),
          played: Object.assign(defaultStats().played, (data.stats && data.stats.played) || {}),
        }),
      };
    } catch (err) {
      return { bankroll: START_BANK, sound: true, stats: defaultStats() };
    }
  }

  const state = loadState();

  function save() {
    localStorage.setItem(
      STORE_KEY,
      JSON.stringify({ bankroll: state.bankroll, sound: state.sound, stats: state.stats })
    );
  }

  function money(n) {
    const v = Math.round(n);
    const sign = v < 0 ? "-" : "";
    return sign + "$" + Math.abs(v).toLocaleString("en-US");
  }

  function vipInfo() {
    const hands = state.stats.hands;
    let rank = VIP_RANKS[0];
    let next = VIP_RANKS[1];
    for (let i = 0; i < VIP_RANKS.length; i++) {
      if (hands >= VIP_RANKS[i].min) {
        rank = VIP_RANKS[i];
        next = VIP_RANKS[i + 1] || null;
      }
    }
    const prevMin = rank.min;
    const nextMin = next ? next.min : rank.min;
    const pct = next ? Math.min(100, Math.round(((hands - prevMin) / (nextMin - prevMin)) * 100)) : 100;
    return { rank: rank.name, next: next ? next.name : null, pct, hands };
  }

  function refreshBankUI() {
    const amt = document.getElementById("bankroll-amt");
    if (amt) amt.textContent = money(state.bankroll);
    const rebuy = document.getElementById("btn-rebuy");
    if (rebuy) rebuy.hidden = state.bankroll >= 100;
    const soundBtn = document.getElementById("btn-sound");
    if (soundBtn) {
      soundBtn.textContent = state.sound ? "Sound On" : "Sound Off";
      soundBtn.setAttribute("aria-pressed", state.sound ? "true" : "false");
    }
  }

  function setBankroll(n) {
    state.bankroll = Math.max(0, Math.round(n));
    save();
    refreshBankUI();
  }

  function addBankroll(n) {
    setBankroll(state.bankroll + n);
  }

  function canAfford(n) {
    return state.bankroll >= n;
  }

  function takeBet(n) {
    if (!canAfford(n) || n <= 0) return false;
    setBankroll(state.bankroll - n);
    return true;
  }

  function recordPlay(game, net, winAmount) {
    state.stats.hands += 1;
    state.stats.played[game] = (state.stats.played[game] || 0) + 1;
    state.stats.net[game] = (state.stats.net[game] || 0) + net;
    if (winAmount > state.stats.biggestWin) state.stats.biggestWin = winAmount;
    save();
    refreshBankUI();
  }

  function rebuy() {
    addBankroll(REBUY);
    AudioFX.chip();
    toast("Rebuy +" + money(REBUY));
  }

  function toast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => {
      el.hidden = true;
    }, 2200);
  }

  function openModal(html) {
    const modal = document.getElementById("modal");
    const sheet = document.getElementById("sheet");
    sheet.innerHTML = html;
    modal.hidden = false;
  }

  function closeModal() {
    document.getElementById("modal").hidden = true;
  }

  /* ---------- cards ---------- */
  function makeDeck(decks) {
    const cards = [];
    const n = decks || 1;
    for (let d = 0; d < n; d++) {
      for (let s = 0; s < 4; s++) {
        for (let r = 1; r <= 13; r++) {
          cards.push({ r, s, id: d + "-" + s + "-" + r + "-" + cards.length });
        }
      }
    }
    return cards;
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = arr[i];
      arr[i] = arr[j];
      arr[j] = t;
    }
    return arr;
  }

  function rankLabel(r) {
    return RANKS[r - 1];
  }

  function cardHTML(card, opts) {
    opts = opts || {};
    const cls = ["card"];
    if (opts.sm) cls.push("sm");
    if (opts.lg) cls.push("lg");
    if (opts.deal) cls.push("deal");
    if (opts.win) cls.push("win5");
    if (!card || opts.back) {
      cls.push("back");
      return '<div class="' + cls.join(" ") + '" aria-hidden="true"></div>';
    }
    if (card.s === 1 || card.s === 2) cls.push("red");
    return (
      '<div class="' +
      cls.join(" ") +
      '" data-id="' +
      card.id +
      '"><span>' +
      rankLabel(card.r) +
      '</span><span class="suit">' +
      SUITS[card.s] +
      "</span></div>"
    );
  }

  function cardsHTML(cards, opts) {
    return (cards || []).map((c) => cardHTML(c, opts)).join("");
  }

  /* ---------- Hold'em evaluator ---------- */
  function combo5(cards) {
    const out = [];
    const n = cards.length;
    for (let a = 0; a < n - 4; a++)
      for (let b = a + 1; b < n - 3; b++)
        for (let c = b + 1; c < n - 2; c++)
          for (let d = c + 1; d < n - 1; d++)
            for (let e = d + 1; e < n; e++) out.push([cards[a], cards[b], cards[c], cards[d], cards[e]]);
    return out;
  }

  function eval5(cards) {
    const ranks = cards.map((c) => (c.r === 1 ? 14 : c.r)).sort((a, b) => b - a);
    const suits = cards.map((c) => c.s);
    const flush = suits.every((s) => s === suits[0]);
    const uniq = [...new Set(ranks)];
    let straightHigh = 0;
    if (uniq.length === 5) {
      if (uniq[0] - uniq[4] === 4) straightHigh = uniq[0];
      else if (uniq[0] === 14 && uniq[1] === 5 && uniq[2] === 4 && uniq[3] === 3 && uniq[4] === 2) straightHigh = 5;
    }
    const counts = {};
    ranks.forEach((r) => {
      counts[r] = (counts[r] || 0) + 1;
    });
    const byCount = Object.keys(counts)
      .map(Number)
      .sort((a, b) => counts[b] - counts[a] || b - a);
    const freq = byCount.map((r) => counts[r]);

    let cat = 0;
    let kick = ranks.slice();
    let name = "High Card";

    if (flush && straightHigh) {
      cat = straightHigh === 14 ? 9 : 8;
      kick = [straightHigh];
      name = cat === 9 ? "Royal Flush" : "Straight Flush";
    } else if (freq[0] === 4) {
      cat = 7;
      kick = [byCount[0], byCount[1]];
      name = "Four of a Kind";
    } else if (freq[0] === 3 && freq[1] === 2) {
      cat = 6;
      kick = [byCount[0], byCount[1]];
      name = "Full House";
    } else if (flush) {
      cat = 5;
      kick = ranks.slice();
      name = "Flush";
    } else if (straightHigh) {
      cat = 4;
      kick = [straightHigh];
      name = "Straight";
    } else if (freq[0] === 3) {
      cat = 3;
      kick = [byCount[0], byCount[1], byCount[2]];
      name = "Three of a Kind";
    } else if (freq[0] === 2 && freq[1] === 2) {
      cat = 2;
      const hi = Math.max(byCount[0], byCount[1]);
      const lo = Math.min(byCount[0], byCount[1]);
      kick = [hi, lo, byCount[2]];
      name = "Two Pair";
    } else if (freq[0] === 2) {
      cat = 1;
      kick = [byCount[0], byCount[1], byCount[2], byCount[3]];
      name = "Pair";
    }

    const score = [cat].concat(kick);
    while (score.length < 6) score.push(0);
    return { score, name, cat, kick, cards: cards.slice() };
  }

  function cmpScore(a, b) {
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const d = (a[i] || 0) - (b[i] || 0);
      if (d) return d;
    }
    return 0;
  }

  function evaluateHoldem(cards) {
    if (!cards || cards.length < 5) {
      const partial = describePartial(cards || []);
      return { score: [-1], name: partial, cat: -1, kick: [], cards: cards || [], best: cards || [] };
    }
    let best = null;
    const combos = cards.length === 5 ? [cards] : combo5(cards);
    for (const c of combos) {
      const ev = eval5(c);
      if (!best || cmpScore(ev.score, best.score) > 0) best = ev;
    }
    best.best = best.cards;
    best.label = handLabel(best);
    return best;
  }

  function highName(v) {
    if (v === 14) return "Ace";
    if (v === 13) return "King";
    if (v === 12) return "Queen";
    if (v === 11) return "Jack";
    return String(v);
  }

  function handLabel(ev) {
    if (!ev || ev.cat < 0) return ev && ev.name ? ev.name : "";
    if (ev.cat === 9) return "Royal Flush";
    if (ev.cat === 8) return "Straight Flush, " + highName(ev.kick[0]) + " high";
    if (ev.cat === 7) return "Four of a Kind, " + highName(ev.kick[0]) + "s";
    if (ev.cat === 6) return "Full House, " + highName(ev.kick[0]) + "s full of " + highName(ev.kick[1]) + "s";
    if (ev.cat === 5) return "Flush, " + highName(ev.kick[0]) + " high";
    if (ev.cat === 4) return "Straight, " + highName(ev.kick[0]) + " high";
    if (ev.cat === 3) return "Three of a Kind, " + highName(ev.kick[0]) + "s";
    if (ev.cat === 2) return "Two Pair, " + highName(ev.kick[0]) + "s and " + highName(ev.kick[1]) + "s";
    if (ev.cat === 1) return "Pair of " + highName(ev.kick[0]) + "s";
    return highName(ev.kick[0]) + " high";
  }

  function describePartial(cards) {
    if (!cards.length) return "";
    if (cards.length < 5) {
      const ranks = cards.map((c) => (c.r === 1 ? 14 : c.r));
      const counts = {};
      ranks.forEach((r) => (counts[r] = (counts[r] || 0) + 1));
      const pairs = Object.keys(counts).filter((k) => counts[k] >= 2);
      if (pairs.length) return "Pair of " + highName(Math.max.apply(null, pairs.map(Number))) + "s";
      const hi = Math.max.apply(null, ranks);
      return highName(hi) + " high";
    }
    return evaluateHoldem(cards).label;
  }

  function buildSidePots(players) {
    const pots = [];
    const left = players.map((p) => ({ id: p.id, folded: p.folded, left: p.totalBet }));
    while (left.some((p) => p.left > 0)) {
      const contrib = left.filter((p) => p.left > 0);
      const minBet = Math.min.apply(
        null,
        contrib.map((p) => p.left)
      );
      let amount = 0;
      contrib.forEach((p) => {
        p.left -= minBet;
        amount += minBet;
      });
      const eligible = contrib.filter((p) => !p.folded).map((p) => p.id);
      if (amount > 0) pots.push({ amount, eligible });
    }
    return pots;
  }

  /* ---------- audio ---------- */
  const AudioFX = {
    ctx: null,
    ensure() {
      if (!state.sound) return null;
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === "suspended") this.ctx.resume();
      return this.ctx;
    },
    tone(freq, dur, type, gain, when) {
      const ctx = this.ensure();
      if (!ctx) return;
      const t0 = ctx.currentTime + (when || 0);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain || 0.08, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    },
    noise(dur, gain) {
      const ctx = this.ensure();
      if (!ctx) return;
      const n = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, n, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const src = ctx.createBufferSource();
      const g = ctx.createGain();
      src.buffer = buf;
      g.gain.value = gain || 0.08;
      src.connect(g);
      g.connect(ctx.destination);
      src.start();
    },
    chip() {
      this.tone(880, 0.06, "triangle", 0.05);
      this.tone(1320, 0.05, "triangle", 0.04, 0.04);
    },
    deal() {
      this.noise(0.05, 0.05);
      this.tone(420, 0.04, "square", 0.03);
    },
    dice() {
      this.noise(0.18, 0.1);
      this.tone(180, 0.08, "square", 0.04);
    },
    tick() {
      this.tone(1400, 0.03, "square", 0.03);
    },
    drop() {
      this.tone(220, 0.12, "sine", 0.08);
      this.noise(0.08, 0.06);
    },
    spin() {
      this.tone(160, 0.2, "sawtooth", 0.03);
    },
    jackpot() {
      [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.18, "triangle", 0.07, i * 0.12));
    },
    win() {
      this.tone(660, 0.1, "triangle", 0.06);
      this.tone(880, 0.14, "triangle", 0.06, 0.1);
    },
    lose() {
      this.tone(196, 0.16, "sine", 0.05);
    },
    frenzy() {
      [196, 247, 311, 392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.16, "sawtooth", 0.06, i * 0.08));
      this.noise(0.25, 0.08);
    },
  };

  function chipTone(denom) {
    if (denom >= 500) return "c500";
    if (denom >= 100) return "c100";
    if (denom >= 25) return "c25";
    if (denom >= 10) return "c10";
    return "c5";
  }

  function feltChip(amount, denom, opts) {
    opts = opts || {};
    if (!amount) return "";
    const stacked = (opts.count || 1) > 1 || amount > (denom || amount);
    const cls = ["felt-chip", chipTone(denom || amount)];
    if (stacked) cls.push("stacked");
    if (opts.win) cls.push("win");
    if (opts.pos) cls.push(opts.pos);
    const label = amount >= 1000 ? "$" + Math.round(amount / 100) / 10 + "k" : "$" + amount;
    return '<span class="' + cls.join(" ") + '" aria-hidden="true">' + label + "</span>";
  }

  function chipButtons(selected, values) {
    const vals = values || [5, 25, 100, 500];
    return (
      '<div class="chip-row">' +
      vals
        .map((v) => {
          const cls = "chip c" + v + (selected === v ? " sel" : "");
          return '<button type="button" class="' + cls + '" data-chip="' + v + '">$' + v + "</button>";
        })
        .join("") +
      "</div>"
    );
  }

  global.GC = {
    STORE_KEY,
    START_BANK,
    REBUY,
    state,
    save,
    money,
    vipInfo,
    refreshBankUI,
    setBankroll,
    addBankroll,
    canAfford,
    takeBet,
    recordPlay,
    rebuy,
    toast,
    openModal,
    closeModal,
    makeDeck,
    shuffle,
    rankLabel,
    cardHTML,
    cardsHTML,
    evaluateHoldem,
    cmpScore,
    buildSidePots,
    handLabel,
    AudioFX,
    chipButtons,
    feltChip,
    chipTone,
    SUITS,
  };
})(window);
