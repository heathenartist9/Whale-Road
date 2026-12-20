/* The Oath-Ring — CYOA engine with HUD, battles, recovery, and Kindred. */
(function () {
  const STORY = window.SAGA_STORY;
  const RPG = window.SagaRpg;
  const SAVE_KEY = "oath-ring-saga-v2";
  const CHRON_KEY = "oath-ring-chronicle-v1";

  const els = {
    title: document.getElementById("title-screen"),
    play: document.getElementById("play-screen"),
    art: document.getElementById("art"),
    kicker: document.getElementById("kicker"),
    heading: document.getElementById("heading"),
    prose: document.getElementById("prose"),
    items: document.getElementById("items"),
    choices: document.getElementById("choices"),
    ending: document.getElementById("ending-panel"),
    banner: document.getElementById("ending-banner"),
    epitaph: document.getElementById("ending-epitaph"),
    log: document.getElementById("log-drawer"),
    logList: document.getElementById("log-list"),
    chronicle: document.getElementById("chronicle-drawer"),
    chronList: document.getElementById("chron-list"),
    chronCount: document.getElementById("chron-count"),
    continueBtn: document.getElementById("btn-continue"),
    textBtn: document.getElementById("btn-text"),
    audioBtn: document.getElementById("btn-audio"),
    hud: document.getElementById("hud"),
    battle: document.getElementById("battle-panel"),
    recovery: document.getElementById("recovery-panel"),
    defeat: document.getElementById("defeat-panel"),
    toast: document.getElementById("toast"),
    kindred: document.getElementById("kindred-drawer"),
    kindredList: document.getElementById("kindred-list"),
    satchel: document.getElementById("satchel-drawer"),
    satchelBody: document.getElementById("satchel-body"),
    reflection: document.getElementById("ending-reflection"),
  };

  let state = null;
  let chronicle = loadChronicle();
  let audioOn = false;
  let audioCtx = null;
  let ambience = null;
  let textSize = 1;
  let toastTimer = 0;

  function loadChronicle() {
    try {
      const raw = localStorage.getItem(CHRON_KEY);
      if (!raw) return { endings: {}, deaths: 0, runs: 0, battleDeaths: 0 };
      const data = JSON.parse(raw);
      data.endings = data.endings || {};
      data.battleDeaths = data.battleDeaths || 0;
      return data;
    } catch (err) {
      return { endings: {}, deaths: 0, runs: 0, battleDeaths: 0 };
    }
  }

  function saveChronicle() {
    localStorage.setItem(CHRON_KEY, JSON.stringify(chronicle));
  }

  function freshState() {
    return RPG.ensureRpg({
      nodeId: STORY.start,
      flags: {},
      path: [],
      history: [],
      textSize: textSize,
    });
  }

  function save() {
    if (!state) return;
    state.textSize = textSize;
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem("oath-ring-saga-v1");
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !STORY.nodes[data.nodeId]) return null;
      return RPG.ensureRpg(data);
    } catch (err) {
      return null;
    }
  }

  function visibleChoices(node) {
    const flags = state.flags || {};
    const base = (node.choices || []).filter((c) => {
      if (c.require) {
        for (const k of Object.keys(c.require)) {
          if (!!flags[k] !== !!c.require[k]) return false;
        }
      }
      if (c.unless) {
        for (const k of Object.keys(c.unless)) {
          if (!!flags[k] === !!c.unless[k]) return false;
        }
      }
      if (c.requireAny && !c.requireAny.some((k) => flags[k])) return false;
      if (c.unlessAny && c.unlessAny.some((k) => flags[k])) return false;
      return true;
    });
    return base.concat(RPG.gatedChoices(state, state.nodeId));
  }

  function applyFlags(choice) {
    if (choice.set) Object.assign(state.flags, choice.set);
    if (choice.clear) {
      Object.keys(choice.clear).forEach((k) => {
        delete state.flags[k];
      });
    }
  }

  function snapshot() {
    return Object.assign(
      {
        nodeId: state.nodeId,
        flags: Object.assign({}, state.flags),
        path: state.path.slice(),
      },
      RPG.snapshotRpg(state)
    );
  }

  function showToast(notes) {
    if (!notes || !notes.length) return;
    els.toast.hidden = false;
    els.toast.textContent = notes.join(" · ");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 2800);
  }

  function renderHud() {
    if (!state || els.play.hidden) {
      els.hud.hidden = true;
      return;
    }
    els.hud.hidden = false;
    const rank = RPG.legendaryRank(state.legendary);
    els.hud.innerHTML =
      bar("Life", state.life, 100, "life") +
      bar("Stamina", state.stamina, 100, "stamina") +
      bar("Legendary · " + rank, state.legendary, 100, "legend");
  }

  function bar(label, value, max, kind) {
    const pct = Math.max(0, Math.min(100, Math.round((value / max) * 100)));
    return (
      '<div class="hud-row"><div class="hud-label"><span>' +
      label +
      "</span><span>" +
      value +
      "/" +
      max +
      '</span></div><div class="hud-track"><div class="hud-fill ' +
      kind +
      '" style="width:' +
      pct +
      '%"></div></div></div>'
    );
  }

  function renderItems() {
    const keys = Object.keys(STORY.items).filter((k) => state.flags[k]);
    const pills = keys.map((k) => '<span class="item-pill">' + STORY.items[k] + "</span>");
    pills.push('<span class="item-pill">Mead ' + state.provisions.mead + "</span>");
    pills.push('<span class="item-pill">Poultice ' + state.provisions.poultice + "</span>");
    pills.push('<span class="item-pill">Smoked ' + state.provisions.smoked + "</span>");
    els.items.hidden = false;
    els.items.innerHTML = pills.join("");
  }

  function hideModes() {
    els.battle.hidden = true;
    els.recovery.hidden = true;
    els.defeat.hidden = true;
    els.choices.hidden = true;
    els.ending.hidden = true;
  }

  function renderBattle() {
    const b = state.battle;
    els.battle.hidden = false;
    const pct = Math.round((b.hp / b.maxHp) * 100);
    document.getElementById("enemy-name").textContent = b.name;
    document.getElementById("enemy-title").textContent = b.title;
    document.getElementById("enemy-hp-text").textContent = b.hp + "/" + b.maxHp;
    document.getElementById("enemy-hp-fill").style.width = pct + "%";
    document.getElementById("enemy-intent").textContent = b.intent.text;
    document.getElementById("combat-log").innerHTML = b.log.map((line) => "<p>" + line + "</p>").join("");
    const cry = document.getElementById("btn-cry");
    cry.disabled = state.legendary < 20 || b.cryUsed;
    cry.textContent = state.legendary < 20 ? "Legendary Cry (Blooded)" : b.cryUsed ? "Cry spent" : "Legendary Cry";
  }

  function renderRecovery() {
    els.recovery.hidden = false;
    document.getElementById("recovery-note").textContent = state.recovery.note;
    document.getElementById("btn-bind").hidden = !!state.recovery.bound;
    document.getElementById("btn-continue-saga").hidden = !state.recovery.bound;
  }

  function render() {
    const node = STORY.nodes[state.nodeId];
    if (!node) return;
    RPG.ensureRpg(state);
    const sceneId = node.scene || state.nodeId;
    window.SagaArt.paint(els.art, sceneId);
    els.kicker.textContent = node.kicker || "";
    els.heading.textContent = node.title || "";
    els.prose.innerHTML = (node.paragraphs || []).map((p) => "<p>" + p + "</p>").join("");
    renderItems();
    renderHud();
    hideModes();

    const inFightUi = !!(state.battle || state.recovery);
    els.prose.hidden = inFightUi;
    if (state.battle && state.battle.lost) {
      els.defeat.hidden = false;
      els.heading.hidden = false;
    } else if (state.battle && !state.battle.over) {
      renderBattle();
    } else if (state.recovery) {
      renderRecovery();
    } else if (node.ending) {
      els.prose.hidden = false;
      const ending = STORY.endings[node.ending];
      els.ending.hidden = false;
      els.heading.hidden = true;
      els.banner.textContent = ending.banner;
      els.banner.dataset.kind = ending.kind;
      els.epitaph.textContent = ending.epitaph;
      document.getElementById("ending-title").textContent = ending.title;
      els.reflection.textContent = RPG.endingReflection(state);
      recordEnding(node.ending, ending);
    } else {
      els.heading.hidden = false;
      els.choices.hidden = false;
      const choices = visibleChoices(node);
      els.choices.innerHTML = "";
      choices.forEach((choice, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice" + (choice.gated ? " gated" : "");
        btn.dataset.index = String(i);
        btn.innerHTML = "<span class='choice-label'>" + choice.label + "</span>";
        btn.addEventListener("click", () => choose(choice));
        els.choices.appendChild(btn);
      });
      window.SagaArt.preload(
        choices.map((choice) => {
          const next = STORY.nodes[choice.to];
          return next ? next.scene || choice.to : choice.to;
        })
      );
    }
    document.body.dataset.size = String(textSize);
    save();
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  }

  function maybeStartBattle() {
    if (RPG.isBattleNode(state.nodeId) && !state.clearedBattles[state.nodeId] && !state.battle && !state.recovery) {
      RPG.startBattle(state, state.nodeId);
    }
  }

  function recordEnding(id, ending) {
    if (!chronicle.endings[id]) {
      chronicle.endings[id] = { title: ending.title, epitaph: ending.epitaph, kind: ending.kind };
      if (ending.kind === "death") chronicle.deaths += 1;
      saveChronicle();
    }
  }

  function choose(choice) {
    clickTone();
    state.history.push(snapshot());
    const notes = RPG.applyChoiceEffects(state, state.nodeId, choice.label);
    applyFlags(choice);
    state.path.push({ from: state.nodeId, label: choice.label, to: choice.to });
    state.nodeId = choice.to;
    state.battle = null;
    state.recovery = null;
    maybeStartBattle();
    showToast(notes);
    render();
  }

  function rewind() {
    if (!state.history.length) return;
    const prev = state.history.pop();
    state.nodeId = prev.nodeId;
    state.flags = prev.flags;
    state.path = prev.path;
    RPG.restoreRpg(state, prev);
    render();
  }

  function startNew() {
    chronicle.runs += 1;
    saveChronicle();
    state = freshState();
    showPlay();
    maybeStartBattle();
    render();
  }

  function continueSave() {
    const saved = loadSave();
    if (!saved) return startNew();
    state = saved;
    textSize = saved.textSize || 1;
    showPlay();
    render();
  }

  function showPlay() {
    els.title.hidden = true;
    els.play.hidden = false;
    renderHud();
  }

  function showTitle() {
    els.play.hidden = true;
    els.title.hidden = false;
    els.hud.hidden = true;
    window.SagaArt.paint(document.getElementById("title-art"), "title");
    window.SagaArt.preload(["dawn", "oath", "axe", "raven", "skald"]);
    const saved = loadSave();
    els.continueBtn.hidden = !saved;
    updateChronicleCount();
  }

  function updateChronicleCount() {
    const n = Object.keys(chronicle.endings).length;
    const total = Object.keys(STORY.endings).length;
    els.chronCount.textContent =
      n + " / " + total + " endings uncovered · battle deaths " + (chronicle.battleDeaths || 0);
  }

  function renderChronicle() {
    updateChronicleCount();
    const ids = Object.keys(STORY.endings);
    let html = ids
      .map((id) => {
        const found = chronicle.endings[id];
        const meta = STORY.endings[id];
        if (!found) {
          return '<li class="chron-item locked"><strong>Unknown ending</strong><span>A path not yet walked.</span></li>';
        }
        return (
          '<li class="chron-item ' +
          meta.kind +
          '"><strong>' +
          meta.title +
          "</strong><span>" +
          meta.epitaph +
          "</span></li>"
        );
      })
      .join("");
    if (state) {
      html =
        '<li class="chron-item"><strong>Kindred now</strong><span>' +
        RPG.endingReflection(state) +
        "</span></li>" +
        html;
    }
    els.chronList.innerHTML = html;
  }

  function renderLog() {
    if (!state || !state.path.length) {
      els.logList.innerHTML = "<li>The saga has only just begun.</li>";
      return;
    }
    els.logList.innerHTML = state.path
      .map((step, i) => "<li><em>" + (i + 1) + ".</em> " + step.label + "</li>")
      .join("");
  }

  function renderKindred() {
    els.kindredList.innerHTML = Object.keys(RPG.KINDRED)
      .map((key) => {
        const meta = RPG.KINDRED[key];
        const value = state ? state.kindred[key] : 0;
        const regard = RPG.kindredRegard(key, value);
        return (
          '<li class="kindred-item"><strong>' +
          meta.name +
          " · " +
          regard.label +
          " (" +
          value +
          ")</strong><span>" +
          meta.blurb +
          "</span><span>" +
          regard.line +
          " " +
          regard.boon +
          "</span></li>"
        );
      })
      .join("");
  }

  function renderSatchel() {
    if (!state) {
      els.satchelBody.innerHTML = "<p class='note'>Begin a saga to carry provisions.</p>";
      return;
    }
    els.satchelBody.innerHTML =
      "<p class='note'>Life " +
      state.life +
      "/100 · Stamina " +
      state.stamina +
      "/100</p>" +
      provisionButton("poultice", "Yarrow Poultice") +
      provisionButton("mead", "Mead Flask") +
      provisionButton("smoked", "Smoked Provisions");
    els.satchelBody.querySelectorAll("[data-prov]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const result = RPG.useProvision(state, btn.getAttribute("data-prov"));
        if (result.ok) {
          showToast([result.note]);
          renderSatchel();
          renderHud();
          renderItems();
          save();
        } else {
          showToast([result.reason]);
        }
      });
    });
  }

  function provisionButton(key, label) {
    return (
      '<button class="choice" type="button" data-prov="' +
      key +
      '"><span class="choice-label">' +
      label +
      " · " +
      state.provisions[key] +
      "</span></button>"
    );
  }

  function cycleText() {
    textSize = textSize === 1 ? 2 : textSize === 2 ? 0 : 1;
    document.body.dataset.size = String(textSize);
    if (state) save();
  }

  function ensureAudio() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  function clickTone() {
    if (!audioOn) return;
    const ctx = ensureAudio();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "triangle";
    o.frequency.value = 220;
    g.gain.value = 0.04;
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
    o.stop(ctx.currentTime + 0.13);
  }

  function clashTone() {
    if (!audioOn) return;
    const ctx = ensureAudio();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "square";
    o.frequency.value = 180;
    g.gain.value = 0.05;
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.frequency.exponentialRampToValueAtTime(70, ctx.currentTime + 0.16);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
    o.stop(ctx.currentTime + 0.19);
  }

  function hornTone() {
    if (!audioOn) return;
    const ctx = ensureAudio();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sawtooth";
    o.frequency.value = 140;
    g.gain.value = 0.04;
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.frequency.linearRampToValueAtTime(220, ctx.currentTime + 0.28);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
    o.stop(ctx.currentTime + 0.42);
  }

  function startAmbience() {
    const ctx = ensureAudio();
    stopAmbience();
    const bufferSize = 2 * ctx.sampleRate;
    const noise = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0.035;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    ambience = { src, gain };
  }

  function stopAmbience() {
    if (ambience) {
      try {
        ambience.src.stop();
      } catch (err) {}
      ambience = null;
    }
  }

  function toggleAudio() {
    audioOn = !audioOn;
    els.audioBtn.setAttribute("aria-pressed", audioOn ? "true" : "false");
    els.audioBtn.textContent = audioOn ? "Sound on" : "Sound off";
    if (audioOn) startAmbience();
    else stopAmbience();
  }

  function openDrawer(which) {
    els.log.hidden = which !== "log";
    els.chronicle.hidden = which !== "chronicle";
    els.kindred.hidden = which !== "kindred";
    els.satchel.hidden = which !== "satchel";
    if (which === "log") renderLog();
    if (which === "chronicle") renderChronicle();
    if (which === "kindred") renderKindred();
    if (which === "satchel") renderSatchel();
  }

  function closeDrawers() {
    els.log.hidden = true;
    els.chronicle.hidden = true;
    els.kindred.hidden = true;
    els.satchel.hidden = true;
  }

  function flashHit() {
    document.body.classList.add("hit-flash");
    setTimeout(() => document.body.classList.remove("hit-flash"), 180);
  }

  function doBattle(action, provisionKey) {
    const before = state.life;
    const result = RPG.act(state, action, provisionKey);
    if (!result.ok) {
      showToast([result.reason || "That cannot be done."]);
      return;
    }
    if (action === "cry") hornTone();
    else clashTone();
    if (state.life < before) flashHit();
    render();
  }

  document.getElementById("btn-begin").addEventListener("click", startNew);
  els.continueBtn.addEventListener("click", continueSave);
  document.getElementById("btn-rewind").addEventListener("click", rewind);
  document.getElementById("btn-restart").addEventListener("click", startNew);
  document.getElementById("btn-log").addEventListener("click", () => openDrawer("log"));
  document.getElementById("btn-chronicle").addEventListener("click", () => openDrawer("chronicle"));
  document.getElementById("btn-kindred").addEventListener("click", () => openDrawer("kindred"));
  document.getElementById("btn-satchel").addEventListener("click", () => openDrawer("satchel"));
  document.getElementById("btn-title-chronicle").addEventListener("click", () => openDrawer("chronicle"));
  document.getElementById("btn-close-log").addEventListener("click", closeDrawers);
  document.getElementById("btn-close-chron").addEventListener("click", closeDrawers);
  document.getElementById("btn-close-kindred").addEventListener("click", closeDrawers);
  document.getElementById("btn-close-satchel").addEventListener("click", closeDrawers);
  document.getElementById("btn-strike").addEventListener("click", () => doBattle("strike"));
  document.getElementById("btn-heavy").addEventListener("click", () => doBattle("heavy"));
  document.getElementById("btn-guard").addEventListener("click", () => doBattle("guard"));
  document.getElementById("btn-feint").addEventListener("click", () => doBattle("feint"));
  document.getElementById("btn-cry").addEventListener("click", () => doBattle("cry"));
  document.getElementById("btn-battle-poultice").addEventListener("click", () => doBattle("provision", "poultice"));
  document.getElementById("btn-battle-mead").addEventListener("click", () => doBattle("provision", "mead"));
  document.getElementById("btn-bind").addEventListener("click", () => {
    RPG.bindWounds(state);
    render();
  });
  document.getElementById("btn-battle-satchel").addEventListener("click", () => openDrawer("satchel"));
  document.getElementById("btn-continue-saga").addEventListener("click", () => {
    RPG.finishRecovery(state);
    render();
  });
  document.getElementById("btn-retry").addEventListener("click", () => {
    RPG.retryBattle(state);
    render();
  });
  document.getElementById("btn-defeat-rewind").addEventListener("click", rewind);
  document.getElementById("btn-defeat-restart").addEventListener("click", startNew);
  document.getElementById("btn-accept-fate").addEventListener("click", () => {
    chronicle.battleDeaths = (chronicle.battleDeaths || 0) + 1;
    chronicle.deaths += 1;
    saveChronicle();
    startNew();
  });
  els.textBtn.addEventListener("click", cycleText);
  els.audioBtn.addEventListener("click", toggleAudio);
  document.getElementById("btn-home").addEventListener("click", () => {
    closeDrawers();
    showTitle();
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => {});
    });
  }

  const saved = loadSave();
  if (saved && saved.textSize != null) textSize = saved.textSize;
  document.body.dataset.size = String(textSize);
  showTitle();

  window.SagaGame = {
    getState: () => state,
    visibleChoices,
    startNew,
    continueSave,
    rewind,
    chooseByIndex: (i) => {
      const node = STORY.nodes[state.nodeId];
      const choices = visibleChoices(node);
      if (choices[i]) choose(choices[i]);
    },
    go: (id) => {
      state.nodeId = id;
      state.battle = null;
      state.recovery = null;
      maybeStartBattle();
      render();
    },
    battleAct: (action, key) => doBattle(action, key),
  };
})();
