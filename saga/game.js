/* Open-ended Viking saga RPG engine. */
(function () {
  const W = window.SAGA_WORLD;
  const RPG = window.SagaRpg;
  const SAVE = "oath-ring-saga-v4";
  const OLD = ["oath-ring-saga-v3", "oath-ring-saga-v2", "oath-ring-saga-v1"];
  const CHRON = "oath-ring-chronicle-v2";

  const $ = (id) => document.getElementById(id);
  let state = null;
  let draft = null;
  let chronicle = loadChronicle();
  let textSize = 1;
  let audioOn = false;
  let toastTimer = 0;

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

  function defaultLook() {
    return { build: "brother", hairStyle: "braided", hairColor: "black", beard: "trim", scar: "none", cloak: "wolf" };
  }

  function freshDraft() {
    return {
      name: "Ashild",
      byname: "Ironhand",
      look: defaultLook(),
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
    const state0 = {
      version: 4,
      name: d.name,
      byname: d.byname,
      look: Object.assign(defaultLook(), d.look),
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
      log: ["The saga of " + d.name + " " + d.byname + " begins at Saltvik."],
      battle: null,
      recovery: null,
      death: null,
      encounter: null,
      sceneArt: W.LOCATIONS.saltvik.art,
      sceneTitle: "Saltvik",
      sceneText: "Hrothgar is dead. The fjord is watching. Where you go from here is yours to choose.",
      bosses: {},
      safeCamp: null,
      textSize: textSize,
    };
    refreshContracts(state0);
    return state0;
  }

  function migrate(raw) {
    if (!raw || typeof raw !== "object") return null;
    if (raw.version === 4 && raw.name && W.LOCATIONS[raw.location]) return raw;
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
    toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
  }

  function fullName() {
    return state.name + " " + state.byname;
  }

  function paint(art) {
    window.SagaArt.paint($("art"), art || state.sceneArt);
  }

  function setScene(art, title, text) {
    state.sceneArt = art;
    state.sceneTitle = title;
    state.sceneText = text;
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

  function applyEffect(fx) {
    if (!fx) return;
    if (fx.life) state.life = RPG.clamp(state.life + fx.life, 0, state.maxLife);
    if (fx.stamina) state.stamina = RPG.clamp(state.stamina + fx.stamina, 0, state.maxStamina);
    if (fx.silver) state.silver = Math.max(0, state.silver + fx.silver);
    if (fx.legendary) state.legendary = RPG.clamp(state.legendary + fx.legendary, 0, 100);
    if (fx.smoked) state.provisions.smoked = Math.max(0, state.provisions.smoked + fx.smoked);
    if (fx.kindred) toast(shiftKindred(fx.kindred).join(" · "));
    if (fx.note) addLog(fx.note);
    if (fx.battle) beginBattle(fx.battle);
    if (state.life <= 0) {
      state.death = { kind: "hazard", title: "The Road Takes You", epitaph: "Cold, iron, or the sea finished what the hall began. Load a safe camp, or begin again." };
    }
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
    if (!W.LOCATIONS[id] || id === state.location) {
      state.view = "hold";
      render();
      return;
    }
    state.day += 1;
    state.location = id;
    state.view = "hold";
    state.encounter = null;
    worldTick();
    const loc = W.LOCATIONS[id];
    setScene(loc.art, loc.name, loc.blurb);
    addLog("Traveled to " + loc.name + " on day " + state.day + ".");
    if (loc.danger && Math.random() < 0.72) {
      const enc = pickEncounter();
      state.recent.unshift(enc.id);
      state.recent = state.recent.slice(0, 5);
      state.encounter = enc;
      setScene(enc.art, enc.title, enc.text);
    }
    if (state.life <= 0) {
      state.death = { kind: "hazard", title: "Lost on the Road", epitaph: "The fjord kept what it took." };
    }
    render();
  }

  function beginBattle(enemyId) {
    const def = W.ENEMIES[enemyId];
    RPG.startBattle(state, enemyId);
    if (def) setScene(def.art, def.name, def.title);
  }

  function locationActions() {
    const id = state.location;
    const acts = [];
    if (id === "saltvik") {
      acts.push(["Mead Hall & Clan Council", "council"]);
      acts.push(["Healer's Hearth", "hearth"]);
      acts.push(["Armory & Smithy", "armory"]);
      acts.push(["Docks", "docks"]);
      acts.push(["Hold a Feast", "feast"]);
      acts.push(["Address the Hird", "hird"]);
      acts.push(["Investigate the High Seat", "blood"]);
      acts.push(["Rest and make safe camp", "camp"]);
    } else if (id === "ketil") {
      acts.push(["Browse the market", "market"]);
      acts.push(["Hear rumors and contracts", "rumors"]);
      acts.push(["Sell wolf pelts", "sellpelts"]);
    } else if (id === "ravenstead") {
      acts.push(["Parley with Skarde", "parley"]);
      acts.push(["Spy the hall", "spy"]);
      acts.push(["Challenge a champion", "champion"]);
      acts.push(["Demand or pay wergild", "wergild"]);
      acts.push(["Raid the strand", "raid"]);
      acts.push(["Assault Skarde", "skarde"]);
    } else if (id === "skerries") {
      acts.push(["Deal with smugglers", "smuggle"]);
      acts.push(["Search a wreck", "wreck"]);
      acts.push(["Hunt sea-king raiders", "raiders"]);
      acts.push(["Seek a silver cache", "cache"]);
    } else if (id === "barrow") {
      acts.push(["Enter the mound", "enterbarrow"]);
      acts.push(["Delve deeper", "delve"]);
      acts.push(["Face the Barrow King", "king"]);
    } else if (id === "birch") {
      acts.push(["Hunt pelts and meat", "hunt"]);
      acts.push(["Clear an outlaw camp", "outlaws"]);
      acts.push(["Track the White Wolf", "trackwolf"]);
      acts.push(["Face the White Wolf", "whitewolf"]);
    } else if (id === "frostfang") {
      acts.push(["Consult the Völva", "consult"]);
      acts.push(["Read the runestones", "runes"]);
      acts.push(["Endure the cold", "cold"]);
    } else if (id === "whale") {
      acts.push(["Raid a coastal farm", "searaid"]);
      acts.push(["Escort a merchant", "escort"]);
      acts.push(["Hunt a rival longship", "longship"]);
      acts.push(["Weather a gale", "gale"]);
    }
    return acts;
  }

  function doAction(act) {
    state.encounter = null;
    if (act !== "armory" && act !== "market") state.view = "hold";
    if (act === "council") {
      setScene(W.ART.council, "Clan Council", fullName() + " stands before the benches. The hall wants a keeper, not a speech.");
      shiftKindred({ hird: 1 });
    } else if (act === "hearth") {
      setScene(W.ART.hearth, "Healer's Hearth", "Hot water, yarrow, and a woman who has stitched worse. Life and stamina return.");
      state.life = state.maxLife;
      state.stamina = state.maxStamina;
      state.safeCamp = JSON.parse(JSON.stringify(state));
    } else if (act === "armory") {
      state.view = "gear";
      setScene(W.ART.armory, "Armory", "Iron, leather, and the chipped axe that still remembers Hrothgar's hand.");
    } else if (act === "docks") {
      setScene(W.ART.docks, "Saltvik Docks", "Keels knock. A raven watches the fjord. The whale-road starts here.");
    } else if (act === "feast") {
      setScene(W.ART.feast, "A Feast for the Hold", "Meat, mead, and careful eyes. You spend silver so the hold remembers your hand.");
      if (state.silver >= 12) {
        state.silver -= 12;
        shiftKindred({ hird: 2, fjord: 2 });
        state.legendary = RPG.clamp(state.legendary + 2, 0, 100);
      } else toast("Not enough silver for a feast.");
    } else if (act === "hird") {
      setScene(W.ART.hird, "Address the Hird", "You speak of the high seat and the work still unpaid. A challenger laughs too late.");
      beginBattle("challenger");
    } else if (act === "blood") {
      setScene(W.ART.witness, "Blood on the High Seat", "The ale-vat still smells wrong. Someone in this hall opened the door from inside.");
      if (state.quests.blood < 1) state.quests.blood = 1;
      else if (state.quests.blood === 1) {
        state.quests.blood = 2;
        shiftKindred({ skald: 1 });
        setScene(W.ART.skald, "The Skald's Witness", "Eirik names a cup-bearer and a purse of Ravenstead silver. The traitor has a face now.");
      } else {
        state.quests.blood = 3;
        setScene(W.ART.accuse, "The Traitor Named", "The hall can take the traitor in steel, silver, or silence. Skarde's fate is still open.");
      }
    } else if (act === "camp") {
      state.life = RPG.clamp(state.life + 16, 0, state.maxLife);
      state.stamina = state.maxStamina;
      state.safeCamp = JSON.parse(JSON.stringify(Object.assign({}, state, { safeCamp: null, battle: null })));
      setScene(W.ART.survive, "Safe Camp", "You rest under Saltvik's roof. The saga can be pulled back to this night.");
    } else if (act === "market") {
      state.view = "gear";
      setScene(W.ART.ketil, "Ketil's Market", "Weapons, shields, and provisions, priced for people who may not come back.");
    } else if (act === "rumors") {
      setScene(W.ART.rumors, "Rumors at the Cove", "Ketil sells news with the same smile he sells rope. Contracts turn over as days pass.");
      if (state.day % 2 === 0) refreshContracts(state);
    } else if (act === "sellpelts") {
      if (state.provisions.pelts > 0) {
        state.silver += state.provisions.pelts * 7;
        toast("Sold pelts for " + state.provisions.pelts * 7 + " silver.");
        state.provisions.pelts = 0;
      } else toast("No pelts to sell.");
      setScene(W.ART.ketil, "Pelt Trade", "Winter fur is silver if the buyer believes you killed the beast yourself.");
    } else if (act === "parley") {
      setScene(W.ART.parley, "Parley", "Skarde's man smiles with half his mouth. Guest-peace is offered, and spears stay ready.");
      shiftKindred({ skarde: 1 });
    } else if (act === "spy") {
      setScene(W.ART.spy, "Spying Ravenstead", "You count spears and hear a toast to Hrothgar's empty seat.");
      state.legendary = RPG.clamp(state.legendary + 2, 0, 100);
    } else if (act === "champion") {
      beginBattle("champion");
    } else if (act === "wergild") {
      setScene(W.ART.witness, "Wergild", "Silver can close a feud. So can a refusal. Neither is clean.");
      if (state.silver >= 20) {
        state.silver -= 20;
        shiftKindred({ skarde: 2, fjord: 1 });
      }
    } else if (act === "raid") {
      beginBattle("huscarl");
    } else if (act === "skarde") {
      beginBattle("skarde");
      if (state.quests.blood >= 2) state.quests.blood = 3;
    } else if (act === "smuggle") {
      setScene(W.ART.skerries, "Smugglers", "They offer silver for silence. The sea-kings notice who deals cleanly.");
      state.silver += 10;
      shiftKindred({ seaking: 1 });
    } else if (act === "wreck") {
      setScene(W.ART.wreck, "Wreck Search", "Cold water, broken crates, and a chance the tide takes more than cargo.");
      state.silver += 12;
      state.stamina = RPG.clamp(state.stamina - 8, 0, state.maxStamina);
    } else if (act === "raiders") {
      beginBattle("raider");
    } else if (act === "cache") {
      setScene(W.ART.skerries, "Hidden Cache", "Under a flat stone, oilskin and silver. Someone will notice it gone.");
      state.silver += 18;
      shiftKindred({ seaking: -1 });
    } else if (act === "enterbarrow") {
      setScene(W.ART.barrow, "Into the Mound", "Torchlight, wet stone, and the smell of old cloth.");
      state.quests.barrow = Math.max(state.quests.barrow, 1);
    } else if (act === "delve") {
      setScene(W.ART.barrowDeep, "Deep Chamber", "Grave-silver shines. The dead do not share.");
      beginBattle("draugr");
      state.quests.barrow = Math.max(state.quests.barrow, 2);
    } else if (act === "king") {
      beginBattle("barrowking");
    } else if (act === "hunt") {
      setScene(W.ART.birch, "Hunting", "You take meat and a pelt. The wood takes a little warmth in return.");
      state.provisions.smoked += 1;
      state.provisions.pelts += 1;
      state.stamina = RPG.clamp(state.stamina - 10, 0, state.maxStamina);
    } else if (act === "outlaws") {
      beginBattle("outlaw");
    } else if (act === "trackwolf") {
      setScene(W.ART.wolves, "Tracking the White Wolf", "Prints the size of a man's hand. The fjord-folk want this ended.");
      state.quests.wolf = Math.max(state.quests.wolf, 1);
    } else if (act === "whitewolf") {
      beginBattle("whitewolf");
    } else if (act === "consult") {
      setScene(W.ART.volva, "The Völva's Hut", "She reads bone and ash. A ward against barrow-frost can be bought with respect, not noise.");
      shiftKindred({ volva: 1 });
      state.gear.relic = "volva_charm";
      if (state.owned.relics.indexOf("volva_charm") < 0) state.owned.relics.push("volva_charm");
    } else if (act === "runes") {
      setScene(W.ART.runes, "Runestones", "Old marks, weathered into scars. They do not glow. They remember.");
      state.legendary = RPG.clamp(state.legendary + 2, 0, 100);
    } else if (act === "cold") {
      setScene(W.ART.camp, "Cold Camp", "You endure the ridge night. Frost takes a little life and leaves a harder name.");
      state.life = RPG.clamp(state.life - 6, 1, state.maxLife);
      state.legendary = RPG.clamp(state.legendary + 2, 0, 100);
    } else if (act === "searaid") {
      beginBattle("raider");
    } else if (act === "escort") {
      setScene(W.ART.whale, "Escort", "You see the traders through. Silver and a quieter fjord.");
      state.silver += 16;
      shiftKindred({ fjord: 1 });
    } else if (act === "longship") {
      beginBattle("huscarl");
    } else if (act === "gale") {
      setScene(W.ART.gale, "North Sea Gale", "The sky falls sideways. Hold, or the whale-road keeps you.");
      state.life = RPG.clamp(state.life - 10, 0, state.maxLife);
      state.legendary = RPG.clamp(state.legendary + 3, 0, 100);
      if (state.life <= 0) state.death = { kind: "hazard", title: "Taken by the Gale", epitaph: "The North Sea closed over the boast. No skald found the body." , art: W.ART.drown };
    }
    checkQuestEndings();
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
    setScene(art, title, fullName() + " is now called " + title + ". The fjord will use the name whether you like it or not.");
    toast("Title claimed: " + title);
  }

  function resolveEncounter(i) {
    const enc = state.encounter;
    if (!enc) return;
    const choice = enc.choices[i];
    applyEffect(choice.effect);
    addLog(enc.title + ": " + choice.label);
    state.encounter = null;
    if (!state.battle && !state.death) {
      const loc = W.LOCATIONS[state.location];
      setScene(loc.art, loc.name, loc.blurb);
    }
    render();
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
    $("hud").innerHTML =
      '<div class="hud-meta">' + fullName() + " · " + W.LOCATIONS[state.location].name + " · Day " + state.day + " · " + seasonOf(state.day) + " · " + state.silver + " silver</div>" +
      bar("Life", state.life, state.maxLife, "life") +
      bar("Stamina", state.stamina, state.maxStamina, "stamina") +
      bar("Legendary · " + rank, state.legendary, 100, "legend");
  }

  function bar(label, value, max, kind) {
    const pct = Math.max(0, Math.min(100, Math.round((value / max) * 100)));
    return '<div class="hud-row"><div class="hud-label"><span>' + label + "</span><span>" + value + "/" + max + '</span></div><div class="hud-track"><div class="hud-fill ' + kind + '" style="width:' + pct + '%"></div></div></div>';
  }

  function render() {
    if (!state) return;
    $("title-screen").hidden = true;
    $("creator-screen").hidden = true;
    $("play-screen").hidden = false;
    renderHud();
    paint(state.death && state.death.art ? state.death.art : (state.battle ? state.battle.art : state.sceneArt));
    $("kicker").textContent = state.encounter ? "Travel encounter" : W.LOCATIONS[state.location].name;
    $("heading").textContent = state.sceneTitle;
    $("prose").innerHTML = "<p>" + state.sceneText + "</p>";
    $("actions").innerHTML = "";
    $("battle-panel").hidden = true;
    $("recovery-panel").hidden = true;
    $("defeat-panel").hidden = true;
    $("prose").hidden = false;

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
      $("enemy-title").textContent = b.title;
      $("enemy-hp-text").textContent = b.hp + "/" + b.maxHp;
      $("enemy-hp-fill").style.width = Math.round((b.hp / b.maxHp) * 100) + "%";
      $("enemy-intent").textContent = b.intent.text;
      $("combat-log").innerHTML = b.log.map((l) => "<p>" + l + "</p>").join("");
      $("btn-cry").disabled = state.legendary < 20 || b.cryUsed;
    } else if (state.recovery && !state.recovery.bound) {
      $("recovery-panel").hidden = false;
      $("prose").hidden = true;
      $("recovery-note").textContent = state.recovery.note;
    } else if (state.encounter) {
      state.encounter.choices.forEach((c, i) => addBtn(c.label, () => resolveEncounter(i)));
    } else if (state.view === "map") {
      $("heading").textContent = "Fjord Map";
      $("prose").innerHTML = "<p>Choose a shore. Travel takes a day, and dangerous water may answer with weather, wolves, or worse.</p>";
      Object.keys(W.LOCATIONS).forEach((id) => {
        const loc = W.LOCATIONS[id];
        addBtn(loc.name + (id === state.location ? " · here" : ""), () => travelTo(id));
      });
      paint(W.ART.whale);
    } else if (state.view === "quests") {
      $("heading").textContent = "Quests & Rumors";
      $("prose").innerHTML = questHtml();
      state.contracts.forEach((c) => addBtn("Take: " + c.name, () => takeContract(c)));
      if (state.quests.thing >= 2) addBtn("Stand at the Winter Thing", claimThing);
    } else if (state.view === "kindred") {
      $("heading").textContent = "Kindred & Clans";
      $("prose").innerHTML = kindredHtml();
      addBtn("Hold a Feast", () => doAction("feast"));
      addBtn("Hear a Dispute", () => { shiftKindred({ fjord: 1, skald: 1 }); setScene(W.ART.witness, "A Dispute", "You hear both sides. The hold notices who listened."); render(); });
      addBtn("Share Raid Silver", () => { if (state.silver >= 10) { state.silver -= 10; shiftKindred({ fjord: 2 }); } render(); });
      addBtn("Commission a Verse", () => { setScene(W.ART.skald, "A Verse for " + fullName(), "Eirik weighs your deeds. A true verse costs silver and earns memory."); if (state.silver >= 8) { state.silver -= 8; shiftKindred({ skald: 2 }); state.legendary = RPG.clamp(state.legendary + 3, 0, 100); } render(); });
    } else if (state.view === "gear") {
      $("heading").textContent = "Armory & Satchel";
      $("prose").innerHTML = gearHtml();
      window.SagaPortrait.draw($("sheet-portrait"), state.look);
      $("sheet-portrait").hidden = false;
      renderGearButtons();
    } else if (state.view === "chronicle") {
      $("heading").textContent = "Chronicle";
      $("prose").innerHTML = "<p>" + fullName() + " has survived " + state.day + " days. Titles: " + ((chronicle.titles || []).join(", ") || "none yet") + ".</p><p>Bosses slain: " + (Object.keys(state.bosses).join(", ") || "none") + ".</p>";
      (state.log || []).slice(0, 8).forEach((line) => {});
    } else {
      locationActions().forEach((pair) => addBtn(pair[0], () => doAction(pair[1])));
      if (state.dispatches[0]) {
        $("prose").innerHTML += "<p><em>Dispatch:</em> " + state.dispatches[0].text + "</p>";
      }
    }
    const showPortrait = state.view === "gear" && !state.battle && !state.recovery && !state.death;
    $("sheet-portrait").hidden = !showPortrait;
    if (showPortrait) window.SagaPortrait.draw($("sheet-portrait"), state.look);
    document.body.dataset.size = String(textSize);
    save();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function addBtn(label, fn) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "choice";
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
    return "<p>" + fullName() + " · " + W.ORIGINS[state.origin].name + " · Patron " + W.GODS[state.god].name + "</p>" +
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
  }

  function takeContract(c) {
    setScene(c.art, c.name, c.text + " Choose steel, silver, or cunning.");
    state.encounter = {
      id: "contract-" + c.id,
      title: c.name,
      art: c.art,
      text: c.text,
      choices: [
        { label: "Settle it with steel", effect: { battle: c.id === "outlaws" ? "outlaw" : c.id === "spy" ? "assassin" : "raider", silver: c.reward, legendary: 3 } },
        { label: "Settle it with silver", effect: { silver: -8, kindred: { fjord: 1 } } },
        { label: "Settle it with cunning", effect: { legendary: 2, kindred: { skald: 1 }, silver: Math.round(c.reward / 2) } },
      ],
    };
    state.sceneText = state.encounter.text;
    render();
  }

  function claimThing() {
    state.questDone.thing = true;
    const sea = state.kindred.seaking > state.kindred.hird;
    claimTitle(sea ? "Sea-King of the Skerries" : "Jarl of Saltvik", sea ? W.ART.seaking : W.ART.jarl);
    render();
  }

  function showCreator() {
    draft = freshDraft();
    $("title-screen").hidden = true;
    $("play-screen").hidden = true;
    $("creator-screen").hidden = false;
    $("hud").hidden = true;
    syncCreator();
  }

  function syncCreator() {
    $("vik-name").value = draft.name;
    $("vik-byname").value = draft.byname;
    window.SagaPortrait.draw($("creator-portrait"), draft.look);
    $("origin-blurb").textContent = W.ORIGINS[draft.origin].blurb;
    $("god-blurb").textContent = W.GODS[draft.god].blurb;
  }

  function readCreator() {
    draft.name = ($("vik-name").value || "Ashild").replace(/[<>]/g, "").slice(0, 18);
    draft.byname = $("vik-byname").value;
    draft.origin = $("vik-origin").value;
    draft.god = $("vik-god").value;
    draft.look.build = $("vik-build").value;
    draft.look.hairStyle = $("vik-hairstyle").value;
    draft.look.hairColor = $("vik-haircolor").value;
    draft.look.beard = $("vik-beard").value;
    draft.look.scar = $("vik-scar").value;
    draft.look.cloak = $("vik-cloak").value;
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
  ["vik-name", "vik-byname", "vik-origin", "vik-god", "vik-build", "vik-hairstyle", "vik-haircolor", "vik-beard", "vik-scar", "vik-cloak"].forEach((id) => {
    $(id).addEventListener("input", readCreator);
    $(id).addEventListener("change", readCreator);
  });
  $("btn-start-saga").addEventListener("click", startFromCreator);
  $("btn-home").addEventListener("click", showTitle);
  $("tab-hold").addEventListener("click", () => { state.view = "hold"; state.encounter = null; render(); });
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
  $("btn-bind").addEventListener("click", () => { RPG.bindWounds(state); state.recovery = null; render(); });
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

  const saved = loadSave();
  if (saved && saved.textSize != null) textSize = saved.textSize;
  document.body.dataset.size = String(textSize);
  showTitle();

  window.SagaGame = {
    getState: () => state,
    travelTo: travelTo,
    doAction: doAction,
    startFromCreator: startFromCreator,
    showCreator: showCreator,
  };
})();
