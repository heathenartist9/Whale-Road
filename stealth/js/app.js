(function () {
  "use strict";

  var E = window.AshmarkEngine;
  var LV = window.AshmarkLevels;
  var Sfx = window.AshmarkAudio;
  var SAVE_KEY = "ashmark_save";
  var SET_KEY = "ashmark_settings";

  var settings = loadSettings();
  var meta = loadMeta();
  var screen = "title";
  var game = null;
  var missionId = 1;
  var selected = "move";
  var previewOn = false;
  var previewUnits = null;
  var tutorialStep = 0;
  var canvas, ctx;
  var tileSize = 32;
  var storyQueue = [];
  var lastResult = null;

  function loadSettings() {
    try {
      return Object.assign({ mute: false, size: 0 }, JSON.parse(localStorage.getItem(SET_KEY) || "{}"));
    } catch (e) {
      return { mute: false, size: 0 };
    }
  }
  function saveSettings() {
    localStorage.setItem(SET_KEY, JSON.stringify(settings));
  }
  function loadMeta() {
    try {
      return Object.assign({
        unlocked: 1,
        completed: {},
        chaosTotal: 0,
        runes: 0,
        powers: { possession: false, timestop: false },
        shadowRank: 1,
        mid: null
      }, JSON.parse(localStorage.getItem(SAVE_KEY) || "{}"));
    } catch (e) {
      return { unlocked: 1, completed: {}, chaosTotal: 0, runes: 0, powers: { possession: false, timestop: false }, shadowRank: 1, mid: null };
    }
  }
  function saveMeta() {
    if (game && screen === "play") {
      meta.mid = { missionId: missionId, state: E.snapshot(game) };
    }
    localStorage.setItem(SAVE_KEY, JSON.stringify(meta));
  }

  function $(id) { return document.getElementById(id); }
  function art(name) { return "./art/" + name + ".webp"; }
  function levelById(id) { return LV.LEVELS.filter(function (m) { return m.id === id; })[0]; }

  function applyChrome() {
    document.body.dataset.size = String(settings.size || 0);
    Sfx.setMuted(!!settings.mute);
  }

  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 1800);
  }

  function showModal(html) {
    $("sheet").innerHTML = html;
    $("modal").hidden = false;
  }
  function hideModal() { $("modal").hidden = true; }

  function render() {
    applyChrome();
    $("toast").hidden = true;
    var wrap = $("wrap");
    if (screen === "title") wrap.innerHTML = titleView();
    else if (screen === "help") wrap.innerHTML = helpView();
    else if (screen === "select") wrap.innerHTML = selectView();
    else if (screen === "brief") wrap.innerHTML = briefView();
    else if (screen === "play") wrap.innerHTML = playView();
    else if (screen === "end") wrap.innerHTML = endView();
    else if (screen === "caught") wrap.innerHTML = caughtView();
    else if (screen === "finale") wrap.innerHTML = finaleView();
    bind();
    if (screen === "play") {
      canvas = $("board");
      ctx = canvas.getContext("2d");
      drawBoard();
    }
    saveMeta();
  }

  function topTools() {
    return '<div class="topbar"><div class="brand">Ashmark</div><div class="tools">' +
      '<button class="tool" data-act="text" type="button">Aa</button>' +
      '<button class="tool" data-act="mute" type="button">' + (settings.mute ? "Muted" : "Sound") + "</button>" +
      '<button class="tool" data-act="help" type="button">Help</button>' +
      "</div></div>";
  }

  function titleView() {
    var resume = meta.mid ? '<button class="primary" data-act="resume" type="button">Resume Mission</button>' : "";
    var cont = meta.unlocked > 1 || meta.completed[1] ? '<button class="ghost" data-act="select" type="button">Mission Select</button>' : "";
    return topTools() +
      '<div class="art-frame"><img src="' + art("title") + '" alt="A masked assassin above Brinehollow harbor"></div>' +
      "<h1>Ashmark</h1>" +
      '<p class="note">A turn-based stealth tale in the whale-oil dark of Brinehollow.</p>' +
      '<div class="stack">' +
      '<button class="primary" data-act="new" type="button">Begin the Night</button>' +
      resume + cont +
      '<button class="ghost" data-act="help" type="button">How to Play</button>' +
      "</div>";
  }

  function helpView() {
    return topTools() + "<h2>How to Play</h2><div class='prose'>" +
      LV.HELP.map(function (p) { return "<p>" + p + "</p>"; }).join("") +
      '</div><div class="stack"><button class="primary" data-act="back" type="button">Back</button></div>';
  }

  function selectView() {
    var cards = LV.LEVELS.map(function (m) {
      var open = m.id <= meta.unlocked;
      var done = meta.completed[m.id];
      return '<button class="choice mission-card" data-act="pick" data-id="' + m.id + '" type="button"' + (open ? "" : " disabled") + ">" +
        '<img src="' + art(m.art) + '" alt="">' +
        "<div><strong>" + m.id + ". " + m.name + "</strong><div class='note'>" + m.place + (done ? " · " + done.rank : open ? "" : " · locked") + "</div></div></button>";
    }).join("");
    return topTools() + "<h2>Missions</h2><div class='stack'>" + cards +
      '<button class="ghost" data-act="back" type="button">Back</button></div>';
  }

  function briefView() {
    var m = levelById(missionId);
    var paras = storyQueue.length ? storyQueue : m.brief;
    return topTools() +
      '<div class="art-frame"><img src="' + art(m.art) + '" alt="' + m.place + '"></div>' +
      '<div class="row" style="margin-top:10px">' +
      '<div class="portrait"><img src="' + art(m.targetArt) + '" alt="' + m.targetName + '"></div>' +
      '<div><div class="kicker">Mission ' + m.id + "</div><h2>" + m.name + "</h2><p class='note'>" + m.targetName + " · " + m.place + "</p></div></div>" +
      '<div class="row" style="margin-top:8px">' +
      '<div class="portrait"><img src="' + art("mentor") + '" alt="Old Calder"></div>' +
      '<div class="portrait"><img src="' + art("void_stranger") + '" alt="The Void Stranger"></div>' +
      '<div class="portrait"><img src="' + art("hero") + '" alt="The Ashmark"></div></div>' +
      '<div class="prose" style="margin-top:10px">' + paras.map(function (p) { return "<p>" + p + "</p>"; }).join("") + "</div>" +
      '<div class="stack"><button class="primary" data-act="start" type="button">Enter the Mission</button>' +
      '<button class="ghost" data-act="select" type="button">Mission Select</button></div>';
  }

  function playView() {
    var m = levelById(missionId);
    var g = game;
    var tut = "";
    if (m.tutorial && tutorialStep < m.tutorial.length) {
      tut = '<div class="banner" id="tut">' + m.tutorial[tutorialStep].text + ' <button class="tool" data-act="tut" type="button">Next</button></div>';
    }
    var acts = [
      ["move", "Move"],
      ["shadow", "Shadowstep"],
      ["dark", "Darkvision"],
      ["dart", "Sleep Dart"],
      ["bolt", "Bolt"],
      ["bottle", "Bottle"],
      ["razor", "Razor"],
      ["choke", "Choke"],
      ["blade", "Blade"],
      ["hide", "Hide/Carry"],
      ["use", "Use"],
      ["possess", "Possess"],
      ["time", "Bend Time"],
      ["lamp", "Lamp"]
    ];
    var buttons = acts.map(function (a) {
      var dis = "";
      if (a[0] === "possess" && !g.powers.possession.unlocked) dis = " disabled";
      if (a[0] === "time" && !g.powers.timestop.unlocked) dis = " disabled";
      return '<button class="act' + (selected === a[0] ? " on" : "") + '" data-act="sel" data-sel="' + a[0] + '" type="button"' + dis + ">" + a[1] + "</button>";
    }).join("");
    return topTools() +
      '<div class="hud"><div>Turn ' + g.turn + "<br>AP " + g.ap + "/" + g.maxAp + "</div>" +
      "<div>Mana " + g.mana + "/" + g.maxMana + '<div class="mana"><span style="width:' + Math.round(100 * g.mana / g.maxMana) + '%"></span></div></div>' +
      "<div>Chaos " + E.chaosScore(g) + "<br>" + (g.objectiveDone ? "Reach the exit" : "Find the target") + "</div></div>" +
      tut +
      '<canvas id="board" width="370" height="420"></canvas>' +
      '<div class="log">' + (g.log[g.log.length - 1] || m.place) + "</div>" +
      '<div class="actions">' + buttons + "</div>" +
      '<div class="turnrow">' +
      '<button class="ghost" data-act="undo" type="button">Undo</button>' +
      '<button class="ghost" data-act="preview" type="button">' + (previewOn ? "Hide Preview" : "Preview") + "</button>" +
      '<button class="endturn" data-act="endturn" type="button">END TURN</button>' +
      "</div>";
  }

  function endView() {
    var m = levelById(missionId);
    var r = lastResult;
    return topTools() +
      '<div class="art-frame"><img src="' + art(m.art) + '" alt=""></div>' +
      "<h2>Mission Complete</h2>" +
      '<p class="' + (r.chaos === "high" ? "chaos-high" : "chaos-low") + '">' + (r.chaos === "high" ? "High Chaos" : "Low Chaos") + "</p>" +
      '<div class="stats">' +
      "<div>Turns<br><strong>" + r.turns + "</strong></div>" +
      "<div>Kills<br><strong>" + r.kills + "</strong></div>" +
      "<div>Detected<br><strong>" + r.detected + "</strong></div>" +
      "<div>Bodies found<br><strong>" + r.bodies + "</strong></div>" +
      "<div>Alarms<br><strong>" + r.alarms + "</strong></div>" +
      "<div>Runes<br><strong>" + r.runes + "</strong></div>" +
      "</div><p>" + r.badges.map(function (b) { return '<span class="badge">' + b + "</span>"; }).join("") + "</p>" +
      '<div class="prose">' + m.after.map(function (p) { return "<p>" + p + "</p>"; }).join("") + "</div>" +
      '<div class="stack"><button class="primary" data-act="next" type="button">' + (missionId >= 6 ? "See the Ending" : "Continue") + "</button>" +
      '<button class="ghost" data-act="select" type="button">Mission Select</button></div>';
  }

  function caughtView() {
    return topTools() +
      '<div class="art-frame"><img src="' + art("caught") + '" alt="The watch surrounds the assassin"></div>' +
      "<h2>Caught</h2><p class='note'>The lanterns close in. The night is not finished unless you say it is.</p>" +
      '<div class="stack">' +
      '<button class="primary" data-act="retry" type="button">Retry Mission</button>' +
      '<button class="ghost" data-act="checkpoint" type="button">Retry from Turn Checkpoint</button>' +
      '<button class="ghost" data-act="select" type="button">Mission Select</button></div>';
  }

  function finaleView() {
    var high = meta.chaosTotal >= 6;
    var m = levelById(6);
    var paras = high ? m.afterChaos : m.afterGhost;
    return topTools() +
      '<div class="art-frame"><img src="' + art(high ? "victory_chaos" : "victory_ghost") + '" alt="Ending"></div>' +
      "<h2>" + (high ? "A City of Knives" : "A Quiet Dawn") + "</h2>" +
      '<div class="prose">' + paras.map(function (p) { return "<p>" + p + "</p>"; }).join("") + "</div>" +
      '<div class="stack"><button class="primary" data-act="select" type="button">Mission Select</button>' +
      '<button class="ghost" data-act="title" type="button">Title</button></div>';
  }

  function bind() {
    document.querySelectorAll("[data-act]").forEach(function (el) {
      el.onclick = function () { onAct(el.getAttribute("data-act"), el); };
    });
    if (screen === "play" && $("board")) {
      $("board").onclick = onBoard;
    }
  }

  function onAct(act, el) {
    Sfx.unlock();
    Sfx.ui();
    if (act === "text") { settings.size = (settings.size + 1) % 3; saveSettings(); render(); return; }
    if (act === "mute") { settings.mute = !settings.mute; saveSettings(); render(); return; }
    if (act === "help") { screen = "help"; render(); return; }
    if (act === "back" || act === "title") { screen = "title"; render(); return; }
    if (act === "select") { screen = "select"; render(); return; }
    if (act === "new") {
      meta = { unlocked: 1, completed: {}, chaosTotal: 0, runes: 0, powers: { possession: false, timestop: false }, shadowRank: 1, mid: null };
      missionId = 1;
      storyQueue = [];
      screen = "brief";
      render();
      return;
    }
    if (act === "resume" && meta.mid) {
      missionId = meta.mid.missionId;
      game = E.createGame(levelById(missionId), missionOpts());
      E.restore(game, meta.mid.state);
      game.checkpoint = E.snapshot(game);
      game.undoStack = [];
      screen = "play";
      selected = "move";
      render();
      return;
    }
    if (act === "pick") {
      missionId = Number(el.getAttribute("data-id"));
      storyQueue = [];
      screen = "brief";
      render();
      return;
    }
    if (act === "start") { startMission(missionId); return; }
    if (act === "sel") { selected = el.getAttribute("data-sel"); render(); return; }
    if (act === "undo") { if (game && E.undo(game)) { previewOn = false; render(); } return; }
    if (act === "preview") {
      previewOn = !previewOn;
      previewUnits = previewOn ? E.preview(game) : null;
      render();
      return;
    }
    if (act === "endturn") {
      E.endTurn(game);
      previewOn = false;
      afterAction();
      return;
    }
    if (act === "tut") {
      tutorialStep += 1;
      render();
      return;
    }
    if (act === "retry") { startMission(missionId); return; }
    if (act === "checkpoint") {
      if (game && game.checkpoint) {
        E.restore(game, game.checkpoint);
        game.caught = false;
        game.undoStack = [];
        screen = "play";
        render();
      }
      return;
    }
    if (act === "next") {
      if (missionId >= 6) { screen = "finale"; render(); return; }
      missionId += 1;
      storyQueue = [];
      screen = "brief";
      render();
      return;
    }
    if (act === "close") { hideModal(); }
  }

  function missionOpts() {
    return {
      highChaos: meta.chaosTotal >= 6,
      possession: meta.powers.possession || missionId >= 3,
      timestop: meta.powers.timestop || missionId >= 5,
      shadowRank: meta.shadowRank || 1
    };
  }

  function startMission(id) {
    missionId = id;
    var m = levelById(id);
    if (m.unlocks) {
      m.unlocks.forEach(function (p) { meta.powers[p] = true; });
    }
    if (id >= 3) meta.powers.possession = true;
    if (id >= 5) meta.powers.timestop = true;
    game = E.createGame(m, missionOpts());
    game.undoStack = [];
    selected = "move";
    previewOn = false;
    tutorialStep = 0;
    screen = "play";
    render();
  }

  function afterAction(res) {
    if (res && res.sfx && Sfx[res.sfx]) Sfx[res.sfx]();
    if (game.lastNote) {
      showModal("<div class='kicker'>Found note</div><h2>" + game.lastNote.title + "</h2><p>" + game.lastNote.text + "</p><button class='primary' data-act='close' type='button'>Close</button>");
      $("sheet").querySelector("[data-act=close]").onclick = hideModal;
      game.lastNote = null;
    }
    if (game.caught) {
      Sfx.fail();
      screen = "caught";
      render();
      return;
    }
    if (game.won) {
      finishMission();
      return;
    }
    render();
    if (game.ap <= 0 && !game.won && !game.caught) toast("No actions left. End the turn.");
  }

  function finishMission() {
    Sfx.win();
    var score = E.chaosScore(game);
    lastResult = {
      turns: game.stats.turns,
      kills: game.chaos.kills,
      detected: game.chaos.detected,
      bodies: game.chaos.bodiesFound,
      alarms: game.chaos.alarms,
      runes: game.chaos.runes,
      badges: E.badges(game),
      chaos: E.chaosLevel(score + meta.chaosTotal > 8 ? 8 : score),
      score: score
    };
    if (E.chaosLevel(meta.chaosTotal + score) === "high") lastResult.chaos = "high";
    else lastResult.chaos = E.chaosLevel(score);
    meta.chaosTotal += score;
    meta.runes += game.chaos.runes;
    meta.shadowRank = Math.min(3, (meta.shadowRank || 1) + (game.chaos.runes ? 1 : 0));
    meta.completed[missionId] = { rank: lastResult.badges[0] || "Done", score: score };
    meta.unlocked = Math.max(meta.unlocked, Math.min(6, missionId + 1));
    meta.mid = null;
    screen = "end";
    render();
  }

  function boardMetrics() {
    var wrapW = Math.min(window.innerWidth, 430) - 20;
    var maxH = Math.max(280, window.innerHeight - 390);
    tileSize = Math.floor(Math.min(wrapW / game.w, maxH / game.h));
    tileSize = Math.max(22, Math.min(40, tileSize));
    return { w: tileSize * game.w, h: tileSize * game.h };
  }

  function drawBoard() {
    if (!canvas || !game) return;
    var m = boardMetrics();
    canvas.width = m.w;
    canvas.height = m.h;
    canvas.style.width = m.w + "px";
    canvas.style.height = m.h + "px";
    var ts = tileSize;
    ctx.clearRect(0, 0, m.w, m.h);
    var vis = E.allVision(game);
    var reach = selected === "move" ? E.reachable(game) : [];
    var shadows = selected === "shadow" ? E.shadowTargets(game) : [];
    var reachMap = {};
    reach.forEach(function (t) { reachMap[t.x + "," + t.y] = true; });
    var shMap = {};
    shadows.forEach(function (t) { shMap[t.x + "," + t.y] = true; });

    for (var y = 0; y < game.h; y++) {
      for (var x = 0; x < game.w; x++) {
        var t = E.tile(game, x, y);
        var px = x * ts, py = y * ts;
        var col = "#2a313c";
        if (t === "#") col = "#12161c";
        else if (t === ",") col = "#1a2230";
        else if (t === "c") col = "#3a3126";
        else if (t === "=") col = "#3a4454";
        else if (t === "+") col = "#4a3a28";
        else if (t === "H") col = "#2c3330";
        ctx.fillStyle = col;
        ctx.fillRect(px, py, ts, ts);
        if (E.lit(game, x, y) && t !== "#") {
          ctx.fillStyle = "rgba(212,164,90,0.16)";
          ctx.fillRect(px, py, ts, ts);
        }
        if (vis[x + "," + y]) {
          ctx.fillStyle = vis[x + "," + y] === "alert" ? "rgba(212,90,70,0.28)" : "rgba(230,200,90,0.22)";
          ctx.fillRect(px, py, ts, ts);
        }
        if (reachMap[x + "," + y]) {
          ctx.fillStyle = "rgba(120,190,220,0.22)";
          ctx.fillRect(px, py, ts, ts);
          ctx.strokeStyle = "rgba(160,220,240,0.95)";
          ctx.strokeRect(px + 2, py + 2, ts - 4, ts - 4);
        }
        if (shMap[x + "," + y]) {
          ctx.fillStyle = "rgba(170,130,255,0.22)";
          ctx.fillRect(px, py, ts, ts);
          ctx.strokeStyle = "rgba(200,160,255,0.95)";
          ctx.strokeRect(px + 2, py + 2, ts - 4, ts - 4);
        }
        ctx.strokeStyle = "rgba(255,255,255,0.04)";
        ctx.strokeRect(px, py, ts, ts);
        if (t === "c") {
          ctx.fillStyle = "#6a5438";
          ctx.fillRect(px + ts * 0.2, py + ts * 0.45, ts * 0.6, ts * 0.28);
        }
        if (t === "H") {
          ctx.fillStyle = "#8aa090";
          ctx.font = Math.floor(ts * 0.38) + "px sans-serif";
          ctx.fillText("▣", px + ts * 0.28, py + ts * 0.68);
        }
        if (t === "=") {
          ctx.fillStyle = "rgba(200,210,230,0.35)";
          ctx.fillRect(px + 3, py + ts - 6, ts - 6, 3);
        }
      }
    }

    game.lamps.forEach(function (L) {
      ctx.fillStyle = L.on ? "#f0c36a" : "#555";
      ctx.beginPath();
      ctx.arc(L.x * ts + ts / 2, L.y * ts + ts / 2, ts * 0.16, 0, Math.PI * 2);
      ctx.fill();
    });
    game.bells.forEach(function (b) {
      ctx.fillStyle = b.rung ? "#d47268" : "#d4a45a";
      ctx.fillRect(b.x * ts + ts * 0.35, b.y * ts + ts * 0.25, ts * 0.3, ts * 0.4);
    });
    game.runes.forEach(function (r) {
      if (r.taken) return;
      ctx.fillStyle = "#b48cff";
      ctx.beginPath();
      ctx.arc(r.x * ts + ts / 2, r.y * ts + ts / 2, ts * 0.14, 0, Math.PI * 2);
      ctx.fill();
    });
    game.notes.forEach(function (n) {
      if (n.read) return;
      ctx.fillStyle = "#e8d7b0";
      ctx.fillRect(n.x * ts + ts * 0.35, n.y * ts + ts * 0.3, ts * 0.3, ts * 0.38);
    });
    game.items.forEach(function (it) {
      if (it.taken || it.done) return;
      ctx.fillStyle = "#7ec8c0";
      ctx.fillRect(it.x * ts + ts * 0.32, it.y * ts + ts * 0.32, ts * 0.36, ts * 0.36);
    });
    ctx.fillStyle = "#7fb08a";
    ctx.fillRect(game.exit.x * ts + ts * 0.25, game.exit.y * ts + ts * 0.25, ts * 0.5, ts * 0.5);

    game.guards.forEach(function (g) {
      if (g.dead) return;
      if (game.darkTurns > 0 || g.state !== "unaware" || true) {
        var steps = E.patrolPreview(game, g);
        steps.forEach(function (st, i) {
          ctx.fillStyle = "rgba(230,220,180," + (0.28 - i * 0.06) + ")";
          ctx.beginPath();
          ctx.arc(st.x * ts + ts / 2, st.y * ts + ts / 2, 3, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      drawCone(g);
      drawPerson(g.x, g.y, g.asleep ? "#6a7a88" : g.state === "alert" ? "#d47268" : g.state === "suspicious" ? "#e0c060" : "#c9b48a", g.facing);
      if (g.state === "suspicious") label(g.x, g.y, "?");
      if (g.state === "alert") label(g.x, g.y, "!");
    });

    if (previewOn && previewUnits) {
      previewUnits.forEach(function (g) {
        ctx.strokeStyle = "rgba(180,220,255,0.9)";
        ctx.strokeRect(g.x * ts + 3, g.y * ts + 3, ts - 6, ts - 6);
      });
    }

    game.rats.forEach(function (r) {
      ctx.fillStyle = "#8a8070";
      ctx.beginPath();
      ctx.arc(r.x * ts + ts / 2, r.y * ts + ts / 2, ts * 0.12, 0, Math.PI * 2);
      ctx.fill();
    });

    function drawTarget(tg) {
      if (!tg || tg.gone) return;
      drawPerson(tg.x, tg.y, "#e0b060", tg.facing);
      ctx.strokeStyle = "#f0d090";
      ctx.strokeRect(tg.x * ts + 2, tg.y * ts + 2, ts - 4, ts - 4);
    }
    drawTarget(game.target);
    drawTarget(game.target2);

    game.bodies.forEach(function (b) {
      if (b.hidden || b.carried) return;
      ctx.fillStyle = b.lethal ? "#7a3030" : "#4a5560";
      ctx.fillRect(b.x * ts + ts * 0.2, b.y * ts + ts * 0.55, ts * 0.6, ts * 0.22);
    });

    drawPerson(game.player.x, game.player.y, game.player.hidden ? "#6a5a88" : "#d8d0c4", game.player.facing);
    if (game.darkTurns > 0) {
      ctx.fillStyle = "rgba(155,120,212,0.12)";
      ctx.fillRect(0, 0, m.w, m.h);
    }
  }

  function drawCone(g) {
    var tiles = E.visionTiles(game, g);
    ctx.fillStyle = g.state === "alert" ? "rgba(212,80,60,0.10)" : "rgba(230,200,80,0.08)";
    tiles.forEach(function (t) {
      ctx.fillRect(t.x * tileSize, t.y * tileSize, tileSize, tileSize);
    });
  }

  function drawPerson(x, y, color, facing) {
    var ts = tileSize;
    var cx = x * ts + ts / 2;
    var cy = y * ts + ts / 2;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, ts * 0.28, 0, Math.PI * 2);
    ctx.fill();
    var d = E.DIRS[facing || 0];
    ctx.strokeStyle = "#111";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + d.x * ts * 0.32, cy + d.y * ts * 0.32);
    ctx.stroke();
  }

  function label(x, y, text) {
    ctx.fillStyle = "#fff";
    ctx.font = "bold " + Math.floor(tileSize * 0.38) + "px sans-serif";
    ctx.fillText(text, x * tileSize + tileSize * 0.62, y * tileSize + tileSize * 0.38);
  }

  function onBoard(ev) {
    if (!game || game.caught || game.won) return;
    Sfx.unlock();
    var rect = canvas.getBoundingClientRect();
    var x = Math.floor((ev.clientX - rect.left) / tileSize);
    var y = Math.floor((ev.clientY - rect.top) / tileSize);
    if (x < 0 || y < 0 || x >= game.w || y >= game.h) return;
    handleTile(x, y);
  }

  function handleTile(x, y) {
    var res;
    if (selected === "move") {
      res = E.tryMove(game, x, y);
      if (res.ok) Sfx.step();
    } else if (selected === "shadow") res = E.tryShadow(game, x, y);
    else if (selected === "dark") res = E.tryDark(game);
    else if (selected === "time") res = E.tryTime(game);
    else if (selected === "possess") res = E.tryPossess(game, x, y);
    else if (selected === "dart") res = E.tryShoot(game, x, y, false);
    else if (selected === "bolt") res = E.tryShoot(game, x, y, true);
    else if (selected === "bottle") res = E.tryBottle(game, x, y);
    else if (selected === "razor") res = E.tryRazor(game, x, y);
    else if (selected === "choke") res = E.tryTakedown(game, x, y, false);
    else if (selected === "blade") res = E.tryTakedown(game, x, y, true);
    else if (selected === "hide") {
      if (game.player.carrying) res = E.tryHideBody(game);
      else if (E.isHide(game, game.player.x, game.player.y)) res = E.tryHideSelf(game);
      else res = E.tryCarry(game);
    } else if (selected === "use" || selected === "lamp") res = E.tryUse(game, x, y);
    if (!res) return;
    if (!res.ok) { toast(res.reason || "Cannot."); return; }
    if (game.ap <= 0 && selected !== "move") selected = "move";
    afterAction(res);
  }

  window.Ashmark = {
    getState: function () { return game; },
    getScreen: function () { return screen; },
    startMission: startMission,
    tapTile: function (x, y) { handleTile(x, y); },
    select: function (s) { selected = s; render(); },
    endTurn: function () { E.endTurn(game); afterAction(); },
    undo: function () { E.undo(game); render(); },
    render: render,
    meta: function () { return meta; },
    finishNow: function () { if (game) { game.objectiveDone = true; game.won = true; finishMission(); } },
    showFinale: function (high) { meta.chaosTotal = high ? 20 : 0; screen = "finale"; render(); },
    showCaught: function () { screen = "caught"; render(); }
  };

  applyChrome();
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(function () {});
  }
  render();
})();
