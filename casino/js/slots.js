(function (global) {
  "use strict";
  const GC = global.GC;

  const MACHINES = [
    {
      id: "classic",
      name: "Classic 777 Vegas",
      blurb: "3-reel, 5-payline classic. Cherries, bars, and a 2x wild.",
      icon: "7️⃣",
      theme: "classic",
      reels: 3,
      rows: 3,
      lines: [
        [1, 1, 1],
        [0, 0, 0],
        [2, 2, 2],
        [0, 1, 2],
        [2, 1, 0],
      ],
      symbols: {
        seven: { icon: "7️⃣", name: "Red 7" },
        bar3: { icon: "BAR", name: "Triple Bar" },
        bar2: { icon: "BAR", name: "Double Bar" },
        bell: { icon: "🔔", name: "Bell" },
        cherry: { icon: "🍒", name: "Cherry" },
        diamond: { icon: "💎", name: "Diamond" },
        wild: { icon: "2×", name: "2x Wild" },
      },
      strips: [
        ["cherry", "bell", "bar2", "diamond", "seven", "cherry", "bar3", "bell", "wild", "cherry", "bar2", "diamond", "bell", "seven", "cherry", "bar3"],
        ["bell", "cherry", "diamond", "bar3", "seven", "bell", "bar2", "cherry", "wild", "diamond", "bar3", "bell", "cherry", "seven", "bar2", "diamond"],
        ["diamond", "bar2", "cherry", "bell", "seven", "bar3", "cherry", "diamond", "wild", "bell", "bar2", "cherry", "seven", "bar3", "bell", "diamond"],
      ],
      pay: {
        seven: [0, 0, 50],
        bar3: [0, 0, 25],
        bar2: [0, 0, 15],
        diamond: [0, 0, 20],
        bell: [0, 0, 10],
        cherry: [0, 2, 8],
        wild: [0, 0, 80],
      },
      wild: "wild",
      signature: "seven",
      frenzyCombo: "3+ Wilds or 3 Red 7s",
      feature: "classic",
    },
    {
      id: "valhalla",
      name: "Valhalla Riches",
      blurb: "Norse 5-reel. Odin wilds and Yggdrasil scatters unlock 8 free spins.",
      icon: "ᛟ",
      theme: "valhalla",
      reels: 5,
      rows: 3,
      lines: tenLines(),
      symbols: {
        rune: { icon: "ᚱ", name: "Rune" },
        hammer: { icon: "🔨", name: "Mjölnir" },
        valk: { icon: "🛡️", name: "Valkyrie" },
        raven: { icon: "🐦‍⬛", name: "Raven" },
        ship: { icon: "⛵", name: "Longship" },
        odin: { icon: "👁️", name: "Odin Wild" },
        tree: { icon: "🌳", name: "Yggdrasil" },
      },
      strips: norseStrips(),
      pay: {
        rune: [0, 0, 4, 10, 20],
        hammer: [0, 0, 6, 15, 40],
        valk: [0, 0, 8, 20, 50],
        raven: [0, 0, 10, 25, 80],
        ship: [0, 0, 12, 30, 100],
        odin: [0, 0, 20, 60, 200],
        tree: [0, 0, 2, 10, 40],
      },
      wild: "odin",
      scatter: "tree",
      signature: "ship",
      frenzyCombo: "3+ Odin Wilds, 3+ Yggdrasil, or 3+ Longships",
      feature: "valhalla",
    },
    {
      id: "pharaoh",
      name: "Pharaoh's Gold",
      blurb: "Egyptian 5-reel. Expanding Pyramid wilds and Gold Tomb bonus spins.",
      icon: "𓂀",
      theme: "pharaoh",
      reels: 5,
      rows: 3,
      lines: tenLines(),
      symbols: {
        scarab: { icon: "🪲", name: "Scarab" },
        ankh: { icon: "☥", name: "Ankh" },
        eye: { icon: "𓂀", name: "Eye of Horus" },
        anubis: { icon: "🐺", name: "Anubis" },
        cleo: { icon: "👑", name: "Cleopatra" },
        pyramid: { icon: "🔺", name: "Pyramid Wild" },
        tomb: { icon: "🏺", name: "Gold Tomb" },
      },
      strips: egyptStrips(),
      pay: {
        scarab: [0, 0, 4, 10, 22],
        ankh: [0, 0, 6, 14, 36],
        eye: [0, 0, 8, 18, 48],
        anubis: [0, 0, 10, 24, 70],
        cleo: [0, 0, 14, 36, 120],
        pyramid: [0, 0, 20, 50, 180],
        tomb: [0, 0, 2, 8, 30],
      },
      wild: "pyramid",
      scatter: "tomb",
      signature: "cleo",
      frenzyCombo: "3+ Pyramid Wilds, 3+ Gold Tombs, or 3+ Cleopatras",
      feature: "pharaoh",
    },
    {
      id: "neon",
      name: "Neon Midnight",
      blurb: "Retro Vegas neon. Diamond wilds and free re-spins on winning streaks.",
      icon: "💜",
      theme: "neon",
      reels: 5,
      rows: 3,
      lines: tenLines(),
      symbols: {
        dice: { icon: "🎲", name: "Dice" },
        heart: { icon: "💖", name: "Neon Heart" },
        car: { icon: "🏎️", name: "Sports Car" },
        drink: { icon: "🍸", name: "Cocktail" },
        seven: { icon: "7️⃣", name: "Neon 7" },
        diamond: { icon: "💎", name: "Diamond Wild" },
      },
      strips: neonStrips(),
      pay: {
        dice: [0, 0, 4, 10, 20],
        heart: [0, 0, 6, 14, 32],
        drink: [0, 0, 8, 18, 44],
        car: [0, 0, 12, 28, 80],
        seven: [0, 0, 16, 40, 140],
        diamond: [0, 0, 20, 60, 200],
      },
      wild: "diamond",
      signature: "seven",
      frenzyCombo: "3+ Diamond Wilds or 3+ Neon 7s",
      feature: "neon",
    },
    {
      id: "saloon",
      name: "High-Noon Saloon",
      blurb: "Wild West 5-reel. Sticky Wanted-Poster wilds during Free Spins.",
      icon: "🤠",
      theme: "saloon",
      reels: 5,
      rows: 3,
      lines: tenLines(),
      symbols: {
        cactus: { icon: "🌵", name: "Cactus" },
        shoe: { icon: "🧲", name: "Horseshoe" },
        hat: { icon: "🤠", name: "Cowboy Hat" },
        gold: { icon: "🟨", name: "Gold Bars" },
        badge: { icon: "⭐", name: "Sheriff Badge" },
        poster: { icon: "📜", name: "Wanted Wild" },
        gun: { icon: "🔫", name: "Scatter" },
      },
      strips: westStrips(),
      pay: {
        cactus: [0, 0, 4, 8, 18],
        shoe: [0, 0, 6, 12, 28],
        hat: [0, 0, 8, 16, 40],
        gold: [0, 0, 12, 26, 70],
        badge: [0, 0, 16, 40, 120],
        poster: [0, 0, 20, 50, 160],
        gun: [0, 0, 2, 8, 25],
      },
      wild: "poster",
      scatter: "gun",
      signature: "badge",
      frenzyCombo: "3+ Wanted Wilds, 3+ Scatters, or 3+ Sheriff Badges",
      feature: "saloon",
    },
  ];

  function tenLines() {
    return [
      [1, 1, 1, 1, 1],
      [0, 0, 0, 0, 0],
      [2, 2, 2, 2, 2],
      [0, 1, 2, 1, 0],
      [2, 1, 0, 1, 2],
      [0, 0, 1, 2, 2],
      [2, 2, 1, 0, 0],
      [1, 0, 0, 0, 1],
      [1, 2, 2, 2, 1],
      [0, 1, 1, 1, 0],
    ];
  }

  function fillStrip(base, extras) {
    const s = base.slice();
    extras.forEach((x) => s.push(x));
    while (s.length < 24) s.push(base[s.length % base.length]);
    return s;
  }
  function norseStrips() {
    const b = ["rune", "hammer", "valk", "raven", "ship", "rune", "hammer", "valk"];
    return [0, 1, 2, 3, 4].map((i) => fillStrip(b, i % 2 ? ["odin", "tree", "raven"] : ["tree", "ship", "odin"]));
  }
  function egyptStrips() {
    const b = ["scarab", "ankh", "eye", "anubis", "cleo", "scarab", "ankh"];
    return [0, 1, 2, 3, 4].map((i) => fillStrip(b, i === 2 ? ["pyramid", "tomb", "eye"] : ["tomb", "pyramid", "cleo"]));
  }
  function neonStrips() {
    const b = ["dice", "heart", "drink", "car", "seven", "dice", "heart"];
    return [0, 1, 2, 3, 4].map(() => fillStrip(b, ["diamond", "car", "seven"]));
  }
  function westStrips() {
    const b = ["cactus", "shoe", "hat", "gold", "badge", "cactus", "hat"];
    return [0, 1, 2, 3, 4].map((i) => fillStrip(b, i % 2 ? ["poster", "gun", "gold"] : ["gun", "poster", "badge"]));
  }

  let root = null;
  let current = null;
  let bet = 10;
  let auto = false;
  let spinning = false;
  let grid = [];
  let winCells = {};
  let message = "Choose a machine.";
  let freeSpins = 0;
  let freeMult = 1;
  let sticky = {};
  let streak = 0;
  let tombBonus = 0;
  let lastWin = 0;
  let frenzyActive = false;
  let frenzyLeft = 0;
  let frenzyTotal = 0;
  let frenzyBanner = "";
  let lastFrenzyReason = "";

  function machine() {
    return MACHINES.find((m) => m.id === current);
  }

  function randStop(strip) {
    return Math.floor(Math.random() * strip.length);
  }

  function viewFromStops(m, stops) {
    const g = [];
    for (let r = 0; r < m.reels; r++) {
      const col = [];
      for (let row = 0; row < m.rows; row++) {
        const idx = (stops[r] + row) % m.strips[r].length;
        col.push(m.strips[r][idx]);
      }
      g.push(col);
    }
    return g;
  }

  function applyFeatures(m, g) {
    if (m.feature === "pharaoh") {
      for (let r = 0; r < m.reels; r++) {
        if (g[r].indexOf(m.wild) !== -1) g[r] = [m.wild, m.wild, m.wild];
      }
    }
    if (m.feature === "saloon" && freeSpins > 0) {
      Object.keys(sticky).forEach((key) => {
        const [c, row] = key.split(",").map(Number);
        g[c][row] = m.wild;
      });
      for (let c = 0; c < m.reels; c++)
        for (let row = 0; row < m.rows; row++) if (g[c][row] === m.wild) sticky[c + "," + row] = true;
    }
    return g;
  }

  function countScatter(m, g) {
    if (!m.scatter) return 0;
    let n = 0;
    g.forEach((col) => col.forEach((s) => {
      if (s === m.scatter) n += 1;
    }));
    return n;
  }

  function evalLine(m, g, line) {
    const seq = line.map((row, reel) => g[reel][row]);
    let target = null;
    let count = 0;
    let wilds = 0;
    for (let i = 0; i < seq.length; i++) {
      const s = seq[i];
      if (s === m.scatter) break;
      if (s === m.wild) {
        wilds += 1;
        count += 1;
        continue;
      }
      if (!target) target = s;
      if (s === target) count += 1;
      else break;
    }
    if (!target) target = m.wild;
    const pays = m.pay[target] || [];
    let mult = pays[count - 1] || 0;
    if (m.feature === "classic" && seq.indexOf(m.wild) !== -1 && mult) mult *= 2;
    return { count, target, mult, seq };
  }

  function evaluate(m, g) {
    const wins = [];
    let total = 0;
    winCells = {};
    m.lines.forEach((line, li) => {
      const ev = evalLine(m, g, line);
      if (ev.mult > 0) {
        const amount = ev.mult * bet * (freeSpins > 0 ? freeMult : 1) * (tombBonus > 0 ? 2 : 1) * (frenzyActive ? 3 : 1);
        total += amount;
        wins.push({ line: li, amount, target: ev.target, count: ev.count });
        for (let r = 0; r < ev.count; r++) winCells[r + "," + line[r]] = true;
      }
    });
    const sc = countScatter(m, g);
    if (m.scatter && sc >= 3) {
      const scatterPay = (m.pay[m.scatter][sc - 1] || 0) * bet * (frenzyActive ? 3 : 1);
      total += scatterPay;
      wins.push({ line: -1, amount: scatterPay, target: m.scatter, count: sc });
    }
    return { wins, total, scatter: sc };
  }

  function idleGrid(m) {
    const stops = m.strips.map(randStop);
    return viewFromStops(m, stops);
  }

  function spin() {
    const m = machine();
    if (!m || spinning) return;
    const free = freeSpins > 0 || tombBonus > 0 || frenzyLeft > 0;
    if (!free) {
      if (!GC.takeBet(bet)) {
        GC.toast("Not enough bankroll.");
        auto = false;
        return;
      }
    } else if (frenzyLeft > 0) frenzyLeft -= 1;
    else if (freeSpins > 0) freeSpins -= 1;
    else if (tombBonus > 0) tombBonus -= 1;
    const frenzySpin = frenzyActive && frenzyLeft >= 0;
    spinning = true;
    lastWin = 0;
    winCells = {};
    message = frenzySpin ? "Frenzy spin…" : free ? "Bonus spin…" : "Spinning…";
    GC.AudioFX.spin();
    render();
    const stops = m.strips.map(randStop);
    const finalGrid = applyFeatures(m, boostFrenzyWilds(m, viewFromStops(m, stops)));
    animateReels(m, finalGrid, () => {
      grid = finalGrid;
      const result = evaluate(m, grid);
      lastWin = result.total;
      if (result.total) {
        GC.addBankroll(result.total);
        GC.AudioFX.win();
      }
      handleBonus(m, result);
      updateFrenzy(m, result);
      const stake = free ? 0 : bet;
      const net = result.total - stake;
      GC.recordPlay("slots", net, result.total);
      if (result.total >= bet * 40) GC.AudioFX.jackpot();
      message = result.total
        ? "Win " + GC.money(result.total) + " · " + result.wins.length + " line" + (result.wins.length === 1 ? "" : "s")
        : "No win.";
      if (frenzySpin) {
        frenzyTotal += result.total;
        message = "Frenzy win " + GC.money(result.total) + " · total " + GC.money(frenzyTotal);
      }
      if (freeSpins) message += " · Free spins left: " + freeSpins + " (" + freeMult + "x)";
      if (tombBonus) message += " · Tomb spins left: " + tombBonus;
      if (frenzySpin && frenzyLeft <= 0) endFrenzy();
      spinning = false;
      render();
      if (auto || freeSpins || tombBonus || frenzyLeft > 0) {
        setTimeout(() => {
          if (auto || freeSpins || tombBonus || frenzyLeft > 0) spin();
        }, 700);
      }
    });
  }

  function boostFrenzyWilds(m, g) {
    if (!frenzyActive) return g;
    for (let c = 0; c < m.reels; c++) {
      for (let row = 0; row < m.rows; row++) {
        if (g[c][row] === m.scatter) continue;
        if (Math.random() < 0.22) g[c][row] = m.wild;
      }
    }
    return g;
  }

  function startFrenzy() {
    frenzyActive = true;
    frenzyLeft = 5;
    frenzyTotal = 0;
    frenzyBanner = "RED SCREEN FRENZY — 3X WINS!";
    message = "Red Screen Frenzy! 5 free spins at 3x.";
    GC.AudioFX.frenzy();
    document.body.classList.add("frenzy-mode");
  }

  function endFrenzy() {
    frenzyBanner = "Frenzy Total Win " + GC.money(frenzyTotal);
    message = frenzyBanner;
    frenzyActive = false;
    frenzyLeft = 0;
    document.body.classList.remove("frenzy-mode");
    GC.AudioFX.jackpot();
  }

  function countSymbol(g, key) {
    let n = 0;
    g.forEach((col) =>
      col.forEach((s) => {
        if (s === key) n += 1;
      })
    );
    return n;
  }

  function frenzyComboHit(m, g) {
    if (countSymbol(g, m.wild) >= 3) return "3+ Wilds";
    if (m.scatter && countSymbol(g, m.scatter) >= 3) return "3+ Scatters";
    if (m.signature && countSymbol(g, m.signature) >= 3) return "3+ signature symbols";
    return "";
  }

  function updateFrenzy(m, result) {
    if (frenzyActive) return;
    const combo = frenzyComboHit(m, grid);
    if (combo) {
      lastFrenzyReason = combo;
      startFrenzy();
      return;
    }
    if (result.total > 0 && Math.random() < 0.055) {
      lastFrenzyReason = "Random Surprise Trigger";
      startFrenzy();
    }
  }

  function jackpotAmount(m) {
    const top = Math.max.apply(
      null,
      Object.keys(m.pay).map((k) => {
        const p = m.pay[k];
        return p[p.length - 1] || 0;
      })
    );
    return top * bet * 10;
  }

  function glassArt(theme) {
    if (theme === "classic") {
      return '<svg class="glass-art" viewBox="0 0 360 150" aria-hidden="true"><rect width="360" height="150" fill="none"/><circle cx="48" cy="36" r="16" fill="#ff3b3b" opacity="0.85"/><circle cx="312" cy="36" r="16" fill="#ff3b3b" opacity="0.85"/><text x="48" y="42" text-anchor="middle" fill="#fff" font-size="16" font-weight="700">7</text><text x="312" y="42" text-anchor="middle" fill="#fff" font-size="16" font-weight="700">7</text><rect x="18" y="8" width="324" height="8" rx="4" fill="#d9d9d9" opacity="0.55"/><rect x="18" y="134" width="324" height="8" rx="4" fill="#d9d9d9" opacity="0.45"/></svg>';
    }
    if (theme === "valhalla") {
      return '<svg class="glass-art" viewBox="0 0 360 150" aria-hidden="true"><path d="M180 18 L196 48 L230 48 L204 68 L214 100 L180 80 L146 100 L156 68 L130 48 L164 48 Z" fill="#9ec4e0" opacity="0.35"/><text x="36" y="40" fill="#d7ecff" font-size="22">ᚱ</text><text x="310" y="40" fill="#d7ecff" font-size="22">ᛟ</text><path d="M70 118 Q180 88 290 118" stroke="#9ec4e0" stroke-width="3" fill="none" opacity="0.5"/></svg>';
    }
    if (theme === "pharaoh") {
      return '<svg class="glass-art" viewBox="0 0 360 150" aria-hidden="true"><polygon points="180,16 250,78 110,78" fill="#e0c36a" opacity="0.35"/><ellipse cx="70" cy="40" rx="18" ry="12" fill="#e0c36a" opacity="0.45"/><ellipse cx="290" cy="40" rx="18" ry="12" fill="#e0c36a" opacity="0.45"/><circle cx="180" cy="108" r="16" fill="none" stroke="#ffe08a" stroke-width="3" opacity="0.55"/></svg>';
    }
    if (theme === "neon") {
      return '<svg class="glass-art" viewBox="0 0 360 150" aria-hidden="true"><path d="M40 120 Q70 40 90 120" stroke="#ff4fd8" stroke-width="3" fill="none"/><path d="M270 120 Q300 40 320 120" stroke="#4de1ff" stroke-width="3" fill="none"/><polygon points="180,22 196,50 180,78 164,50" fill="#ff4fd8" opacity="0.7"/><circle cx="180" cy="50" r="28" fill="none" stroke="#4de1ff" stroke-width="2" opacity="0.6"/></svg>';
    }
    return '<svg class="glass-art" viewBox="0 0 360 150" aria-hidden="true"><rect x="24" y="18" width="312" height="54" rx="6" fill="#5a3414" opacity="0.55" stroke="#c4a06a"/><polygon points="180,86 188,104 208,104 192,116 198,136 180,124 162,136 168,116 152,104 172,104" fill="#f0d78c" opacity="0.8"/></svg>';
  }

  function topGlassHTML(m) {
    const feature = frenzyActive
      ? "3x wins · boosted wilds"
      : m.feature === "valhalla"
        ? "Yggdrasil free spins"
        : m.feature === "pharaoh"
          ? "Expanding wilds · Tomb bonus"
          : m.feature === "neon"
            ? "Streak re-spins"
            : m.feature === "saloon"
              ? "Sticky wanted wilds"
              : "2x wild · 5 paylines";
    return (
      '<div class="top-glass ' +
      m.theme +
      '">' +
      glassArt(m.theme) +
      '<div class="glass-copy"><div class="glass-kicker">Grand Casino · Top Glass</div>' +
      '<div class="glass-title">' +
      m.name +
      '</div><div class="jackpot-line"><span>Jackpot <strong>' +
      GC.money(jackpotAmount(m)) +
      "</strong></span><span>" +
      feature +
      "</span></div>" +
      '<div class="frenzy-trigger"><strong>Frenzy Trigger:</strong> ' +
      (m.frenzyCombo || "3+ Wilds") +
      '<span class="surprise-badge">Random Surprise Trigger</span></div></div></div>'
    );
  }

  function handleBonus(m, result) {
    if (m.feature === "valhalla" && result.scatter >= 3) {
      freeSpins += 8;
      freeMult = Math.random() < 0.5 ? 2 : 3;
      message = "Yggdrasil! 8 free spins at " + freeMult + "x";
      GC.AudioFX.jackpot();
    }
    if (m.feature === "pharaoh" && result.scatter >= 3) {
      tombBonus += 6;
      GC.AudioFX.jackpot();
    }
    if (m.feature === "saloon" && result.scatter >= 3) {
      freeSpins += 7;
      sticky = {};
      freeMult = 1;
      GC.AudioFX.jackpot();
    }
    if (m.feature === "neon") {
      if (result.total > 0) {
        streak += 1;
        if (streak >= 2) {
          freeSpins += 1;
          streak = 0;
          GC.toast("Winning streak — free re-spin!");
        }
      } else streak = 0;
    }
    if (freeSpins === 0 && m.feature === "saloon") sticky = {};
    if (freeSpins === 0) freeMult = 1;
  }

  function animateReels(m, finalGrid, done) {
    const reelEls = root ? root.querySelectorAll(".reel") : [];
    let finished = 0;
    m.strips.forEach((strip, i) => {
      const el = reelEls[i];
      if (!el) {
        finished += 1;
        if (finished === m.reels) done();
        return;
      }
      const stripEl = el.querySelector(".reel-strip");
      let ticks = 0;
      const max = 10 + i * 4;
      const iv = setInterval(() => {
        ticks += 1;
        const tmp = [];
        for (let row = 0; row < 3; row++) tmp.push(strip[(Math.floor(Math.random() * strip.length) + row) % strip.length]);
        stripEl.innerHTML = tmp.map((s) => symHTML(m, s, false)).join("");
        if (ticks >= max) {
          clearInterval(iv);
          stripEl.innerHTML = finalGrid[i].map((s, row) => symHTML(m, s, false)).join("");
          finished += 1;
          if (finished === m.reels) done();
        }
      }, 50);
    });
    if (!reelEls.length) done();
  }

  function symHTML(m, key, win) {
    const s = m.symbols[key] || { icon: "?", name: key };
    return '<div class="sym' + (win ? " win" : "") + '" title="' + s.name + '">' + s.icon + "</div>";
  }

  function paytableHTML(m) {
    let rows = Object.keys(m.pay)
      .map((k) => {
        const p = m.pay[k];
        const label = (m.symbols[k] && m.symbols[k].name) || k;
        return "<tr><td>" + label + "</td><td>" + p.filter(Boolean).join(" / ") + " × bet</td></tr>";
      })
      .join("");
    return (
      "<h2>" +
      m.name +
      " Paytable</h2><p class='muted small'>" +
      m.blurb +
      "</p><table class='paytable'>" +
      rows +
      "</table><p class='small muted'>" +
      m.lines.length +
      " paylines. Wins pay left to right.</p><p class='small'>Red Screen Frenzy triggers on <strong>" +
      (m.frenzyCombo || "3+ Wilds") +
      "</strong>, or as a rare Random Surprise on a winning spin. Frenzy awards 5 free spins at 3x with boosted wilds.</p><button class='btn gold block' id='close-modal' type='button'>Close</button>"
    );
  }

  function renderLobby() {
    root.innerHTML =
      '<div class="hero"><h1>Slots Hall</h1><p>Five cabinets. Pick a machine and chase the feature.</p></div><div class="slots-lobby">' +
      MACHINES.map(
        (m) =>
          '<button class="slot-pick" data-machine="' +
          m.id +
          '" type="button"><span class="ico" style="background:#1a1218">' +
          m.icon +
          "</span><span><strong>" +
          m.name +
          '</strong><div class="muted small">' +
          m.blurb +
          "</div></span></button>"
      ).join("") +
      "</div>";
    root.querySelectorAll("[data-machine]").forEach((btn) => {
      btn.addEventListener("click", () => {
        current = btn.getAttribute("data-machine");
        const m = machine();
        grid = idleGrid(m);
        freeSpins = 0;
        tombBonus = 0;
        sticky = {};
        streak = 0;
        frenzyActive = false;
        frenzyLeft = 0;
        frenzyTotal = 0;
        frenzyBanner = "";
        lastFrenzyReason = "";
        document.body.classList.remove("frenzy-mode");
        message = m.name + " ready.";
        render();
      });
    });
  }

  function render() {
    if (!root) return;
    if (!current) {
      renderLobby();
      return;
    }
    const m = machine();
    if (!grid.length) grid = idleGrid(m);
    root.innerHTML =
      '<div class="row" style="justify-content:space-between;margin-bottom:8px">' +
      '<button class="btn" id="sl-back" type="button">Hall</button>' +
      '<button class="btn" id="sl-pay" type="button">Paytable</button></div>' +
      (frenzyActive || frenzyBanner.indexOf("Frenzy Total") === 0
        ? '<div class="frenzy-banner">' + (frenzyActive ? "RED SCREEN FRENZY — 3X WINS!" : frenzyBanner) + "</div>"
        : "") +
      (frenzyActive
        ? '<div class="frenzy-stats"><span>Frenzy spins left: ' +
          frenzyLeft +
          "</span><span>Running total " +
          GC.money(frenzyTotal) +
          "</span></div>"
        : "") +
      '<div class="cabinet ' +
      m.theme +
      '">' +
      topGlassHTML(m) +
      '<div class="reels ' +
      (m.reels === 3 ? "r3" : "r5") +
      '">' +
      grid
        .map(
          (col, c) =>
            '<div class="reel"><div class="reel-strip">' +
            col.map((s, row) => symHTML(m, s, !!winCells[c + "," + row])).join("") +
            "</div></div>"
        )
        .join("") +
      '</div><div class="payline-note">' +
      m.lines.length +
      " paylines · Bet " +
      GC.money(bet) +
      (freeSpins ? " · FREE " + freeSpins : "") +
      (tombBonus ? " · TOMB " + tombBonus : "") +
      (frenzyActive ? " · FRENZY " + frenzyLeft : "") +
      "</div></div>" +
      '<div class="banner">' +
      message +
      "</div>" +
      '<div class="action-dock"><div class="chip-row">' +
      [5, 10, 25, 50, 100]
        .map((v) => '<button class="chip c' + (v === 5 ? 5 : v === 10 ? 10 : v === 25 ? 25 : v === 50 ? 100 : 500) + (bet === v ? " sel" : "") + '" data-bet="' + v + '" type="button">$' + v + "</button>")
        .join("") +
      "</div>" +
      '<div class="ctrl-3">' +
      '<button class="btn" id="sl-auto" type="button">' +
      (auto ? "Auto On" : "Auto Spin") +
      "</button>" +
      '<button class="btn gold" id="sl-spin" type="button" style="grid-column:span 2">Spin</button></div></div>';

    root.querySelector("#sl-back").onclick = () => {
      auto = false;
      current = null;
      frenzyActive = false;
      frenzyLeft = 0;
      document.body.classList.remove("frenzy-mode");
      render();
    };
    root.querySelector("#sl-pay").onclick = () => {
      GC.openModal(paytableHTML(m));
      const close = document.getElementById("close-modal");
      if (close) close.onclick = GC.closeModal;
    };
    root.querySelectorAll("[data-bet]").forEach((btn) => {
      btn.onclick = () => {
        if (spinning || freeSpins || tombBonus || frenzyLeft > 0) return;
        bet = Number(btn.getAttribute("data-bet"));
        render();
      };
    });
    root.querySelector("#sl-auto").onclick = () => {
      auto = !auto;
      render();
      if (auto && !spinning) spin();
    };
    root.querySelector("#sl-spin").onclick = () => spin();
  }

  function mount(el) {
    root = el;
    render();
  }
  function unmount() {
    auto = false;
    frenzyActive = false;
    frenzyLeft = 0;
    document.body.classList.remove("frenzy-mode");
    root = null;
  }

  global.GCSlots = {
    mount,
    unmount,
    MACHINES,
    _spin: spin,
    _pick: (id) => {
      current = id;
      render();
    },
    _state: () => ({ frenzyActive, frenzyLeft, frenzyTotal, spinning, lastFrenzyReason }),
    _forceFrenzy: () => {
      startFrenzy();
      render();
    },
  };
})(window);
