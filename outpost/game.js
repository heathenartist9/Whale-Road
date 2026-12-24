(function () {
  "use strict";

  const SAVE_KEY = "iceland-outpost-save";
  const META_KEY = "iceland-outpost-meta";
  const ART = [
    "title", "settlement_calm", "settlement_blizzard", "settlement_aurora",
    "sea_fishing", "driftwood_shore", "hot_spring", "hidden_folk",
    "mountain_troll", "yule_cat", "sea_monster", "raiders_ship",
    "hearth_council", "spring_thaw",
  ];
  const NAMES = [
    "Hrafnsvík", "Kaldidalur", "Svartaströnd", "Vetrargarður",
    "Þokuvík", "Ísvík", "Hvalfjara", "Myrkholt", "Jökulnes",
    "Drauganes", "Skammidalur", "Eldhraun", "Kaldbakur", "Nátthagi",
  ];
  const TRAITS = {
    driftwood: { name: "Rich Driftwood Shore", blurb: "Storms leave timber. Fuel gathering is kinder." },
    spring: { name: "Hot Spring Hollow", blurb: "A Heit laug already steams by the stead." },
    cod: { name: "Deep Cod Fjord", blurb: "The water is cold and generous with fish." },
    huldu: { name: "Huldufólk Neighbor", blurb: "Hidden folk keep the west rocks. Courtesy matters." },
  };
  const JOBS = [
    { id: "fish", name: "Fish the Fjord", hint: "Matur from cod and saithe. Blizzards risk boats and frostbite." },
    { id: "fuel", name: "Gather Driftwood & Peat", hint: "Eldsneyti for the long fire. Gales punish the shore path." },
    { id: "sheep", name: "Tend Sheep & Loom", hint: "A little Matur, and Vaðmál against frost and the Yule Cat." },
    { id: "hunt", name: "Hunt & Forage", hint: "Inland Matur. Safer than the fjord in a blow, still cold." },
    { id: "hearth", name: "Tend the Sick / Hearth", hint: "Heals frostbite and sickness. Holds Von through the dark." },
    { id: "scout", name: "Scout the Lava Fields", hint: "May find silver, peat, or trouble. High frost risk." },
  ];
  const BUILDS = [
    { id: "langhus", name: "Langhús", gloss: "Turf Longhouse", blurb: "Warmth, shelter, and room for the Fólk.", cost: (lv) => ({ eldsneyti: 6 + lv * 3, silfur: 1 + lv }) },
    { id: "hjallur", name: "Hjallur", gloss: "Fish-Drying Racks", blurb: "Higher fishing yield and less winter spoilage.", cost: (lv) => ({ eldsneyti: 5 + lv * 2, silfur: 1 + lv }) },
    { id: "shed", name: "Viðarskemma", gloss: "Driftwood & Peat Shed", blurb: "Lower fuel burn and better gathering.", cost: (lv) => ({ eldsneyti: 4 + lv * 2, silfur: 1 + lv }) },
    { id: "loom", name: "Vefstaður", gloss: "Wool Loom", blurb: "Boosts weekly Vaðmál from sheep and spinning.", cost: (lv) => ({ eldsneyti: 4 + lv * 2, vadmal: 1, silfur: lv }) },
    { id: "spring", name: "Heit laug", gloss: "Hot Spring Channel", blurb: "Passive warmth, healing, and a lift to Hope.", cost: (lv) => ({ eldsneyti: 5 + lv * 2, silfur: 2 + lv }) },
    { id: "wall", name: "Vörður", gloss: "Turf Wall & Watch-Beacon", blurb: "Defends against raiders, trolls, wolves, and bears.", cost: (lv) => ({ eldsneyti: 6 + lv * 3, silfur: 1 + lv }) },
    { id: "runes", name: "Rúnasteinar", gloss: "Rune Boundary Stones", blurb: "Wards draugar, curses, and dark omens.", cost: (lv) => ({ eldsneyti: 3 + lv * 2, silfur: 2 + lv, vadmal: lv }) },
    { id: "naust", name: "Naust", gloss: "Boat Shed", blurb: "Safer deep-fjord fishing and whale-fall recovery.", cost: (lv) => ({ eldsneyti: 5 + lv * 2, silfur: 2 + lv }) },
  ];
  const SEASONS = {
    frost: { id: "frost", name: "Fyrsta frost", gloss: "First Frost" },
    skammdegi: { id: "skammdegi", name: "Skammdegi", gloss: "the short dark days" },
    jol: { id: "jol", name: "Jól & Þorri", gloss: "Midwinter & Hard Frost" },
    goa: { id: "goa", name: "Góa", gloss: "Late Winter" },
    vor: { id: "vor", name: "Vor", gloss: "Spring Thaw" },
  };

  const wrap = document.getElementById("wrap");
  const modal = document.getElementById("modal");
  const sheet = document.getElementById("sheet");
  const toastEl = document.getElementById("toast");
  const preload = document.getElementById("preload");

  let meta = loadMeta();
  let state = null;
  let audioCtx = null;
  let windNode = null;

  document.body.dataset.size = String(meta.textSize || 0);

  function loadMeta() {
    try {
      return Object.assign({
        winters: 0, highPop: 0, encounters: [], glossary: [],
        sfx: false, textSize: 0,
      }, JSON.parse(localStorage.getItem(META_KEY) || "{}"));
    } catch (err) {
      return { winters: 0, highPop: 0, encounters: [], glossary: [], sfx: false, textSize: 0 };
    }
  }
  function saveMeta() {
    localStorage.setItem(META_KEY, JSON.stringify(meta));
  }
  function saveGame() {
    if (!state) return;
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    meta.highPop = Math.max(meta.highPop || 0, folkTotal(state));
    saveMeta();
  }
  function loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }
  function clearSave() {
    localStorage.removeItem(SAVE_KEY);
  }

  function folkTotal(s) { return (s.healthy || 0) + (s.frostbitten || 0) + (s.sick || 0); }
  function workersAvailable(s) { return (s.healthy || 0) + Math.floor((s.frostbitten || 0) / 2); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function rand(n) { return Math.floor(Math.random() * n); }
  function pick(arr) { return arr[rand(arr.length)]; }
  function toast(msg) {
    toastEl.hidden = false;
    toastEl.textContent = msg;
    clearTimeout(toast.tid);
    toast.tid = setTimeout(() => { toastEl.hidden = true; }, 2200);
  }
  function unlockWords(words) {
    (words || []).forEach((w) => {
      if (meta.glossary.indexOf(w) === -1) meta.glossary.push(w);
    });
    saveMeta();
  }
  function rememberEncounter(id, title) {
    if (!meta.encounters.some((e) => e.id === id)) meta.encounters.push({ id: id, title: title });
    saveMeta();
  }

  function seasonForWeek(week) {
    const w = ((week - 1) % 16) + 1;
    if (w <= 3) return SEASONS.frost;
    if (w <= 7) return SEASONS.skammdegi;
    if (w <= 11) return SEASONS.jol;
    if (w <= 15) return SEASONS.goa;
    return SEASONS.vor;
  }

  function rollWeather(s) {
    const season = seasonForWeek(s.week);
    const hard = s.mode === "hard" ? 1 : 0;
    const cycle = Math.floor((s.week - 1) / 16);
    const table = {
      frost: ["calm", "frost", "gale", "fog", "aurora"],
      skammdegi: ["frost", "blizzard", "aurora", "gale", "fog", "calm"],
      jol: ["blizzard", "frost", "gale", "aurora", "blizzard"],
      goa: ["gale", "frost", "blizzard", "calm", "fog", "aurora"],
      vor: ["calm", "thaw", "fog", "gale"],
    };
    const type = pick(table[season.id]);
    const base = { frost: -6, skammdegi: -13, jol: -19, goa: -14, vor: -1 }[season.id];
    const swing = { calm: 2, frost: -2, gale: -3, blizzard: -6, aurora: -1, fog: -1, thaw: 4 }[type];
    const temp = base + swing - hard * 4 - cycle * 2 + rand(3) - 1;
    const nextPool = table[season.id];
    const forecast = pick(nextPool);
    return { type: type, temp: temp, forecast: forecast };
  }

  function weatherArt(s) {
    if (s.screen === "victory") return "spring_thaw";
    const t = s.weather && s.weather.type;
    if (t === "blizzard" || t === "gale") return "settlement_blizzard";
    if (t === "aurora") return "settlement_aurora";
    if (t === "thaw") return "spring_thaw";
    return "settlement_calm";
  }

  function weatherLabel(type) {
    return {
      calm: "Hard grey calm",
      frost: "Locking frost",
      gale: "Bitter gale",
      blizzard: "Whiteout blizzard",
      aurora: "Aurora night",
      fog: "Sea-fog",
      thaw: "Thin thaw",
    }[type] || type;
  }

  function artUrl(name) { return "./art/" + name + ".webp"; }

  function setArt(img, name) {
    const next = artUrl(name);
    if (img.getAttribute("src") === next && img.complete && img.naturalWidth > 0) {
      img.classList.add("is-in");
      return;
    }
    img.classList.remove("is-in");
    img.onload = function () { img.classList.add("is-in"); };
    img.onerror = function () { img.classList.add("is-in"); };
    img.src = next;
    img.alt = name.replace(/_/g, " ");
    if (img.complete && img.naturalWidth > 0) img.classList.add("is-in");
  }

  function newGame(opts) {
    const trait = opts.trait;
    const mode = opts.mode;
    const hard = mode === "hard";
    state = {
      screen: "play",
      tab: "outpost",
      outpostName: opts.name,
      trait: trait,
      mode: mode,
      week: 1,
      cycle: 0,
      healthy: hard ? 6 : 8,
      frostbitten: 0,
      sick: 0,
      matur: hard ? 12 : 18,
      eldsneyti: hard ? 10 : 14,
      vadmal: hard ? 2 : 4,
      von: hard ? 58 : 72,
      silfur: hard ? 3 : 6,
      buildings: { langhus: 1, hjallur: 0, shed: 0, loom: 0, spring: trait === "spring" ? 1 : 0, wall: 0, runes: 0, naust: 0 },
      jobs: { fish: 2, fuel: 2, sheep: 1, hunt: 1, hearth: 1, scout: 0 },
      weather: null,
      seen: [],
      recent: [],
      lastEvent: null,
      delayed: [],
      flags: {},
      wovenThisWinter: hard ? 2 : 4,
      builtThisWeek: false,
      log: [],
      pendingEvent: null,
      eventResult: null,
      resolution: null,
      outcomeArt: "settlement_calm",
    };
    if (trait === "driftwood") state.eldsneyti += 4;
    if (trait === "cod") state.matur += 4;
    if (trait === "huldu") state.von += 8;
    if (trait === "spring") state.von += 3;
    state.weather = rollWeather(state);
    clampJobs();
    unlockWords(["Fólk", "Matur", "Eldsneyti", "Vaðmál", "Von", "Silfur", "Fyrsta frost"]);
    saveGame();
    render();
  }

  function clampJobs() {
    const max = workersAvailable(state);
    let used = JOBS.reduce((n, j) => n + (state.jobs[j.id] || 0), 0);
    while (used > max) {
      const richest = JOBS.slice().sort((a, b) => (state.jobs[b.id] || 0) - (state.jobs[a.id] || 0))[0];
      if (!state.jobs[richest.id]) break;
      state.jobs[richest.id] -= 1;
      used -= 1;
    }
  }

  function jobProjection(s) {
    const w = s.weather || { type: "calm", temp: -8 };
    const b = s.buildings;
    const hard = s.mode === "hard" ? 0.85 : 1;
    const fishWeather = { calm: 1, frost: 0.9, gale: 0.55, blizzard: 0.3, aurora: 0.85, fog: 0.5, thaw: 1.05 }[w.type];
    const fuelWeather = { calm: 1, frost: 0.95, gale: 0.7, blizzard: 0.45, aurora: 0.9, fog: 0.8, thaw: 1 }[w.type];
    const huntWeather = { calm: 1, frost: 0.9, gale: 0.75, blizzard: 0.5, aurora: 1, fog: 0.7, thaw: 1.1 }[w.type];
    const fish = (s.jobs.fish || 0) * 2.15 * fishWeather * (1 + b.hjallur * 0.18) * (1 + b.naust * 0.12) * (s.trait === "cod" ? 1.25 : 1) * hard;
    const fuel = (s.jobs.fuel || 0) * 1.9 * fuelWeather * (1 + b.shed * 0.2) * (s.trait === "driftwood" ? 1.3 : 1) * hard;
    const sheepFood = (s.jobs.sheep || 0) * 0.7 * hard;
    const wool = (s.jobs.sheep || 0) * (0.7 + b.loom * 0.35) * hard;
    const hunt = (s.jobs.hunt || 0) * 1.55 * huntWeather * hard;
    const scoutFood = (s.jobs.scout || 0) * 0.35;
    const scoutFuel = (s.jobs.scout || 0) * 0.45;
    const scoutSilver = (s.jobs.scout || 0) * 0.2;
    return {
      matur: fish + sheepFood + hunt + scoutFood,
      eldsneyti: fuel + scoutFuel,
      vadmal: wool,
      silfur: scoutSilver,
      fishDanger: (s.jobs.fish || 0) > 0 && (w.type === "blizzard" || w.type === "gale" || w.type === "fog"),
      scoutDanger: (s.jobs.scout || 0) > 0 && w.temp < -12,
    };
  }

  function fuelNeed(s) {
    const w = s.weather;
    let need = 3 + Math.max(0, Math.floor((-w.temp) / 6));
    if (w.type === "blizzard") need += 3;
    if (w.type === "gale") need += 2;
    if (w.type === "frost") need += 1;
    need -= s.buildings.langhus;
    need -= s.buildings.shed;
    need -= s.buildings.spring;
    if (s.flags.springTamed) need -= 1;
    if (s.mode === "hard") need += 1;
    return Math.max(2, need);
  }

  function warnings(s) {
    const list = [];
    const season = seasonForWeek(s.week);
    if (s.weather.forecast === "blizzard" || s.weather.type === "blizzard") list.push("Blizzard incoming — keep boats close and fuel dry.");
    if (season.id === "jol" && !s.flags.yuleDone) list.push("Jól approaches — weave Vaðmál! The Yule Cat counts cloth, not excuses.");
    if (s.matur < folkTotal(s) * 2) list.push("Food is thin. Empty racks make a short winter.");
    if (s.eldsneyti < fuelNeed(s) + 2) list.push("Fuel will not see out many more fires.");
    if (s.vadmal < Math.ceil(folkTotal(s) / 2)) list.push("Too little Vaðmál. Frost will find skin.");
    if (s.von < 25) list.push("Hope is failing. The hall is listening for a reason to break.");
    if (s.sick + s.frostbitten >= 3) list.push("Too many of the Fólk cannot stand a full day’s work.");
    return list;
  }

  function applyDelta(s, d) {
    if (!d) return;
    ["matur", "eldsneyti", "vadmal", "von", "silfur", "healthy", "frostbitten", "sick"].forEach((k) => {
      if (typeof d[k] === "number") s[k] = (s[k] || 0) + d[k];
    });
    if (d.frost) {
      const n = Math.min(s.healthy, d.frost);
      s.healthy -= n;
      s.frostbitten += n;
    }
    if (d.flags) Object.keys(d.flags).forEach((k) => { s.flags[k] = d.flags[k]; });
    if (d.buildings) Object.keys(d.buildings).forEach((k) => {
      s.buildings[k] = Math.min(3, (s.buildings[k] || 0) + d.buildings[k]);
    });
    s.matur = Math.max(0, Math.round(s.matur));
    s.eldsneyti = Math.max(0, Math.round(s.eldsneyti));
    s.vadmal = Math.max(0, Math.round(s.vadmal));
    s.silfur = Math.max(0, Math.round(s.silfur));
    s.von = clamp(Math.round(s.von), 0, 100);
    s.healthy = Math.max(0, s.healthy);
    s.frostbitten = Math.max(0, s.frostbitten);
    s.sick = Math.max(0, s.sick);
  }

  function killPeople(s, n, why) {
    let left = n;
    const order = ["sick", "frostbitten", "healthy"];
    order.forEach((k) => {
      const take = Math.min(s[k], left);
      s[k] -= take;
      left -= take;
    });
    if (n > 0) {
      s.von = clamp(s.von - 8 * n, 0, 100);
      s.log.push(why || (n + " of the Fólk did not see morning."));
    }
  }

  function resolveWeek() {
    const s = state;
    const proj = jobProjection(s);
    const notes = [];
    const before = { matur: s.matur, eldsneyti: s.eldsneyti, vadmal: s.vadmal, von: s.von, folk: folkTotal(s) };

    let foodGain = Math.round(proj.matur);
    let fuelGain = Math.round(proj.eldsneyti);
    let woolGain = Math.round(proj.vadmal);
    if (s.flags.flockBlessed) woolGain += 1;
    if (s.flags.salted) foodGain += 1;
    if (s.buildings.hjallur) foodGain += 1;

    if (proj.fishDanger && s.jobs.fish > 0) {
      const risk = s.buildings.naust ? 0.18 : 0.38;
      if (Math.random() < risk) {
        foodGain = Math.max(0, foodGain - 3);
        applyDelta(s, { frost: 1 });
        notes.push("The fjord took its due: a wet crew, a torn net, frost in the hands.");
        s.outcomeArt = "sea_fishing";
      } else {
        s.outcomeArt = "sea_fishing";
      }
      if (!s.buildings.naust && s.weather.type === "blizzard" && Math.random() < 0.22) {
        notes.push("A boat was stove on the skerries. The Naust would have mattered.");
        s.flags.boatLost = true;
        foodGain = Math.max(0, foodGain - 2);
      }
    } else if (s.jobs.fish > 0) s.outcomeArt = "sea_fishing";
    else if (s.jobs.fuel > 0) s.outcomeArt = "driftwood_shore";
    else if (s.buildings.spring && s.jobs.hearth > 0) s.outcomeArt = "hot_spring";
    else s.outcomeArt = weatherArt(s);

    if (s.jobs.scout > 0) {
      if (Math.random() < 0.45) {
        const silver = 1 + rand(2);
        s.silfur += silver;
        notes.push("Scouts brought back " + silver + " Silfur and a rumor of weather.");
      }
      if (Math.random() < 0.35) applyDelta(s, { frost: 1 });
      if (Math.random() < 0.2) notes.push("The lava fields kept their secrets this week.");
    }

    s.matur += foodGain;
    s.eldsneyti += fuelGain;
    s.vadmal += woolGain;
    s.wovenThisWinter += woolGain;

    const eat = folkTotal(s);
    const burn = fuelNeed(s);
    s.matur -= eat;
    s.eldsneyti -= burn;
    notes.push("The Fólk ate " + eat + " Matur. The hearths burned " + burn + " Eldsneyti.");
    notes.push("Work brought " + foodGain + " Matur, " + fuelGain + " Eldsneyti, and " + woolGain + " Vaðmál.");

    if (s.matur < 0) {
      const starve = Math.min(folkTotal(s), Math.ceil((-s.matur) / 2) || 1);
      s.matur = 0;
      killPeople(s, starve, "Starvation took " + starve + ".");
      s.von -= 12;
      notes.push("The racks were empty. Hunger sat at the table.");
    } else if (s.matur < eat) {
      s.von -= 4;
      notes.push("Rations were thin. Bellies went to sleep angry.");
    }

    if (s.eldsneyti < 0) {
      s.eldsneyti = 0;
      const freeze = s.mode === "hard" ? 2 : 1;
      killPeople(s, freeze, "The fire died. Cold took " + freeze + ".");
      applyDelta(s, { frost: 2 });
      s.von -= 10;
      notes.push("Without fuel the Langhús became a beautiful grave.");
    }

    const woolNeed = Math.ceil(folkTotal(s) / 2);
    if (s.vadmal < woolNeed && s.weather.temp < -10) {
      applyDelta(s, { frost: 1 });
      notes.push("Too little Vaðmál. Frost wrote on someone’s hands.");
    }
    if (s.weather.type === "blizzard" && s.jobs.fuel + s.jobs.scout > 0 && Math.random() < 0.4) {
      applyDelta(s, { frost: 1 });
    }

    if (s.jobs.hearth > 0) {
      let heal = s.jobs.hearth + s.buildings.spring + (s.flags.careFocus ? 1 : 0);
      while (heal > 0 && s.sick > 0) { s.sick -= 1; s.healthy += 1; heal -= 1; }
      while (heal > 0 && s.frostbitten > 0) { s.frostbitten -= 1; s.healthy += 1; heal -= 1; }
      s.von += 2 + s.jobs.hearth;
      notes.push("Hearth-tenders sat with the hurt. Warmth is a kind of medicine.");
    } else if (s.sick > 0 && Math.random() < 0.4) {
      killPeople(s, 1, "Sickness, untended, took one of the Fólk.");
    }
    if (s.buildings.spring) {
      if (s.frostbitten > 0) { s.frostbitten -= 1; s.healthy += 1; }
      s.von += 2;
    }
    s.flags.careFocus = false;

    const season = seasonForWeek(s.week);
    if (season.id === "skammdegi") s.von -= 3;
    if (season.id === "jol") s.von -= 4;
    if (s.von > 0 && s.matur > eat) s.von += 1;
    s.von = clamp(s.von, 0, 100);

    s.resolution = {
      notes: notes,
      before: before,
      after: { matur: s.matur, eldsneyti: s.eldsneyti, vadmal: s.vadmal, von: s.von, folk: folkTotal(s) },
    };
    s.screen = "resolution";
    s.builtThisWeek = false;
    saveGame();
    playSfx("hearth");
    render();
  }

  function eligibleEvents(s) {
    const season = seasonForWeek(s.week).id;
    return (window.OUTPOST_EVENTS || []).filter((ev) => {
      if (ev.once && s.seen.indexOf(ev.id) !== -1) return false;
      if (ev.requireFlag && !s.flags[ev.requireFlag]) return false;
      if (ev.seasons && ev.seasons.indexOf(season) === -1 && ev.forceSeason !== season) return false;
      if (ev.forceSeason && ev.forceSeason !== season) return false;
      if (ev.id === s.lastEvent) return false;
      if (s.recent.indexOf(ev.id) !== -1) return false;
      return true;
    });
  }

  function pickEvent(s) {
    const due = (s.delayed || []).filter((d) => d.week <= s.week);
    if (due.length) {
      const next = due[0];
      s.delayed = s.delayed.filter((d) => d !== next);
      const ev = (window.OUTPOST_EVENTS || []).find((e) => e.id === next.id);
      if (ev && ev.id !== s.lastEvent) return ev;
    }
    const season = seasonForWeek(s.week).id;
    if (season === "jol" && !s.flags.yuleDone) {
      const yule = (window.OUTPOST_EVENTS || []).find((e) => e.id === "yule_cat");
      if (yule) return yule;
    }
    let pool = eligibleEvents(s);
    const unseen = pool.filter((e) => s.seen.indexOf(e.id) === -1);
    if (unseen.length) pool = unseen;
    if (!pool.length) {
      pool = (window.OUTPOST_EVENTS || []).filter((e) => e.id !== s.lastEvent && (!e.once || s.seen.indexOf(e.id) === -1) && (!e.requireFlag || s.flags[e.requireFlag]));
    }
    if (!pool.length) return null;
    const weighted = [];
    pool.forEach((ev) => {
      let w = ev.weight || 3;
      if (ev.trait && ev.trait === s.trait) w += 3;
      if (s.flags.raidWarning && ev.id === "raiders") w += 2;
      for (let i = 0; i < w; i++) weighted.push(ev);
    });
    return pick(weighted);
  }

  function startEvent() {
    const ev = pickEvent(state);
    if (!ev) {
      finishWeek();
      return;
    }
    state.pendingEvent = ev.id;
    state.eventResult = null;
    state.screen = "event";
    unlockWords(ev.glossary);
    rememberEncounter(ev.id, ev.title);
    saveGame();
    playSfx("horn");
    render();
  }

  function currentEvent() {
    return (window.OUTPOST_EVENTS || []).find((e) => e.id === state.pendingEvent);
  }

  function specialChoice(kind) {
    const s = state;
    if (kind === "trollFight") {
      const power = s.buildings.wall * 2 + s.healthy + (s.jobs.hearth ? 0 : 1);
      if (power >= 8) {
        applyDelta(s, { von: 6, frost: 1 });
        return "The Vörður holds. Spears and fire turn the troll back into the gorge, smoking and furious. The stead is still a stead.";
      }
      killPeople(s, 1, "The troll broke the wall-line.");
      applyDelta(s, { matur: -3, von: -8 });
      return "Stone fists find the turf. You drive it off at a cost the benches will remember.";
    }
    if (kind === "trollDawn") {
      if (s.weather.type !== "blizzard" || Math.random() < 0.7) {
        applyDelta(s, { von: 10, flags: { trollStoned: true, trollStalled: false } });
        return "Light, thin as a knife, lays across the gorge. The troll stiffens, cracks, and becomes a new column of basalt. Children will later dare each other to touch its knee.";
      }
      applyDelta(s, { von: -4, flags: { trollStalled: false } });
      return "Cloud takes the dawn. The troll shakes off the stiffness and withdraws, unstoned and unsatisfied.";
    }
    if (kind === "yuleShow") {
      s.flags.yuleDone = true;
      const need = folkTotal(s);
      if (s.vadmal >= need || s.wovenThisWinter >= need) {
        applyDelta(s, { von: 8 });
        return "You stand in new Vaðmál, every shoulder covered. Jólakötturinn sniffs, blinks its lamp-eyes, and walks back into the lava. Midwinter has counted you among the clothed.";
      }
      return yuleShort();
    }
    if (kind === "yuleHide") {
      s.flags.yuleDone = true;
      if (s.vadmal >= folkTotal(s)) {
        applyDelta(s, { von: 4 });
        return "There was no need to hide. The cloth was enough. The Cat leaves, uninterested in a household that kept its promises.";
      }
      if (s.buildings.naust && Math.random() < 0.5) {
        applyDelta(s, { von: -4 });
        return "The poorly clothed crouch in the Naust while the Cat circles. It knows. It chooses, this once, not to take. No one sleeps.";
      }
      killPeople(s, 1, "Jólakötturinn took one who had no new cloth.");
      return "The Cat does not bargain with hiding places. A scream, then wind. In the morning there is one less bowl.";
    }
    if (kind === "yuleFight") {
      s.flags.yuleDone = true;
      if (s.buildings.wall >= 2 && s.healthy >= 5) {
        applyDelta(s, { von: 5, frost: 1 });
        return "Fire and spears make a brief, ugly courage. The Cat is not slain — such things seldom are — but it leaves with burned whiskers and a hatred that will have to wait for another winter.";
      }
      killPeople(s, 1, "The Yule Cat answered spears with teeth.");
      applyDelta(s, { von: -6 });
      return "The Cat is faster than a hungry story. You drive it off bleeding, and not all the blood is its own.";
    }
    if (kind === "monsterFight") {
      if (s.buildings.naust) {
        applyDelta(s, { von: 6, matur: 3 });
        return "From the boats you throw fire onto the shelled back. Skeljaskrímsli sounds, furious, and leaves a wake like a collapsing wall. The shore is yours again, for now.";
      }
      applyDelta(s, { von: -5, frost: 1, flags: { boatLost: true } });
      return "Without a proper Naust the boats are clumsy. One hull splits. The monster rolls away, unimpressed.";
    }
    if (kind === "raidFight") {
      const power = s.buildings.wall * 3 + s.healthy + (s.flags.raidWarning ? 2 : 0);
      if (power >= 10) {
        applyDelta(s, { von: 8, silfur: 2 });
        return "The turf wall and a hard watch break the raid. The longship backs water, leaving a dropped purse and a lesson: this fjord bites.";
      }
      killPeople(s, 1, "A raider’s axe found a gap.");
      applyDelta(s, { matur: -4, silfur: -2, von: -7 });
      return "They take food, silver, and a life. The sail dwindles. The hall is loud with the wrong kind of quiet.";
    }
    if (kind === "bearHunt") {
      if (s.healthy >= 5 && Math.random() < 0.65) {
        applyDelta(s, { matur: 8, vadmal: 2, von: 6, frost: 1 });
        return "The bear dies hard on the ice. Meat, fat, and a pale hide come home. No one boasts loudly. The fjord is listening.";
      }
      killPeople(s, 1, "The bear was faster than the story.");
      applyDelta(s, { von: -6 });
      return "The hunt goes wrong. You bring back a wounded hunter and a lesson written in red snow.";
    }
    if (kind === "bearWall") {
      if (s.buildings.wall >= 1) {
        applyDelta(s, { von: 2 });
        return "The bear tests the Vörður, finds fire and spears, and turns back to the ice. Walls are a kind of prayer that works.";
      }
      applyDelta(s, { matur: -3, von: -3 });
      return "Without a real wall the bear takes a sheep from the fold and leaves tracks like accusations.";
    }
    if (kind === "auroraScout") {
      if (Math.random() < 0.55) {
        applyDelta(s, { eldsneyti: 3, silfur: 1, frost: 1, von: 3 });
        return "The ice shines like a road. Scouts return with peat, a silver clasp, and frostbitten ears, grinning anyway.";
      }
      applyDelta(s, { frost: 2, von: -3 });
      return "The pretty light hides a crack. One scout goes through to the knee and comes home shaking. The aurora keeps dancing, indifferent.";
    }
    if (kind === "fogSearch") {
      const chance = 0.45 + s.buildings.naust * 0.15 + (s.flags.seaCharm ? 0.15 : 0);
      if (Math.random() < chance) {
        applyDelta(s, { von: 7, frost: 1, matur: 2 });
        return "You find them in the lee of a skerry, oars gone, alive. The fog lifts like a curtain that has finished its scene.";
      }
      killPeople(s, 1, "The fog kept one of the searchers.");
      applyDelta(s, { von: -8 });
      return "The search becomes a second loss. The boat returns with an empty thwart and a horn no one wants to blow.";
    }
    if (kind === "fogBeacon") {
      if (Math.random() < 0.5 + s.buildings.wall * 0.1) {
        applyDelta(s, { von: 4 });
        return "The beacon holds. Near midnight the boat noses in, guided by fire. People laugh with cracked lips.";
      }
      killPeople(s, 1, "The lost boat did not find the fire.");
      applyDelta(s, { flags: { boatLost: true }, von: -6 });
      return "The beacon burns down. Morning shows wreck-timber and no crew. The Naust door knocks in a wind that has finished speaking.";
    }
    if (kind === "draugrWard") {
      if (s.buildings.runes >= 1) {
        applyDelta(s, { von: 6, flags: { draugrLaid: true } });
        return "The Rúnasteinar take the cold like a held line. The Draugur stops, hates, and unravels into frost. Dawn finds only a poorly closed grave.";
      }
      applyDelta(s, { sick: 1, von: -7 });
      return "Without rune-stones the dead man walks the home-field until cockcrow. A fever follows him into the hall.";
    }
    if (kind === "wolfHunt") {
      if (s.healthy >= 4 && Math.random() < 0.6) {
        applyDelta(s, { matur: 3, von: 5 });
        return "Two wolves die on the lava. The pack withdraws. The sheep path is yours again, for a handful of nights.";
      }
      applyDelta(s, { frost: 1, matur: -2, von: -3 });
      return "The pack is cleverer than the hunt. You lose blood and a ewe, and the tracks remain.";
    }
    if (kind === "iceRescue") {
      if (Math.random() < 0.6) {
        applyDelta(s, { frost: 1, von: 6, matur: 2 });
        return "The chain holds. The fallen comes out blue and furious and alive. The fish are mostly gone. The name stays on the bench.";
      }
      killPeople(s, 1, "The ice took the one you tried to save.");
      applyDelta(s, { frost: 1, von: -8 });
      return "The crack widens. Courage is not always enough. You pull back the living and leave the rest to Þorri.";
    }
    if (kind === "iceRope") {
      if (Math.random() < 0.45) {
        applyDelta(s, { von: 3, frost: 1 });
        return "The rope finds a wrist. It is enough. The ice keeps the sled.";
      }
      killPeople(s, 1, "The rope came back empty.");
      return "The water closes. You stand on the firm edge with a useless coil in your hands.";
    }
    if (kind === "healCough") {
      if (s.sick > 0) { s.sick -= 1; s.healthy += 1; }
      applyDelta(s, { von: 3 });
      return "Rest, broth, and a watched fire break the worst of it. The hall still coughs, but less like a single animal.";
    }
    if (kind === "springHeal") {
      if (s.buildings.spring) {
        while (s.sick > 0) { s.sick -= 1; s.healthy += 1; }
        applyDelta(s, { von: 5 });
        return "The Heit laug takes the cough into steam. People come back pink and quiet, as if the earth had lent them a summer hour.";
      }
      applyDelta(s, { sick: 1, von: -2 });
      return "There is no channeled spring, only a cold seep. The sick come home wetter and no better.";
    }
    if (kind === "fallGamble") {
      if (Math.random() < 0.5) {
        applyDelta(s, { von: 1 });
        return "The ice holds. Sometimes winter is only weather, not a verdict.";
      }
      applyDelta(s, { eldsneyti: -3, von: -3 });
      return "The dam breaks at night. Fuel caches glaze over. You spend the next day cutting ice instead of peat.";
    }
    if (kind === "childSearch") {
      if (Math.random() < 0.7) {
        applyDelta(s, { frost: 1, von: 8 });
        return "You find the child in the lee of a turf stack, furious and alive. The hall becomes a fire again.";
      }
      killPeople(s, 1, "The white kept the child.");
      applyDelta(s, { von: -12 });
      return "The tracks end where the wind decided. You bring home a small mitten and a silence that will last until Vor, and after.";
    }
    if (kind === "childWait") {
      if (Math.random() < 0.3) {
        applyDelta(s, { von: 2 });
        return "By some mercy the child walks in when the wind drops, snow-blind and scolding. Mercy is not a plan. It happened anyway.";
      }
      killPeople(s, 1, "Waiting was a decision.");
      return "The lull comes too late. The stead learns what waiting costs.";
    }
    if (kind === "earlyBoat") {
      if (s.weather.type === "blizzard" || s.weather.type === "gale") {
        applyDelta(s, { frost: 1, von: -3 });
        return "Góa is not Vor. The boat comes back beaten, nets empty, tempers worse.";
      }
      applyDelta(s, { matur: 5, von: 3 });
      return "The early boat finds fish under the thinning ice. Hope tastes like fresh cod.";
    }
    return "The week turns.";
  }

  function yuleShort() {
    const s = state;
    killPeople(s, s.mode === "hard" ? 2 : 1, "Jólakötturinn found those without new Vaðmál.");
    applyDelta(s, { von: -8 });
    return "The cloth is short. The Cat walks the line of the Fólk like a tax collector. When it leaves, the hall is smaller, and Jól is a word no one wants.";
  }

  function chooseEvent(idx) {
    const ev = currentEvent();
    if (!ev) return;
    const choice = ev.choices[idx];
    if (!choice) return;
    if (choice.effects) applyDelta(state, choice.effects);
    let result = choice.result || "";
    if (choice.special) result = specialChoice(choice.special) || result;
    if (choice.delay) {
      state.delayed.push({ week: state.week + choice.delay.weeks, id: choice.delay.id });
    }
    if (ev.id === "yule_cat") state.flags.yuleDone = true;
    state.seen.push(ev.id);
    state.recent.push(ev.id);
    if (state.recent.length > 4) state.recent.shift();
    state.lastEvent = ev.id;
    state.eventResult = result;
    state.screen = "eventResult";
    clampJobs();
    checkEnd();
    saveGame();
    render();
  }

  function finishWeek() {
    const s = state;
    if (checkEnd()) {
      saveGame();
      render();
      return;
    }
    const season = seasonForWeek(s.week);
    if (s.mode !== "endless" && s.week >= 16) {
      s.screen = "victory";
      meta.winters = (meta.winters || 0) + 1;
      saveMeta();
      clearSave();
      playSfx("horn");
      render();
      return;
    }
    if (s.mode === "endless" && s.week % 16 === 0) {
      meta.winters = (meta.winters || 0) + 1;
      s.wovenThisWinter = 0;
      s.flags.yuleDone = false;
      saveMeta();
      toast("A winter survived. The endless dark begins again.");
    }
    s.week += 1;
    s.weather = rollWeather(s);
    s.screen = "play";
    s.tab = "outpost";
    s.pendingEvent = null;
    s.eventResult = null;
    s.resolution = null;
    clampJobs();
    unlockWords([seasonForWeek(s.week).name.split(" ")[0]]);
    saveGame();
    render();
  }

  function checkEnd() {
    if (!state) return false;
    if (folkTotal(state) <= 0) {
      state.screen = "defeat";
      state.defeatReason = "The last of the Fólk is gone. The turf roofs will keep snow, and nothing else.";
      clearSave();
      return true;
    }
    if (state.von <= 0) {
      state.screen = "defeat";
      state.defeatReason = "Von failed. The hall broke into despair and flight. Winter did not need to finish the rest.";
      clearSave();
      return true;
    }
    return false;
  }

  function canAfford(cost) {
    return (state.eldsneyti >= (cost.eldsneyti || 0)) &&
      (state.silfur >= (cost.silfur || 0)) &&
      (state.vadmal >= (cost.vadmal || 0));
  }
  function pay(cost) {
    state.eldsneyti -= cost.eldsneyti || 0;
    state.silfur -= cost.silfur || 0;
    state.vadmal -= cost.vadmal || 0;
  }

  function upgrade(id) {
    const spec = BUILDS.find((b) => b.id === id);
    const lv = state.buildings[id] || 0;
    if (lv >= 3) { toast("Already at full strength."); return; }
    const cost = spec.cost(lv);
    if (!canAfford(cost)) { toast("Not enough stores to raise this work."); return; }
    pay(cost);
    state.buildings[id] = lv + 1;
    state.von = clamp(state.von + 1, 0, 100);
    unlockWords([spec.name]);
    saveGame();
    playSfx("hearth");
    render();
  }

  function changeJob(id, delta) {
    const used = JOBS.reduce((n, j) => n + (state.jobs[j.id] || 0), 0);
    const max = workersAvailable(state);
    const next = (state.jobs[id] || 0) + delta;
    if (next < 0) return;
    if (delta > 0 && used >= max) { toast("No free hands. The sick cannot work."); return; }
    state.jobs[id] = next;
    saveGame();
    render();
  }

  function playSfx(kind) {
    if (!meta.sfx) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audioCtx;
      if (kind === "wind") {
        if (windNode) return;
        const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.18;
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 480;
        const gain = ctx.createGain();
        gain.gain.value = 0.04;
        src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
        src.start();
        windNode = src;
        return;
      }
      if (kind === "hearth") {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "triangle";
        o.frequency.value = 140 + rand(40);
        g.gain.value = 0.03;
        o.connect(g); g.connect(ctx.destination);
        o.start();
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
        o.stop(ctx.currentTime + 0.26);
        return;
      }
      if (kind === "horn") {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sawtooth";
        o.frequency.value = 180;
        g.gain.value = 0.04;
        o.connect(g); g.connect(ctx.destination);
        o.start();
        o.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.5);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.55);
        o.stop(ctx.currentTime + 0.56);
      }
    } catch (err) { /* audio optional */ }
  }

  function stopWind() {
    try { if (windNode) windNode.stop(); } catch (err) { /* ignore */ }
    windNode = null;
  }

  function hudHtml(s) {
    const folk = folkTotal(s);
    return (
      '<div class="hud" id="hud">' +
        stat("Fólk", folk, s.healthy + " hale · " + s.frostbitten + " frost · " + s.sick + " sick") +
        stat("Matur", s.matur, "food") +
        stat("Eldsneyti", s.eldsneyti, "fuel") +
        stat("Vaðmál", s.vadmal, "wool") +
        stat("Von", s.von, "hope") +
        stat("Silfur", s.silfur, "silver") +
      "</div>"
    );
  }
  function stat(name, value, sub) {
    return '<div class="stat"><b>' + name + "</b><span>" + value + "</span><small>" + sub + "</small></div>";
  }

  function toolsHtml() {
    return (
      '<div class="topbar"><div class="brand">Vetrargarður</div><div class="tools">' +
        '<button class="tool" data-act="sfx" type="button">' + (meta.sfx ? "Sound on" : "Sound off") + "</button>" +
        '<button class="tool" data-act="text" type="button">Text</button>' +
        '<button class="tool" data-act="chronicle" type="button">Chronicle</button>' +
      "</div></div>"
    );
  }

  function artHtml(name) {
    return '<div class="art-frame"><img class="scene-art" data-art="' + name + '" alt=""></div>';
  }

  function renderTitle() {
    const saved = loadGame();
    wrap.innerHTML =
      toolsHtml() +
      artHtml("title") +
      "<h1>Vetrargarður</h1>" +
      '<p class="kicker">Icelandic Winter Outpost</p>' +
      '<p class="lead">Hold a turf stead through Fyrsta frost, Skammdegi, Jól, and Góa. Feed the Fólk, keep the fire, weave Vaðmál, and outlast the visitors the dark sends.</p>' +
      (saved ? '<button class="primary" data-act="continue" type="button">Continue the winter</button>' : "") +
      '<button class="primary" data-act="new" type="button">Begin a new winter</button>' +
      '<button class="ghost" data-act="chronicle" type="button">Hall of Winters</button>';
    bindArt();
  }

  function renderSetup() {
    const trait = state && state._setupTrait ? state._setupTrait : "cod";
    const mode = state && state._setupMode ? state._setupMode : "settler";
    const name = state && state._setupName ? state._setupName : "Vetrargarður";
    wrap.innerHTML =
      toolsHtml() +
      artHtml("settlement_calm") +
      "<h2>Found the stead</h2>" +
      '<div class="field"><label for="stead-name">Outpost name</label><input id="stead-name" maxlength="24" value="' + escapeHtml(name) + '"></div>' +
      '<button class="ghost" data-act="roll-name" type="button">Roll an Icelandic stead-name</button>' +
      '<p class="kicker">Fjord trait</p><div class="chips" id="trait-chips">' +
        Object.keys(TRAITS).map((id) => '<button class="chip' + (trait === id ? " is-on" : "") + '" data-trait="' + id + '" type="button">' + TRAITS[id].name + "</button>").join("") +
        '<button class="chip" data-act="rand-trait" type="button">Random trait</button>' +
      "</div>" +
      '<p class="note">' + TRAITS[trait].blurb + "</p>" +
      '<p class="kicker">Winter</p><div class="chips">' +
        chipMode("settler", "16-Week · Settler", mode) +
        chipMode("hard", "16-Week · Hard Winter", mode) +
        chipMode("endless", "Endless Winter", mode) +
      "</div>" +
      '<button class="primary" data-act="start" type="button">Light the first fire</button>' +
      '<button class="ghost" data-act="title" type="button">Back</button>';
    bindArt();
  }
  function chipMode(id, label, mode) {
    return '<button class="chip' + (mode === id ? " is-on" : "") + '" data-mode="' + id + '" type="button">' + label + "</button>";
  }

  function renderPlay() {
    const s = state;
    const season = seasonForWeek(s.week);
    const proj = jobProjection(s);
    const used = JOBS.reduce((n, j) => n + (s.jobs[j.id] || 0), 0);
    const free = workersAvailable(s) - used;
    let body = "";
    if (s.tab === "outpost") {
      body =
        '<div class="banner">Week ' + s.week + (s.mode === "endless" ? " · Endless" : " / 16") +
        " · " + season.name + " — " + season.gloss + "<br>" +
        weatherLabel(s.weather.type) + " · " + s.weather.temp + "°C · Forecast: " + weatherLabel(s.weather.forecast) + "</div>" +
        warnings(s).map((w) => '<div class="warn">' + w + "</div>").join("") +
        '<p class="note">' + TRAITS[s.trait].name + " · " + (s.mode === "hard" ? "Hard Winter" : s.mode === "endless" ? "Endless Winter" : "Settler") +
        " · Free hands: " + free + "</p>" +
        '<p class="lead">Assign work, raise turf, then end the week. The dark will answer.</p>';
    } else if (s.tab === "jobs") {
      body = '<p class="note">Free hands: ' + free + " of " + workersAvailable(s) + " able workers. Frostbitten work at half strength. The sick stay by the fire.</p>" +
        JOBS.map((job) => {
          const n = s.jobs[job.id] || 0;
          let extra = "";
          if (job.id === "fish") extra = '<div class="yield">Projected haul this week: ' + proj.matur.toFixed(1) + " Matur from all food work</div>";
          if (job.id === "fish" && proj.fishDanger) extra += '<div class="danger">Weather danger: boats and frostbite.</div>';
          if (job.id === "fuel") extra = '<div class="yield">Projected gathering: ' + proj.eldsneyti.toFixed(1) + " Eldsneyti</div>";
          if (job.id === "sheep") extra = '<div class="yield">Projected Vaðmál: ' + proj.vadmal.toFixed(1) + "</div>";
          if (job.id === "hunt") extra = '<div class="yield">Hunt and forage add to the week’s Matur.</div>';
          if (job.id === "hearth") extra = '<div class="yield">Each hearth-tender can pull someone back from frostbite or sickness.</div>';
          if (job.id === "scout") extra = '<div class="yield">Scouts may return with Silfur, peat, or frostbite.</div>';
          if (job.id === "scout" && proj.scoutDanger) extra += '<div class="danger">Lava cold can frostbite scouts.</div>';
          return '<div class="job"><div class="job-head"><div><h3>' + job.name + "</h3><p>" + job.hint + "</p>" + extra +
            '</div><div class="stepper"><button data-job="' + job.id + '" data-d="-1" type="button">−</button><strong>' + n +
            '</strong><button data-job="' + job.id + '" data-d="1" type="button">+</button></div></div></div>';
        }).join("");
    } else {
      body = BUILDS.map((b) => {
        const lv = s.buildings[b.id] || 0;
        const cost = b.cost(lv);
        const costText = lv >= 3 ? "Fully raised" : ("Cost: " + (cost.eldsneyti || 0) + " fuel, " + (cost.silfur || 0) + " silver" + (cost.vadmal ? ", " + cost.vadmal + " wool" : ""));
        return '<div class="build"><div class="build-head"><div><h3>' + b.name + " · " + b.gloss + "</h3><p>" + b.blurb +
          "</p><p>Level " + lv + " / 3 · " + costText + "</p></div></div>" +
          '<button class="choice" data-build="' + b.id + '" type="button"' + (lv >= 3 ? " disabled" : "") + ">" +
          (lv ? "Upgrade " : "Raise ") + b.name + "</button></div>";
      }).join("");
    }
    wrap.innerHTML =
      toolsHtml() +
      hudHtml(s) +
      artHtml(s.tab === "jobs" && s.jobs.fish ? (s.weather.type === "blizzard" ? "sea_fishing" : weatherArt(s)) : weatherArt(s)) +
      "<h2>" + escapeHtml(s.outpostName) + "</h2>" +
      '<div class="tabs">' +
        tabBtn("outpost", "Outpost", s.tab) + tabBtn("jobs", "Jobs", s.tab) + tabBtn("build", "Build", s.tab) +
      "</div>" +
      body +
      '<div class="footer-bar"><button class="primary" data-act="end-week" type="button">End week</button></div>';
    bindArt();
    unlockWords([season.name.split(" ")[0], "Langhús"]);
  }
  function tabBtn(id, label, tab) {
    return '<button class="tab' + (tab === id ? " is-on" : "") + '" data-tab="' + id + '" type="button">' + label + "</button>";
  }

  function renderResolution() {
    const s = state;
    const r = s.resolution;
    wrap.innerHTML =
      toolsHtml() + hudHtml(s) + artHtml(s.outcomeArt || weatherArt(s)) +
      "<h2>The week is counted</h2>" +
      '<div class="prose">' + r.notes.map((n) => "<p>" + n + "</p>").join("") + "</div>" +
      '<p class="note">Stores now: Matur ' + s.matur + " · Eldsneyti " + s.eldsneyti + " · Vaðmál " + s.vadmal + " · Von " + s.von + "</p>" +
      '<button class="primary" data-act="to-event" type="button">See who comes to the door</button>';
    bindArt();
  }

  function renderEvent() {
    const ev = currentEvent();
    wrap.innerHTML =
      toolsHtml() + hudHtml(state) + artHtml(ev.art) +
      '<p class="kicker">A visitor in the winter dark</p>' +
      "<h2>" + ev.title + "</h2>" +
      '<div class="prose">' + ev.paragraphs.map((p) => "<p>" + p + "</p>").join("") + "</div>" +
      ev.choices.map((c, i) => '<button class="choice" data-choice="' + i + '" type="button">' + c.label + (c.hint ? "<small>" + c.hint + "</small>" : "") + "</button>").join("");
    bindArt();
  }

  function renderEventResult() {
    const ev = currentEvent();
    wrap.innerHTML =
      toolsHtml() + hudHtml(state) + artHtml(ev ? ev.art : weatherArt(state)) +
      "<h2>Afterward</h2>" +
      '<div class="prose"><p>' + state.eventResult + "</p></div>" +
      '<button class="primary" data-act="next-week" type="button">Face the next week</button>';
    bindArt();
  }

  function renderVictory() {
    wrap.innerHTML =
      toolsHtml() + artHtml("spring_thaw") +
      "<h1>Vor — Spring Thaw</h1>" +
      '<p class="lead">' + escapeHtml(state.outpostName) + " held. Open water, returning birds, and smoke that no longer means only survival.</p>" +
      '<p class="note">Fólk remaining: ' + folkTotal(state) + " · Hope " + state.von + " · Winters survived in the Chronicle: " + meta.winters + "</p>" +
      '<button class="primary" data-act="new" type="button">Begin another winter</button>' +
      '<button class="ghost" data-act="title" type="button">Title</button>';
    bindArt();
    unlockWords(["Vor"]);
  }

  function renderDefeat() {
    wrap.innerHTML =
      toolsHtml() + artHtml("settlement_blizzard") +
      "<h1>The fire goes out</h1>" +
      '<p class="lead">' + (state.defeatReason || "The outpost failed.") + "</p>" +
      '<button class="primary" data-act="new" type="button">Try another winter</button>' +
      '<button class="ghost" data-act="title" type="button">Title</button>';
    bindArt();
  }

  function openChronicle() {
    const gloss = (meta.glossary || []).map((w) => {
      const def = (window.OUTPOST_GLOSSARY || {})[w] || "";
      return "<dt>" + w + "</dt><dd>" + def + "</dd>";
    }).join("");
    const enc = (meta.encounters || []).map((e) => "<li>" + e.title + "</li>").join("") || "<li>None yet. The dark is waiting.</li>";
    sheet.innerHTML =
      "<h2>Hall of Winters</h2>" +
      "<p>Winters survived: <strong>" + (meta.winters || 0) + "</strong></p>" +
      "<p>Highest population: <strong>" + (meta.highPop || 0) + "</strong></p>" +
      "<h3>Folk-tale encounters</h3><ul>" + enc + "</ul>" +
      "<h3>Icelandic glossary</h3><dl class=\"glossary\">" + (gloss || "<dd>Words unlock as you live them.</dd>") + "</dl>" +
      '<button class="primary" data-act="close-modal" type="button">Close</button>';
    modal.hidden = false;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function bindArt() {
    wrap.querySelectorAll("img.scene-art").forEach((img) => setArt(img, img.getAttribute("data-art")));
  }

  function render() {
    if (!state || state.screen === "title") renderTitle();
    else if (state.screen === "setup") renderSetup();
    else if (state.screen === "play") renderPlay();
    else if (state.screen === "resolution") renderResolution();
    else if (state.screen === "event") renderEvent();
    else if (state.screen === "eventResult") renderEventResult();
    else if (state.screen === "victory") renderVictory();
    else if (state.screen === "defeat") renderDefeat();
    else renderTitle();
    if (meta.sfx) playSfx("wind");
  }

  function readSetup() {
    const nameEl = document.getElementById("stead-name");
    state._setupName = nameEl ? nameEl.value.trim() || "Vetrargarður" : (state._setupName || "Vetrargarður");
  }

  wrap.addEventListener("click", function (ev) {
    const t = ev.target.closest("button");
    if (!t) return;
    const act = t.getAttribute("data-act");
    if (act === "sfx") {
      meta.sfx = !meta.sfx;
      saveMeta();
      if (!meta.sfx) stopWind();
      render();
      return;
    }
    if (act === "text") {
      meta.textSize = ((meta.textSize || 0) + 1) % 3;
      document.body.dataset.size = String(meta.textSize);
      saveMeta();
      return;
    }
    if (act === "chronicle") { openChronicle(); return; }
    if (act === "continue") {
      state = loadGame();
      render();
      return;
    }
    if (act === "new") {
      state = { screen: "setup", _setupName: pick(NAMES), _setupTrait: pick(Object.keys(TRAITS)), _setupMode: "settler" };
      render();
      return;
    }
    if (act === "title") { state = { screen: "title" }; render(); return; }
    if (act === "roll-name") {
      readSetup();
      state._setupName = pick(NAMES);
      render();
      return;
    }
    if (act === "rand-trait") {
      readSetup();
      state._setupTrait = pick(Object.keys(TRAITS));
      render();
      return;
    }
    if (t.getAttribute("data-trait")) {
      readSetup();
      state._setupTrait = t.getAttribute("data-trait");
      render();
      return;
    }
    if (t.getAttribute("data-mode")) {
      readSetup();
      state._setupMode = t.getAttribute("data-mode");
      render();
      return;
    }
    if (act === "start") {
      readSetup();
      newGame({ name: state._setupName, trait: state._setupTrait || "cod", mode: state._setupMode || "settler" });
      return;
    }
    if (t.getAttribute("data-tab")) {
      state.tab = t.getAttribute("data-tab");
      saveGame();
      render();
      return;
    }
    if (t.getAttribute("data-job")) {
      changeJob(t.getAttribute("data-job"), Number(t.getAttribute("data-d")));
      return;
    }
    if (t.getAttribute("data-build")) {
      upgrade(t.getAttribute("data-build"));
      return;
    }
    if (act === "end-week") { resolveWeek(); return; }
    if (act === "to-event") { startEvent(); return; }
    if (t.getAttribute("data-choice") != null) { chooseEvent(Number(t.getAttribute("data-choice"))); return; }
    if (act === "next-week") { finishWeek(); return; }
  });

  modal.addEventListener("click", function (ev) {
    if (ev.target === modal || (ev.target.closest("button") && ev.target.closest("button").getAttribute("data-act") === "close-modal")) {
      modal.hidden = true;
    }
  });

  function preloadArt() {
    ART.forEach((name) => {
      const img = document.createElement("img");
      img.src = artUrl(name);
      img.alt = "";
      preload.appendChild(img);
    });
  }

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(function () { /* offline optional */ });
    });
  }

  preloadArt();
  state = { screen: "title" };
  render();
})();
