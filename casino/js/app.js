(function (global) {
  "use strict";
  const GC = global.GC;
  const view = document.getElementById("view");
  let screen = "lobby";

  const GAMES = {
    holdem: global.GCHoldem,
    blackjack: global.GCBlackjack,
    craps: global.GCCraps,
    roulette: global.GCRoulette,
    slots: global.GCSlots,
  };

  function setNav(name) {
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-nav") === name);
    });
  }

  function unmountAll() {
    Object.keys(GAMES).forEach((k) => {
      if (GAMES[k] && GAMES[k].unmount) GAMES[k].unmount();
    });
  }

  function lobbyHTML() {
    const vip = GC.vipInfo();
    return (
      '<div class="hero"><h1>Grand Casino</h1><p>Play-money tables. Shared bankroll. VIP rank: ' +
      vip.rank +
      ".</p></div>" +
      '<div class="lobby-grid">' +
      card("holdem", "felt", "🂡", "Texas Hold 'Em", "Five-handed cash game with four distinct AI opponents.") +
      card("blackjack", "felt", "🂫", "Blackjack", "6-deck shoe. Blackjack pays 3:2. Dealer stands on 17.") +
      card("craps", "felt", "🎲", "Craps", "Pass, Don't, Come, Odds, Field, Place, and Hardways.") +
      card("roulette", "rouge", "🎡", "Roulette", "European single-zero wheel with inside and outside bets.") +
      card("slots", "slots", "🎰", "Slots Hall", "Five themed cabinets, paytables, and bonus features.") +
      "</div>" +
      '<p class="muted small center" style="margin-top:12px">For entertainment only. Chips have no cash value.</p>'
    );
  }

  function card(id, thumb, icon, title, blurb) {
    return (
      '<button class="game-card" data-go="' +
      id +
      '" type="button"><span class="thumb ' +
      thumb +
      '">' +
      icon +
      "</span><span><h2>" +
      title +
      "</h2><p>" +
      blurb +
      "</p></span></button>"
    );
  }

  function show(name) {
    unmountAll();
    screen = name;
    setNav(name);
    GC.closeModal();
    if (name === "lobby") {
      view.innerHTML = lobbyHTML();
      view.querySelectorAll("[data-go]").forEach((btn) => {
        btn.addEventListener("click", () => show(btn.getAttribute("data-go")));
      });
    } else if (GAMES[name]) {
      view.innerHTML = "";
      GAMES[name].mount(view);
    }
    view.scrollTop = 0;
    window.scrollTo(0, 0);
  }

  function statsHTML() {
    const s = GC.state.stats;
    const vip = GC.vipInfo();
    const games = [
      ["holdem", "Hold 'Em"],
      ["blackjack", "Blackjack"],
      ["craps", "Craps"],
      ["roulette", "Roulette"],
      ["slots", "Slots"],
    ];
    return (
      "<h2>Stats & VIP Lounge</h2>" +
      '<div class="stat-row"><span>VIP Rank</span><strong>' +
      vip.rank +
      "</strong></div>" +
      '<div class="vip-bar"><span style="width:' +
      vip.pct +
      '%"></span></div>' +
      '<p class="muted small">' +
      (vip.next ? "Progress to " + vip.next + " · " + vip.hands + " plays" : "Highest rank achieved · " + vip.hands + " plays") +
      "</p>" +
      '<div class="stat-grid">' +
      '<div class="stat-row"><span>Hands / spins played</span><strong>' +
      s.hands +
      "</strong></div>" +
      '<div class="stat-row"><span>Biggest single win</span><strong>' +
      GC.money(s.biggestWin) +
      "</strong></div>" +
      games
        .map(
          (g) =>
            '<div class="stat-row"><span>' +
            g[1] +
            " net</span><strong>" +
            GC.money(s.net[g[0]] || 0) +
            "</strong></div>"
        )
        .join("") +
      "</div>" +
      '<button class="btn gold block" id="close-modal" type="button" style="margin-top:10px">Close</button>'
    );
  }

  function bankHTML() {
    return (
      "<h2>Bankroll</h2>" +
      '<p>Current chips: <strong>' +
      GC.money(GC.state.bankroll) +
      "</strong></p>" +
      '<p class="muted small">Play money only. Rebuy anytime — no friction.</p>' +
      '<button class="btn gold block" id="menu-rebuy" type="button">Rebuy +$1,000</button>' +
      '<button class="btn block" id="close-modal" type="button" style="margin-top:8px">Close</button>'
    );
  }

  function bindChrome() {
    document.getElementById("btn-home").addEventListener("click", () => show("lobby"));
    document.getElementById("btn-sound").addEventListener("click", () => {
      GC.state.sound = !GC.state.sound;
      GC.save();
      GC.refreshBankUI();
      if (GC.state.sound) GC.AudioFX.chip();
    });
    document.getElementById("btn-rebuy").addEventListener("click", () => GC.rebuy());
    document.getElementById("btn-stats").addEventListener("click", () => {
      GC.openModal(statsHTML());
      document.getElementById("close-modal").onclick = GC.closeModal;
    });
    function openBank() {
      GC.openModal(bankHTML());
      document.getElementById("close-modal").onclick = GC.closeModal;
      document.getElementById("menu-rebuy").onclick = () => {
        GC.rebuy();
        openBank();
      };
    }
    document.getElementById("btn-bank").addEventListener("click", openBank);
    document.getElementById("modal").addEventListener("click", (e) => {
      if (e.target.id === "modal") GC.closeModal();
    });
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => show(btn.getAttribute("data-nav")));
    });
    document.body.addEventListener(
      "pointerdown",
      () => {
        GC.AudioFX.ensure();
      },
      { once: true }
    );
  }

  function registerSW() {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => {});
  }

  GC.refreshBankUI();
  bindChrome();
  show("lobby");
  registerSW();

  global.GCApp = { show, screen: () => screen };
})(window);
