/* Life, Stamina, Legendary, provisions, Kindred, and turn-based battles. */
(function (root) {
  const KINDRED = {
    hird: {
      name: "The Hird",
      blurb: "Hrothgar's oath-men and housecarls. They value courage, strength, and a place in the shield-wall.",
    },
    fjord: {
      name: "The Fjord-Folk",
      blurb: "Farmers, fishers, and families of Saltvik. They value protection, mercy, and a winter roof that still stands.",
    },
    skald: {
      name: "The Skald",
      blurb: "Eirik, keeper of the hall's memory. He values truth, sharp wit, and deeds worth singing.",
    },
    volva: {
      name: "The Völva",
      blurb: "The seeress of the ridge. She values respect for the old powers, omens, and the blood-price paid cleanly.",
    },
  };

  const BATTLES = {
    challenge: {
      name: "Hall Challenger",
      title: "A man who laughed too late",
      hp: 34,
      cursed: false,
      intents: [
        { id: "heavy", text: "Winding up a heavy axe cleave", dmg: 16 },
        { id: "lunge", text: "Lunging for the throat", dmg: 12 },
        { id: "lock", text: "Locking shields", dmg: 7 },
      ],
    },
    riders: {
      name: "Ridge Wolves",
      title: "Hunger on the mountain track",
      hp: 32,
      cursed: false,
      intents: [
        { id: "lunge", text: "Lunging for the throat", dmg: 13 },
        { id: "heavy", text: "Winding up a leaping bite", dmg: 15 },
        { id: "lock", text: "Circling and locking the path", dmg: 6 },
      ],
    },
    board_fight: {
      name: "Skarde's Boarding Crew",
      title: "Salt-wolves on the gunwale",
      hp: 44,
      cursed: false,
      intents: [
        { id: "heavy", text: "Winding up a heavy axe cleave", dmg: 17 },
        { id: "lunge", text: "Lunging for the throat", dmg: 13 },
        { id: "lock", text: "Locking shields on the rail", dmg: 8 },
      ],
    },
    wolf_fight: {
      name: "The Birch Pack",
      title: "Yellow-eyed hunger",
      hp: 38,
      cursed: false,
      intents: [
        { id: "lunge", text: "Lunging for the throat", dmg: 14 },
        { id: "heavy", text: "Winding up a bone-cracking bite", dmg: 16 },
        { id: "lock", text: "Circling to cut off retreat", dmg: 7 },
      ],
    },
    draugr_rise: {
      name: "The Barrow-King",
      title: "Dead that will not lie down",
      hp: 50,
      cursed: true,
      intents: [
        { id: "curse", text: "Drawing cursed barrow-frost", dmg: 15 },
        { id: "heavy", text: "Winding up a grave-cold cleave", dmg: 18 },
        { id: "lunge", text: "Lunging with dead hands", dmg: 12 },
      ],
    },
    shield_wall: {
      name: "Ravenstead Shield-Wall",
      title: "Lime and red on wet stone",
      hp: 52,
      cursed: false,
      intents: [
        { id: "lock", text: "Locking shields", dmg: 8 },
        { id: "heavy", text: "Winding up a heavy axe cleave", dmg: 17 },
        { id: "lunge", text: "Lunging through a gap", dmg: 13 },
      ],
    },
    hall_knives: {
      name: "Hall-Breakers",
      title: "Guest-peace with knives out",
      hp: 42,
      cursed: false,
      intents: [
        { id: "lunge", text: "Lunging for the throat", dmg: 13 },
        { id: "heavy", text: "Winding up a bench-side cleave", dmg: 16 },
        { id: "lock", text: "Locking shields between the posts", dmg: 7 },
      ],
    },
    skarde_deck: {
      name: "Jarl Skarde",
      title: "Wolf-cloak of Ravenstead",
      hp: 48,
      cursed: false,
      intents: [
        { id: "heavy", text: "Winding up a heavy axe cleave", dmg: 18 },
        { id: "lunge", text: "Lunging for the throat", dmg: 14 },
        { id: "lock", text: "Locking shields", dmg: 8 },
      ],
    },
  };

  const EFFECTS = [
    { node: "dawn", match: "oath-ring", legendary: 5, kindred: { hird: 2, fjord: 1 } },
    { node: "dawn", match: "chipped axe", legendary: 4, kindred: { hird: 1 } },
    { node: "dawn", match: "raven", legendary: 3, kindred: { volva: 2 } },
    { node: "dawn", match: "skald", kindred: { skald: 2 } },
    { node: "oath", match: "longships", legendary: 4, kindred: { hird: 1 } },
    { node: "oath", match: "völva", kindred: { volva: 2 } },
    { node: "oath", match: "riders", legendary: 2, kindred: { hird: 1 } },
    { node: "axe", match: "Hunt", legendary: 3, kindred: { hird: 1 } },
    { node: "axe", match: "Challenge", legendary: 4, kindred: { hird: 2, skald: 1 } },
    { node: "axe", match: "boat alone", legendary: 3, kindred: { fjord: -1 } },
    { node: "raven", match: "Board", legendary: 2, kindred: { hird: 1 } },
    { node: "raven", match: "inland", kindred: { volva: 1 } },
    { node: "skald", match: "Believe", kindred: { skald: 1, hird: 1 } },
    { node: "skald", match: "Accuse", legendary: 1, kindred: { skald: -2, hird: -1 } },
    { node: "skald", match: "who else", kindred: { skald: 1, fjord: 1 } },
    { node: "volva", match: "raven-omen", kindred: { volva: 2 } },
    { node: "volva", match: "barrow", legendary: 3, kindred: { volva: 1 } },
    { node: "volva", match: "feast", kindred: { fjord: 1 } },
    { node: "believe", match: "Sail", legendary: 3, kindred: { hird: 1 } },
    { node: "believe", match: "guest-feast", kindred: { fjord: 1, skald: 1 } },
    { node: "accuse", match: "Drink", kindred: { skald: 1 } },
    { node: "accuse", match: "cup-bearer", kindred: { skald: 1 } },
    { node: "witness", match: "thrall", kindred: { fjord: 1 } },
    { node: "witness", match: "door", kindred: { hird: 1 } },
    { node: "dark_sail", match: "board", legendary: 4, kindred: { hird: 1 } },
    { node: "dark_sail", match: "parley", kindred: { fjord: 1, skald: 1 } },
    { node: "parley_sea", match: "guest-peace", kindred: { fjord: 1 } },
    { node: "parley_sea", match: "trick", legendary: 3, kindred: { hird: 1 } },
    { node: "beach_land", match: "shield-wall", legendary: 4, kindred: { hird: 2 } },
    { node: "beach_land", match: "herald", kindred: { fjord: 1 } },
    { node: "feast", match: "Spill", legendary: 3, kindred: { hird: 1, skald: 1 } },
    { node: "feast", match: "Drink", kindred: { fjord: -1 } },
    { node: "mead_poison", match: "Dash", legendary: 3, kindred: { skald: 1 } },
    { node: "barrow_deep", match: "grave-silver", legendary: -2, kindred: { volva: -2 } },
    { node: "barrow_deep", match: "chipped axe", legendary: 4, kindred: { volva: 2 } },
    { node: "barrow_deep", match: "Speak", legendary: 3, kindred: { volva: 1 } },
    { node: "draugr_rise", match: "oath-ring", kindred: { volva: 2 } },
    { node: "gale", match: "Lash", legendary: 3 },
    { node: "gale", match: "Cut the sail", legendary: 2, life: -8 },
    { node: "ridge", match: "raven", legendary: 4, kindred: { volva: 1 } },
    { node: "ice_choice", match: "slowly", legendary: 5, kindred: { hird: 1 } },
    { node: "night_wolves", match: "Climb", life: -6, kindred: { hird: -1 } },
    { node: "night_wolves", match: "Stand", legendary: 2 },
    { node: "challenge", match: "feast", kindred: { fjord: 1 } },
    { node: "hunt", match: "wounded man", kindred: { fjord: 2, hird: 1 } },
    { node: "skarde_deck", match: "Spare", kindred: { fjord: 2, hird: -1 } },
    { node: "shield_wall", match: "Give ground", kindred: { fjord: 1, hird: -2 } },
    { node: "shield_wall", match: "Charge", legendary: 6, kindred: { hird: 2 } },
    { node: "hall_knives", match: "oath-ring", legendary: 4, kindred: { hird: 2 } },
  ];

  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
  }

  function kindredLabel(v) {
    if (v <= -6) return "Bitter";
    if (v <= -2) return "Wary";
    if (v <= 2) return "Measured";
    if (v <= 6) return "Loyal";
    return "Sworn";
  }

  function legendaryRank(v) {
    if (v >= 80) return "Legend of the Fjord";
    if (v >= 60) return "Skald-Sung";
    if (v >= 40) return "Oath-Sworn";
    if (v >= 20) return "Blooded";
    return "Unproven";
  }

  function freshRpg() {
    return {
      life: 100,
      stamina: 100,
      legendary: 0,
      provisions: { mead: 1, poultice: 1, smoked: 1 },
      kindred: { hird: 0, fjord: 0, skald: 0, volva: 0 },
      clearedBattles: {},
      battle: null,
      recovery: null,
      battleStart: null,
      granted: {},
    };
  }

  function ensureRpg(state) {
    const base = freshRpg();
    state.life = state.life == null ? base.life : state.life;
    state.stamina = state.stamina == null ? base.stamina : state.stamina;
    state.legendary = state.legendary == null ? base.legendary : state.legendary;
    state.provisions = Object.assign({}, base.provisions, state.provisions || {});
    state.kindred = Object.assign({}, base.kindred, state.kindred || {});
    state.clearedBattles = state.clearedBattles || {};
    state.granted = state.granted || {};
    if (state.battle === undefined) state.battle = null;
    if (state.recovery === undefined) state.recovery = null;
    if (state.battleStart === undefined) state.battleStart = null;
    return state;
  }

  function snapshotRpg(state) {
    return {
      life: state.life,
      stamina: state.stamina,
      legendary: state.legendary,
      provisions: Object.assign({}, state.provisions),
      kindred: Object.assign({}, state.kindred),
      clearedBattles: Object.assign({}, state.clearedBattles),
      battle: state.battle ? JSON.parse(JSON.stringify(state.battle)) : null,
      recovery: state.recovery ? JSON.parse(JSON.stringify(state.recovery)) : null,
      battleStart: state.battleStart ? JSON.parse(JSON.stringify(state.battleStart)) : null,
      granted: Object.assign({}, state.granted),
    };
  }

  function restoreRpg(state, snap) {
    state.life = snap.life;
    state.stamina = snap.stamina;
    state.legendary = snap.legendary;
    state.provisions = Object.assign({}, snap.provisions);
    state.kindred = Object.assign({}, snap.kindred);
    state.clearedBattles = Object.assign({}, snap.clearedBattles);
    state.battle = snap.battle ? JSON.parse(JSON.stringify(snap.battle)) : null;
    state.recovery = snap.recovery ? JSON.parse(JSON.stringify(snap.recovery)) : null;
    state.battleStart = snap.battleStart ? JSON.parse(JSON.stringify(snap.battleStart)) : null;
    state.granted = Object.assign({}, snap.granted || {});
  }

  function applyChoiceEffects(state, nodeId, label) {
    const notes = [];
    EFFECTS.forEach((fx) => {
      if (fx.node !== nodeId) return;
      if (label.indexOf(fx.match) === -1) return;
      if (fx.legendary) {
        let gain = fx.legendary;
        if (gain > 0 && state.kindred.skald >= 4) gain += 1;
        state.legendary = clamp(state.legendary + gain, 0, 100);
      }
      if (fx.life) state.life = clamp(state.life + fx.life, 1, 100);
      if (fx.kindred) {
        Object.keys(fx.kindred).forEach((k) => {
          const before = state.kindred[k];
          state.kindred[k] = clamp(before + fx.kindred[k], -10, 10);
          const delta = state.kindred[k] - before;
          if (delta) {
            notes.push(
              KINDRED[k].name +
                " " +
                (delta > 0 ? "+" : "") +
                delta +
                " · " +
                kindredLabel(state.kindred[k])
            );
          }
        });
      }
    });
    if (nodeId === "volva" && !state.granted.volvaPoultice) {
      state.provisions.poultice += 1;
      state.granted.volvaPoultice = true;
      notes.push("Yarrow poultice gained");
    }
    if (nodeId === "mountain_camp" && !state.granted.campFood) {
      state.provisions.smoked += 1;
      state.granted.campFood = true;
      notes.push("Smoked provisions gained");
    }
    return notes;
  }

  function gatedChoices(state, nodeId) {
    const extra = [];
    if (nodeId === "feast" && state.kindred.fjord >= 3) {
      extra.push({
        label: "Ask the fjord-folk who poured the horn",
        to: "traitor",
        gated: true,
      });
    }
    if (nodeId === "volva" && state.kindred.volva >= 3) {
      extra.push({
        label: "Ask the völva for a ward before the barrow",
        to: "barrow_mouth",
        set: { volvaWard: true },
        gated: true,
      });
    }
    if (nodeId === "skald" && state.kindred.skald >= 3) {
      extra.push({
        label: "Ask Eirik to sing the true night",
        to: "believe",
        gated: true,
      });
    }
    if (nodeId === "challenge" && state.kindred.hird >= 3) {
      extra.push({
        label: "Call the hird to stand with you",
        to: "hall_blood",
        gated: true,
      });
    }
    return extra;
  }

  function isBattleNode(nodeId) {
    return !!BATTLES[nodeId];
  }

  function startBattle(state, nodeId) {
    const def = BATTLES[nodeId];
    if (!def || state.clearedBattles[nodeId]) return null;
    const intent = def.intents[0];
    state.battleStart = snapshotRpg(state);
    state.battle = {
      nodeId: nodeId,
      name: def.name,
      title: def.title,
      hp: def.hp,
      maxHp: def.hp,
      cursed: !!def.cursed,
      intent: intent,
      intentIndex: 0,
      log: [def.name + " comes on. Watch the intent, then choose your steel."],
      cryUsed: false,
      hirdUsed: false,
      over: false,
      won: false,
      lost: false,
    };
    state.recovery = null;
    return state.battle;
  }

  function nextIntent(state) {
    const def = BATTLES[state.battle.nodeId];
    state.battle.intentIndex = (state.battle.intentIndex + 1) % def.intents.length;
    state.battle.intent = def.intents[state.battle.intentIndex];
  }

  function pushLog(state, line) {
    state.battle.log.unshift(line);
    state.battle.log = state.battle.log.slice(0, 6);
  }

  function dealToEnemy(state, amount) {
    state.battle.hp = Math.max(0, state.battle.hp - amount);
  }

  function hurtPlayer(state, amount) {
    state.life = clamp(state.life - amount, 0, 100);
  }

  function enemyTurn(state, guarded, feinted) {
    if (!state.battle || state.battle.hp <= 0) return;
    const intent = state.battle.intent;
    let dmg = intent.dmg;
    if (state.battle.cursed && state.kindred.volva >= 4) dmg = Math.max(3, dmg - 5);
    if (state.flags && state.flags.volvaWard && state.battle.cursed) dmg = Math.max(2, dmg - 4);
    if (guarded) {
      dmg = Math.max(1, Math.round(dmg * 0.3));
      if (intent.id === "lunge" || intent.id === "lock") {
        dealToEnemy(state, 4);
        pushLog(state, "You catch the blow on the shield-rim and answer with a short, ugly cut.");
      } else {
        pushLog(state, "The heavy blow hammers the shield. Your arm goes numb, but you are still standing.");
      }
    } else if (feinted && intent.id === "heavy") {
      dmg = 0;
      dealToEnemy(state, 10);
      pushLog(state, "You slip the cleave. The enemy's weight carries past, and your counter opens mail.");
    } else if (feinted) {
      dmg = Math.max(2, Math.round(dmg * 0.6));
      pushLog(state, "You evade late. The strike glances, but it still finds cloth and skin.");
    } else {
      pushLog(state, state.battle.name + " " + intent.text.toLowerCase() + " and hits for " + dmg + ".");
    }
    if (state.kindred.hird >= 4 && !state.battle.hirdUsed && dmg > 6) {
      dmg = Math.max(1, dmg - 5);
      state.battle.hirdUsed = true;
      pushLog(state, "A housecarl slams in beside you and takes the worst of it on his shield.");
    }
    if (dmg > 0) hurtPlayer(state, dmg);
    if (state.battle.hp <= 0) {
      winBattle(state);
      return;
    }
    if (state.life <= 0) {
      state.battle.lost = true;
      state.battle.over = true;
      pushLog(state, "Your knees hit the boards. The fight is leaving you.");
      return;
    }
    nextIntent(state);
  }

  function winBattle(state) {
    state.battle.won = true;
    state.battle.over = true;
    state.clearedBattles[state.battle.nodeId] = true;
    let gain = 12;
    if (state.kindred.skald >= 4) gain += 3;
    state.legendary = clamp(state.legendary + gain, 0, 100);
    state.kindred.hird = clamp(state.kindred.hird + 1, -10, 10);
    if (state.kindred.fjord >= 4) state.provisions.poultice += 1;
    state.recovery = {
      nodeId: state.battle.nodeId,
      bound: false,
      note: "The fight is done. Blood steams in the cold. You can bind the cuts before the saga moves on.",
    };
    pushLog(state, "The enemy breaks. Legendary renown rises, and the hird takes note.");
  }

  function act(state, action, provisionKey) {
    if (!state.battle || state.battle.over) return { ok: false };
    const axe = !!(state.flags && state.flags.chippedAxe);
    let guarded = false;
    let feinted = false;

    if (action === "strike") {
      if (state.stamina < 8) return { ok: false, reason: "Not enough stamina." };
      state.stamina -= 8;
      let dmg = 10 + (axe ? 4 : 0);
      if (state.kindred.hird >= 4 && !state.battle.hirdUsed) {
        dmg += 6;
        state.battle.hirdUsed = true;
        pushLog(state, "A housecarl strikes with you. The enemy reels from two irons at once.");
      }
      dealToEnemy(state, dmg);
      pushLog(state, "You strike clean for " + dmg + (axe ? ", the chipped axe biting deep." : "."));
    } else if (action === "heavy") {
      if (state.stamina < 22) return { ok: false, reason: "Not enough stamina." };
      state.stamina -= 22;
      let dmg = 18 + (axe ? 4 : 0);
      if (state.battle.intent.id === "lock") dmg += 6;
      dealToEnemy(state, dmg);
      pushLog(state, "You put your weight into a heavy cleave for " + dmg + ". Shields split.");
    } else if (action === "guard") {
      guarded = true;
      state.stamina = clamp(state.stamina + 18, 0, 100);
      pushLog(state, "You raise the shield and catch your breath. Stamina returns.");
    } else if (action === "feint") {
      if (state.stamina < 14) return { ok: false, reason: "Not enough stamina." };
      state.stamina -= 14;
      feinted = true;
      pushLog(state, "You feint and shift your feet, watching the telegraphed blow.");
    } else if (action === "provision") {
      const used = useProvision(state, provisionKey);
      if (!used.ok) return used;
      pushLog(state, used.note);
    } else if (action === "cry") {
      if (state.legendary < 20) return { ok: false, reason: "Legendary renown is not yet Blooded." };
      if (state.battle.cryUsed) return { ok: false, reason: "The battle-cry is spent." };
      state.battle.cryUsed = true;
      const dmg = 22 + Math.floor(state.legendary / 20);
      dealToEnemy(state, dmg);
      pushLog(state, "You loose a Legendary cry and strike for " + dmg + ". The enemy staggers.");
    } else {
      return { ok: false, reason: "Unknown action." };
    }

    if (state.battle.hp <= 0) {
      winBattle(state);
      return { ok: true, hit: false };
    }
    enemyTurn(state, guarded, feinted);
    return { ok: true, hit: !guarded };
  }

  function useProvision(state, key) {
    if (!state.provisions[key] || state.provisions[key] <= 0) {
      return { ok: false, reason: "None left." };
    }
    state.provisions[key] -= 1;
    if (key === "poultice") {
      state.life = clamp(state.life + 28, 0, 100);
      return { ok: true, note: "Yarrow and clean cloth. The bleeding slows. Life returns." };
    }
    if (key === "mead") {
      state.stamina = clamp(state.stamina + 32, 0, 100);
      state.life = clamp(state.life + 6, 0, 100);
      return { ok: true, note: "Mead burns down. Breath and stamina come back hard." };
    }
    if (key === "smoked") {
      state.life = clamp(state.life + 14, 0, 100);
      state.stamina = clamp(state.stamina + 16, 0, 100);
      return { ok: true, note: "Smoked meat and salt. The body remembers it is still alive." };
    }
    return { ok: false, reason: "Unknown provision." };
  }

  function bindWounds(state) {
    state.life = clamp(state.life + 22, 0, 100);
    state.stamina = 100;
    if (state.recovery) {
      state.recovery.bound = true;
      state.recovery.note =
        "You wash the blood in cold water and tighten the leather straps. Breath returns. The saga can go on.";
    }
    state.battle = null;
    return state.recovery;
  }

  function finishRecovery(state) {
    state.recovery = null;
    state.battle = null;
  }

  function retryBattle(state) {
    if (!state.battleStart) return;
    const nodeId = state.battle ? state.battle.nodeId : state.nodeId;
    restoreRpg(state, state.battleStart);
    state.clearedBattles[nodeId] = false;
    startBattle(state, nodeId);
  }

  function kindredRegard(key, value) {
    const label = kindredLabel(value);
    const lines = {
      Bitter: "They speak your name like a debt unpaid.",
      Wary: "They watch your hands more than your mouth.",
      Measured: "They have not yet decided what you are.",
      Loyal: "They will stand nearer when the hall grows loud.",
      Sworn: "They have tied their luck to yours, for good or ill.",
    };
    let boon = "No special boon yet.";
    if (key === "hird" && value >= 4) boon = "A housecarl may back your strike or shield in battle.";
    if (key === "fjord" && value >= 4) boon = "They bring an extra yarrow poultice after a won fight.";
    if (key === "skald" && value >= 4) boon = "Deeds travel faster; Legendary gain is quicker.";
    if (key === "volva" && value >= 4) boon = "A ward softens barrow-frost and cursed blows.";
    return { label: label, line: lines[label], boon: boon };
  }

  function endingReflection(state) {
    const rank = legendaryRank(state.legendary);
    const hird = kindredLabel(state.kindred.hird);
    const fjord = kindredLabel(state.kindred.fjord);
    return (
      "The fjord will remember you as " +
      rank +
      ". The hird is " +
      hird.toLowerCase() +
      "; the fjord-folk are " +
      fjord.toLowerCase() +
      "."
    );
  }

  root.SagaRpg = {
    KINDRED: KINDRED,
    BATTLES: BATTLES,
    freshRpg: freshRpg,
    ensureRpg: ensureRpg,
    snapshotRpg: snapshotRpg,
    restoreRpg: restoreRpg,
    applyChoiceEffects: applyChoiceEffects,
    gatedChoices: gatedChoices,
    isBattleNode: isBattleNode,
    startBattle: startBattle,
    act: act,
    useProvision: useProvision,
    bindWounds: bindWounds,
    finishRecovery: finishRecovery,
    retryBattle: retryBattle,
    kindredLabel: kindredLabel,
    legendaryRank: legendaryRank,
    kindredRegard: kindredRegard,
    endingReflection: endingReflection,
  };
})(window);
