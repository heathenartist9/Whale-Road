/* Open-ended Viking saga RPG engine. */
(function () {
  const W = window.SAGA_WORLD;
  const RPG = window.SagaRpg;
  const SCENES = window.SAGA_SCENES;
  const SAVE = "oath-ring-saga-v5";
  const OLD = ["oath-ring-saga-v4", "oath-ring-saga-v3", "oath-ring-saga-v2", "oath-ring-saga-v1"];
  const CHRON = "oath-ring-chronicle-v2";

  const $ = (id) => document.getElementById(id);
  let state = null;
  let draft = null;
  let chronicle = loadChronicle();
  let textSize = 1;
  let audioOn = false;
  let toastTimer = 0;
  let creatorBuild = "maiden";

  function loadChronicle() {
    try {
      const raw = localStorage.getItem(CHRON);
      return raw ? JSON.parse(raw) : { achievements: {}, bosses: {}, titles: [], deaths: 0, bestDays: 0 };
    } catch (e) {
      return { achievements: {}, bosses: {}, titles: [], deaths: 0, bestDays: 0 };
    }
  }
  function saveChronicle() { localStorage.setItem(CHRON, JSON.stringify(chronicle)); }

  function seasonOf(day) {
    const i = Math.floor(((day - 1) % 40) / 10);
    return ["Autumn", "Deep Winter", "Spring Thaw", "Raiding Summer"][i];
  }

  function defaultUnlocks() {
    return {
      saltvik: true,
      ketil: false,
      birch: false,
      ravenstead: false,
      skerries: false,
      barrow: false,
      frostfang: false,
      whale: false,
    };
  }

  function defaultOptions() {
    return { volva: true, hall: true, blood: true, docks: true, armory: false, healer: false, feast: false, hird: false, thing: false };
  }

  function freshDraft() {
    return {
      name: "Ashild",
      byname: "Ironhand",
      build: "maiden",
      portraitId: "f1",
      origin: "housecarl",
      god: "thor",
    };
  }

  function freshState(draftViking) {
    const d = draftViking || freshDraft();
    const origin = W.ORIGINS[d.origin] || W.ORIGINS.housecarl;
    const kindred = { hird: 0, fjord: 0, skald: 0, volva: 0, skarde: 0, seaking: 0 };
    Object.keys(origin.kindred || {}).forEach((k) => { kindred[k] = origin.kindred[k]; });
    const maxLife = origin.maxLife + (d.god === "thor" ? 10 : 0);
    const portraitId = d.portraitId || window.SagaPortrait.defaultId(d.build || "maiden");
    const state0 = {
      version: 5,
      name: d.name,
      byname: d.byname,
      build: d.build || "maiden",
      portraitId: portraitId,
      look: { build: d.build || "maiden" },
      origin: d.origin,
      god: d.god,
      day: 1,
      location: "saltvik",
      view: "hold",
      life: maxLife,
      maxLife: maxLife,
      stamina: origin.maxStamina,
      maxStamina: origin.maxStamina,
      legendary: 0,
      silver: origin.silver,
      provisions: { mead: 1, poultice: origin.poultice || 1, smoked: 1, pelts: 0 },
      gear: { weapon: origin.weapon, armor: origin.armor, relic: origin.relic || "oath_ring" },
      owned: {
        weapons: [origin.weapon],
        armors: [origin.armor],
        relics: [origin.relic || "oath_ring"],
      },
      kindred: kindred,
      quests: { blood: 0, barrow: 0, thing: 0, wolf: 0 },
      questDone: {},
      contracts: [],
      recent: [],
      dispatches: [],
      flags: {},
      unlocked: defaultUnlocks(),
      options: defaultOptions(),
      ward: origin.relic === "volva_charm" ? 1 : 0,
      log: ["The saga of " + d.name + " " + d.byname + " begins at Saltvik."],
      battle: null,
      recovery: null,
      death: null,
      encounter: null,
      encounterFollow: null,
      afterScene: null,
      sceneId: "saltvik_open",
      sceneArt: W.LOCATIONS.saltvik.art,
      sceneTitle: "The High Seat Is Empty",
      sceneParagraphs: [],
      bosses: {},
      safeCamp: null,
      textSize: textSize,
    };
    refreshContracts(state0);
    applyScene(state0, "saltvik_open");
    return state0;
  }

  function ensureV5(raw) {
    raw.version = 5;
    raw.flags = raw.flags || {};
    raw.unlocked = Object.assign(defaultUnlocks(), raw.unlocked || {});
    raw.options = Object.assign(defaultOptions(), raw.options || {});
    raw.unlocked.saltvik = true;
    raw.options.volva = true;
    if (!raw.portraitId) {
      const build = (raw.look && raw.look.build) || raw.build || "maiden";
      raw.build = build;
      raw.portraitId = window.SagaPortrait.defaultId(build);
    }
    if (!raw.sceneId) raw.sceneId = raw.location === "saltvik" && raw.day === 1 ? "saltvik_open" : SCENES.hubId(raw.location || "saltvik");
    if (!raw.sceneParagraphs) raw.sceneParagraphs = raw.sceneText ? [raw.sceneText] : [];
    if (typeof raw.ward !== "number") raw.ward = 0;
    return raw;
  }

  function migrate(raw) {
    if (!raw || typeof raw !== "object") return null;
    if (raw.name && W.LOCATIONS[raw.location || "saltvik"]) {
      if (raw.version === 5) return ensureV5(raw);
      const upgraded = ensureV5(raw);
      if (raw.version === 4) {
        upgraded.unlocked.ketil = true;
        upgraded.unlocked.birch = true;
        upgraded.options.armory = true;
        upgraded.options.healer = true;
        upgraded.options.feast = true;
        upgraded.options.hird = true;
        if ((raw.quests && raw.quests.blood) >= 2) upgraded.unlocked.ravenstead = true;
        if (raw.location && raw.location !== "saltvik") upgraded.unlocked[raw.location] = true;
        upgraded.sceneId = SCENES.hubId(upgraded.location || "saltvik");
        upgraded.log = upgraded.log || [];
        upgraded.log.unshift("An older saga was carried forward. The Völva's hut is open, and the fjord now unlocks shore by shore.");
      } else {
        const migrated = freshState(freshDraft());
        if (typeof raw.life === "number") migrated.life = Math.min(migrated.maxLife, raw.life);
        if (typeof raw.stamina === "number") migrated.stamina = Math.min(migrated.maxStamina, raw.stamina);
        if (typeof raw.legendary === "number") migrated.legendary = raw.legendary;
        if (raw.kindred) {
          ["hird", "fjord", "skald", "volva"].forEach((k) => {
            if (typeof raw.kindred[k] === "number") migrated.kindred[k] = raw.kindred[k];
          });
        }
        migrated.log.unshift("An older saga was carried forward into the open fjord.");
        return migrated;
      }
      return upgraded;
    }
    return null;
  }

  function loadSave() {
    const keys = [SAVE].concat(OLD);
    for (let i = 0; i < keys.length; i++) {
      try {
        const raw = localStorage.getItem(keys[i]);
        if (!raw) continue;
        const data = migrate(JSON.parse(raw));
        if (data) return data;
      } catch (e) {}
    }
    return null;
  }

  function save() {
    if (!state) return;
    state.textSize = textSize;
    localStorage.setItem(SAVE, JSON.stringify(state));
  }

  function toast(msg) {
    const el = $("toast");
    el.hidden = false;
    el.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2800);
  }

  function fullName() {
    return state.name + " " + state.byname;
  }

  function paint(art) {
    window.SagaArt.paint($("art"), art || state.sceneArt);
  }

  function addLog(line) {
    state.log.unshift(line);
    state.log = state.log.slice(0, 40);
  }

  function shiftKindred(delta) {
    const notes = [];
    Object.keys(delta || {}).forEach((k) => {
      const gain = delta[k] + (state.god === "freyja" && delta[k] > 0 ? 1 : 0);
      state.kindred[k] = RPG.clamp((state.kindred[k] || 0) + gain, -10, 10);
      notes.push(k + " " + (gain > 0 ? "+" : "") + gain);
    });
    return notes;
  }

  function unlockLocations(ids, reason) {
    (ids || []).forEach((id) => {
      if (!W.LOCATIONS[id] || state.unlocked[id]) return;
      state.unlocked[id] = true;
      const msg = "New shore: " + W.LOCATIONS[id].name;
      toast(msg);
      addLog(msg + (reason ? ". " + reason : ""));
    });
  }

  function unlockOptions(ids) {
    (ids || []).forEach((id) => {
      if (state.options[id]) return;
      state.options[id] = true;
      const labels = { armory: "Armory and Smithy", healer: "Healer's Hearth", feast: "Hold a Feast", hird: "Address the Hird", thing: "Winter Thing" };
      if (labels[id]) {
        toast("New option: " + labels[id]);
        addLog("Unlocked: " + labels[id]);
      }
    });
  }

  function applyUnlock(unlock) {
    if (!unlock) return;
    unlockLocations(unlock.locations);
    unlockOptions(unlock.options);
  }

  function applyEffect(fx) {
    if (!fx) return;
    if (fx.life) state.life = RPG.clamp(state.life + fx.life, 0, state.maxLife);
    if (fx.stamina) state.stamina = RPG.clamp(state.stamina + fx.stamina, 0, state.maxStamina);
    if (fx.silver) state.silver = Math.max(0, state.silver + fx.silver);
    if (fx.legendary) state.legendary = RPG.clamp(state.legendary + fx.legendary, 0, 100);
    if (fx.smoked) state.provisions.smoked = Math.max(0, state.provisions.smoked + fx.smoked);
    if (fx.poultice) state.provisions.poultice = Math.max(0, state.provisions.poultice + fx.poultice);
    if (fx.pelts) state.provisions.pelts = Math.max(0, state.provisions.pelts + fx.pelts);
    if (fx.kindred) toast(shiftKindred(fx.kindred).join(" · "));
    if (fx.note) addLog(fx.note);
    if (fx.ward) state.ward = Math.max(state.ward || 0, fx.ward);
    if (fx.cure) state.flags.frostbite = false;
    if (fx.frostbite) state.flags.frostbite = true;
    if (fx.vessel) state.flags.vessel = true;
    if (fx.healFull) {
      state.life = state.maxLife;
      state.stamina = state.maxStamina;
    }
    if (fx.rest) {
      state.life = RPG.clamp(state.life + 16, 0, state.maxLife);
      state.stamina = state.maxStamina;
    }
    if (fx.camp) {
      state.safeCamp = JSON.parse(JSON.stringify(Object.assign({}, state, { safeCamp: null, battle: null })));
    }
    if (fx.sellPelts && state.provisions.pelts > 0) {
      state.silver += state.provisions.pelts * 7;
      toast("Sold pelts for " + state.provisions.pelts * 7 + " silver.");
      state.provisions.pelts = 0;
    }
    if (fx.spear && state.owned.weapons.indexOf("barrow_spear") < 0) {
      state.owned.weapons.push("barrow_spear");
      state.gear.weapon = "barrow_spear";
      toast("Claimed the Barrow-Forged Spear.");
    }
    if (fx.thing) claimThing();
    if (fx.battle) beginBattle(fx.battle);
    if (state.life <= 0) {
      state.death = { kind: "hazard", title: "The Road Takes You", epitaph: "Cold, iron, or the sea finished what the hall began. Load a safe camp, or begin again." };
    }
  }

  function applyScene(s, id) {
    const scene = SCENES.get(id, s);
    s.sceneId = id;
    s.sceneArt = scene.art;
    s.sceneTitle = scene.title;
    s.sceneKicker = scene.kicker || W.LOCATIONS[s.location].name;
    s.sceneParagraphs = scene.paragraphs || [];
    s.sceneChoices = scene.choices || [];
    s.sceneText = (scene.paragraphs || []).join(" ");
  }

  function enterScene(id) {
    state.encounter = null;
    state.encounterFollow = null;
    state.view = "hold";
    applyScene(state, id);
    render();
  }

  function refreshContracts(s) {
    const pool = W.CONTRACTS.slice();
    s.contracts = [];
    while (s.contracts.length < 3 && pool.length) {
      const i = Math.floor(Math.random() * pool.length);
      s.contracts.push(pool.splice(i, 1)[0]);
    }
  }

  function worldTick() {
    if (state.day % 3 !== 0) return;
    const events = [
      "Skarde's ships have been seen off Ketil's Cove. Prices will rise if the blockade holds.",
      "Raiders struck Saltvik's fishing boats in the night. The fjord-folk want blood or protection.",
      "Deep winter stores are thin. A hard bargain at the Thing would steady the hold.",
      "The sea-kings offer safe passage for silver, and knives for anyone who refuses.",
    ];
    const text = events[state.day % events.length];
    state.dispatches.unshift({ day: state.day, text: text });
    state.dispatches = state.dispatches.slice(0, 5);
    addLog("Dispatch: " + text);
    if (seasonOf(state.day) === "Deep Winter") state.life = RPG.clamp(state.life - 2, 1, state.maxLife);
  }

  function pickEncounter() {
    const recent = state.recent || [];
    const pool = W.ENCOUNTERS.filter((e) => recent.indexOf(e.id) === -1);
    const list = pool.length ? pool : W.ENCOUNTERS;
    return list[Math.floor(Math.random() * list.length)];
  }

  function travelTo(id) {
    if (!W.LOCATIONS[id]) return;
    if (!state.unlocked[id]) {
      toast(W.LOCATIONS[id].lockedHint || "That shore is still locked.");
      return;
    }
    if (id === state.location) {
      state.view = "hold";
      enterScene(SCENES.hubId(id));
      return;
    }
    state.day += 1;
    state.location = id;
    state.view = "hold";
    state.encounter = null;
    state.encounterFollow = null;
    worldTick();
    const loc = W.LOCATIONS[id];
    addLog("Traveled to " + loc.name + " on day " + state.day + ".");
    if (loc.danger && Math.random() < 0.72) {
      const enc = pickEncounter();
      state.recent.unshift(enc.id);
      state.recent = state.recent.slice(0, 5);
      state.encounter = enc;
      state.sceneArt = enc.art;
      state.sceneTitle = enc.title;
      state.sceneKicker = "Travel encounter";
      state.sceneParagraphs = [
        enc.text,
        "The road has narrowed to this moment. Whatever you choose will not leave the same options sitting in front of you.",
        "Read the ground, the faces, and the weather. Then pick the answer you can live with.",
      ];
      render();
      return;
    }
    enterScene(SCENES.hubId(id));
    if (state.life <= 0) {
      state.death = { kind: "hazard", title: "Lost on the Road", epitaph: "The fjord kept what it took." };
      render();
    }
  }

  function beginBattle(enemyId) {
    const def = W.ENEMIES[enemyId];
    RPG.startBattle(state, enemyId);
    if (def) {
      state.sceneArt = def.art;
      state.sceneTitle = def.name;
    }
  }

  function chooseScene(choice) {
    if (!choice) return;
    applyUnlock(choice.unlock);
    if (choice.toast) toast(choice.toast);
    if (choice.quest) {
      Object.keys(choice.quest).forEach((k) => {
        state.quests[k] = Math.max(state.quests[k] || 0, choice.quest[k]);
      });
    }
    applyEffect(choice.effect);
    if (choice.battle) {
      state.afterScene = choice.afterBattle || SCENES.hubId(state.location);
      beginBattle(choice.battle);
      render();
      return;
    }
    if (choice.next === "armory_gear") {
      state.view = "gear";
      render();
      return;
    }
    if (choice.next === "map_prompt") {
      state.view = "map";
      render();
      return;
    }
    checkQuestEndings();
    if (choice.hub || (choice.next && choice.next.indexOf("hub_") === 0)) {
      enterScene(choice.next || SCENES.hubId(state.location));
      return;
    }
    if (choice.next) enterScene(choice.next);
  }

  function encounterParagraphs(enc) {
    return [
      enc.text,
      "The moment does not sit still. Wind, hunger, or steel will answer whatever you do next.",
      "Choose, and the road will give you a different set of choices than the ones that brought you here.",
    ];
  }

  function resolveEncounter(i) {
    const enc = state.encounter;
    if (!enc) return;
    const choice = enc.choices[i];
    applyEffect(choice.effect);
    addLog(enc.title + ": " + choice.label);
    if (choice.effect && choice.effect.battle) {
      state.afterScene = "encounter_follow";
      state.encounterFollow = {
        title: enc.title,
        art: enc.art,
        paragraphs: [
          "Steel answers the road. When the fight is done, the encounter is no longer the same question.",
          "Breath comes back in pieces. The fjord waits to see whether you press the advantage or leave while you can still choose.",
          "The old travel options are gone. What remains is the aftermath.",
        ],
        choices: [
          { label: "Press on from the fight", next: SCENES.hubId(state.location) },
          { label: "Bind what you can and take stock", next: SCENES.hubId(state.location) },
        ],
      };
      state.encounter = null;
      render();
      return;
    }
    state.encounter = null;
    state.encounterFollow = {
      title: enc.title + " · Aftermath",
      art: enc.art,
      paragraphs: [
        "You chose: " + choice.label + ". The road answers in the only language it has: consequence.",
        choice.effect && choice.effect.note ? choice.effect.note : "What was in front of you a moment ago is finished. The next decision is a new one.",
        "You can take stock of the shore you were traveling to, or turn the day toward the work that remains.",
      ],
      choices: [
        { label: "Continue to " + W.LOCATIONS[state.location].name, next: SCENES.hubId(state.location) },
        { label: "Open the fjord map", next: "map_prompt" },
      ],
    };
    render();
  }

  function checkQuestEndings() {
    if (state.bosses.skarde && state.quests.blood >= 3) {
      state.questDone.blood = true;
      claimTitle("Skarde's Bane", W.ART.legend);
    }
    if (state.bosses.barrowking) {
      state.quests.barrow = 3;
      state.questDone.barrow = true;
      if (state.owned.weapons.indexOf("barrow_spear") < 0) state.owned.weapons.push("barrow_spear");
      claimTitle("Barrow-Sworn", W.ART.legend);
    }
    if (state.bosses.whitewolf) {
      state.quests.wolf = 2;
      state.questDone.wolf = true;
      shiftKindred({ fjord: 2 });
      claimTitle("Wolf-Slayer", W.ART.survive);
    }
    const backing = state.kindred.hird + state.kindred.fjord + state.kindred.skald;
    if (backing >= 10 && state.legendary >= 40 && !state.questDone.thing) {
      state.quests.thing = 2;
      state.options.thing = true;
    }
    if (state.flags.volvaMet && !state.unlocked.barrow && (state.quests.blood || 0) >= 1) {
      unlockLocations(["barrow"], "The Völva's omen and the murder both point inland.");
    }
    if (state.flags.volvaMet && !state.unlocked.frostfang && (state.kindred.volva || 0) >= 2) {
      unlockLocations(["frostfang"], "The Völva spoke of the ridge.");
    }
  }

  function claimTitle(title, art) {
    if (state.titlesClaimed && state.titlesClaimed[title]) return;
    state.titlesClaimed = state.titlesClaimed || {};
    state.titlesClaimed[title] = true;
    chronicle.titles = chronicle.titles || [];
    if (chronicle.titles.indexOf(title) < 0) chronicle.titles.push(title);
    chronicle.bestDays = Math.max(chronicle.bestDays || 0, state.day);
    saveChronicle();
    state.sceneArt = art;
    state.sceneTitle = title;
    state.sceneParagraphs = [fullName() + " is now called " + title + ". The fjord will use the name whether you like it or not."];
    toast("Title claimed: " + title);
  }

  function buy(kind, id) {
    const item = W.GEAR[kind][id];
    if (!item) return;
    const bag = kind === "weapons" ? "weapons" : kind === "armors" ? "armors" : "relics";
    if (state.owned[bag].indexOf(id) >= 0) {
      equip(kind, id);
      return;
    }
    let cost = item.cost;
    if (state.kindred.fjord >= 4) cost = Math.max(0, cost - 4);
    if (state.silver < cost) { toast("Not enough silver."); return; }
    state.silver -= cost;
    state.owned[bag].push(id);
    equip(kind, id);
  }

  function equip(kind, id) {
    if (kind === "weapons") state.gear.weapon = id;
    if (kind === "armors") state.gear.armor = id;
    if (kind === "relics") state.gear.relic = id;
    toast("Equipped " + W.GEAR[kind][id].name);
    render();
  }

  function renderHud() {
    const rank = RPG.legendaryRank(state.legendary);
    $("hud").hidden = false;
    window.SagaPortrait.mount($("hud-portrait"), state.portraitId);
    $("hud-meta").textContent = fullName() + " · " + W.LOCATIONS[state.location].name + " · Day " + state.day + " · " + seasonOf(state.day) + " · " + state.silver + " silver";
    $("hud-bars").innerHTML =
      bar("Life", state.life, state.maxLife, "life") +
      bar("Stamina", state.stamina, state.maxStamina, "stamina") +
      bar("Legendary · " + rank, state.legendary, 100, "legend");
  }

  function bar(label, value, max, kind) {
    const pct = Math.max(0, Math.min(100, Math.round((value / max) * 100)));
    return '<div class="hud-row"><div class="hud-label"><span>' + label + "</span><span>" + value + "/" + max + '</span></div><div class="hud-track"><div class="hud-fill ' + kind + '" style="width:' + pct + '%"></div></div></div>';
  }

  function proseHtml(paragraphs) {
    return (paragraphs || []).map((p) => "<p>" + p + "</p>").join("");
  }

  function render() {
    if (!state) return;
    $("title-screen").hidden = true;
    $("creator-screen").hidden = true;
    $("play-screen").hidden = false;
    renderHud();
    paint(state.death && state.death.art ? state.death.art : (state.battle ? state.battle.art : state.sceneArt));
    $("kicker").textContent = state.encounter ? "Travel encounter" : (state.sceneKicker || W.LOCATIONS[state.location].name);
    $("heading").textContent = state.sceneTitle;
    $("prose").innerHTML = proseHtml(state.sceneParagraphs && state.sceneParagraphs.length ? state.sceneParagraphs : [state.sceneText || ""]);
    $("actions").innerHTML = "";
    $("battle-panel").hidden = true;
    $("recovery-panel").hidden = true;
    $("defeat-panel").hidden = true;
    $("prose").hidden = false;
    $("sheet-portrait-wrap").hidden = true;

    if (state.death) {
      $("defeat-panel").hidden = false;
      $("prose").hidden = true;
      $("death-title").textContent = state.death.title;
      $("death-epitaph").textContent = state.death.epitaph;
      $("btn-retry").hidden = !(state.battle && state.battle.lost);
    } else if (state.battle && !state.battle.over) {
      $("battle-panel").hidden = false;
      $("prose").hidden = true;
      const b = state.battle;
      $("enemy-name").textContent = b.name;
      $("enemy-title").textContent = b.title + (b.armor ? " · Armor " + b.armor : "");
      $("enemy-hp-text").textContent = b.hp + "/" + b.maxHp;
      $("enemy-hp-fill").style.width = Math.round((b.hp / b.maxHp) * 100) + "%";
      $("enemy-intent").textContent = b.intent.text;
      $("status-pills").innerHTML = RPG.statusPills(state).map((p) => '<span class="pill">' + p + "</span>").join("");
      $("combat-log").innerHTML = b.log.map((l) => "<p>" + l + "</p>").join("");
      $("btn-cry").disabled = state.legendary < 20 || b.cryUsed;
      $("btn-heavy").disabled = state.stamina < 32;
      $("btn-strike").disabled = state.stamina < 8;
    } else if (state.recovery && !state.recovery.bound) {
      $("recovery-panel").hidden = false;
      $("prose").hidden = true;
      $("recovery-note").textContent = state.recovery.note;
    } else if (state.encounter) {
      state.sceneParagraphs = encounterParagraphs(state.encounter);
      $("prose").innerHTML = proseHtml(state.sceneParagraphs);
      state.encounter.choices.forEach((c, i) => addBtn(c.label, () => resolveEncounter(i)));
    } else if (state.encounterFollow) {
      $("heading").textContent = state.encounterFollow.title;
      paint(state.encounterFollow.art);
      $("prose").innerHTML = proseHtml(state.encounterFollow.paragraphs);
      state.encounterFollow.choices.forEach((c) => addBtn(c.label, () => {
        state.encounterFollow = null;
        if (c.next === "map_prompt") { state.view = "map"; render(); }
        else enterScene(c.next);
      }));
    } else if (state.view === "map") {
      $("heading").textContent = "Fjord Map";
      $("prose").innerHTML = "<p>Choose a shore. Locked water stays locked until clues, alliances, or a claimed keel open it. Travel takes a day, and dangerous water may answer with weather, wolves, or worse.</p>";
      Object.keys(W.LOCATIONS).forEach((id) => {
        const loc = W.LOCATIONS[id];
        const open = !!state.unlocked[id];
        const here = id === state.location;
        const label = loc.name + (here ? " · here" : open ? "" : " · locked");
        addBtn(label, () => travelTo(id), !open);
      });
      paint(W.ART.whale);
    } else if (state.view === "quests") {
      $("heading").textContent = "Quests & Rumors";
      $("prose").innerHTML = questHtml();
      if (state.options.thing || state.day > 2) {
        state.contracts.forEach((c) => addBtn("Take: " + c.name, () => takeContract(c)));
      } else {
        $("prose").innerHTML += "<p>Contracts stay quiet until Saltvik has watched you work a little longer.</p>";
      }
      if (state.quests.thing >= 2) addBtn("Stand at the Winter Thing", () => enterScene("thing_enter"));
    } else if (state.view === "kindred") {
      $("heading").textContent = "Kindred & Clans";
      $("prose").innerHTML = kindredHtml();
      if (state.options.feast) addBtn("Hold a Feast", () => enterScene("feast_enter"));
      addBtn("Visit the Völva", () => { state.location = "saltvik"; enterScene("volva_hut"); });
      addBtn("Hear a Dispute", () => enterScene("hall_benches"));
    } else if (state.view === "gear") {
      $("heading").textContent = "Armory & Satchel";
      $("prose").innerHTML = gearHtml();
      $("sheet-portrait-wrap").hidden = false;
      window.SagaPortrait.mount($("sheet-portrait"), state.portraitId);
      renderGearButtons();
    } else if (state.view === "chronicle") {
      $("heading").textContent = "Chronicle";
      $("prose").innerHTML = "<p>" + fullName() + " has survived " + state.day + " days. Titles: " + ((chronicle.titles || []).join(", ") || "none yet") + ".</p><p>Bosses slain: " + (Object.keys(state.bosses).join(", ") || "none") + ".</p>" + (state.log || []).slice(0, 8).map((l) => "<p>" + l + "</p>").join("");
    } else {
      if (!state.sceneChoices || !state.sceneChoices.length) applyScene(state, state.sceneId || SCENES.hubId(state.location));
      (state.sceneChoices || []).forEach((c) => addBtn(c.label, () => chooseScene(c)));
      if (state.dispatches[0] && state.location === "saltvik") {
        $("prose").innerHTML += "<p><em>Dispatch:</em> " + state.dispatches[0].text + "</p>";
      }
    }
    document.body.dataset.size = String(textSize);
    save();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function addBtn(label, fn, locked) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "choice" + (locked ? " locked" : "");
    b.innerHTML = "<span class='choice-label'>" + label + "</span>";
    b.addEventListener("click", fn);
    $("actions").appendChild(b);
  }

  function questHtml() {
    return Object.keys(W.QUESTS).map((id) => {
      const q = W.QUESTS[id];
      const step = state.quests[id] || 0;
      const line = state.questDone[id] ? "Resolved." : q.steps[Math.min(step, q.steps.length - 1)];
      return "<p><strong>" + q.name + "</strong><br>" + line + "</p>";
    }).join("") + "<p><strong>Contracts</strong></p>" + state.contracts.map((c) => "<p>" + c.name + ": " + c.text + "</p>").join("");
  }

  function kindredHtml() {
    const names = { hird: "The Hird", fjord: "The Fjord-Folk", skald: "The Skald", volva: "The Völva", skarde: "House Skarde", seaking: "Skerry Sea-Kings" };
    return Object.keys(names).map((k) => "<p><strong>" + names[k] + "</strong> · " + RPG.kindredLabel(state.kindred[k]) + " (" + state.kindred[k] + ")</p>").join("");
  }

  function gearHtml() {
    const p = window.SagaPortrait.get(state.portraitId);
    return "<p>" + fullName() + " · " + p.label + " · " + W.ORIGINS[state.origin].name + " · Patron " + W.GODS[state.god].name + "</p>" +
      "<p>" + p.traits + "</p>" +
      "<p>Weapon: " + W.GEAR.weapons[state.gear.weapon].name + "<br>Armor: " + W.GEAR.armors[state.gear.armor].name + "<br>Relic: " + W.GEAR.relics[state.gear.relic].name + "</p>" +
      "<p>Mead " + state.provisions.mead + " · Poultice " + state.provisions.poultice + " · Smoked " + state.provisions.smoked + " · Pelts " + state.provisions.pelts + "</p>";
  }

  function renderGearButtons() {
    Object.keys(W.GEAR.weapons).forEach((id) => {
      if (id === "belt_knife" || id === "barrow_spear") return;
      addBtn((state.owned.weapons.indexOf(id) >= 0 ? "Equip " : "Buy ") + W.GEAR.weapons[id].name, () => buy("weapons", id));
    });
    Object.keys(W.GEAR.armors).forEach((id) => {
      if (id === "wool") return;
      addBtn((state.owned.armors.indexOf(id) >= 0 ? "Equip " : "Buy ") + W.GEAR.armors[id].name, () => buy("armors", id));
    });
    addBtn("Buy Mead Flask (8)", () => { if (state.silver >= 8) { state.silver -= 8; state.provisions.mead += 1; render(); } });
    addBtn("Buy Yarrow Poultice (10)", () => { if (state.silver >= 10) { state.silver -= 10; state.provisions.poultice += 1; render(); } });
    addBtn("Return to the hold", () => { state.view = "hold"; enterScene(state.sceneId || SCENES.hubId(state.location)); });
  }

  function takeContract(c) {
    state.encounter = {
      id: "contract-" + c.id,
      title: c.name,
      art: c.art,
      text: c.text + " Choose steel, silver, or cunning.",
      choices: [
        { label: "Settle it with steel", effect: { battle: c.id === "outlaws" ? "outlaw" : c.id === "spy" ? "assassin" : "raider", silver: c.reward, legendary: 3 } },
        { label: "Settle it with silver", effect: { silver: -8, kindred: { fjord: 1 } } },
        { label: "Settle it with cunning", effect: { legendary: 2, kindred: { skald: 1 }, silver: Math.round(c.reward / 2) } },
      ],
    };
    state.sceneTitle = c.name;
    state.sceneArt = c.art;
    render();
  }

  function claimThing() {
    state.questDone.thing = true;
    const sea = state.kindred.seaking > state.kindred.hird;
    claimTitle(sea ? "Sea-King of the Skerries" : "Jarl of Saltvik", sea ? W.ART.seaking : W.ART.jarl);
  }

  function renderPortraitGrid() {
    const grid = $("portrait-grid");
    grid.innerHTML = "";
    window.SagaPortrait.list(creatorBuild).forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "thumb" + (draft.portraitId === p.id ? " is-on" : "");
      btn.setAttribute("aria-label", p.label);
      const img = document.createElement("img");
      img.src = window.SagaPortrait.src(p.id);
      img.alt = p.label;
      btn.appendChild(img);
      btn.addEventListener("click", () => {
        draft.portraitId = p.id;
        draft.build = creatorBuild;
        syncCreator();
      });
      grid.appendChild(btn);
    });
  }

  function showCreator() {
    draft = freshDraft();
    creatorBuild = draft.build;
    $("title-screen").hidden = true;
    $("play-screen").hidden = true;
    $("creator-screen").hidden = false;
    $("hud").hidden = true;
    syncCreator();
  }

  function syncCreator() {
    $("vik-name").value = draft.name;
    $("vik-byname").value = draft.byname;
    $("vik-origin").value = draft.origin;
    $("vik-god").value = draft.god;
    $("btn-brother").classList.toggle("is-on", creatorBuild === "brother");
    $("btn-maiden").classList.toggle("is-on", creatorBuild === "maiden");
    const p = window.SagaPortrait.get(draft.portraitId);
    window.SagaPortrait.mount($("creator-portrait"), draft.portraitId);
    $("portrait-label").textContent = p.label;
    $("portrait-traits").textContent = p.traits;
    $("origin-blurb").textContent = W.ORIGINS[draft.origin].blurb;
    $("god-blurb").textContent = W.GODS[draft.god].blurb;
    renderPortraitGrid();
  }

  function readCreator() {
    draft.name = ($("vik-name").value || "Ashild").replace(/[<>]/g, "").slice(0, 18);
    draft.byname = $("vik-byname").value;
    draft.origin = $("vik-origin").value;
    draft.god = $("vik-god").value;
    draft.build = creatorBuild;
    if (!draft.portraitId || window.SagaPortrait.list(creatorBuild).every((p) => p.id !== draft.portraitId)) {
      draft.portraitId = window.SagaPortrait.defaultId(creatorBuild);
    }
    syncCreator();
  }

  function setBuild(build) {
    creatorBuild = build;
    draft.build = build;
    draft.portraitId = window.SagaPortrait.defaultId(build);
    syncCreator();
  }

  function startFromCreator() {
    readCreator();
    state = freshState(draft);
    state.safeCamp = JSON.parse(JSON.stringify(state));
    render();
  }

  function continueSave() {
    const saved = loadSave();
    if (!saved) return showCreator();
    state = saved;
    textSize = saved.textSize || 1;
    if (!state.sceneChoices) applyScene(state, state.sceneId || SCENES.hubId(state.location));
    render();
  }

  function showTitle() {
    state = null;
    $("play-screen").hidden = true;
    $("creator-screen").hidden = true;
    $("title-screen").hidden = false;
    $("hud").hidden = true;
    window.SagaArt.paint($("title-art"), "title");
    $("btn-continue").hidden = !loadSave();
  }

  $("btn-begin").addEventListener("click", showCreator);
  $("btn-continue").addEventListener("click", continueSave);
  $("btn-roll").addEventListener("click", () => {
    $("vik-name").value = W.NAMES[Math.floor(Math.random() * W.NAMES.length)];
    readCreator();
  });
  ["vik-name", "vik-byname", "vik-origin", "vik-god"].forEach((id) => {
    $(id).addEventListener("input", readCreator);
    $(id).addEventListener("change", readCreator);
  });
  $("btn-brother").addEventListener("click", () => setBuild("brother"));
  $("btn-maiden").addEventListener("click", () => setBuild("maiden"));
  $("btn-start-saga").addEventListener("click", startFromCreator);
  $("btn-home").addEventListener("click", showTitle);
  $("tab-hold").addEventListener("click", () => {
    state.view = "hold";
    state.encounter = null;
    state.encounterFollow = null;
    enterScene(state.location === "saltvik" && state.sceneId === "saltvik_open" && !state.flags.volvaMet && !state.flags.hallEntered && !state.flags.docksSeen && !(state.quests.blood) ? "saltvik_open" : SCENES.hubId(state.location));
  });
  $("tab-map").addEventListener("click", () => { state.view = "map"; render(); });
  $("tab-quests").addEventListener("click", () => { state.view = "quests"; render(); });
  $("tab-kindred").addEventListener("click", () => { state.view = "kindred"; render(); });
  $("tab-gear").addEventListener("click", () => { state.view = "gear"; render(); });
  $("tab-chronicle").addEventListener("click", () => { state.view = "chronicle"; render(); });
  $("btn-text").addEventListener("click", () => { textSize = textSize === 1 ? 2 : textSize === 2 ? 0 : 1; document.body.dataset.size = String(textSize); });
  $("btn-audio").addEventListener("click", () => { audioOn = !audioOn; $("btn-audio").textContent = audioOn ? "Sound on" : "Sound off"; });

  function battleClick(action, key) {
    const result = RPG.act(state, action, key);
    if (!result.ok) toast(result.reason);
    if (state.battle && state.battle.lost) state.death = state.death || { kind: "battle", title: "Fallen in the Fight", epitaph: "Life is gone." };
    if (state.battle && state.battle.won) checkQuestEndings();
    render();
  }
  $("btn-strike").addEventListener("click", () => battleClick("strike"));
  $("btn-heavy").addEventListener("click", () => battleClick("heavy"));
  $("btn-guard").addEventListener("click", () => battleClick("guard"));
  $("btn-feint").addEventListener("click", () => battleClick("feint"));
  $("btn-cry").addEventListener("click", () => battleClick("cry"));
  $("btn-battle-poultice").addEventListener("click", () => battleClick("provision", "poultice"));
  $("btn-battle-mead").addEventListener("click", () => battleClick("provision", "mead"));
  $("btn-bind").addEventListener("click", () => {
    RPG.bindWounds(state);
    state.recovery = null;
    const next = state.afterScene;
    state.afterScene = null;
    if (next === "encounter_follow" && state.encounterFollow) render();
    else if (next) enterScene(next);
    else enterScene(SCENES.hubId(state.location));
  });
  $("btn-retry").addEventListener("click", () => { RPG.retryBattle(state); state.death = null; render(); });
  $("btn-load-camp").addEventListener("click", () => {
    if (state.safeCamp) {
      state = JSON.parse(JSON.stringify(state.safeCamp));
      state.death = null;
      state.battle = null;
      render();
    } else toast("No safe camp saved.");
  });
  $("btn-new-saga").addEventListener("click", showCreator);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => {}));
  }

  window.SagaPortrait.load().then(() => {
    const saved = loadSave();
    if (saved && saved.textSize != null) textSize = saved.textSize;
    document.body.dataset.size = String(textSize);
    showTitle();
  });

  window.SagaGame = {
    getState: () => state,
    travelTo: travelTo,
    enterScene: enterScene,
    chooseScene: chooseScene,
    startFromCreator: startFromCreator,
    showCreator: showCreator,
  };
})();
