(function (global) {
  "use strict";
  const GC = global.GC;

  const AI_DEFS = [
    { name: "Mara Chen", face: "player_1.webp", style: "tight", stack: 1800 },
    { name: "Rico Valdez", face: "player_2.webp", style: "aggressive", stack: 2200 },
    { name: "Lucky Lou", face: "player_3.webp", style: "loose", stack: 1600 },
    { name: "Vera Knox", face: "player_4.webp", style: "tricky", stack: 2000 },
    { name: "Viktor Lind", face: "player_5.webp", style: "tight", stack: 2100 },
    { name: "Jolene Brooks", face: "player_6.webp", style: "loose", stack: 1700 },
    { name: "Danny Cruz", face: "player_7.webp", style: "aggressive", stack: 1900 },
    { name: "Evelyn Vance", face: "player_8.webp", style: "tricky", stack: 2400 },
  ];
  let pace = "relaxed";
  let lastStake = 0;

  function pickTable() {
    const pool = AI_DEFS.slice();
    GC.shuffle(pool);
    return pool.slice(0, 4);
  }

  function aiDelay() {
    return pace === "fast" ? 420 : 1200 + Math.floor(Math.random() * 300);
  }

  const QUIPS = {
    "Mara Chen": { raise: "Let's see what you've got.", allin: "All in.", fold: "Not this time.", win: "Read 'em and weep.", lose: "Brutal river..." },
    "Rico Valdez": { raise: "Raising the stakes.", allin: "All in!", fold: "I'm out.", win: "I'll take those chips.", lose: "You've gotta be kidding me." },
    "Lucky Lou": { raise: "Feeling lucky.", allin: "All in, partner.", fold: "Not this time.", win: "Never doubted it.", lose: "Nice catch." },
    "Vera Knox": { raise: "Let's see what you've got.", allin: "All in.", fold: "I'm out.", win: "Read 'em and weep.", lose: "Walked right into that one." },
    "Viktor Lind": { raise: "Raising the stakes.", allin: "All in.", fold: "I'm out.", win: "I'll take those chips.", lose: "Brutal river..." },
    "Jolene Brooks": { raise: "Let's see what you've got.", allin: "All in, sugar.", fold: "Not this time.", win: "Never doubted it.", lose: "Nice catch." },
    "Danny Cruz": { raise: "Raising the stakes.", allin: "All in!", fold: "I'm out.", win: "Read 'em and weep.", lose: "You've gotta be kidding me." },
    "Evelyn Vance": { raise: "Let's see what you've got.", allin: "All in.", fold: "Not this time.", win: "I'll take those chips.", lose: "Walked right into that one." },
  };
  let quipTimer = null;

  function quipFor(p, kind) {
    const pack = QUIPS[p.name] || {};
    return pack[kind] || (kind === "fold" ? "I'm out." : kind === "win" ? "I'll take those chips." : kind === "lose" ? "Nice catch." : "Raising the stakes.");
  }

  function setReact(p, react, quip, sticky) {
    if (!p || p.id === 0) return;
    p.react = react;
    p.quip = quip || "";
    if (!sticky && quip) {
      clearTimeout(quipTimer);
      quipTimer = setTimeout(() => {
        if (!game) return;
        game.players.forEach((o) => {
          if (o.react !== "fold" && o.react !== "win" && o.react !== "lose") o.quip = "";
        });
        render();
      }, 2200);
    }
  }

  function applyShowdownReacts(g, awards) {
    g.players.forEach((p) => {
      if (p.id === 0) return;
      if (p.folded) {
        p.react = "fold";
        if (!p.quip) p.quip = quipFor(p, "fold");
        return;
      }
      if ((awards[p.id] || 0) > 0) {
        p.react = "win";
        p.quip = quipFor(p, "win");
      } else if (p.sitting && !p.folded) {
        p.react = "lose";
        p.quip = quipFor(p, "lose");
      }
    });
  }

  function streetDelay() {
    return pace === "fast" ? 450 : 1400;
  }

  const STAKES = [
    { sb: 10, bb: 20, buyin: 1000 },
    { sb: 25, bb: 50, buyin: 1500 },
    { sb: 100, bb: 200, buyin: 2500 },
  ];

  let root = null;
  let game = null;
  let timer = null;

  function chenScore(cards) {
    const r1 = cards[0].r === 1 ? 14 : cards[0].r;
    const r2 = cards[1].r === 1 ? 14 : cards[1].r;
    const hi = Math.max(r1, r2);
    const lo = Math.min(r1, r2);
    let score = hi === 14 ? 10 : hi === 13 ? 8 : hi === 12 ? 7 : hi === 11 ? 6 : hi / 2;
    if (r1 === r2) score = Math.max(5, score * 2);
    if (cards[0].s === cards[1].s) score += 2;
    const gap = hi - lo - 1;
    if (r1 !== r2) {
      if (gap === 1) score -= 1;
      else if (gap === 2) score -= 2;
      else if (gap === 3) score -= 4;
      else if (gap >= 4) score -= 5;
      if (gap <= 1 && hi < 12) score += 1;
    }
    return score;
  }

  function styleMods(style) {
    if (style === "tight") return { fold: 7.2, raise: 10.5, bluff: 0.04, call: 8.4 };
    if (style === "aggressive") return { fold: 5.2, raise: 8.2, bluff: 0.16, call: 6.6 };
    if (style === "loose") return { fold: 3.6, raise: 9.4, bluff: 0.08, call: 4.8 };
    return { fold: 5.8, raise: 9.0, bluff: 0.22, call: 7.2 };
  }

  function freshPlayers(buyin, table) {
    const heroStack = Math.min(GC.state.bankroll, buyin);
    const players = [
      {
        id: 0,
        name: "You",
        face: "",
        style: "hero",
        stack: heroStack,
        hole: [],
        folded: false,
        allIn: false,
        bet: 0,
        totalBet: 0,
        acted: false,
        sitting: heroStack > 0,
        lastAction: "",
      },
    ];
    (table || pickTable()).forEach((ai, i) => {
      players.push({
        id: i + 1,
        name: ai.name,
        face: ai.face,
        style: ai.style,
        stack: ai.stack,
        hole: [],
        folded: false,
        allIn: false,
        bet: 0,
        totalBet: 0,
        acted: false,
        sitting: true,
        lastAction: "",
        baseStack: ai.stack,
      });
    });
    return players;
  }

  function living(g) {
    return g.players.filter((p) => p.sitting && p.stack + p.totalBet > 0);
  }

  function inHand(g) {
    return g.players.filter((p) => p.sitting && !p.folded);
  }

  function canAct(p) {
    return p.sitting && !p.folded && !p.allIn && p.stack > 0;
  }

  function nextIndex(g, from, pred) {
    for (let i = 1; i <= g.players.length; i++) {
      const idx = (from + i) % g.players.length;
      if (pred(g.players[idx])) return idx;
    }
    return -1;
  }

  function post(g, idx, amount) {
    const p = g.players[idx];
    const pay = Math.min(p.stack, amount);
    p.stack -= pay;
    p.bet += pay;
    p.totalBet += pay;
    if (p.stack === 0) p.allIn = true;
    g.pot += pay;
    if (p.id === 0) {
      g.heroBuyinSpent += pay;
    }
    return pay;
  }

  function resetStreet(g) {
    g.players.forEach((p) => {
      p.bet = 0;
      p.acted = false;
    });
    g.currentBet = 0;
    g.minRaise = g.bb;
    g.lastAggressor = -1;
  }

  function startHand() {
    const g = game;
    if (!g) return;
    clearTimeout(timer);
    const seated = g.players.filter((p) => p.sitting && (p.id !== 0 ? p.stack > 0 : true));
    if (g.players[0].stack <= 0) {
      g.phase = "rebuy";
      g.message = "You are out of chips at this table. Rebuy from your bankroll to keep playing.";
      render();
      return;
    }
    g.players.forEach((p) => {
      if (p.id !== 0 && p.stack <= 0) p.stack = p.baseStack || 1800;
      p.hole = [];
      p.folded = !p.sitting || (p.id === 0 && p.stack <= 0);
      p.allIn = false;
      p.bet = 0;
      p.totalBet = 0;
      p.acted = false;
      p.lastAction = "";
      p.react = "";
      p.quip = "";
    });
    g.deck = GC.shuffle(GC.makeDeck(1));
    g.board = [];
    g.pot = 0;
    g.street = "preflop";
    g.phase = "betting";
    g.winners = [];
    g.showdown = null;
    g.heroBuyinSpent = 0;
    g.dealer = nextIndex(g, g.dealer, (p) => p.sitting && p.stack > 0);
    const activeCount = g.players.filter((p) => p.sitting && p.stack > 0).length;
    let sbIdx, bbIdx, first;
    if (activeCount === 2) {
      sbIdx = g.dealer;
      bbIdx = nextIndex(g, g.dealer, (p) => p.sitting && p.stack > 0);
      first = sbIdx;
    } else {
      sbIdx = nextIndex(g, g.dealer, (p) => p.sitting && p.stack > 0);
      bbIdx = nextIndex(g, sbIdx, (p) => p.sitting && p.stack > 0);
      first = nextIndex(g, bbIdx, (p) => p.sitting && p.stack > 0);
    }
    g.sbIdx = sbIdx;
    g.bbIdx = bbIdx;
    post(g, sbIdx, g.sb);
    post(g, bbIdx, g.bb);
    g.currentBet = Math.max(g.players[sbIdx].bet, g.players[bbIdx].bet);
    g.minRaise = g.bb;
    for (let n = 0; n < 2; n++) {
      for (let i = 1; i <= g.players.length; i++) {
        const idx = (g.dealer + i) % g.players.length;
        const p = g.players[idx];
        if (p.sitting && !p.folded) p.hole.push(g.deck.pop());
      }
    }
    GC.AudioFX.deal();
    g.toAct = first;
    g.message = "Blinds posted. Your action.";
    syncHeroBank();
    render();
    queueAI();
  }

  function syncHeroBank() {
    const g = game;
    const hero = g.players[0];
    const committed = hero.stack + hero.totalBet;
    const delta = committed - g.heroTableChips;
    if (delta !== 0) {
      GC.setBankroll(GC.state.bankroll - delta);
      g.heroTableChips = committed;
    }
  }

  function bettingDone(g) {
    const actors = g.players.filter(canAct);
    if (inHand(g).length <= 1) return true;
    if (!actors.length) return true;
    return actors.every((p) => p.acted && p.bet === g.currentBet);
  }

  function applyAction(idx, action, raiseTo) {
    const g = game;
    const p = g.players[idx];
    if (!p || g.toAct !== idx || g.phase !== "betting") return;
    if (action === "fold") {
      p.folded = true;
      p.acted = true;
      p.lastAction = "Folds";
      setReact(p, "fold", quipFor(p, "fold"), true);
      g.message = p.name + " folds.";
    } else if (action === "check") {
      if (p.bet !== g.currentBet) return;
      p.acted = true;
      p.lastAction = "Checks";
      g.message = p.name + " checks.";
    } else if (action === "call") {
      const need = g.currentBet - p.bet;
      post(g, idx, need);
      p.acted = true;
      p.lastAction = need ? (p.allIn ? "All-In" : "Calls " + GC.money(need)) : "Checks";
      g.message = p.name + (need ? " calls " + GC.money(need) + "." : " checks.");
      GC.AudioFX.chip();
    } else if (action === "raise") {
      const target = Math.max(raiseTo, g.currentBet + g.minRaise);
      const capped = Math.min(p.bet + p.stack, target);
      const add = capped - p.bet;
      if (add <= 0) return;
      const prev = g.currentBet;
      post(g, idx, add);
      if (p.bet > prev) {
        g.minRaise = Math.max(g.minRaise, p.bet - prev);
        g.currentBet = p.bet;
        g.lastAggressor = idx;
        g.players.forEach((o) => {
          if (o.id !== p.id && canAct(o)) o.acted = false;
        });
      }
      p.acted = true;
      p.lastAction = p.allIn ? "All-In" : "Raises to " + GC.money(p.bet);
      setReact(p, "raise", quipFor(p, p.allIn ? "allin" : "raise"));
      g.message = p.name + (p.allIn ? " is all-in for " : " raises to ") + GC.money(p.bet) + ".";
      GC.AudioFX.chip();
    }
    syncHeroBank();
    if (inHand(g).length <= 1) {
      finishUncontested();
      return;
    }
    if (bettingDone(g)) {
      nextStreet();
      return;
    }
    g.toAct = nextIndex(g, idx, canAct);
    render();
    queueAI();
  }

  function dealBoard(n) {
    const g = game;
    g.deck.pop();
    for (let i = 0; i < n; i++) g.board.push(g.deck.pop());
    GC.AudioFX.deal();
  }

  function nextStreet() {
    const g = game;
    resetStreet(g);
    const still = inHand(g);
    const actors = still.filter(canAct);
    const upcoming = g.street === "preflop" ? "flop" : g.street === "flop" ? "turn" : g.street === "turn" ? "river" : "showdown";
    if (upcoming === "showdown") {
      showdown();
      return;
    }
    g.phase = "dealing";
    g.message = "Dealing the " + upcoming + "…";
    render();
    timer = setTimeout(() => {
      if (!game) return;
      if (upcoming === "flop") {
        g.street = "flop";
        dealBoard(3);
      } else if (upcoming === "turn") {
        g.street = "turn";
        dealBoard(1);
      } else {
        g.street = "river";
        dealBoard(1);
      }
      finishStreetDeal();
    }, streetDelay());
  }

  function finishStreetDeal() {
    const g = game;
    const still = inHand(g);
    const actors = still.filter(canAct);
    if (actors.length <= 1) {
      g.message = g.street.toUpperCase() + " — running it out.";
      render();
      timer = setTimeout(nextStreet, streetDelay());
      return;
    }
    g.toAct = nextIndex(g, g.dealer, canAct);
    g.phase = "betting";
    g.message = g.street.charAt(0).toUpperCase() + g.street.slice(1) + " is dealt.";
    render();
    queueAI();
  }

  function finishUncontested() {
    const g = game;
    const winner = inHand(g)[0];
    winner.stack += g.pot;
    const won = g.pot;
    const heroNet = winner.id === 0 ? won - g.players[0].totalBet : -g.players[0].totalBet;
    g.phase = "hand-over";
    g.winners = [winner.id];
    g.message = winner.name + (winner.id === 0 ? " win " : " wins ") + GC.money(won) + " uncontested.";
    g.showdown = { uncontested: true, winner: winner.name, pot: won };
    const awards = {};
    g.players.forEach((p) => (awards[p.id] = p.id === winner.id ? won : 0));
    applyShowdownReacts(g, awards);
    payoutHero(heroNet, winner.id === 0 ? won : 0);
    render();
  }

  function showdown() {
    const g = game;
    g.street = "showdown";
    g.phase = "hand-over";
    const contenders = inHand(g);
    contenders.forEach((p) => {
      p.eval = GC.evaluateHoldem(p.hole.concat(g.board));
    });
    const pots = GC.buildSidePots(g.players.filter((p) => p.sitting));
    const awards = {};
    g.players.forEach((p) => (awards[p.id] = 0));
    const summaries = [];
    pots.forEach((pot, i) => {
      const elig = contenders.filter((p) => pot.eligible.indexOf(p.id) !== -1);
      if (!elig.length) return;
      let best = elig[0].eval.score;
      elig.forEach((p) => {
        if (GC.cmpScore(p.eval.score, best) > 0) best = p.eval.score;
      });
      const winners = elig.filter((p) => GC.cmpScore(p.eval.score, best) === 0);
      const share = Math.floor(pot.amount / winners.length);
      let rem = pot.amount - share * winners.length;
      winners.forEach((w) => {
        const add = share + (rem > 0 ? 1 : 0);
        if (rem > 0) rem -= 1;
        w.stack += add;
        awards[w.id] += add;
      });
      summaries.push({
        index: i,
        amount: pot.amount,
        winners: winners.map((w) => w.name),
        hand: winners[0].eval.label,
      });
    });
    const hero = g.players[0];
    const heroWin = awards[0] || 0;
    const heroNet = heroWin - hero.totalBet;
    g.winners = Object.keys(awards)
      .filter((id) => awards[id] > 0)
      .map(Number);
    g.showdown = {
      pots: summaries,
      awards,
      players: contenders.map((p) => ({
        id: p.id,
        name: p.name,
        hole: p.hole,
        eval: p.eval,
        win: awards[p.id] > 0,
      })),
    };
    const top = summaries[0];
    g.message = top
      ? top.winners.join(" & ") + (top.winners.length > 1 ? " win " : " wins ") + GC.money(top.amount) + " with " + top.hand + "."
      : "Showdown.";
    applyShowdownReacts(g, awards);
    payoutHero(heroNet, heroWin);
    render();
  }

  function payoutHero(heroNet, heroWin) {
    const g = game;
    const hero = g.players[0];
    const now = hero.stack;
    const delta = now - g.heroTableChips;
    GC.setBankroll(GC.state.bankroll + delta);
    g.heroTableChips = now;
    GC.recordPlay("holdem", heroNet, heroWin);
    if (heroWin > 0) GC.AudioFX.win();
    else if (heroNet < 0) GC.AudioFX.lose();
  }

  function aiDecide(p) {
    const g = game;
    const mods = styleMods(p.style);
    const toCall = g.currentBet - p.bet;
    const potOdds = toCall / Math.max(1, g.pot + toCall);
    let strength;
    if (g.street === "preflop") strength = chenScore(p.hole);
    else {
      const ev = GC.evaluateHoldem(p.hole.concat(g.board));
      strength = 4 + ev.cat * 2.1 + (ev.kick[0] || 0) / 14;
      const suited = p.hole[0].s === p.hole[1].s;
      if (ev.cat < 1 && suited) strength += 0.6;
    }
    const roll = Math.random();
    if (toCall > 0 && strength < mods.fold && roll > mods.bluff) return { action: "fold" };
    if (toCall === 0) {
      if (strength >= mods.raise || roll < mods.bluff) {
        const raiseTo = Math.min(p.bet + p.stack, g.currentBet + Math.max(g.minRaise, Math.round(g.pot * (p.style === "aggressive" ? 0.75 : 0.5))));
        if (raiseTo > g.currentBet) return { action: "raise", raiseTo };
      }
      return { action: "check" };
    }
    if (strength >= mods.raise || (roll < mods.bluff && p.stack > toCall + g.minRaise)) {
      const raiseTo = Math.min(p.bet + p.stack, g.currentBet + Math.max(g.minRaise, Math.round((g.pot + toCall) * 0.6)));
      if (raiseTo > g.currentBet) return { action: "raise", raiseTo };
    }
    if (strength >= mods.call || potOdds < 0.22 || p.style === "loose") return { action: "call" };
    if (toCall <= g.bb && strength >= mods.fold - 1) return { action: "call" };
    return { action: "fold" };
  }

  function queueAI() {
    const g = game;
    if (!g || g.phase !== "betting") return;
    const p = g.players[g.toAct];
    if (!p || p.id === 0) return;
    timer = setTimeout(() => {
      if (!game || game.phase !== "betting") return;
      const decision = aiDecide(p);
      applyAction(p.id, decision.action, decision.raiseTo);
    }, aiDelay());
  }

  function heroAct(action, raiseTo) {
    if (!game || game.phase !== "betting" || game.toAct !== 0) return;
    applyAction(0, action, raiseTo);
  }

  function leaveTable() {
    if (!game) return;
    clearTimeout(timer);
    const hero = game.players[0];
    if (game.phase === "betting" && !hero.folded) {
      hero.folded = true;
    }
    if (game.phase === "betting") hero.stack += hero.totalBet;
    const cash = hero.stack;
    const delta = cash - game.heroTableChips;
    GC.setBankroll(GC.state.bankroll + delta);
    game = null;
  }

  function sit(stakeIdx) {
    const stake = STAKES[stakeIdx];
    if (GC.state.bankroll < stake.bb) {
      GC.toast("Need at least " + GC.money(stake.bb) + " to sit.");
      return;
    }
    lastStake = stakeIdx;
    const players = freshPlayers(stake.buyin, pickTable());
    preloadPlayers(players);
    const hero = players[0];
    GC.setBankroll(GC.state.bankroll - hero.stack);
    game = {
      stakeIdx,
      sb: stake.sb,
      bb: stake.bb,
      buyin: stake.buyin,
      players,
      dealer: 0,
      deck: [],
      board: [],
      pot: 0,
      street: "idle",
      phase: "idle",
      currentBet: 0,
      minRaise: stake.bb,
      toAct: 0,
      message: "Welcome to " + GC.money(stake.sb) + "/" + GC.money(stake.bb) + " Hold 'Em.",
      winners: [],
      showdown: null,
      heroTableChips: hero.stack,
      heroBuyinSpent: 0,
      raiseTo: stake.bb * 2,
    };
    startHand();
  }

  function rebuySeat() {
    if (!game) return;
    const need = Math.min(game.buyin, Math.max(game.bb * 10, GC.state.bankroll));
    if (GC.state.bankroll < game.bb) {
      GC.rebuy();
    }
    const add = Math.min(game.buyin - game.players[0].stack, GC.state.bankroll);
    if (add <= 0) {
      GC.toast("Bankroll is empty.");
      return;
    }
    GC.setBankroll(GC.state.bankroll - add);
    game.players[0].stack += add;
    game.players[0].sitting = true;
    game.heroTableChips = game.players[0].stack;
    startHand();
  }

  function helperText() {
    const g = game;
    const hero = g.players[0];
    if (!hero.hole.length) return "";
    const cards = hero.hole.concat(g.board);
    if (cards.length >= 5) return GC.evaluateHoldem(cards).label;
    return GC.evaluateHoldem(cards).name;
  }

  function playerPose(p) {
    if (p.react === "win" || p.react === "raise") return "win";
    if (p.react === "lose" || p.react === "fold" || p.folded) return "lose";
    return "idle";
  }

  function playerFrameHTML(p) {
    if (!p.face) return "";
    const id = p.face.replace(".webp", "");
    const pose = playerPose(p);
    const frames = [
      ["idle", p.face],
      ["win", id + "_win.webp"],
      ["lose", id + "_lose.webp"],
    ];
    return (
      '<div class="portrait-frame player-frame" data-pose="' +
      pose +
      '">' +
      frames
        .map(
          (fr) =>
            '<img class="pose' +
            (pose === fr[0] ? " on" : "") +
            '" src="./art/portraits/' +
            fr[1] +
            '" alt="' +
            (fr[0] === "idle" ? p.name : "") +
            '">'
        )
        .join("") +
      "</div>"
    );
  }

  function preloadPlayers(players) {
    players.forEach((p) => {
      if (!p.face) return;
      const id = p.face.replace(".webp", "");
      [p.face, id + "_win.webp", id + "_lose.webp"].forEach((f) => {
        const img = new Image();
        img.src = "./art/portraits/" + f;
      });
    });
  }

  function seatHTML(p, g) {
    const isTurn = g.phase === "betting" && g.toAct === p.id;
    const react = isTurn ? "react-think" : p.react ? "react-" + p.react : "";
    const d = g.dealer === p.id ? '<span class="dealer-btn">D</span>' : "";
    const hole =
      p.id === 0 || g.phase === "hand-over"
        ? GC.cardsHTML(p.hole, { sm: true, deal: g.street === "preflop" })
        : p.folded
          ? ""
          : GC.cardsHTML([null, null], { sm: true, back: true });
    return (
      '<div class="seat' +
      (isTurn ? " active" : "") +
      (p.folded ? " folded" : "") +
      (react ? " " + react : "") +
      '"><div class="seat-face">' +
      playerFrameHTML(p) +
      '<span class="name">' +
      p.name +
      " " +
      d +
      '</span><span class="stack">' +
      GC.money(p.stack) +
      "</span>" +
      (p.quip ? '<div class="quip-pill">' + p.quip + "</div>" : "") +
      "</div><div class=\"cards\">" +
      hole +
      '</div><div class="bet-tag">' +
      (p.lastAction ? '<span class="action-badge">' + p.lastAction + "</span>" : p.bet ? "Bet " + GC.money(p.bet) : "&nbsp;") +
      "</div></div>"
    );
  }

  function showdownHTML(g) {
    if (!g.showdown) return "";
    if (g.showdown.uncontested) {
      return '<div class="banner win">' + g.message + "</div>";
    }
    const winIds = {};
    (g.showdown.players || []).forEach((p) => {
      if (p.win) (p.eval.best || []).forEach((c) => (winIds[c.id] = true));
    });
    let html = '<div class="banner win">' + g.message + "</div>";
    (g.showdown.players || []).forEach((p) => {
      html +=
        '<div class="small" style="margin:6px 0 2px">' +
        p.name +
        " — " +
        p.eval.label +
        (p.win ? " ★" : "") +
        '</div><div class="cards">' +
        p.hole
          .concat(g.board)
          .map((c) => GC.cardHTML(c, { sm: true, win: p.win && winIds[c.id] && (p.eval.best || []).some((b) => b.id === c.id) }))
          .join("") +
        "</div>";
    });
    return html;
  }

  function controlsHTML(g) {
    const hero = g.players[0];
    if (g.phase === "rebuy") {
      return '<button class="btn gold block" id="he-rebuy" type="button">Rebuy to table</button>';
    }
    if (g.phase === "hand-over") {
      return '<button class="btn gold block" id="he-next" type="button">Next Hand</button>';
    }
    if (g.phase !== "betting" || g.toAct !== 0) {
      return '<div class="muted center small">Waiting for the table…</div>';
    }
    const toCall = g.currentBet - hero.bet;
    const minRaiseTo = Math.min(hero.bet + hero.stack, g.currentBet + g.minRaise);
    const maxRaiseTo = hero.bet + hero.stack;
    const raiseTo = Math.max(minRaiseTo, Math.min(maxRaiseTo, g.raiseTo || minRaiseTo));
    g.raiseTo = raiseTo;
    const canRaise = hero.stack > toCall && maxRaiseTo > g.currentBet;
    return (
      '<div class="ctrl-3">' +
      '<button class="btn danger" id="he-fold" type="button">Fold</button>' +
      '<button class="btn good" id="he-call" type="button">' +
      (toCall > 0 ? "Call " + GC.money(Math.min(toCall, hero.stack)) : "Check") +
      "</button>" +
      '<button class="btn gold" id="he-raise" type="button"' +
      (canRaise ? "" : " disabled") +
      ">Raise " +
      GC.money(raiseTo) +
      "</button></div>" +
      (canRaise
        ? '<div class="raise-box"><input id="he-slider" type="range" min="' +
          minRaiseTo +
          '" max="' +
          maxRaiseTo +
          '" value="' +
          raiseTo +
          '"><div class="quick-row">' +
          '<button class="quick" data-raise="min" type="button">Min</button>' +
          '<button class="quick" data-raise="half" type="button">½ Pot</button>' +
          '<button class="quick" data-raise="pot" type="button">Pot</button>' +
          '<button class="quick" data-raise="allin" type="button">All-In</button>' +
          "</div></div>"
        : "")
    );
  }

  function render() {
    if (!root) return;
    if (!game) {
      root.innerHTML =
        '<div class="hero"><h1>Texas Hold \'Em</h1><p>Five-handed cash table. Four unique opponents, blinds, and full showdowns.</p></div>' +
        '<div class="panel"><h3>Select stakes</h3><div class="stakes">' +
        STAKES.map(
          (s, i) =>
            '<button class="btn gold" data-stake="' +
            i +
            '" type="button">' +
            GC.money(s.sb) +
            "/" +
            GC.money(s.bb) +
            "</button>"
        ).join("") +
        '</div><p class="muted small">Buy-in comes from your shared bankroll and returns when you leave the table.</p></div>';
      root.querySelectorAll("[data-stake]").forEach((btn) => {
        btn.addEventListener("click", () => sit(Number(btn.getAttribute("data-stake"))));
      });
      return;
    }
    const g = game;
    const hero = g.players[0];
    root.innerHTML =
      '<div class="felt holdem-table">' +
      '<div class="pace-row">' +
      '<span class="small">' +
      GC.money(g.sb) +
      "/" +
      GC.money(g.bb) +
      '</span><button class="btn" id="he-pace" type="button">Pace: ' +
      (pace === "fast" ? "Fast" : "Relaxed") +
      '</button><button class="btn" id="he-new" type="button">New Table</button>' +
      '<button class="btn" id="he-leave" type="button">Leave</button></div>' +
      '<div class="opp-row">' +
      seatHTML(g.players[1], g) +
      seatHTML(g.players[2], g) +
      "</div>" +
      '<div class="board-wrap"><div class="pot-line">Pot ' +
      GC.money(g.pot) +
      '</div><div class="cards">' +
      GC.cardsHTML(g.board, { deal: true }) +
      "</div></div>" +
      '<div class="opp-row">' +
      seatHTML(g.players[3], g) +
      seatHTML(g.players[4], g) +
      "</div>" +
      '<div class="player-zone seat' +
      (g.toAct === 0 && g.phase === "betting" ? " active" : "") +
      '"><div class="who"><span class="name">🂡 You ' +
      (g.dealer === 0 ? '<span class="dealer-btn">D</span>' : "") +
      '</span><span class="stack">' +
      GC.money(hero.stack) +
      '</span></div><div class="cards">' +
      GC.cardsHTML(hero.hole, { lg: true, deal: true }) +
      '</div><div class="helper">' +
      (helperText() || "Your hand") +
      "</div></div>" +
      '<div class="banner">' +
      g.message +
      "</div>" +
      (g.phase === "hand-over" ? showdownHTML(g) : "") +
      "</div>" +
      '<div class="action-dock controls">' +
      controlsHTML(g) +
      "</div>";

    const leave = root.querySelector("#he-leave");
    if (leave)
      leave.addEventListener("click", () => {
        leaveTable();
        render();
      });
    const paceBtn = root.querySelector("#he-pace");
    if (paceBtn)
      paceBtn.addEventListener("click", () => {
        pace = pace === "fast" ? "relaxed" : "fast";
        render();
      });
    const neu = root.querySelector("#he-new");
    if (neu)
      neu.addEventListener("click", () => {
        const stakeIdx = game ? game.stakeIdx : lastStake;
        leaveTable();
        sit(stakeIdx);
      });
    const next = root.querySelector("#he-next");
    if (next) next.addEventListener("click", startHand);
    const rb = root.querySelector("#he-rebuy");
    if (rb) rb.addEventListener("click", rebuySeat);
    const fold = root.querySelector("#he-fold");
    if (fold) fold.addEventListener("click", () => heroAct("fold"));
    const call = root.querySelector("#he-call");
    if (call)
      call.addEventListener("click", () => {
        const toCall = g.currentBet - hero.bet;
        heroAct(toCall > 0 ? "call" : "check");
      });
    const raise = root.querySelector("#he-raise");
    if (raise) raise.addEventListener("click", () => heroAct("raise", g.raiseTo));
    const slider = root.querySelector("#he-slider");
    if (slider)
      slider.addEventListener("input", () => {
        g.raiseTo = Number(slider.value);
        const btn = root.querySelector("#he-raise");
        if (btn) btn.textContent = "Raise " + GC.money(g.raiseTo);
      });
    root.querySelectorAll("[data-raise]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const heroP = g.players[0];
        const minRaiseTo = Math.min(heroP.bet + heroP.stack, g.currentBet + g.minRaise);
        const maxRaiseTo = heroP.bet + heroP.stack;
        const toCall = g.currentBet - heroP.bet;
        let val = minRaiseTo;
        if (btn.getAttribute("data-raise") === "half") val = g.currentBet + Math.max(g.minRaise, Math.round((g.pot + toCall) / 2));
        if (btn.getAttribute("data-raise") === "pot") val = g.currentBet + Math.max(g.minRaise, g.pot + toCall);
        if (btn.getAttribute("data-raise") === "allin") val = maxRaiseTo;
        g.raiseTo = Math.max(minRaiseTo, Math.min(maxRaiseTo, val));
        render();
      });
    });
  }

  function mount(el) {
    root = el;
    render();
  }

  function unmount() {
    if (game) leaveTable();
    clearTimeout(timer);
    root = null;
  }

  global.GCHoldem = {
    mount,
    unmount,
    _game: () => game,
    _act: heroAct,
    _start: startHand,
    _pace: () => pace,
  };
})(window);
