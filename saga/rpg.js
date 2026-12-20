/* Combat, gear scaling, statuses, and recovery for the open saga. */
(function (root) {
  const W = function () { return root.SAGA_WORLD; };

  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  function legendaryRank(v) {
    if (v >= 80) return "Legend of the Fjord";
    if (v >= 60) return "Skald-Sung";
    if (v >= 40) return "Oath-Sworn";
    if (v >= 20) return "Blooded";
    return "Unproven";
  }

  function kindredLabel(v) {
    if (v <= -6) return "Bitter";
    if (v <= -2) return "Wary";
    if (v <= 2) return "Measured";
    if (v <= 6) return "Loyal";
    return "Sworn";
  }

  function weaponBonus(state) {
    const g = W().GEAR.weapons[state.gear.weapon] || W().GEAR.weapons.belt_knife;
    let dmg = g.dmg;
    if (state.origin === "housecarl") dmg += 2;
    return dmg;
  }

  function armorValue(state) {
    const g = W().GEAR.armors[state.gear.armor] || W().GEAR.armors.wool;
    let armor = g.armor;
    if (state.origin === "housecarl") armor += 1;
    return armor;
  }

  function startBattle(state, enemyId) {
    const def = W().ENEMIES[enemyId];
    if (!def) return null;
    state.battleStart = snapshotCombat(state);
    state.battle = {
      enemyId: enemyId,
      name: def.name,
      title: def.title,
      hp: def.hp,
      maxHp: def.hp,
      art: def.art,
      cursed: !!def.cursed,
      boss: !!def.boss,
      intent: def.intents[0],
      intentIndex: 0,
      log: [def.name + " comes on. Read the intent, then choose your steel."],
      cryUsed: false,
      over: false,
      won: false,
      lost: false,
      status: { bleed: 0, stagger: 0, guardbreak: 0, frost: 0 },
    };
    state.recovery = null;
    state.death = null;
    return state.battle;
  }

  function snapshotCombat(state) {
    return {
      life: state.life,
      stamina: state.stamina,
      legendary: state.legendary,
      provisions: Object.assign({}, state.provisions),
      battle: null,
    };
  }

  function log(state, line) {
    state.battle.log.unshift(line);
    state.battle.log = state.battle.log.slice(0, 6);
  }

  function nextIntent(state) {
    const def = W().ENEMIES[state.battle.enemyId];
    state.battle.intentIndex = (state.battle.intentIndex + 1) % def.intents.length;
    state.battle.intent = def.intents[state.battle.intentIndex];
  }

  function hurt(state, raw) {
    let dmg = Math.max(1, raw - armorValue(state));
    if (state.battle && state.battle.status.guardbreak > 0) {
      dmg = raw;
      state.battle.status.guardbreak -= 1;
    }
    state.life = clamp(state.life - dmg, 0, state.maxLife);
    return dmg;
  }

  function win(state) {
    const b = state.battle;
    b.won = true;
    b.over = true;
    let gain = b.boss ? 16 : 10;
    if (state.god === "odin") gain += 3;
    if (state.origin === "skald") gain += 2;
    if (state.kindred.skald >= 4) gain += 2;
    state.legendary = clamp(state.legendary + gain, 0, 100);
    const silver = b.boss ? 24 : 10;
    state.silver += silver;
    if (b.enemyId === "wolves" || b.enemyId === "whitewolf") state.provisions.pelts += b.boss ? 3 : 1;
    if (b.boss) state.bosses[b.enemyId] = true;
    state.recovery = {
      bound: false,
      silver: silver,
      note: "The fight is done. Blood steams in the cold. Bind the cuts before the road goes on. Loot: " + silver + " silver.",
    };
    log(state, "The enemy breaks. Silver and renown are yours if you can stand.");
  }

  function enemyTurn(state, guarded, feinted) {
    const b = state.battle;
    if (!b || b.hp <= 0) return;
    if (b.status.stagger > 0) {
      b.status.stagger -= 1;
      log(state, b.name + " is staggered and loses the beat.");
      nextIntent(state);
      return;
    }
    if (b.status.bleed > 0) {
      b.hp = Math.max(0, b.hp - 4);
      b.status.bleed -= 1;
      log(state, "Bleed takes another 4 from " + b.name + ".");
      if (b.hp <= 0) { win(state); return; }
    }
    let dmg = b.intent.dmg;
    if (b.cursed && (state.kindred.volva >= 4 || state.gear.relic === "volva_charm" || state.origin === "volva")) {
      dmg = Math.max(3, dmg - 5);
    }
    if (guarded) {
      const factor = state.god === "tyr" ? 0.18 : 0.32;
      dmg = Math.max(1, Math.round(dmg * factor));
      if (b.intent.id !== "heavy") {
        b.hp = Math.max(0, b.hp - 4);
        log(state, "You catch the blow and answer with a short cut.");
      } else {
        log(state, "The heavy blow hammers the shield. You hold.");
      }
    } else if (feinted && (b.intent.id === "heavy" || state.god === "odin")) {
      dmg = 0;
      b.hp = Math.max(0, b.hp - 10);
      log(state, "You slip the blow and open a counter.");
    } else if (feinted) {
      dmg = Math.max(2, Math.round(dmg * 0.55));
      log(state, "You evade late. The strike still glances in.");
    } else {
      log(state, b.name + " " + b.intent.text.toLowerCase() + ".");
    }
    if (state.kindred.hird >= 4 && dmg > 6) {
      dmg = Math.max(1, dmg - 4);
      log(state, "A housecarl takes part of the blow beside you.");
    }
    if (dmg > 0) {
      const dealt = hurt(state, dmg);
      log(state, "You take " + dealt + ".");
    }
    if (b.intent.id === "curse") {
      b.status.frost = 2;
      state.stamina = clamp(state.stamina - 8, 0, state.maxStamina);
      log(state, "Barrow-frost bites. Stamina drains.");
    }
    if (b.intent.id === "lunge" && state.god !== "tyr" && Math.random() < 0.35) {
      b.status.bleed = 2;
      log(state, "The lunge opens a bleed.");
    }
    if (b.hp <= 0) { win(state); return; }
    if (state.life <= 0) {
      b.lost = true;
      b.over = true;
      state.death = { kind: "battle", title: "Fallen in the Fight", epitaph: "Life left the body before the saga was finished. The hall will have to decide whether your name is worth the telling." };
      log(state, "Your knees hit the ground. The fight is leaving you.");
      return;
    }
    if (b.status.frost > 0) b.status.frost -= 1;
    nextIntent(state);
  }

  function act(state, action, key) {
    const b = state.battle;
    if (!b || b.over) return { ok: false, reason: "No fight." };
    let guarded = false;
    let feinted = false;
    const bonus = weaponBonus(state);

    if (action === "strike") {
      if (state.stamina < 8) return { ok: false, reason: "Not enough stamina." };
      state.stamina -= 8;
      const dmg = 9 + bonus;
      b.hp = Math.max(0, b.hp - dmg);
      log(state, "You strike for " + dmg + ".");
    } else if (action === "heavy") {
      if (state.stamina < 22) return { ok: false, reason: "Not enough stamina." };
      state.stamina -= 22;
      let dmg = 16 + bonus + (state.god === "thor" ? 5 : 0);
      if (b.intent.id === "lock") {
        dmg += 5;
        b.status.guardbreak = 1;
        b.status.stagger = 1;
      }
      b.hp = Math.max(0, b.hp - dmg);
      log(state, "Heavy cleave for " + dmg + ". The guard splits.");
    } else if (action === "guard") {
      guarded = true;
      state.stamina = clamp(state.stamina + 18, 0, state.maxStamina);
      log(state, "You raise the shield and catch breath.");
    } else if (action === "feint") {
      if (state.stamina < 14) return { ok: false, reason: "Not enough stamina." };
      state.stamina -= 14;
      feinted = true;
      log(state, "You feint and watch the telegraphed blow.");
    } else if (action === "provision") {
      const used = useProvision(state, key);
      if (!used.ok) return used;
      log(state, used.note);
    } else if (action === "cry") {
      if (state.legendary < 20) return { ok: false, reason: "Not yet Blooded." };
      if (b.cryUsed) return { ok: false, reason: "The cry is spent." };
      b.cryUsed = true;
      const dmg = 20 + Math.floor(state.legendary / 20) + bonus;
      b.hp = Math.max(0, b.hp - dmg);
      b.status.stagger = 1;
      log(state, "Legendary cry and strike for " + dmg + ".");
    } else return { ok: false, reason: "Unknown action." };

    if (b.hp <= 0) { win(state); return { ok: true }; }
    enemyTurn(state, guarded, feinted);
    return { ok: true };
  }

  function useProvision(state, key) {
    if (!state.provisions[key]) return { ok: false, reason: "None left." };
    state.provisions[key] -= 1;
    if (key === "poultice") {
      state.life = clamp(state.life + 28, 0, state.maxLife);
      return { ok: true, note: "Yarrow slows the bleeding." };
    }
    if (key === "mead") {
      state.stamina = clamp(state.stamina + 32, 0, state.maxStamina);
      state.life = clamp(state.life + 6, 0, state.maxLife);
      return { ok: true, note: "Mead brings breath back." };
    }
    if (key === "smoked") {
      state.life = clamp(state.life + 14, 0, state.maxLife);
      state.stamina = clamp(state.stamina + 16, 0, state.maxStamina);
      return { ok: true, note: "Smoked meat steadies you." };
    }
    return { ok: false, reason: "That is for selling, not eating in a fight." };
  }

  function bindWounds(state) {
    let heal = 22 + (state.god === "freyja" ? 8 : 0);
    if (state.kindred.fjord >= 4) heal += 6;
    state.life = clamp(state.life + heal, 0, state.maxLife);
    state.stamina = state.maxStamina;
    if (state.recovery) {
      state.recovery.bound = true;
      state.recovery.note = "You wash the blood in cold water and tighten the straps. Breath returns.";
    }
    state.battle = null;
  }

  function retryBattle(state) {
    if (!state.battleStart || !state.battle) return;
    const enemyId = state.battle.enemyId;
    state.life = state.battleStart.life;
    state.stamina = state.battleStart.stamina;
    state.legendary = state.battleStart.legendary;
    state.provisions = Object.assign({}, state.battleStart.provisions);
    state.death = null;
    startBattle(state, enemyId);
  }

  root.SagaRpg = {
    clamp: clamp,
    legendaryRank: legendaryRank,
    kindredLabel: kindredLabel,
    startBattle: startBattle,
    act: act,
    useProvision: useProvision,
    bindWounds: bindWounds,
    retryBattle: retryBattle,
    weaponBonus: weaponBonus,
    armorValue: armorValue,
  };
})(window);
