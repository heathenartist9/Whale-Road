/* Open fjord world: locations, encounters, quests, gear, enemies. */
(function (root) {
  const ART = {
    title: "title",
    saltvik: "dawn",
    council: "oath",
    feast: "feast",
    hearth: "hall_blood",
    armory: "axe",
    docks: "raven",
    hird: "challenge",
    ketil: "parley_sea",
    rumors: "believe",
    ravenstead: "beach_land",
    parley: "dark_sail",
    spy: "traitor",
    champion: "skarde_deck",
    skerries: "skerries",
    wreck: "lone_sea",
    barrow: "barrow_mouth",
    barrowDeep: "barrow_deep",
    barrowKing: "draugr_rise",
    birch: "hunt",
    wolves: "night_wolves",
    whiteWolf: "wolf_fight",
    ridge: "ridge",
    volva: "volva",
    runes: "wood_omen",
    ice: "ice_choice",
    camp: "mountain_camp",
    whale: "fjord_sail",
    sea: "open_sea",
    gale: "gale",
    mast: "storm_mast",
    ravenShip: "raven_ship",
    tide: "tide",
    riders: "riders",
    skald: "skald",
    witness: "witness",
    accuse: "accuse",
    mead: "mead_poison",
    knives: "hall_knives",
    wall: "shield_wall",
    board: "board_fight",
    drown: "end_drown",
    shieldDeath: "end_shieldwall",
    freeze: "end_freeze",
    betray: "end_betray",
    draugrDeath: "end_draugr",
    wolfDeath: "end_wolf",
    valhalla: "end_valhalla",
    survive: "end_survive",
    jarl: "end_jarl",
    legend: "end_legend",
    peace: "end_peace",
    seaking: "end_seaking",
  };

  const LOCATIONS = {
    saltvik: {
      name: "Saltvik",
      art: ART.saltvik,
      blurb: "Your home hold. Smoke, wet timber, and a high seat that still smells of murder.",
      safe: true,
      start: true,
    },
    ketil: {
      name: "Ketil's Trading Cove",
      art: ART.ketil,
      blurb: "A neutral anchorage where silver talks louder than oaths, and rumors change hands with the tide.",
      safe: true,
      lockedHint: "The cove stays shut until the docks or the Völva name a trader's road.",
    },
    ravenstead: {
      name: "Ravenstead",
      art: ART.ravenstead,
      blurb: "Jarl Skarde's fortress across the fjord. Guest-peace here is a blade kept in a velvet sheath.",
      danger: true,
      lockedHint: "Ravenstead opens when the murder has a face, or a rumor names Skarde's hall.",
    },
    skerries: {
      name: "The Whispering Skerries",
      art: ART.skerries,
      blurb: "Fog, sea-stacks, and men who do not ask whose silver they take.",
      danger: true,
      lockedHint: "The skerries need a seaworthy keel. Claim or repair a vessel at Saltvik's docks.",
    },
    barrow: {
      name: "The Old Barrow",
      art: ART.barrow,
      blurb: "A mound above the water. The stone mouth is open, and the dark inside does not breathe like wind.",
      danger: true,
      lockedHint: "The mound stays a rumor until the Völva's bones or a hall tale point inland.",
    },
    birch: {
      name: "Birchwood Wastes",
      art: ART.birch,
      blurb: "Wolf-haunted timber. Outlaws winter here, and something larger has been taking the fjord's sheep.",
      danger: true,
      lockedHint: "Birchwood opens when wolf-talk or a hunter's rumor reaches Saltvik.",
    },
    frostfang: {
      name: "Frostfang Ridge",
      art: ART.ridge,
      blurb: "Glacier pass and old runestones. Cold is a law, and the ridge still collects.",
      danger: true,
      lockedHint: "The ridge opens after the Völva speaks of Frostfang, or Birchwood yields a trail.",
    },
    whale: {
      name: "The Open Whale-Road",
      art: ART.whale,
      blurb: "Open water beyond the fjord mouth. Raids, escorts, gales, and ships that do not come home.",
      danger: true,
      lockedHint: "The whale-road stays closed until Saltvik has a claimed longship.",
    },
  };

  const GEAR = {
    weapons: {
      belt_knife: { name: "Belt Knife", dmg: 0, strike: 8, heavy: 14, cost: 0 },
      chipped_axe: { name: "Chipped Axe", dmg: 2, strike: 11, heavy: 20, cost: 18 },
      iron_seax: { name: "Iron Seax", dmg: 4, strike: 13, heavy: 23, cost: 28 },
      dane_axe: { name: "Bearded Dane-Axe", dmg: 7, strike: 16, heavy: 28, cost: 55 },
      ulfberht: { name: "Ulfberht Blade", dmg: 10, strike: 19, heavy: 32, cost: 95 },
      barrow_spear: { name: "Barrow-Forged Spear", dmg: 12, strike: 21, heavy: 34, cost: 0 },
    },
    armors: {
      wool: { name: "Wool Tunic", armor: 0, cost: 0 },
      leather: { name: "Studded Leather", armor: 2, cost: 24 },
      linden: { name: "Linden Shield", armor: 4, cost: 36 },
      byrnie: { name: "Iron Byrnie", armor: 7, cost: 80 },
    },
    relics: {
      none: { name: "No relic", cost: 0 },
      oath_ring: { name: "Oath-Ring", cost: 0 },
      raven_token: { name: "Raven's Token", cost: 0 },
      volva_charm: { name: "Völva's Charm", cost: 0 },
    },
  };

  const ENEMIES = {
    challenger: { name: "Hall Challenger", title: "A man who laughed too late", hp: 72, armor: 2, art: ART.hird, intents: hallSet(16, 12, 8) },
    huscarl: { name: "Skarde's Huscarls", title: "House-men with paid iron", hp: 124, armor: 4, art: ART.wall, intents: hallSet(18, 14, 9) },
    berserker: { name: "Berserker", title: "Foam at the mouth, no shield", hp: 112, armor: 1, art: ART.knives, intents: [
      { id: "rage", text: "Gathering battle rage", dmg: 8 },
      { id: "heavy", text: "Winding up a reckless cleave", dmg: 20 },
      { id: "flurry", text: "Breaking into a frenzied flurry", dmg: 15 },
    ] },
    raider: { name: "Skerry Raiders", title: "Fog-born thieves with spears", hp: 98, armor: 2, art: ART.board, intents: hallSet(17, 13, 8) },
    wolves: { name: "Timber Wolves", title: "Yellow-eyed hunger", hp: 88, armor: 1, art: ART.wolves, intents: [
      { id: "flurry", text: "Breaking into a snapping flurry", dmg: 14 },
      { id: "heavy", text: "Winding up a bone-cracking bite", dmg: 17 },
      { id: "brace", text: "Circling in a low, guarded crouch", dmg: 7 },
    ] },
    whitewolf: { name: "White Wolf of Birchwood", title: "The fjord's pale terror", hp: 186, armor: 3, art: ART.whiteWolf, boss: true, intents: [
      { id: "flurry", text: "Breaking into a killing flurry", dmg: 16 },
      { id: "heavy", text: "Winding up a killing bite", dmg: 21 },
      { id: "rage", text: "Gathering a pale hunting rage", dmg: 9 },
    ], phase2: [
      { id: "rage", text: "Gathering a blood-mad hunting rage", dmg: 11 },
      { id: "flurry", text: "Breaking into a desperate flurry", dmg: 18 },
      { id: "heavy", text: "Winding up a last killing bite", dmg: 23 },
    ], phaseBeat: "The White Wolf's shoulder opens, and the pale terror stops circling. Foam strings from its jaws. It comes on as if the wound were only permission." },
    draugr: { name: "Barrow Draugr", title: "Dead that will not lie down", hp: 132, armor: 3, art: ART.barrowDeep, cursed: true, intents: [
      { id: "curse", text: "Gathering cursed barrow-frost", dmg: 14 },
      { id: "heavy", text: "Winding up a grave-cold cleave", dmg: 18 },
      { id: "brace", text: "Locking into a dead counter-stance", dmg: 8 },
    ] },
    barrowking: { name: "Barrow King", title: "The mound's seated hunger", hp: 214, armor: 5, art: ART.barrowKing, cursed: true, boss: true, intents: [
      { id: "curse", text: "Gathering cursed barrow-frost", dmg: 16 },
      { id: "heavy", text: "Winding up a grave-cold cleave", dmg: 21 },
      { id: "brace", text: "Settling into a grave counter-stance", dmg: 9 },
    ], phase2: [
      { id: "curse", text: "Gathering a deeper barrow-dread", dmg: 18 },
      { id: "flurry", text: "Breaking into a dead-handed flurry", dmg: 16 },
      { id: "heavy", text: "Winding up a crown-breaking cleave", dmg: 23 },
    ], phaseBeat: "The Barrow King rises off the seat. Grave-dust falls from the crown. The cold in the chamber thickens until breath smokes like a wound." },
    outlaw: { name: "Outlaw Archers", title: "Men who live by other men's stores", hp: 86, armor: 1, art: ART.birch, intents: [
      { id: "flurry", text: "Loosing a ragged flurry of shafts", dmg: 13 },
      { id: "heavy", text: "Winding up a close axe rush", dmg: 16 },
      { id: "brace", text: "Taking cover in a timber counter-stance", dmg: 7 },
    ] },
    assassin: { name: "Hall Assassin", title: "A knife that smiled at supper", hp: 90, armor: 2, art: ART.spy, intents: [
      { id: "flurry", text: "Breaking into a knife flurry", dmg: 15 },
      { id: "heavy", text: "Winding up a hidden cleave", dmg: 17 },
      { id: "brace", text: "Feinting behind a bench in counter-stance", dmg: 8 },
    ] },
    champion: { name: "Rival Champion", title: "Skarde's chosen shield", hp: 142, armor: 4, art: ART.champion, intents: hallSet(19, 15, 10) },
    skarde: { name: "Jarl Skarde", title: "Wolf-cloak of Ravenstead", hp: 232, armor: 6, art: ART.champion, boss: true, intents: hallSet(20, 16, 10), phase2: [
      { id: "rage", text: "Gathering a jarl's battle rage", dmg: 12 },
      { id: "heavy", text: "Winding up a wolf-cloak cleave", dmg: 23 },
      { id: "flurry", text: "Breaking into a hall-born flurry", dmg: 17 },
      { id: "brace", text: "Locking into a paid counter-stance", dmg: 11 },
    ], phaseBeat: "Skarde spits blood and laughs once. The wolf-cloak comes off his shoulder. What stands now is not a host. It is a man who means to finish the feud himself." },
  };

  function hallSet(heavy, flurry, brace) {
    return [
      { id: "heavy", text: "Winding up a heavy blow", dmg: heavy },
      { id: "flurry", text: "Breaking into a frenzied flurry", dmg: flurry },
      { id: "brace", text: "Locking into a shield-wall counter-stance", dmg: brace },
    ];
  }

  const ENCOUNTERS = [
    enc("wreck", "Shipwreck Survivors", ART.wreck, "A broken keel grinds on black stone. Two sailors cling to it, lips blue, one still clutching a salt-stained purse.", [["Haul them aboard", { life: -4, silver: 8, kindred: { fjord: 2 }, legendary: 2 }], ["Take the purse and leave them", { silver: 16, kindred: { fjord: -2, seaking: 1 } }], ["Ask what sank them", { legendary: 1, note: "They name a Skerry longship with a torn red sail." }]]),
    enc("patrol", "Rival Patrol", ART.parley, "A lean warship cuts across your bow. Shields on the rail. A horn lifts. They want tribute, or a fight.", [["Pay twelve silver", { silver: -12, kindred: { skarde: 1 } }], ["Stand and fight", { battle: "huscarl" }], ["Shear into the skerries", { stamina: -10, legendary: 2 }]]),
    enc("farmers", "Desperate Farmers", ART.riders, "A family stands in the road with a dead goat and a burned byre behind them. They ask for justice, or at least bread.", [["Share smoked meat", { smoked: -1, kindred: { fjord: 2 } }], ["Promise to hunt the raiders", { legendary: 2, kindred: { fjord: 1 }, quest: "contract" }], ["Send them on", { kindred: { fjord: -1 } }]]),
    enc("messenger", "Blood-Feud Messenger", ART.witness, "A rider with a split lip carries a hazel wand and a demand: wergild for a cousin, or blood before winter.", [["Pay wergild", { silver: -18, kindred: { fjord: 1, skarde: 1 } }], ["Refuse and ready iron", { legendary: 2, kindred: { hird: 1 } }], ["Ask who truly struck first", { kindred: { skald: 1 } }]]),
    enc("squall", "Storm Squall", ART.gale, "The sky drops. Spray hits like gravel. The steer bucks. Njord is not listening.", [["Lash down and endure", { stamina: -12, legendary: 2 }], ["Cut sail and run bare poles", { life: -8, stamina: -8 }], ["Pray and hold the steer", { life: -14, note: "The squall takes its tithe in bruises and fear." }]]),
    enc("wolves", "Wolf Pack", ART.wolves, "Prints close in. Breath smokes. Yellow eyes write a circle in the birch shade.", [["Stand and fight", { battle: "wolves" }], ["Climb and wait", { life: -6, stamina: -8 }], ["Throw smoked meat and back away", { smoked: -1 }]]),
    enc("cairn", "Cursed Cairn", ART.runes, "A roadside cairn has been opened. Silver glints. The air is colder than the weather.", [["Leave an offering", { silver: -4, kindred: { volva: 2 } }], ["Take the silver", { silver: 14, life: -10, kindred: { volva: -2 } }], ["Mark it and pass", { legendary: 1 }]]),
    enc("caravan", "Merchant Caravan", ART.tide, "Salt-traders with nervous guards ask for escort to Ketil's Cove. Their oxen steam. Their smiles do not.", [["Escort them", { silver: 18, kindred: { fjord: 1 }, stamina: -8 }], ["Demand a toll", { silver: 10, kindred: { fjord: -1 } }], ["Warn them of raiders", { kindred: { fjord: 1, skald: 1 } }]]),
    enc("spy", "Hall Spy", ART.spy, "A stranger at the fire asks too many questions about Saltvik's stores and who stands the night watch.", [["Seize and question", { legendary: 2, kindred: { hird: 1 }, battle: "assassin" }], ["Feed false news", { kindred: { skald: 1, skarde: -1 } }], ["Let them go and follow", { stamina: -6, legendary: 1 }]]),
    enc("salvage", "Skerries Salvage", ART.skerries, "Fog opens on a half-sunk knarr. Crates knock in the swell. Someone else is already rowing toward it.", [["Race them for the cargo", { silver: 20, stamina: -10, legendary: 2 }], ["Hail and share", { silver: 8, kindred: { seaking: 1 } }], ["Leave the wreck to the sea", {}]]),
    enc("frost", "Frost on the Pass", ART.ridge, "The ridge goes white. Fingers stop being clever. A cairn is the only mark left.", [["Press on", { life: -10, legendary: 2 }], ["Turn back to shelter", { stamina: -6 }], ["Make a snow camp", { life: -4, stamina: 8 }]]),
    enc("ice", "Cracking Ice-Stair", ART.ice, "The herders' ice-stair shines blue. One slip is a long argument with the rocks.", [["Cross roped and slow", { legendary: 3, stamina: -8 }], ["Rush before the light fails", { life: -16 }], ["Take the long ridge path", { stamina: -10 }]]),
    enc("omen", "Raven on the Yard", ART.ravenShip, "A raven lands on the prow and will not be shooed. The crew go quiet.", [["Heed the omen", { kindred: { volva: 1 }, legendary: 2 }], ["Ignore it", { kindred: { volva: -1 } }], ["Offer a scrap of meat", { kindred: { volva: 1 } }]]),
    enc("verse", "A Skald's Question", ART.skald, "A traveling skald asks what deed of yours is worth a verse, and whether the verse should be true.", [["Tell the hard truth", { kindred: { skald: 2 }, legendary: 2 }], ["Buy a flattering lie", { silver: -10, legendary: 1 }], ["Ask what he has heard of Skarde", { kindred: { skald: 1 } }]]),
    enc("poison", "A Bitter Cup", ART.mead, "At a wayside fire a stranger offers mead that smells too sweet.", [["Refuse and watch", { legendary: 1 }], ["Pretend to drink", { stamina: -4, kindred: { skald: 1 } }], ["Dash it in the fire", { legendary: 2, battle: "assassin" }]]),
    enc("knives", "Knives After Kindness", ART.knives, "A host smiles, then the benches shift. Hospitality has a second edge tonight.", [["Draw steel", { battle: "assassin" }], ["Back to the door", { stamina: -6 }], ["Name the broken guest-peace aloud", { kindred: { fjord: 1 }, legendary: 2 }]]),
    enc("landing", "Hostile Landing", ART.ravenstead, "Your keel kisses stones where spears are already waiting.", [["Form a shield-wall", { battle: "huscarl" }], ["Ask for guest-right", { kindred: { skarde: 1 } }], ["Push off before they close", { stamina: -8 }]]),
    enc("ebb", "Waiting the Ebb", ART.tide, "The tide leaves a road of weed and wet stone. Raiders use the same road.", [["Launch now", { legendary: 1 }], ["Hide the boat", { stamina: -4 }], ["Scout the strand", { legendary: 1, silver: 4 }]]),
    enc("sail", "A Dark Sail", ART.sea, "A sail appears and vanishes in the haze. It might be trade. It might be teeth.", [["Close and hail", { battle: "raider" }], ["Give sea-room", { stamina: -4 }], ["Shadow them", { legendary: 2 }]]),
    enc("mast", "The Mast Complains", ART.mast, "A stay parts with a crack. The sail tears. The whale-road does not care.", [["Lash yourself and hold", { stamina: -10, legendary: 2 }], ["Cut the wreckage free", { life: -6 }], ["Steer for any fire ashore", { life: -4 }]]),
    enc("accuse", "A Loud Accusation", ART.accuse, "A man in Ketil's cove names you thief in front of witnesses. The crowd wants a simple ending.", [["Demand proof", { kindred: { skald: 1 } }], ["Pay him to be quiet", { silver: -8 }], ["Challenge him", { battle: "challenger", legendary: 2 }]]),
    enc("rumor", "A Useful Rumor", ART.rumors, "Someone sells a rumor: Skarde's supply boat beaches at dusk with a thin guard.", [["Buy the rumor", { silver: -6, note: "The rumor is marked for a later raid." }], ["Ignore it", {}], ["Warn Saltvik", { kindred: { hird: 1 } }]]),
    enc("invite", "An Invitation Inland", ART.feast, "A thrall brings word of a feast where the host wants your name more than your company.", [["Go armed", { legendary: 2 }], ["Send a gift and stay away", { silver: -6, kindred: { fjord: 1 } }], ["Ask the skald what the feast is for", { kindred: { skald: 1 } }]]),
    enc("stone", "An Oath-Stone", ART.council, "A wet stone by the path still holds old oaths. Men leave rings here when words are not enough.", [["Swear to finish Hrothgar's justice", { legendary: 3, kindred: { hird: 1 } }], ["Leave silver", { silver: -5, kindred: { volva: 1 } }], ["Pass without speaking", {}]]),
    enc("trail", "Blood on Birch", ART.birch, "A smear on a root. Someone knelt here, hurt, and kept going.", [["Follow the blood", { battle: "outlaw" }], ["Mark the trail for later", { legendary: 1 }], ["Turn back", {}]]),
    enc("camp", "A Hard Camp", ART.camp, "Strangers share a fire and do not share names. One of them watches your satchel.", [["Sit and trade news", { kindred: { skald: 1 } }], ["Keep your own fire", {}], ["Challenge the watcher", { battle: "outlaw" }]]),
    enc("mouth", "Whisper at the Mound", ART.barrow, "The barrow mouth sighs. A voice like turf tearing asks if you brought a price.", [["Enter", { battle: "draugr" }], ["Leave silver", { silver: -6, kindred: { volva: 1 } }], ["Seal the turf and go", { kindred: { volva: 1 } }]]),
    enc("drown", "Man Overboard", ART.drown, "A crewmate goes into black water. The sea closes over the shout.", [["Dive after them", { life: -12, legendary: 4, kindred: { hird: 2 } }], ["Throw a rope", { stamina: -8, legendary: 2 }], ["Hold course", { kindred: { hird: -2 } }]]),
  ];

  function enc(id, title, art, text, choices) {
    return {
      id: id,
      title: title,
      art: art,
      text: text,
      choices: choices.map(function (c) { return { label: c[0], effect: c[1] }; }),
    };
  }

  const QUESTS = {
    blood: {
      name: "Blood on the High Seat",
      steps: [
        "Question the hall and learn who opened the door.",
        "Find the traitor who took Ravenstead silver.",
        "Decide Skarde's fate: duel, war, or cold truce.",
      ],
    },
    barrow: {
      name: "The Barrow King's Oath",
      steps: [
        "Enter the Old Barrow.",
        "Survive the draugr in the deep chamber.",
        "Claim the relic or lay the king to rest.",
      ],
    },
    thing: {
      name: "The Winter Thing",
      steps: [
        "Win Kindred backing and Legendary renown.",
        "Stand at the Thing and claim a title.",
      ],
    },
    wolf: {
      name: "The White Wolf of Birchwood",
      steps: [
        "Track the White Wolf through Birchwood.",
        "Slay it, or appease it with a costly offering.",
      ],
    },
  };

  const CONTRACTS = [
    { id: "supply", name: "Raid the Supply Boat", art: ART.board, text: "Skarde's supply boat beaches at dusk with a thin guard.", reward: 28 },
    { id: "wergild", name: "Settle a Wergild", art: ART.witness, text: "Two Saltvik houses want blood or silver before the snow locks the roads.", reward: 16 },
    { id: "outlaws", name: "Clear an Outlaw Camp", art: ART.birch, text: "Outlaws have been taking winter stores from the upper farms.", reward: 24 },
    { id: "escort", name: "Escort Salt-Traders", art: ART.tide, text: "Traders will pay to reach Ketil's Cove without feeding the skerries.", reward: 22 },
    { id: "spy", name: "Root Out a Hall Spy", art: ART.spy, text: "Someone in Saltvik is counting spears for another hall.", reward: 20 },
    { id: "rescue", name: "Rescue Taken Fishers", art: ART.skerries, text: "Fishers were taken off the skerries. Their families want them back, alive.", reward: 26 },
  ];

  const NAMES = ["Ashild", "Bjorn", "Sigrid", "Hakon", "Freydis", "Leif", "Yrsa", "Torsten", "Revna", "Sten", "Gudrun", "Ivar"];
  const BYNAMES = ["Ironhand", "Black-Oar", "Wolf-Bitten", "Raven-Marked", "Shield-Breaker", "Frost-Born"];

  const ORIGINS = {
    housecarl: { name: "Housecarl of Saltvik", blurb: "+Max Life, stronger shield and axe, warm with the Hird.", maxLife: 120, maxStamina: 100, silver: 36, weapon: "chipped_axe", armor: "linden", kindred: { hird: 4 } },
    raider: { name: "Whale-Road Raider", blurb: "+Max Stamina, extra silver, respected by the Skerry Sea-Kings.", maxLife: 100, maxStamina: 120, silver: 64, weapon: "iron_seax", armor: "leather", kindred: { seaking: 4 } },
    skald: { name: "Skald-Born Oathkeeper", blurb: "Faster Legendary gain, warm with the Skald and Fjord-Folk.", maxLife: 100, maxStamina: 100, silver: 40, weapon: "chipped_axe", armor: "wool", kindred: { skald: 3, fjord: 3 } },
    volva: { name: "Völva's Fosterling", blurb: "Extra poultices and a barrow ward, warm with the Völva.", maxLife: 100, maxStamina: 100, silver: 32, weapon: "belt_knife", armor: "wool", kindred: { volva: 4 }, poultice: 3, relic: "volva_charm" },
  };

  const GODS = {
    odin: { name: "Odin", blurb: "+Legendary gain and sharper Feint & Evade." },
    thor: { name: "Thor", blurb: "+Heavy Cleave damage and bonus Life." },
    freyja: { name: "Freyja", blurb: "+Post-battle healing and faster Kindred gains." },
    tyr: { name: "Tyr", blurb: "+Shield Guard and resistance to Bleed and Stagger." },
  };

  root.SAGA_WORLD = {
    ART: ART,
    LOCATIONS: LOCATIONS,
    GEAR: GEAR,
    ENEMIES: ENEMIES,
    ENCOUNTERS: ENCOUNTERS,
    QUESTS: QUESTS,
    CONTRACTS: CONTRACTS,
    NAMES: NAMES,
    BYNAMES: BYNAMES,
    ORIGINS: ORIGINS,
    GODS: GODS,
  };
})(window);
