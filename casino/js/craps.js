(function (global) {
  "use strict";
  const GC = global.GC;

  let root = null;
  let chip = 25;
  let point = 0; // 0 = off
  let dice = [1, 1];
  let rolling = false;
  let history = [];
  let callout = "Come-out roll: Pass Line wins on 7 or 11, loses on 2, 3, or 12. Any other number sets the Point.";
  let tipHidden = false;
  let tutStep = 0;
  let lastLayout = null;
  let chipMeta = {};
  let winZones = [];

  function emptyBets() {
    return {
      pass: 0,
      passOdds: 0,
      dont: 0,
      come: 0,
      dontCome: 0,
      comePts: { 4: 0, 5: 0, 6: 0, 8: 0, 9: 0, 10: 0 },
      dontComePts: { 4: 0, 5: 0, 6: 0, 8: 0, 9: 0, 10: 0 },
      field: 0,
      any7: 0,
      anyCraps: 0,
      place: { 4: 0, 5: 0, 6: 0, 8: 0, 9: 0, 10: 0 },
      hard: { 4: 0, 6: 0, 8: 0, 10: 0 },
    };
  }

  let bets = emptyBets();

  function cloneBets(src) {
    return JSON.parse(JSON.stringify(src));
  }

  function totalOnTable() {
    let t = bets.pass + bets.passOdds + bets.dont + bets.come + bets.dontCome + bets.field + bets.any7 + bets.anyCraps;
    [4, 5, 6, 8, 9, 10].forEach((n) => {
      t += bets.place[n] + bets.comePts[n] + bets.dontComePts[n];
    });
    [4, 6, 8, 10].forEach((n) => {
      t += bets.hard[n];
    });
    return t;
  }

  function addTo(path, amount) {
    const parts = path.split(".");
    let obj = bets;
    for (let i = 0; i < parts.length - 1; i++) obj = obj[parts[i]];
    const key = parts[parts.length - 1];
    if (!GC.takeBet(amount)) {
      GC.toast("Not enough bankroll.");
      return;
    }
    obj[key] += amount;
    if (!chipMeta[path]) chipMeta[path] = { denom: amount, count: 0 };
    chipMeta[path].denom = amount;
    chipMeta[path].count += 1;
    GC.AudioFX.chip();
    render();
  }

  function clearBets() {
    if (rolling) return;
    // locked contract bets stay: pass/dont when point on, come points, odds
    const refund =
      (point ? 0 : bets.pass + bets.dont) +
      bets.come +
      bets.dontCome +
      bets.field +
      bets.any7 +
      bets.anyCraps +
      bets.place[4] +
      bets.place[5] +
      bets.place[6] +
      bets.place[8] +
      bets.place[9] +
      bets.place[10] +
      bets.hard[4] +
      bets.hard[6] +
      bets.hard[8] +
      bets.hard[10] +
      (point ? 0 : bets.passOdds);
    if (!point) {
      bets.pass = 0;
      bets.dont = 0;
      bets.passOdds = 0;
    }
    bets.come = 0;
    bets.dontCome = 0;
    bets.field = 0;
    bets.any7 = 0;
    bets.anyCraps = 0;
    bets.place = { 4: 0, 5: 0, 6: 0, 8: 0, 9: 0, 10: 0 };
    bets.hard = { 4: 0, 6: 0, 8: 0, 10: 0 };
    if (refund) GC.addBankroll(refund);
    chipMeta = {};
    winZones = [];
    render();
  }

  function rebet() {
    if (!lastLayout || rolling) return;
    const need = layoutCost(lastLayout);
    if (!GC.canAfford(need)) {
      GC.toast("Not enough bankroll to rebet.");
      return;
    }
    ["field", "any7", "anyCraps", "come", "dontCome"].forEach((k) => {
      if (lastLayout[k]) addSilent(k, lastLayout[k]);
    });
    if (!point) {
      if (lastLayout.pass) addSilent("pass", lastLayout.pass);
      if (lastLayout.dont) addSilent("dont", lastLayout.dont);
    }
    [4, 5, 6, 8, 9, 10].forEach((n) => {
      if (lastLayout.place[n]) addSilent("place." + n, lastLayout.place[n]);
    });
    [4, 6, 8, 10].forEach((n) => {
      if (lastLayout.hard[n]) addSilent("hard." + n, lastLayout.hard[n]);
    });
    render();
  }

  function addSilent(path, amount) {
    if (!amount) return;
    if (!GC.takeBet(amount)) return;
    const parts = path.split(".");
    let obj = bets;
    for (let i = 0; i < parts.length - 1; i++) obj = obj[parts[i]];
    const keyPath = path;
    obj[parts[parts.length - 1]] += amount;
    if (!chipMeta[keyPath]) chipMeta[keyPath] = { denom: amount, count: 0 };
    chipMeta[keyPath].denom = amount;
    chipMeta[keyPath].count += 1;
  }

  function layoutCost(L) {
    let t = L.field + L.any7 + L.anyCraps + L.come + L.dontCome + (point ? 0 : L.pass + L.dont);
    [4, 5, 6, 8, 9, 10].forEach((n) => (t += L.place[n]));
    [4, 6, 8, 10].forEach((n) => (t += L.hard[n]));
    return t;
  }

  function oddsPayout(pt, odds) {
    if (pt === 4 || pt === 10) return odds * 2;
    if (pt === 5 || pt === 9) return Math.floor((odds * 3) / 2);
    return Math.floor((odds * 6) / 5);
  }

  function placePayout(n, amt) {
    if (n === 4 || n === 10) return Math.floor((amt * 9) / 5);
    if (n === 5 || n === 9) return Math.floor((amt * 7) / 5);
    return Math.floor((amt * 7) / 6);
  }

  function isHard(d1, d2, n) {
    return d1 === d2 && d1 + d2 === n;
  }

  function roll() {
    if (rolling) return;
    if (totalOnTable() <= 0) {
      GC.toast("Place a bet first.");
      return;
    }
    lastLayout = cloneBets(bets);
    rolling = true;
    GC.AudioFX.dice();
    dice = [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
    render();
    setTimeout(() => resolve(dice[0], dice[1]), 560);
  }

  function resolve(d1, d2) {
    const total = d1 + d2;
    history.unshift(total);
    history = history.slice(0, 12);
    let payout = 0;
    let wagered = 0;
    const notes = [];
    const comeOut = point === 0;
    winZones = [];

    function win(amount, note, zone) {
      payout += amount;
      if (note) notes.push(note);
      if (zone) winZones.push(zone);
    }
    function lose(amount, note) {
      if (note) notes.push(note);
    }

    // Field
    if (bets.field) {
      wagered += bets.field;
      if ([3, 4, 9, 10, 11].indexOf(total) !== -1) {
        win(bets.field * 2, "Field wins " + GC.money(bets.field), "field");
      } else if (total === 2) {
        win(bets.field * 3, "Field 2 pays 2:1", "field");
      } else if (total === 12) {
        win(bets.field * 4, "Field 12 pays 3:1", "field");
      } else lose(bets.field, "Field loses");
      bets.field = 0;
    }

    // Any 7 / Any Craps
    if (bets.any7) {
      wagered += bets.any7;
      if (total === 7) win(bets.any7 * 5, "Any 7 pays 4:1", "any7");
      else lose(bets.any7);
      bets.any7 = 0;
    }
    if (bets.anyCraps) {
      wagered += bets.anyCraps;
      if (total === 2 || total === 3 || total === 12) win(bets.anyCraps * 8, "Any Craps pays 7:1", "anyCraps");
      else lose(bets.anyCraps);
      bets.anyCraps = 0;
    }

    // Hardways
    [4, 6, 8, 10].forEach((n) => {
      if (!bets.hard[n]) return;
      wagered += bets.hard[n];
      const hard = isHard(d1, d2, n);
      const easy = total === n && !hard;
      if (hard) {
        const mult = n === 4 || n === 10 ? 8 : 10;
        win(bets.hard[n] * mult, "Hard " + n + " hits", "hard." + n);
        bets.hard[n] = 0;
      } else if (easy || total === 7) {
        lose(bets.hard[n], "Hard " + n + " down");
        bets.hard[n] = 0;
      }
    });

    // Place bets (working when point is ON)
    if (!comeOut) {
      [4, 5, 6, 8, 9, 10].forEach((n) => {
        if (!bets.place[n]) return;
        if (total === n) {
          const profit = placePayout(n, bets.place[n]);
          win(bets.place[n] + profit, "Place " + n + " wins " + GC.money(profit), "place." + n);
        } else if (total === 7) {
          wagered += bets.place[n];
          lose(bets.place[n], "Place " + n + " loses");
          bets.place[n] = 0;
        }
      });
      if (total === 7) {
        [4, 5, 6, 8, 9, 10].forEach((n) => {
          bets.place[n] = 0;
        });
      }
    }

    // Come points
    [4, 5, 6, 8, 9, 10].forEach((n) => {
      if (bets.comePts[n]) {
        if (total === n) {
          win(bets.comePts[n] * 2, "Come " + n + " wins", "place." + n);
          bets.comePts[n] = 0;
        } else if (total === 7) {
          wagered += bets.comePts[n];
          lose(bets.comePts[n], "Come " + n + " loses");
          bets.comePts[n] = 0;
        }
      }
      if (bets.dontComePts[n]) {
        if (total === 7) {
          win(bets.dontComePts[n] * 2, "Don't Come " + n + " wins");
          bets.dontComePts[n] = 0;
        } else if (total === n) {
          wagered += bets.dontComePts[n];
          lose(bets.dontComePts[n], "Don't Come " + n + " loses");
          bets.dontComePts[n] = 0;
        }
      }
    });

    // Come / Don't Come (after point established)
    if (!comeOut && bets.come) {
      if (total === 7 || total === 11) {
        win(bets.come * 2, "Come wins", "come");
        bets.come = 0;
      } else if (total === 2 || total === 3 || total === 12) {
        wagered += bets.come;
        lose(bets.come, "Come craps");
        bets.come = 0;
      } else {
        bets.comePts[total] += bets.come;
        notes.push("Come moves to " + total);
        bets.come = 0;
      }
    }
    if (!comeOut && bets.dontCome) {
      if (total === 2 || total === 3) {
        win(bets.dontCome * 2, "Don't Come wins", "dontCome");
        bets.dontCome = 0;
      } else if (total === 12) {
        win(bets.dontCome, "Don't Come pushes on 12");
        bets.dontCome = 0;
      } else if (total === 7 || total === 11) {
        wagered += bets.dontCome;
        lose(bets.dontCome);
        bets.dontCome = 0;
      } else {
        bets.dontComePts[total] += bets.dontCome;
        notes.push("Don't Come behind " + total);
        bets.dontCome = 0;
      }
    }

    // Pass / Don't Pass
    if (comeOut) {
      if (bets.pass) {
        if (total === 7 || total === 11) {
          win(bets.pass * 2, "Pass Line wins", "pass");
          bets.pass = 0;
        } else if (total === 2 || total === 3 || total === 12) {
          wagered += bets.pass;
          lose(bets.pass, "Pass Line craps");
          bets.pass = 0;
        }
      }
      if (bets.dont) {
        if (total === 2 || total === 3) {
          win(bets.dont * 2, "Don't Pass wins", "dont");
          bets.dont = 0;
        } else if (total === 12) {
          win(bets.dont, "Don't Pass bar 12 — push");
          bets.dont = 0;
        } else if (total === 7 || total === 11) {
          wagered += bets.dont;
          lose(bets.dont, "Don't Pass loses");
          bets.dont = 0;
        }
      }
      if ([4, 5, 6, 8, 9, 10].indexOf(total) !== -1) {
        point = total;
        notes.push("Point is " + point + " — roll another " + point + " to win Pass Line, avoid 7!");
      }
    } else {
      if (total === point) {
        if (bets.pass) {
          win(bets.pass * 2, "Pass Line wins", "pass");
          bets.pass = 0;
        }
        if (bets.passOdds) {
          const profit = oddsPayout(point, bets.passOdds);
          win(bets.passOdds + profit, "Odds win " + GC.money(profit), "passOdds");
          bets.passOdds = 0;
        }
        if (bets.dont) {
          wagered += bets.dont;
          lose(bets.dont, "Don't Pass loses");
          bets.dont = 0;
        }
        notes.push("Point made");
        point = 0;
      } else if (total === 7) {
        if (bets.pass) {
          wagered += bets.pass;
          lose(bets.pass, "Seven out — Pass Line loses");
          bets.pass = 0;
        }
        if (bets.passOdds) {
          wagered += bets.passOdds;
          lose(bets.passOdds, "Odds lose");
          bets.passOdds = 0;
        }
        if (bets.dont) {
          win(bets.dont * 2, "Don't Pass wins", "dont");
          bets.dont = 0;
        }
        notes.push("Seven out");
        point = 0;
      }
    }

    if (payout) GC.addBankroll(payout);
    const net = payout - (lastLayout ? layoutSnapshotWager(lastLayout) : 0);
    // Compute net more accurately from bankroll change is hard; use payout vs resolved stakes.
    const resolvedStake = estimateResolved(lastLayout, d1, d2, comeOut);
    const roundNet = payout - resolvedStake;
    GC.recordPlay("craps", roundNet, Math.max(0, roundNet));
    const hardTxt = d1 === d2 ? "Hard " + total + "! " : "";
    const hint =
      point === 0
        ? "Come-out is next: 7 or 11 wins Pass Line, 2/3/12 loses, any other number sets the Point."
        : "Point is " + point + " — roll another " + point + " to win Pass Line, avoid 7!";
    callout =
      hardTxt +
      total +
      " — " +
      (notes.length ? notes.join(" · ") : "No decision on remaining bets.") +
      (roundNet ? "  Net " + (roundNet > 0 ? "+" : "") + GC.money(roundNet) : "") +
      " · " +
      hint;
    if (roundNet > 0) GC.AudioFX.win();
    else if (roundNet < 0) GC.AudioFX.lose();
    rolling = false;
    render();
  }

  function layoutSnapshotWager(L) {
    return layoutCost(L);
  }

  function estimateResolved(L, d1, d2, comeOut) {
    if (!L) return 0;
    const total = d1 + d2;
    let s = L.field + L.any7 + L.anyCraps;
    [4, 6, 8, 10].forEach((n) => {
      if (!L.hard[n]) return;
      const hard = d1 === d2 && total === n;
      const easy = total === n && d1 !== d2;
      if (hard || easy || total === 7) s += L.hard[n];
    });
    if (!comeOut) {
      [4, 5, 6, 8, 9, 10].forEach((n) => {
        if (total === 7) s += L.place[n] + L.comePts[n] + L.dontComePts[n];
        else if (total === n) s += L.place[n] + L.comePts[n] + L.dontComePts[n];
      });
      s += L.come + L.dontCome;
      if (total === point || total === 7) s += L.pass + L.dont + L.passOdds;
    } else {
      if ([2, 3, 7, 11, 12].indexOf(total) !== -1) s += L.pass + L.dont;
    }
    return s;
  }

  function zone(path, label, sub, amount, extra) {
    const meta = chipMeta[path] || { denom: 25, count: amount ? 1 : 0 };
    const flash = winZones.indexOf(path) !== -1 ? " win-flash" : "";
    return (
      '<button class="zone' +
      (extra || "") +
      flash +
      '" data-bet="' +
      path +
      '" type="button"><span class="lbl">' +
      label +
      '</span><span class="sub">' +
      sub +
      "</span>" +
      (amount ? GC.feltChip(amount, meta.denom, { count: meta.count, win: winZones.indexOf(path) !== -1 }) : "") +
      "</button>"
    );
  }

  const TUTORIAL = [
    {
      title: "Two Phases of Craps",
      body: "Craps has two phases. The <strong>Come-Out Roll</strong> happens while the puck is <strong>OFF</strong>. After a Point is set, the puck turns <strong>ON</strong> and you are in the Point Phase.",
    },
    {
      title: "The Pass Line (Best Starter Bet)",
      body: "On the come-out, Pass Line <strong>wins on 7 or 11</strong> and <strong>loses on 2, 3, or 12</strong>. Any other roll — 4, 5, 6, 8, 9, or 10 — sets the <strong>Point</strong>.",
    },
    {
      title: "Hitting the Point",
      body: "Once the Point is ON, roll that same number again <strong>before a 7</strong> to win the Pass Line. If a 7 comes first, that is a <strong>Seven Out</strong> and Pass Line loses.",
    },
    {
      title: "Smart Follow-Up Bets",
      body: "<strong>Pass Line Odds</strong> pay true odds with zero house edge once the Point is ON. <strong>Place 6 & 8</strong> win when those numbers roll before 7. The <strong>Field</strong> is a one-roll bet on 2, 3, 4, 9, 10, 11, or 12.",
    },
    {
      title: "Quick Felt Cheat Sheet",
      body:
        "<ul class='cheat'>" +
        "<li>Pass Line: even money with the shooter.</li>" +
        "<li>Don't Pass: against the shooter, 12 is a push.</li>" +
        "<li>Come / Don't Come: a new Pass or Don't after the Point is ON.</li>" +
        "<li>Pass Odds: true odds behind a Pass Line bet.</li>" +
        "<li>Field: one-roll 2, 3, 4, 9, 10, 11, 12.</li>" +
        "<li>Place 4–10: that number before 7.</li>" +
        "<li>Any 7 / Any Craps / Hardways: one-roll or hard-pair props.</li>" +
        "</ul>",
    },
  ];

  function openTutorial(step) {
    tutStep = step || 0;
    const page = TUTORIAL[tutStep];
    GC.openModal(
      "<h2>How to Play Craps</h2>" +
        "<p class='muted small'>Step " +
        (tutStep + 1) +
        " of 5</p>" +
        "<h3>" +
        page.title +
        "</h3><div>" +
        page.body +
        "</div>" +
        '<div class="tut-nav">' +
        '<button class="btn" id="tut-prev" type="button"' +
        (tutStep === 0 ? " disabled" : "") +
        ">Back</button>" +
        (tutStep < 4
          ? '<button class="btn gold" id="tut-next" type="button">Next</button>'
          : '<button class="btn gold" id="tut-start" type="button">Start Playing</button>') +
        "</div>"
    );
    const prev = document.getElementById("tut-prev");
    const next = document.getElementById("tut-next");
    const start = document.getElementById("tut-start");
    if (prev) prev.onclick = () => openTutorial(tutStep - 1);
    if (next) next.onclick = () => openTutorial(tutStep + 1);
    if (start)
      start.onclick = () => {
        tipHidden = true;
        try {
          localStorage.setItem("grand-casino-craps-tip", "1");
        } catch (err) {}
        GC.closeModal();
        render();
      };
  }

  function render() {
    if (!root) return;
    try {
      if (localStorage.getItem("grand-casino-craps-tip") === "1") tipHidden = true;
    } catch (err) {}
    const puck =
      point === 0
        ? '<span class="puck off">OFF</span>'
        : '<span class="puck on">ON ' + point + "</span>";
    root.innerHTML =
      (!tipHidden
        ? '<div class="tip-bar"><span>New to Craps? Tap How to Play for a quick guide</span><button class="btn" id="cr-tip-x" type="button">Dismiss</button></div>'
        : "") +
      '<div class="felt">' +
      '<div class="row" style="justify-content:space-between;align-items:center"><strong>Craps</strong>' +
      '<button class="btn" id="cr-howto" type="button">How to Play</button>' +
      puck +
      "</div>" +
      '<div class="history">' +
      history.map((n) => '<span class="hist-pill">' + n + "</span>").join("") +
      "</div>" +
      '<div class="dice-row"><div class="die' +
      (rolling ? " tumble" : "") +
      '">' +
      dice[0] +
      '</div><div class="die' +
      (rolling ? " tumble" : "") +
      '">' +
      dice[1] +
      "</div></div>" +
      '<div class="banner">' +
      callout +
      "</div>" +
      '<div class="craps-grid">' +
      zone("pass", "Pass Line", "1:1", bets.pass, point ? " hot" : "") +
      zone("dont", "Don't Pass", "1:1 · bar 12", bets.dont) +
      (point
        ? zone("passOdds", "Pass Odds", "True odds", bets.passOdds)
        : "") +
      '<div class="row nowrap">' +
      zone("come", "Come", "1:1", bets.come) +
      zone("dontCome", "Don't Come", "bar 12", bets.dontCome) +
      "</div>" +
      zone("field", "Field", "2→2:1 · 12→3:1", bets.field) +
      '<div class="place-row">' +
      [4, 5, 6, 8, 9, 10]
        .map((n) => zone("place." + n, "Place " + n, n === 4 || n === 10 ? "9:5" : n === 5 || n === 9 ? "7:5" : "7:6", bets.place[n] + bets.comePts[n]))
        .join("") +
      "</div>" +
      '<div class="hard-row">' +
      zone("hard.4", "Hard 4", "7:1", bets.hard[4]) +
      zone("hard.6", "Hard 6", "9:1", bets.hard[6]) +
      zone("hard.8", "Hard 8", "9:1", bets.hard[8]) +
      "</div>" +
      '<div class="hard-row">' +
      zone("hard.10", "Hard 10", "7:1", bets.hard[10]) +
      zone("any7", "Any 7", "4:1", bets.any7) +
      zone("anyCraps", "Any Craps", "7:1", bets.anyCraps) +
      "</div></div></div>" +
      '<div class="action-dock">' +
      GC.chipButtons(chip) +
      '<div class="ctrl-3">' +
      '<button class="btn" id="cr-clear" type="button">Clear</button>' +
      '<button class="btn" id="cr-rebet" type="button">Rebet</button>' +
      '<button class="btn gold" id="cr-roll" type="button">Roll Dice</button></div></div>';

    root.querySelectorAll("[data-chip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        chip = Number(btn.getAttribute("data-chip"));
        render();
      });
    });
    root.querySelectorAll("[data-bet]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const path = btn.getAttribute("data-bet");
        if (path === "passOdds" && (!point || !bets.pass)) {
          GC.toast("Pass Odds need a Pass Line bet and the Point ON.");
          return;
        }
        if ((path === "come" || path === "dontCome") && !point) {
          GC.toast("Come bets open after the Point is ON.");
          return;
        }
        if (path.indexOf("place.") === 0 && !point) {
          GC.toast("Place bets are working when the Point is ON.");
          return;
        }
        addTo(path, chip);
      });
    });
    const bind = (id, fn) => {
      const el = root.querySelector(id);
      if (el) el.addEventListener("click", fn);
    };
    bind("#cr-clear", clearBets);
    bind("#cr-rebet", rebet);
    bind("#cr-roll", roll);
    bind("#cr-howto", () => openTutorial(0));
    bind("#cr-tip-x", () => {
      tipHidden = true;
      try {
        localStorage.setItem("grand-casino-craps-tip", "1");
      } catch (err) {}
      render();
    });
  }

  function mount(el) {
    root = el;
    render();
  }
  function unmount() {
    root = null;
  }

  global.GCCraps = { mount, unmount, _roll: roll, _bets: () => bets, _tutorial: openTutorial };
})(window);
