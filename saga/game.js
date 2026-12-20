/* The Oath-Ring — CYOA engine: save, rewind, chronicle, audio. */
(function () {
  const STORY = window.SAGA_STORY;
  const SAVE_KEY = "oath-ring-saga-v1";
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
  };

  let state = null;
  let chronicle = loadChronicle();
  let audioOn = false;
  let audioCtx = null;
  let ambience = null;
  let textSize = 1;

  function loadChronicle() {
    try {
      const raw = localStorage.getItem(CHRON_KEY);
      if (!raw) return { endings: {}, deaths: 0, runs: 0 };
      const data = JSON.parse(raw);
      data.endings = data.endings || {};
      return data;
    } catch (err) {
      return { endings: {}, deaths: 0, runs: 0 };
    }
  }

  function saveChronicle() {
    localStorage.setItem(CHRON_KEY, JSON.stringify(chronicle));
  }

  function freshState() {
    return {
      nodeId: STORY.start,
      flags: {},
      path: [],
      history: [],
      textSize: textSize,
    };
  }

  function save() {
    if (!state) return;
    state.textSize = textSize;
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !STORY.nodes[data.nodeId]) return null;
      return data;
    } catch (err) {
      return null;
    }
  }

  function visibleChoices(node) {
    const flags = state.flags || {};
    return (node.choices || []).filter((c) => {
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
    return {
      nodeId: state.nodeId,
      flags: Object.assign({}, state.flags),
      path: state.path.slice(),
    };
  }

  function renderItems() {
    const keys = Object.keys(STORY.items).filter((k) => state.flags[k]);
    if (!keys.length) {
      els.items.hidden = true;
      els.items.innerHTML = "";
      return;
    }
    els.items.hidden = false;
    els.items.innerHTML = keys
      .map((k) => '<span class="item-pill">' + STORY.items[k] + "</span>")
      .join("");
  }

  function render() {
    const node = STORY.nodes[state.nodeId];
    if (!node) return;
    const sceneId = node.scene || state.nodeId;
    window.SagaArt.paint(els.art, sceneId);
    els.kicker.textContent = node.kicker || "";
    els.heading.textContent = node.title || "";
    els.prose.innerHTML = (node.paragraphs || [])
      .map((p) => "<p>" + p + "</p>")
      .join("");
    renderItems();

    const endingId = node.ending;
    if (endingId) {
      const ending = STORY.endings[endingId];
      els.choices.innerHTML = "";
      els.choices.hidden = true;
      els.ending.hidden = false;
      els.heading.hidden = true;
      els.banner.textContent = ending.banner;
      els.banner.dataset.kind = ending.kind;
      els.epitaph.textContent = ending.epitaph;
      document.getElementById("ending-title").textContent = ending.title;
      recordEnding(endingId, ending);
    } else {
      els.ending.hidden = true;
      els.choices.hidden = false;
      els.heading.hidden = false;
      const choices = visibleChoices(node);
      els.choices.innerHTML = "";
      choices.forEach((choice, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice";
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
    applyFlags(choice);
    state.path.push({ from: state.nodeId, label: choice.label, to: choice.to });
    state.nodeId = choice.to;
    render();
  }

  function rewind() {
    if (!state.history.length) return;
    const prev = state.history.pop();
    state.nodeId = prev.nodeId;
    state.flags = prev.flags;
    state.path = prev.path;
    render();
  }

  function startNew() {
    chronicle.runs += 1;
    saveChronicle();
    state = freshState();
    showPlay();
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
  }

  function showTitle() {
    els.play.hidden = true;
    els.title.hidden = false;
    window.SagaArt.paint(document.getElementById("title-art"), "title");
    window.SagaArt.preload(["dawn", "oath", "axe", "raven", "skald"]);
    const saved = loadSave();
    els.continueBtn.hidden = !saved;
    updateChronicleCount();
  }

  function updateChronicleCount() {
    const n = Object.keys(chronicle.endings).length;
    const total = Object.keys(STORY.endings).length;
    els.chronCount.textContent = n + " / " + total + " endings uncovered";
  }

  function renderChronicle() {
    updateChronicleCount();
    const ids = Object.keys(STORY.endings);
    els.chronList.innerHTML = ids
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
    if (which === "log") renderLog();
    if (which === "chronicle") renderChronicle();
  }

  function closeDrawers() {
    els.log.hidden = true;
    els.chronicle.hidden = true;
  }

  document.getElementById("btn-begin").addEventListener("click", startNew);
  els.continueBtn.addEventListener("click", continueSave);
  document.getElementById("btn-rewind").addEventListener("click", rewind);
  document.getElementById("btn-restart").addEventListener("click", startNew);
  document.getElementById("btn-log").addEventListener("click", () => openDrawer("log"));
  document.getElementById("btn-chronicle").addEventListener("click", () => openDrawer("chronicle"));
  document.getElementById("btn-title-chronicle").addEventListener("click", () => openDrawer("chronicle"));
  document.getElementById("btn-close-log").addEventListener("click", closeDrawers);
  document.getElementById("btn-close-chron").addEventListener("click", closeDrawers);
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
      render();
    },
  };
})();
