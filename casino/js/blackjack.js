(function (global) {
  "use strict";
  const GC = global.GC;

  let root = null;
  let shoe = [];
  let chip = 25;
  let bet = 0;
  let lastBet = 0;
  let dealer = [];
  let hands = [];
  let active = 0;
  let phase = "bet"; // bet, insurance, play, dealer, done
  let message = "Place your bet.";
  let banner = "";
  let bannerCls = "";
  let hideHole = true;
  let insuranceBet = 0;
  const DEALERS = [
    { name: "Elena Vance", file: "dealer_1.webp" },
    { name: "Marcus Cole", file: "dealer_2.webp" },
    { name: "Sora Takahashi", file: "dealer_3.webp" },
    { name: "Victor Alvarez", file: "dealer_4.webp" },
    { name: "Claire Beaumont", file: "dealer_5.webp" },
    { name: "Arthur Sterling", file: "dealer_6.webp" },
  ];
  let dealerIdx = Math.floor(Math.random() * DEALERS.length);
  let dealerMotion = "";
  let dealerPose = "idle";
  let dealerQuip = "";
  let dealTimer = null;

  function dealerId() {
    return DEALERS[dealerIdx].file.replace(".webp", "");
  }

  function preloadDealer() {
    const id = dealerId();
    [id + ".webp", id + "_deal.webp", id + "_happy.webp", id + "_bust.webp"].forEach((f) => {
      const img = new Image();
      img.src = "./art/portraits/" + f;
    });
  }

  function markDeal() {
    dealerMotion = "dealer-deal";
    dealerPose = "deal";
    clearTimeout(dealTimer);
    dealTimer = setTimeout(() => {
      if (dealerPose === "deal") {
        dealerPose = "idle";
        dealerMotion = "";
        if (root) render();
      }
    }, 600);
  }

  function setDealerReact(kind, quip) {
    dealerMotion = kind;
    dealerQuip = quip;
    dealerPose = kind === "react-bust" ? "bust" : "happy";
    clearTimeout(dealTimer);
  }

  function dealerFrameHTML(pit) {
    const id = pit.file.replace(".webp", "");
    const frames = [
      ["idle", pit.file],
      ["deal", id + "_deal.webp"],
      ["happy", id + "_happy.webp"],
      ["bust", id + "_bust.webp"],
    ];
    return (
      '<div class="portrait-frame dealer-frame" data-pose="' +
      dealerPose +
      '">' +
      frames
        .map(
          (fr) =>
            '<img class="pose' +
            (dealerPose === fr[0] ? " on" : "") +
            '" src="./art/portraits/' +
            fr[1] +
            '" alt="' +
            (fr[0] === "idle" ? pit.name : "") +
            '">'
        )
        .join("") +
      "</div>"
    );
  }

  function pickQuip(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function pickDealer(forceNew) {
    if (!forceNew) return;
    let next = Math.floor(Math.random() * DEALERS.length);
    if (DEALERS.length > 1) {
      while (next === dealerIdx) next = Math.floor(Math.random() * DEALERS.length);
    }
    dealerIdx = next;
    dealerPose = "idle";
    dealerQuip = "";
    preloadDealer();
  }

  function ensureShoe() {
    if (shoe.length < 75) {
      shoe = GC.shuffle(GC.makeDeck(6));
    }
  }

  function draw() {
    ensureShoe();
    GC.AudioFX.deal();
    markDeal();
    return shoe.pop();
  }

  function bjValue(cards) {
    let total = 0;
    let aces = 0;
    cards.forEach((c) => {
      if (c.r === 1) {
        aces += 1;
        total += 11;
      } else total += Math.min(10, c.r);
    });
    let soft = false;
    while (total > 21 && aces) {
      total -= 10;
      aces -= 1;
    }
    if (aces && total <= 21) soft = true;
    return { total, soft, bust: total > 21 };
  }

  function totalText(cards) {
    const v = bjValue(cards);
    if (!cards.length) return "";
    if (v.soft && v.total !== 21) return v.total - 10 + " / " + v.total;
    return String(v.total);
  }

  function isBlackjack(cards) {
    return cards.length === 2 && bjValue(cards).total === 21;
  }

  function current() {
    return hands[active];
  }

  function placeChip() {
    if (phase !== "bet") return;
    if (!GC.canAfford(bet + chip)) {
      GC.toast("Not enough bankroll.");
      return;
    }
    bet += chip;
    GC.AudioFX.chip();
    render();
  }

  function clearBet() {
    if (phase !== "bet") return;
    bet = 0;
    render();
  }

  function rebet() {
    if (phase !== "bet") return;
    if (!lastBet) return;
    if (!GC.canAfford(lastBet)) {
      GC.toast("Not enough bankroll to rebet.");
      return;
    }
    bet = lastBet;
    render();
  }

  function deal() {
    if (phase !== "bet") return;
    if (bet < 5) {
      GC.toast("Minimum bet is $5.");
      return;
    }
    if (!GC.takeBet(bet)) {
      GC.toast("Not enough bankroll.");
      return;
    }
    lastBet = bet;
    dealer = [draw(), draw()];
    hands = [{ cards: [draw(), draw()], bet: bet, done: false, doubled: false, split: false, result: "" }];
    active = 0;
    hideHole = true;
    insuranceBet = 0;
    banner = "";
    bannerCls = "";
    dealerQuip = "";
    dealerPose = "deal";
    if (dealer[0].r === 1) {
      phase = "insurance";
      message = "Dealer shows an Ace. Insurance?";
      render();
      return;
    }
    afterInsurance();
  }

  function takeInsurance(yes) {
    if (phase !== "insurance") return;
    if (yes) {
      const ins = Math.floor(hands[0].bet / 2);
      if (ins > 0 && GC.takeBet(ins)) {
        insuranceBet = ins;
        GC.AudioFX.chip();
      } else {
        GC.toast("Not enough for insurance.");
      }
    }
    afterInsurance();
  }

  function afterInsurance() {
    const dealerBJ = isBlackjack(dealer);
    const playerBJ = isBlackjack(hands[0].cards);
    if (dealerBJ || playerBJ) {
      hideHole = false;
      settleNaturals(dealerBJ, playerBJ);
      return;
    }
    phase = "play";
    message = "Your move.";
    render();
  }

  function settleNaturals(dealerBJ, playerBJ) {
    let payout = 0;
    let net = 0;
    if (insuranceBet) {
      if (dealerBJ) payout += insuranceBet * 3;
      net += dealerBJ ? insuranceBet * 2 : -insuranceBet;
    }
    if (playerBJ && dealerBJ) {
      payout += hands[0].bet;
      banner = "Push — both Blackjack.";
      bannerCls = "push";
    } else if (playerBJ) {
      const win = Math.floor(hands[0].bet * 2.5);
      payout += win;
      net += Math.floor(hands[0].bet * 1.5);
      banner = "Blackjack! Pays 3:2  +" + GC.money(Math.floor(hands[0].bet * 1.5));
      bannerCls = "win";
      setDealerReact("react-win", "Blackjack pays 3:2.");
    } else {
      net -= hands[0].bet;
      banner = "Dealer Blackjack.";
      bannerCls = "lose";
      setDealerReact("react-lose", "Twenty-one.");
    }
    if (playerBJ && dealerBJ) setDealerReact("react-lose", "Push. Both blackjack.");
    if (payout) GC.addBankroll(payout);
    GC.recordPlay("blackjack", net, Math.max(0, net));
    if (net > 0) GC.AudioFX.win();
    else if (net < 0) GC.AudioFX.lose();
    phase = "done";
    message = banner;
    bet = 0;
    render();
  }

  function canDouble() {
    const h = current();
    return phase === "play" && h && h.cards.length === 2 && GC.canAfford(h.bet);
  }

  function canSplit() {
    const h = current();
    if (phase !== "play" || !h || hands.length !== 1 || h.cards.length !== 2) return false;
    const a = h.cards[0].r === 1 ? 1 : Math.min(10, h.cards[0].r);
    const b = h.cards[1].r === 1 ? 1 : Math.min(10, h.cards[1].r);
    return a === b && GC.canAfford(h.bet);
  }

  function hit() {
    if (phase !== "play") return;
    const h = current();
    h.cards.push(draw());
    const v = bjValue(h.cards);
    if (v.bust || v.total === 21) {
      h.done = true;
      advance();
    } else render();
  }

  function stand() {
    if (phase !== "play") return;
    current().done = true;
    advance();
  }

  function doubleDown() {
    if (!canDouble()) return;
    const h = current();
    if (!GC.takeBet(h.bet)) return;
    h.bet *= 2;
    h.doubled = true;
    h.cards.push(draw());
    h.done = true;
    advance();
  }

  function split() {
    if (!canSplit()) return;
    const h = hands[0];
    if (!GC.takeBet(h.bet)) return;
    const c1 = h.cards[0];
    const c2 = h.cards[1];
    hands = [
      { cards: [c1, draw()], bet: h.bet, done: false, doubled: false, split: true, result: "" },
      { cards: [c2, draw()], bet: h.bet, done: false, doubled: false, split: true, result: "" },
    ];
    active = 0;
    if (c1.r === 1) {
      hands[0].done = true;
      hands[1].done = true;
      advance();
      return;
    }
    message = "Playing split hand 1.";
    render();
  }

  function advance() {
    while (active < hands.length && hands[active].done) active += 1;
    if (active < hands.length) {
      message = hands.length > 1 ? "Playing split hand " + (active + 1) + "." : "Your move.";
      render();
      return;
    }
    playDealer();
  }

  function playDealer() {
    phase = "dealer";
    hideHole = false;
    const anyLive = hands.some((h) => !bjValue(h.cards).bust);
    if (anyLive) {
      while (bjValue(dealer).total < 17) dealer.push(draw());
    }
    settle();
  }

  function settle() {
    hideHole = false;
    const d = bjValue(dealer);
    let payout = 0;
    let net = 0;
    if (insuranceBet) {
      net -= insuranceBet;
    }
    const lines = [];
    hands.forEach((h, i) => {
      const v = bjValue(h.cards);
      const label = hands.length > 1 ? "Hand " + (i + 1) + ": " : "";
      if (v.bust) {
        h.result = "Bust";
        net -= h.bet;
        lines.push(label + "Bust");
      } else if (d.bust || v.total > d.total) {
        h.result = "Win";
        payout += h.bet * 2;
        net += h.bet;
        lines.push(label + "Win +" + GC.money(h.bet));
      } else if (v.total < d.total) {
        h.result = "Lose";
        net -= h.bet;
        lines.push(label + "Lose");
      } else {
        h.result = "Push";
        payout += h.bet;
        lines.push(label + "Push");
      }
    });
    if (payout) GC.addBankroll(payout);
    const winAmt = Math.max(0, net);
    GC.recordPlay("blackjack", net, winAmt);
    if (d.bust) setDealerReact("react-bust", pickQuip(["Too many — you got me.", "Dealer busts!"]));
    else if (net > 0) setDealerReact("react-win", pickQuip(["Nice hand!", "Well played."]));
    else if (net < 0) setDealerReact("react-lose", pickQuip(["House takes it.", "Tough break."]));
    else setDealerReact("react-lose", "Push.");
    if (net > 0) {
      bannerCls = "win";
      GC.AudioFX.win();
    } else if (net < 0) {
      bannerCls = "lose";
      GC.AudioFX.lose();
    } else bannerCls = "push";
    banner = lines.join(" · ") + (d.bust ? " — Dealer busts." : " — Dealer " + d.total + ".");
    message = banner;
    phase = "done";
    bet = 0;
    render();
  }

  function newRound() {
    phase = "bet";
    dealer = [];
    hands = [];
    hideHole = true;
    insuranceBet = 0;
    banner = "";
    dealerMotion = "";
    dealerPose = "idle";
    dealerQuip = "";
    message = "Place your bet.";
    render();
  }

  function render() {
    if (!root) return;
    const dShow = dealer.length
      ? hideHole
        ? GC.cardHTML(dealer[0], { lg: true, deal: true }) + GC.cardHTML(null, { lg: true, back: true })
        : GC.cardsHTML(dealer, { lg: true })
      : "";
    const dTotal = dealer.length ? (hideHole ? totalText([dealer[0]]) : totalText(dealer)) : "";
    const pit = DEALERS[dealerIdx];
    root.innerHTML =
      '<div class="felt">' +
      '<div class="bj-head"><div class="rules-print" style="margin:0">Blackjack pays 3:2 · Dealer stands on all 17s · 6-deck shoe</div>' +
      '<button class="btn" id="bj-new-dealer" type="button">New Dealer</button></div>' +
      '<div class="bj-dealer' +
      (dealerMotion ? " " + dealerMotion : "") +
      '">' +
      dealerFrameHTML(pit) +
      '<div class="nameplate">' +
      pit.name +
      " · Dealer</div>" +
      (dealerQuip ? '<div class="quip-pill">' + dealerQuip + "</div>" : "") +
      "</div>" +
      '<div class="cards">' +
      dShow +
      "</div>" +
      (dTotal ? '<div class="center"><span class="total-pill">' + dTotal + "</span></div>" : "") +
      '<div class="bj-hands">' +
      hands
        .map((h, i) => {
          const act = phase === "play" && i === active;
          return (
            '<div class="hand-box' +
            (act ? " active-hand" : "") +
            '"><div class="center muted small">' +
            (hands.length > 1 ? "Hand " + (i + 1) + " · " : "You · ") +
            GC.money(h.bet) +
            (h.result ? " · " + h.result : "") +
            '</div><div class="cards">' +
            GC.cardsHTML(h.cards, { lg: true, deal: true }) +
            '</div><div class="center"><span class="total-pill">' +
            totalText(h.cards) +
            "</span></div></div>"
          );
        })
        .join("") +
      "</div>" +
      (banner ? '<div class="banner ' + bannerCls + '">' + banner + "</div>" : '<div class="banner">' + message + "</div>") +
      "</div>" +
      (phase === "bet"
        ? '<div class="action-dock">' +
          GC.chipButtons(chip) +
          '<div class="center muted">Current bet ' +
          GC.money(bet) +
          "</div>" +
          '<div class="ctrl-3" style="margin-top:8px">' +
          '<button class="btn" id="bj-clear" type="button">Clear</button>' +
          '<button class="btn" id="bj-rebet" type="button">Rebet</button>' +
          '<button class="btn gold" id="bj-deal" type="button">Deal</button></div></div>'
        : "") +
      (phase === "insurance"
        ? '<div class="action-dock"><div class="ctrl-3"><button class="btn" id="bj-ins-no" type="button">No Insurance</button><button class="btn gold" id="bj-ins-yes" type="button">Insurance ' +
          GC.money(Math.floor(hands[0].bet / 2)) +
          "</button></div></div>"
        : "") +
      (phase === "play"
        ? '<div class="action-dock"><div class="ctrl-3">' +
          '<button class="btn good" id="bj-hit" type="button">Hit</button>' +
          '<button class="btn" id="bj-stand" type="button">Stand</button>' +
          '<button class="btn gold" id="bj-double" type="button"' +
          (canDouble() ? "" : " disabled") +
          ">Double</button></div>" +
          '<button class="btn block" id="bj-split" type="button" style="margin-top:6px"' +
          (canSplit() ? "" : " disabled") +
          ">Split</button></div>"
        : "") +
      (phase === "done" ? '<div class="action-dock"><button class="btn gold block" id="bj-next" type="button">Next Hand</button></div>' : "");

    root.querySelectorAll("[data-chip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        chip = Number(btn.getAttribute("data-chip"));
        placeChip();
      });
    });
    const bind = (id, fn) => {
      const el = root.querySelector(id);
      if (el) el.addEventListener("click", fn);
    };
    bind("#bj-clear", clearBet);
    bind("#bj-rebet", rebet);
    bind("#bj-deal", deal);
    bind("#bj-ins-yes", () => takeInsurance(true));
    bind("#bj-ins-no", () => takeInsurance(false));
    bind("#bj-hit", hit);
    bind("#bj-stand", stand);
    bind("#bj-double", doubleDown);
    bind("#bj-split", split);
    bind("#bj-next", newRound);
    bind("#bj-new-dealer", () => {
      pickDealer(true);
      render();
    });
  }

  function mount(el) {
    root = el;
    dealerIdx = Math.floor(Math.random() * DEALERS.length);
    dealerPose = "idle";
    preloadDealer();
    ensureShoe();
    render();
  }
  function unmount() {
    root = null;
  }

  global.GCBlackjack = { mount, unmount, _deal: deal, _hit: hit, _stand: stand, _state: () => ({ phase, bet, chip, dealer: DEALERS[dealerIdx].name, motion: dealerMotion, pose: dealerPose, quip: dealerQuip }) };
})(window);
