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

  function weaponOf(state) {
    return W().GEAR.weapons[state.gear.weapon] || W().GEAR.weapons.belt_knife;
  }

  function weaponBonus(state) {
    let dmg = weaponOf(state).dmg || 0;
    if (state.origin === "housecarl") dmg += 2;
    return dmg;
  }

  function armorValue(state) {
    const g = W().GEAR.armors[state.gear.armor] || W().GEAR.armors.wool;
    let armor = g.armor;
    if (state.origin === "housecarl") armor += 1;
    return armor;
  }

  function enemyArmor(state) {
    const def = W().ENEMIES[state.battle.enemyId] || {};
    let armor = def.armor || 0;
    if (state.battle.status.guardbreak > 0) armor = 0;
    return armor;
  }

  function intentsFor(def, phase2) {
    if (phase2 && def.phase2 && def.phase2.length) return def.phase2;
    return def.intents;
  }

  function startBattle(state, enemyId) {
    const def = W().ENEMIES[enemyId];
    if (!def) return null;
    state.battleStart = snapshotCombat(state);
    const intents = intentsFor(def, false);
    state.battle = {
      enemyId: enemyId,
      name: def.name,
      title: def.title,
      hp: def.hp,
      maxHp: def.hp,
      armor: def.armor || 0,
      art: def.art,
      cursed: !!def.cursed,
      boss: !!def.boss,
      intent: intents[0],
      intentIndex: 0,
      log: [def.name + " comes on. Read the intent, then choose your steel."],
      cryUsed: false,
      over: false,
      won: false,
      lost: false,
      phase2: false,
      turn: 0,
      status: { bleed: 0, stagger: 0, guardbreak: 0, frost: 0 },
      player: {
        counterOpening: 0,
        bleed: 0,
        exhausted: state.stamina < 15,
        ward: state.ward || 0,
      },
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
      ward: state.ward || 0,
      battle: null,
    };
  }

  function log(state, line) {
    state.battle.log.unshift(line);
    state.battle.log = state.battle.log.slice(0, 7);
  }

  function refreshExhausted(state) {
    const b = state.battle;
    if (!b) return;
    b.player.exhausted = state.stamina < 15;
    b.player.ward = state.ward || 0;
  }

  function nextIntent(state) {
    const def = W().ENEMIES[state.battle.enemyId];
    const intents = intentsFor(def, state.battle.phase2);
    state.battle.intentIndex = (state.battle.intentIndex + 1) % intents.length;
    state.battle.intent = intents[state.battle.intentIndex];
  }

  function maybePhase2(state) {
    const b = state.battle;
    const def = W().ENEMIES[b.enemyId];
    if (!b.boss || b.phase2 || b.hp <= 0) return;
    if (b.hp > Math.floor(b.maxHp / 2)) return;
    b.phase2 = true;
    b.intentIndex = 0;
    b.intent = intentsFor(def, true)[0];
    log(state, def.phaseBeat || (b.name + " changes. The fight grows meaner."));
  }

  function hurtPlayer(state, raw) {
    let dmg = Math.max(1, raw - armorValue(state));
    if (state.battle && state.battle.status.guardbreak > 0) {
      dmg = raw;
    }
    if (state.ward > 0) {
      dmg = Math.max(1, dmg - 3);
    }
    state.life = clamp(state.life - dmg, 0, state.maxLife);
    return dmg;
  }

  function dealToEnemy(state, raw) {
    const b = state.battle;
    let dmg = Math.max(1, raw - enemyArmor(state));
    if (b.status.guardbreak > 0) {
      dmg = Math.max(1, raw);
      b.status.guardbreak -= 1;
    }
    b.hp = Math.max(0, b.hp - dmg);
    return dmg;
  }

  function applyOpening(state, dmg) {
    const b = state.battle;
    if (b.player.counterOpening > 0) {
      dmg = Math.round(dmg * 1.5);
      b.player.counterOpening = 0;
      state.stamina = clamp(state.stamina + 10, 0, state.maxStamina);
      log(state, "Counter Opening! The blow lands harder and breath returns.");
    }
    if (b.player.exhausted) {
      dmg = Math.max(1, Math.round(dmg * 0.55));
      log(state, "You are exhausted. The blow loses force.");
    }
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
    if (state.ward > 0) state.ward -= 1;
    state.recovery = {
      bound: false,
      silver: silver,
      note: "The fight is done. Blood steams in the cold. Bind the cuts before the road goes on. Loot: " + silver + " silver.",
    };
    log(state, "The enemy breaks. Silver and renown are yours if you can stand.");
  }

  function enemyTurn(state, guarded, feinted, interrupted) {
    const b = state.battle;
    if (!b || b.hp <= 0) return;
    if (b.status.bleed > 0) {
      b.hp = Math.max(0, b.hp - 5);
      b.status.bleed -= 1;
      log(state, "Bleed takes another 5 from " + b.name + ".");
      if (b.hp <= 0) { win(state); return; }
    }
    if (interrupted) {
      log(state, b.name + "'s gathering is broken. The intent dies unfinished.");
      nextIntent(state);
      refreshExhausted(state);
      return;
    }
    if (b.status.stagger > 0) {
      b.status.stagger -= 1;
      log(state, b.name + " is staggered and loses the beat.");
      nextIntent(state);
      refreshExhausted(state);
      return;
    }

    const intent = b.intent;
    let dmg = intent.dmg;
    if (b.cursed && (state.kindred.volva >= 4 || state.gear.relic === "volva_charm" || state.origin === "volva" || state.ward > 0)) {
      dmg = Math.max(3, dmg - 5);
    }

    if (guarded) {
      const factor = state.god === "tyr" ? 0.18 : 0.32;
      dmg = Math.max(1, Math.round(dmg * factor));
      log(state, intent.id === "heavy" ? "The heavy blow hammers the shield. You hold." : "You raise the shield and catch the worst of it.");
    } else if (feinted && intent.id === "heavy") {
      dmg = 0;
      b.player.counterOpening = 1;
      log(state, "You slip the heavy blow. Counter Opening!");
    } else if (feinted && intent.id === "brace") {
      dmg = 0;
      b.status.guardbreak = 2;
      log(state, "You crack the guard. Guard-Broken!");
    } else if (feinted && (intent.id === "flurry" || state.god === "odin")) {
      dmg = Math.max(1, Math.round(dmg * 0.4));
      log(state, "You evade most of the rush.");
    } else if (feinted) {
      dmg = Math.max(2, Math.round(dmg * 0.55));
      log(state, "You evade late. The strike still glances in.");
    } else {
      log(state, b.name + " " + intent.text.toLowerCase() + ".");
    }

    if (state.kindred.hird >= 4 && dmg > 6) {
      dmg = Math.max(1, dmg - 4);
      log(state, "A housecarl takes part of the blow beside you.");
    }
    if (dmg > 0) {
      const dealt = hurtPlayer(state, dmg);
      log(state, "You take " + dealt + ".");
    }
    if (!guarded && intent.id === "flurry") {
      b.player.bleed = 2;
      log(state, "The flurry opens a bleed.");
    }
    if (intent.id === "curse" || intent.id === "rage") {
      if (intent.id === "curse") {
        b.status.frost = 2;
        state.stamina = clamp(state.stamina - 8, 0, state.maxStamina);
        log(state, "Barrow-frost or dread bites. Stamina drains.");
      }
    }
    if (b.player.bleed > 0) {
      state.life = clamp(state.life - 4, 0, state.maxLife);
      b.player.bleed -= 1;
      log(state, "Bleed takes 4 from you.");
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
    maybePhase2(state);
    nextIntent(state);
    refreshExhausted(state);
  }

  function act(state, action, key) {
    const b = state.battle;
    if (!b || b.over) return { ok: false, reason: "No fight." };
    let guarded = false;
    let feinted = false;
    let interrupted = false;
    const weapon = weaponOf(state);
    const bonus = weaponBonus(state);
    b.turn += 1;
    refreshExhausted(state);

    if (action === "strike") {
      if (state.stamina < 8) return { ok: false, reason: "Not enough stamina." };
      state.stamina -= 8;
      let dmg = applyOpening(state, (weapon.strike || 11) + bonus);
      dmg = dealToEnemy(state, dmg);
      log(state, "You strike for " + dmg + ".");
    } else if (action === "heavy") {
      if (state.stamina < 32) return { ok: false, reason: "Heavy Cleave needs 32 stamina." };
      state.stamina -= 32;
      let dmg = (weapon.heavy || 20) + bonus + (state.god === "thor" ? 4 : 0);
      dmg = applyOpening(state, dmg);
      if (b.intent.id === "brace") {
        dmg = Math.max(1, Math.round(dmg * 0.35));
        dmg = dealToEnemy(state, dmg);
        log(state, "Heavy Cleave rebounds off the counter-stance for " + dmg + ".");
        const counter = hurtPlayer(state, 10 + (b.armor || 0));
        log(state, "The braced foe answers. You take " + counter + ".");
      } else {
        if (b.intent.id === "rage" || b.intent.id === "curse") {
          interrupted = true;
          b.status.stagger = 1;
        }
        dmg = dealToEnemy(state, dmg);
        log(state, "Heavy cleave for " + dmg + ".");
      }
    } else if (action === "guard") {
      guarded = true;
      state.stamina = clamp(state.stamina + 18, 0, state.maxStamina);
      log(state, "You raise the shield and catch breath.");
    } else if (action === "feint") {
      if (state.stamina < 12) return { ok: false, reason: "Not enough stamina." };
      state.stamina -= 12;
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
      let dmg = 18 + Math.floor(state.legendary / 20) + bonus;
      if (b.intent.id === "rage" || b.intent.id === "curse") {
        interrupted = true;
        b.status.stagger = 1;
      }
      dmg = dealToEnemy(state, dmg);
      log(state, "Legendary cry and strike for " + dmg + ".");
    } else return { ok: false, reason: "Unknown action." };

    refreshExhausted(state);
    if (b.hp <= 0) { win(state); return { ok: true }; }
    maybePhase2(state);
    enemyTurn(state, guarded, feinted, interrupted);
    return { ok: true };
  }

  function useProvision(state, key) {
    if (!state.provisions[key]) return { ok: false, reason: "None left." };
    state.provisions[key] -= 1;
    if (key === "poultice") {
      state.life = clamp(state.life + 28, 0, state.maxLife);
      if (state.battle) state.battle.player.bleed = 0;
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
    state.ward = state.battleStart.ward || 0;
    state.death = null;
    startBattle(state, enemyId);
  }

  function statusPills(state) {
    const pills = [];
    const b = state.battle;
    if (!b) return pills;
    if (b.player.counterOpening) pills.push("Counter Opening");
    if (b.status.guardbreak) pills.push("Guard-Broken");
    if (b.player.bleed || b.status.bleed) pills.push("Bleeding");
    if (b.player.exhausted) pills.push("Exhausted");
    if (state.ward > 0 || b.player.ward) pills.push("Völva's Ward");
    if (b.phase2) pills.push("Phase 2");
    return pills;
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
    statusPills: statusPills,
  };
})(window);
