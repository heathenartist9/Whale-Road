/* Multi-step saga scenes. Each node returns prose and a fresh set of choices. */
(function (root) {
  const W = function () { return root.SAGA_WORLD; };

  function paras() {
    return Array.prototype.slice.call(arguments);
  }

  function choice(label, next, extra) {
    return Object.assign({ label: label, next: next }, extra || {});
  }

  function godName(state) {
    return (W().GODS[state.god] || W().GODS.odin).name;
  }

  function omenText(state) {
    const bits = [];
    if ((state.quests.blood || 0) < 1) {
      bits.push("The bones fall with the hollow side up. She says the ale-vat still holds a second smell, and the door was opened from the bench side, not the yard.");
    } else if ((state.quests.blood || 0) < 3) {
      bits.push("A knuckle-bone points west across the water. She says Ravenstead silver has already crossed the fjord once, and it will try to cross again.");
    } else {
      bits.push("The bones click like teeth. She says Skarde will not wait for a cleaner feud. If you mean to end him, do it while the hall still remembers Hrothgar's cup.");
    }
    if (!state.unlocked.ravenstead) bits.push("A raven-bone lands apart from the rest. She tells you the far shore is not ready to be walked until the hall can name its traitor.");
    if (!state.flags.vessel) bits.push("A split stick lies like a broken keel. She says Saltvik's boats are not yet fit for the skerries or the whale-road.");
    if (!state.unlocked.barrow) bits.push("Ash gathers on one stone. She says a mound above the water is listening, and Frostfang's old marks still matter.");
    if (state.dispatches && state.dispatches[0]) bits.push("She does not look at the latest dispatch. She only says: \"" + state.dispatches[0].text + "\"");
    return bits.join(" ");
  }

  const SCENES = {
    saltvik_open: function (state) {
      return {
        art: W().ART.saltvik,
        title: "The High Seat Is Empty",
        kicker: "Saltvik · Day " + state.day,
        paragraphs: paras(
          "The high seat is empty, and the hall still smells of spilled ale and opened iron. Jarl Hrothgar lies where the benches end, one hand on the oath-ring he never finished giving. Someone inside Saltvik opened the door. The fjord already knows.",
          "Smoke hangs under the rafters. Men who swore to the jarl now watch you the way dogs watch a stranger's hand. Across the water, Ravenstead's fires look too steady for a night of mourning. At the edge of the homestead, a thin thread of smoke rises from the Völva's hut.",
          "You can hide in the noise of the hall, or you can start with the blood, the boats, or the woman who reads bones. The saga will not wait for a cleaner morning."
        ),
        choices: [
          choice("Visit the Völva's hut", "volva_hut"),
          choice("Step into the Mead Hall", "hall_enter"),
          choice("Inspect the blood and the ale-vat", "blood_vat"),
          choice("Walk the docks and count the keels", "docks_enter"),
        ],
      };
    },

    hub_saltvik: function (state) {
      const choices = [
        choice("Visit the Völva", "volva_hut"),
      ];
      if (!state.flags.hallEntered) choices.push(choice("Step into the Mead Hall", "hall_enter"));
      else choices.push(choice("Return to the Mead Hall", "hall_enter"));
      if ((state.quests.blood || 0) < 1) choices.push(choice("Inspect the blood and the ale-vat", "blood_vat"));
      else if ((state.quests.blood || 0) < 3) choices.push(choice("Follow the murder clue", "blood_follow"));
      else if (!state.flags.traitorFaced) choices.push(choice("Confront the named traitor", "blood_named"));
      if (!state.flags.docksSeen) choices.push(choice("Walk the docks", "docks_enter"));
      else if (!state.flags.vessel) choices.push(choice("See to Saltvik's keels", "docks_keels"));
      else choices.push(choice("Ready the claimed longship", "docks_ready"));
      if (state.options.armory) choices.push(choice("Armory and Smithy", "armory_enter"));
      if (state.options.healer) choices.push(choice("Healer's Hearth", "hearth_enter"));
      if (state.options.feast) choices.push(choice("Hold a feast for the hold", "feast_enter"));
      if (state.options.hird) choices.push(choice(state.flags.hirdFought ? "Stand with the Hird" : "Address the Hird", "hird_enter"));
      if (state.options.thing && (state.quests.thing || 0) >= 2 && !state.questDone.thing) {
        choices.push(choice("Stand at the Winter Thing", "thing_enter"));
      }
      choices.push(choice("Rest and make safe camp", "camp_enter"));
      const opened = [];
      if (state.unlocked.ketil) opened.push("Ketil's Cove");
      if (state.unlocked.birch) opened.push("Birchwood");
      if (state.unlocked.ravenstead) opened.push("Ravenstead");
      const shoreLine = opened.length
        ? "The fjord has begun to open: " + opened.join(", ") + "."
        : "Beyond Saltvik the map is still mostly rumor. The docks, the hall, and the Völva are where the next shore will be named.";
      return {
        art: W().ART.saltvik,
        title: "Saltvik Homestead",
        kicker: "Saltvik",
        paragraphs: paras(
          "Saltvik holds its breath around the empty high seat. " + state.name + " " + state.byname + " still has work that cannot be done from a bench.",
          shoreLine,
          "The Völva's smoke still rises at the edge of the homestead. Whatever else the day asks, her hut remains open."
        ),
        choices: choices,
      };
    },

    volva_hut: function (state) {
      state.flags.volvaMet = true;
      return {
        art: W().ART.volva,
        title: "The Völva's Hut",
        kicker: "Homestead edge",
        paragraphs: paras(
          "The hut sits where Saltvik's noise thins into birch and wet turf. Inside, the air is peat-smoke, dried yarrow, and old wool. Bones lie on a cloth that has been washed too many times to be clean. She does not rise. She only looks at the oath-ring as if it were a mouth that had not yet decided to speak.",
          "\"Hrothgar came to me the night before he died,\" she says. \"He asked whether a hall could keep a secret from the fjord. I told him the fjord is not the danger. The danger is the man who pours.\" Her eyes move to your hands, then to the patron-mark you carry whether you named it or not.",
          "You may ask for bones, a blood-ward, herbs, or a word about the god you chose. She will answer. She will also remember how you asked."
        ),
        choices: [
          choice("Cast the bones for an omen", "volva_omen"),
          choice("Ask for a blood-ward", "volva_ward"),
          choice("Trade for herbs and poultices", "volva_trade"),
          choice("Speak of your patron god and fate", "volva_fate"),
          choice("Leave the hut", "hub_saltvik", { hub: true }),
        ],
      };
    },

    volva_omen: function (state) {
      return {
        art: W().ART.runes,
        title: "Bones on the Cloth",
        kicker: "Omen",
        paragraphs: paras(
          "She gathers the bones in both hands and breathes on them once. They hit the cloth with a sound like teeth in a wooden cup. For a moment the hut is only that sound and the tick of cooling iron on the hearth-stone.",
          omenText(state),
          "She sweeps the bones back into the cloth. \"An omen is a road, not a bed. Walk it, or do not come asking me to walk it for you.\""
        ),
        choices: [
          choice("Ask what the locked shores require", "volva_omen_shores"),
          choice("Ask for a blood-ward before you go", "volva_ward"),
          choice("Thank her and leave", "hub_saltvik", { hub: true, effect: { kindred: { volva: 1 }, legendary: 1 } }),
        ],
      };
    },

    volva_omen_shores: function (state) {
      const lines = [];
      if (!state.unlocked.ketil) lines.push("Ketil's Cove opens when the docks admit Saltvik still needs trade.");
      if (!state.unlocked.birch) lines.push("Birchwood opens when wolf-talk is taken seriously.");
      if (!state.unlocked.ravenstead) lines.push("Ravenstead opens when the murder has a face.");
      if (!state.flags.vessel) lines.push("The skerries and the whale-road wait on a claimed keel.");
      if (!state.unlocked.barrow) lines.push("The Old Barrow waits on a mound-omen.");
      if (!state.unlocked.frostfang) lines.push("Frostfang waits on her word, or a trail out of Birchwood.");
      if (!lines.length) lines.push("The shores you need are already open. What remains is nerve.");
      return {
        art: W().ART.volva,
        title: "What the Map Still Hides",
        kicker: "Omen",
        paragraphs: paras(
          "She taps the cloth where each bone fell. The names of shores come out of her like weather: not poetry, just the next hard fact.",
          lines.join(" "),
          "\"Go back to the homestead,\" she says. \"Do the near work. The far water will still be there when your keel is honest.\""
        ),
        choices: [
          choice("Return to the homestead", "hub_saltvik", { hub: true }),
          choice("Ask about your patron instead", "volva_fate"),
        ],
      };
    },

    volva_ward: function (state) {
      const warm = (state.kindred.volva || 0) >= 3 || state.origin === "volva";
      return {
        art: W().ART.volva,
        title: "A Blood-Ward",
        kicker: "Ward",
        paragraphs: paras(
          "She takes your wrist and turns it until the old pulse shows. With a bone needle she pricks a bead of blood onto ash and yarrow. The hut smells suddenly of iron and winter mint.",
          warm
            ? "Because you have not treated her as a market stall, she deepens the ward. \"This will hold in a fight, and it will bite barrow-frost. If the cold has already entered you, it will leave.\""
            : "She does the work, but not gently. \"A ward is not a gift for strangers who only come when they are afraid. Stand with me more honestly, and the next one will go deeper.\"",
          "The ash dries black on your skin. For a few fights, blows will land duller, and cursed cold will have a harder time finding the bone."
        ),
        choices: [
          choice("Accept the ward", "volva_ward_done", { effect: { ward: warm ? 3 : 2, cure: true, kindred: { volva: 1 } } }),
          choice("Ask the price in silver instead", "volva_trade"),
          choice("Leave without the ward", "volva_hut"),
        ],
      };
    },

    volva_ward_done: function (state) {
      return {
        art: W().ART.volva,
        title: "The Ward Holds",
        kicker: "Ward",
        paragraphs: paras(
          "The prick closes. Your wrist smells of ash. Outside, Saltvik's dogs bark at nothing, then settle. The ward is a small heat under the skin, the kind that does not show until steel arrives.",
          state.flags.frostbite
            ? "The frost that had been sitting in your fingers loosens. You can make a fist again without the joints complaining."
            : "She watches you flex the hand. \"Do not waste it on a boast. Waste it on the blow you saw coming.\"",
          "The hut is quiet again. The bones wait under the cloth. The homestead is a short walk through wet grass."
        ),
        choices: [
          choice("Ask the bones one question", "volva_omen"),
          choice("Return to the homestead", "hub_saltvik", { hub: true }),
        ],
      };
    },

    volva_trade: function (state) {
      return {
        art: W().ART.hearth,
        title: "Herbs and Poultices",
        kicker: "Trade",
        paragraphs: paras(
          "She opens a chest that smells of yarrow, pine resin, and old linen. Bundles hang from the rafters like small hanged men. Nothing here is free, and nothing here is cheap in the way Ketil is cheap.",
          "\"Silver buys a poultice,\" she says. \"A wolf pelt buys a draught that puts breath back in a fighter. If you have neither, you can leave with the knowledge that wanting is not the same as needing.\"",
          "Your satchel currently holds " + state.silver + " silver and " + (state.provisions.pelts || 0) + " pelts."
        ),
        choices: [
          choice("Buy a Yarrow Poultice for 8 silver", "volva_trade_silver"),
          choice("Trade a wolf pelt for a draught", "volva_trade_pelt"),
          choice("Return to her other work", "volva_hut"),
        ],
      };
    },

    volva_trade_silver: function (state) {
      const ok = state.silver >= 8;
      return {
        art: W().ART.hearth,
        title: ok ? "Yarrow Bound in Linen" : "Empty Hands",
        kicker: "Trade",
        paragraphs: paras(
          ok
            ? "She takes the silver without counting it twice. The poultice is warm from the chest, wrapped tight, smelling of crushed leaf. \"Use it when the blood is honest,\" she says. \"Not when you are only frightened.\""
            : "She looks at your silver and then at you. \"Come back when the purse is heavier, or when you have a pelt that still remembers the wolf.\"",
          ok
            ? "The linen is rough. It will sit in the satchel until a fight or a bad road asks for it."
            : "The chest closes. The hut does not become kinder for your embarrassment.",
          "Trade with her is finished for this breath. The next choice is whether you stay for bones or walk back into Saltvik's noise."
        ),
        choices: [
          choice("Take the poultice", "volva_hut", { effect: ok ? { silver: -8, poultice: 1, kindred: { volva: 1 } } : {} }),
          choice("Offer a pelt instead", "volva_trade_pelt"),
          choice("Leave the hut", "hub_saltvik", { hub: true }),
        ],
      };
    },

    volva_trade_pelt: function (state) {
      const ok = (state.provisions.pelts || 0) > 0;
      return {
        art: W().ART.hearth,
        title: ok ? "A Draught for Winter Fur" : "No Pelt to Give",
        kicker: "Trade",
        paragraphs: paras(
          ok
            ? "She takes the pelt, weighs it, and nods once. The draught is bitter even before you drink it. \"This is for the road and the fight,\" she says. \"It will put life and stamina back when meat is not enough.\""
            : "\"No pelt,\" she says. \"Then no draught. Hunt, or buy with silver. I am not a hall that feeds boasts.\"",
          ok
            ? "You drink because she watches until you do. Warmth moves through the chest like a coal swallowed whole."
            : "The hanging bundles turn slightly in the draft. Somewhere a dog scratches at the hut wall and is ignored.",
          "The trade is done or refused. Saltvik is still waiting outside with its empty high seat."
        ),
        choices: [
          choice("Accept the draught", "volva_hut", { effect: ok ? { pelts: -1, life: 16, stamina: 20, kindred: { volva: 1 } } : {} }),
          choice("Buy a poultice with silver", "volva_trade_silver"),
          choice("Return to the homestead", "hub_saltvik", { hub: true }),
        ],
      };
    },

    volva_fate: function (state) {
      const god = godName(state);
      const rank = state.legendary >= 40 ? "The fjord has started to use your name." : "You are still mostly a rumor with a weapon.";
      const godLine = {
        odin: "Odin likes a survivor who sees the second knife. She says your feints will matter more than your boasts.",
        thor: "Thor likes a blow that finishes work. She says heavy steel is a prayer only if you spend it on the right intent.",
        freyja: "Freyja likes the living kept alive. She says Kindred and bound wounds will carry you farther than a pretty death.",
        tyr: "Tyr likes a shield that holds. She says the law of a fight is older than any jarl, and a raised guard is not cowardice.",
      }[state.god] || "She names no god kindly.";
      return {
        art: W().ART.volva,
        title: "Patron and Fate",
        kicker: god,
        paragraphs: paras(
          "You speak the patron you chose when the saga began. The Völva listens as if the name were weather. \"Gods do not carry you,\" she says. \"They notice who is still standing when the hall goes quiet.\"",
          godLine + " " + rank + " Your standing with her is " + (state.kindred.volva || 0) + ", and the Kindred of the hall still watch what you do with Hrothgar's death.",
          "She touches the ash on the hearth. \"Fate is not a locked shore. It is the next honest choice. Make it, and come back if you are still alive to argue.\""
        ),
        choices: [
          choice("Ask for a ward in that god's name", "volva_ward"),
          choice("Ask the bones what comes next", "volva_omen"),
          choice("Return to the homestead", "hub_saltvik", { hub: true, effect: { legendary: 1 } }),
        ],
      };
    },

    hall_enter: function (state) {
      state.flags.hallEntered = true;
      return {
        art: W().ART.council,
        title: "The Mead Hall",
        kicker: "Saltvik hall",
        paragraphs: paras(
          "The hall is hotter than the yard and meaner. Benches scrape. A cup goes over and no one picks it up. Hrothgar's seat has a dark shine where the ale ran and then the blood. Men who should be grieving are measuring who will sit there next.",
          "The Hird stands in knots near the fire. The skald, Eirik, watches from the shadow of a post with a harp he is not playing. A thrall keeps refilling cups as if work could keep murder from becoming politics.",
          "If you speak now, the hall will answer. If you only listen, the hall will decide you are furniture."
        ),
        choices: [
          choice("Speak to the Hird", "hall_hird"),
          choice("Draw the skald aside", "hall_skald"),
          choice("Watch the benches in silence", "hall_benches"),
          choice("Step back into the yard", "hub_saltvik", { hub: true }),
        ],
      };
    },

    hall_hird: function (state) {
      return {
        art: W().ART.hird,
        title: "The Hird Measures You",
        kicker: "Hird",
        paragraphs: paras(
          "You tell the Hird that the high seat is not a prize for the loudest mourner. Some nod. One man laughs with his mouth only. He is broad, ale-brave, and already bored of caution. \"If you mean to keep this hall,\" he says, \"keep it with iron. Words are for skalds and widows.\"",
          "The fire pops. Someone mutters that Hrothgar would have broken the laugh himself. No one else moves to do it. This is how a hall tests a living claimant: not with a vote, with a challenge that can be survived or not.",
          "You can take the challenge, demand the laugh be answered in law, or leave the Hird to their cups and come back with a harder name."
        ),
        choices: [
          choice("Take the challenger's iron", "hall_challenge", { battle: "challenger", afterBattle: "hall_after_fight" }),
          choice("Demand the laugh be answered in law", "hall_law"),
          choice("Leave the Hird for now", "hall_enter"),
        ],
      };
    },

    hall_challenge: function (state) {
      return SCENES.hall_hird(state);
    },

    hall_after_fight: function (state) {
      state.flags.hirdFought = true;
      state.options.hird = true;
      state.options.healer = true;
      state.options.armory = true;
      return {
        art: W().ART.hird,
        title: "The Hall Goes Quiet",
        kicker: "Hird",
        paragraphs: paras(
          "The challenger is down or driven back, and the hall has the decency to stop laughing. Blood on the boards is ordinary now. What is not ordinary is that you are still standing, and the Hird has to decide whether that fact is useful.",
          "A housecarl offers water. Another offers a place by the fire that is not quite Hrothgar's seat. Eirik finally touches the harp, one note, as if testing whether the hall will allow music again.",
          "The armory will open to you now, and the healer's hearth will not turn you away. The murder is still unpaid."
        ),
        choices: [
          choice("Ask the skald what he saw", "hall_skald", { unlock: { options: ["armory", "healer", "hird"] } }),
          choice("Go to the healer's hearth", "hearth_enter"),
          choice("Return to the homestead", "hub_saltvik", { hub: true, unlock: { options: ["armory", "healer", "hird"] } }),
        ],
      };
    },

    hall_law: function (state) {
      state.options.feast = true;
      return {
        art: W().ART.witness,
        title: "Law Before Iron",
        kicker: "Hall",
        paragraphs: paras(
          "You refuse the cheap fight and name the insult in front of witnesses. The laugh dies. The challenger looks for friends and finds fewer than he hoped. Law is slower than an axe, and in this hall it is also rarer.",
          "An older housecarl says the Thing will remember who kept the peace while the jarl was still warm. That is not love. It is a kind of credit.",
          "The hall will let you hold a feast later if you have silver. For now, the benches are watching to see whether law was courage or delay."
        ),
        choices: [
          choice("Press the skald for what he knows", "hall_skald", { unlock: { options: ["feast", "hird"] }, effect: { kindred: { hird: 1, skald: 1 } } }),
          choice("Inspect the ale-vat yourself", "blood_vat"),
          choice("Return to the homestead", "hub_saltvik", { hub: true, unlock: { options: ["feast"] } }),
        ],
      };
    },

    hall_skald: function (state) {
      return {
        art: W().ART.skald,
        title: "Eirik's Quiet",
        kicker: "Skald",
        paragraphs: paras(
          "Eirik does not bow. Skalds who survive halls learn not to. He says Hrothgar drank from a cup that smelled wrong, and the cup-bearer left before the jarl's knees failed. \"I make verses,\" he says. \"I also keep faces. Give me a reason to spend one.\"",
          "He glances at the high seat. \"Ravenstead silver spends cleanly in a dirty hall. If you want a name, look at who grew richer the morning after the funeral smoke.\"",
          "A clue is not a conviction. The hall will need more than a skald's dislike."
        ),
        choices: [
          choice("Follow the cup-bearer rumor", "blood_thrall", { effect: { kindred: { skald: 1 } }, quest: { blood: 1 } }),
          choice("Ask who grew richer overnight", "blood_residue"),
          choice("Return to the hall benches", "hall_enter"),
        ],
      };
    },

    hall_benches: function (state) {
      return {
        art: W().ART.knives,
        title: "What the Benches Hide",
        kicker: "Hall",
        paragraphs: paras(
          "You sit where a guest sits and let the hall talk over you. Grief here is loud and useful. Under it, two men argue about a purse. A woman says the dogs would not come into the hall that night. A boy swears he saw a cloak with Ravenstead stitching near the ale-vat.",
          "None of them will say it to your face unless you become someone the hall fears or trusts. Listening is still a kind of work. It tells you where the next question belongs.",
          "The vat, the skald, and the docks are all within a short walk. The hall will still be here when you come back, meaner or quieter depending on what you do."
        ),
        choices: [
          choice("Go to the ale-vat", "blood_vat"),
          choice("Speak with Eirik", "hall_skald"),
          choice("Leave the hall", "hub_saltvik", { hub: true, unlock: { locations: ["birch"] }, toast: "Birchwood rumor: wolves and a pale beast in the timber." }),
        ],
      };
    },

    blood_vat: function (state) {
      state.quests.blood = Math.max(state.quests.blood || 0, 1);
      return {
        art: W().ART.mead,
        title: "Blood on the High Seat",
        kicker: "Murder",
        paragraphs: paras(
          "The ale-vat is still half full. The surface has skinned over. When you stir it, the smell is sweet in the wrong way, like honey left too near a corpse. Hrothgar's cup lies on its side. A dark ring marks the bench where his hand slipped.",
          "On the inner lip of the vat there is a smear that is not ale. Someone wiped a blade or a vial and trusted the dark. The door-bar is on the inside. Whoever opened the hall did not come from the yard.",
          "This is the first true clue. It does not name a killer. It names a method, and a hall that was opened by someone who belonged."
        ),
        choices: [
          choice("Search the vat-stand for residue", "blood_residue"),
          choice("Question the thrall who poured", "blood_thrall"),
          choice("Take the clue to the skald", "hall_skald"),
          choice("Return to the homestead", "hub_saltvik", { hub: true, unlock: { options: ["healer"] } }),
        ],
      };
    },

    blood_follow: function (state) {
      if ((state.quests.blood || 0) >= 2) return SCENES.blood_named(state);
      return SCENES.blood_residue(state);
    },

    blood_residue: function (state) {
      state.quests.blood = Math.max(state.quests.blood || 0, 1);
      return {
        art: W().ART.witness,
        title: "Residue and a Purse",
        kicker: "Murder",
        paragraphs: paras(
          "Under the vat-stand you find a twist of cloth stiff with bitter paste. It is the kind of paste a careful poisoner uses when they do not trust a cup to stay unwashed. Beside it, pressed into the dirt, is a silver coin with Ravenstead's mark half-filed away.",
          "Filed silver is still silver. Someone wanted the payment to look local and failed. The hall has a traitor, and the traitor has a patron across the water.",
          "You can take this to Eirik, hunt the cup-bearer, or keep the coin and decide later who deserves to see it."
        ),
        choices: [
          choice("Show the coin to Eirik", "blood_skald_coin", { quest: { blood: 2 } }),
          choice("Hunt the cup-bearer", "blood_thrall"),
          choice("Pocket the coin and leave", "hub_saltvik", { hub: true, effect: { silver: 4 } }),
        ],
      };
    },

    blood_thrall: function (state) {
      return {
        art: W().ART.witness,
        title: "The One Who Poured",
        kicker: "Murder",
        paragraphs: paras(
          "The thrall is young enough to be frightened and old enough to know fright can be fatal. He says he poured for Hrothgar, then was sent for more wood. When he came back the jarl was already folding. A man in a good cloak told him to keep pouring for the benches and not look at the seat.",
          "\"I did not know the cloak,\" he says, then looks at the floor. \"I knew the stitch. My mother mended one like it for a guest from the west.\" West is Ravenstead, if you follow the water.",
          "He will say more if you protect him. He will say nothing if you threaten him like a jarl who has already decided."
        ),
        choices: [
          choice("Promise him protection", "blood_skald_coin", { effect: { kindred: { fjord: 1 } }, quest: { blood: 2 } }),
          choice("Press him harder", "blood_press"),
          choice("Take him to Eirik", "hall_skald"),
        ],
      };
    },

    blood_press: function (state) {
      return {
        art: W().ART.accuse,
        title: "Fear Makes a Poor Witness",
        kicker: "Murder",
        paragraphs: paras(
          "You put iron in your voice. The thrall gives you a name too quickly: a cup-bearer called Hrolf, who left before dawn. It may be true. It may be the first name that would make you stop.",
          "The hall hears the shouting. Some approve. Eirik does not. A frightened witness is a cracked cup: useful, and already leaking.",
          "You still have the vat, the coin if you found it, and a hall that now knows you can be harsh."
        ),
        choices: [
          choice("Find Hrolf before he runs", "blood_named", { quest: { blood: 2 }, effect: { kindred: { fjord: -1, hird: 1 } } }),
          choice("Check the story with Eirik", "hall_skald"),
          choice("Return to the homestead", "hub_saltvik", { hub: true }),
        ],
      };
    },

    blood_skald_coin: function (state) {
      state.quests.blood = Math.max(state.quests.blood || 0, 2);
      state.unlocked.ravenstead = true;
      return {
        art: W().ART.skald,
        title: "The Traitor Has a Face",
        kicker: "Murder",
        paragraphs: paras(
          "Eirik turns the filed coin in the firelight. \"Hrolf,\" he says. \"Cup-bearer. He bought a new knife the morning after, and he smiled like a man who had been paid. Ravenstead silver. I will say it in hall if you stand beside me.\"",
          "A name changes the saga. Ravenstead is no longer only a rumor across the water. It is a shore with a reason. The map in your head opens whether you are ready or not.",
          "You can confront Hrolf, carry the name to the Hird, or sail west when you have a keel and a plan."
        ),
        choices: [
          choice("Confront Hrolf", "blood_named", { unlock: { locations: ["ravenstead"] }, toast: "New shore: Ravenstead." }),
          choice("Tell the Hird", "hird_enter", { unlock: { locations: ["ravenstead"], options: ["hird"] } }),
          choice("Return to the homestead", "hub_saltvik", { hub: true, unlock: { locations: ["ravenstead"] }, toast: "New shore: Ravenstead." }),
        ],
      };
    },

    blood_named: function (state) {
      state.quests.blood = Math.max(state.quests.blood || 0, 3);
      state.flags.traitorFaced = true;
      state.unlocked.ravenstead = true;
      return {
        art: W().ART.accuse,
        title: "Hrolf Against the Post",
        kicker: "Murder",
        paragraphs: paras(
          "Hrolf does not run well. You find him by the boat-shed with a packed satchel and a knife that has never cut rope. When the hall gathers, he talks because silence has become more dangerous than confession. Skarde paid. The door was opened. The cup was his work.",
          "The hall wants an ending. Steel would be simple. Silver would be politics. Exile would be a message to Ravenstead that Saltvik still knows how to judge its own.",
          "Whatever you choose, Skarde's fate is now a shore you can sail to, not a story told over cups."
        ),
        choices: [
          choice("Take Hrolf in steel", "blood_steel", { battle: "assassin", afterBattle: "blood_after" }),
          choice("Exile him toward Ravenstead", "blood_after", { effect: { kindred: { skarde: -1, fjord: 1 }, legendary: 3 } }),
          choice("Hold him for wergild and law", "blood_after", { effect: { silver: 12, kindred: { hird: 1, skald: 1 } } }),
        ],
      };
    },

    blood_steel: function (state) {
      return SCENES.blood_named(state);
    },

    blood_after: function (state) {
      state.questDone.blood = state.bosses && state.bosses.skarde ? true : state.questDone.blood;
      state.options.feast = true;
      state.options.thing = true;
      return {
        art: W().ART.accuse,
        title: "The Hall Has Heard the Name",
        kicker: "Murder",
        paragraphs: paras(
          "Hrolf's part is finished, one way or another. The hall is quieter and not kinder. People look at the empty seat and then at you, as if justice were a kind of claim.",
          "Ravenstead remains. Skarde can be parleyed with, spied on, or broken. The Winter Thing will care whether you finished this cleanly.",
          "Saltvik is no longer only a crime scene. It is a hold that has watched you work."
        ),
        choices: [
          choice("Open the map toward Ravenstead", "hub_saltvik", { hub: true, unlock: { locations: ["ravenstead"], options: ["feast", "thing"] } }),
          choice("Visit the Völva with the name", "volva_hut"),
          choice("See to the docks", "docks_enter"),
        ],
      };
    },

    docks_enter: function (state) {
      state.flags.docksSeen = true;
      return {
        art: W().ART.docks,
        title: "Saltvik Docks",
        kicker: "Docks",
        paragraphs: paras(
          "The docks smell of tar, fish-blood, and wet rope. Keels knock in the chop. One longship sits lower than it should, a strake sprung, the sail patched like a poor man's cloak. A raven watches from a piling and does not bother to pretend it is only a bird.",
          "A shipwright named Ketil's cousin says the cove across the near water still trades if you can pay in silver or news. Inland, hunters have been talking about wolves and something paler in Birchwood. Neither road is open until Saltvik decides you are worth a boat or a rumor.",
          "If you mean to leave this homestead, the work starts here: wood, pitch, and a crew that believes you will come back."
        ),
        choices: [
          choice("Inspect the sprung longship", "docks_keels"),
          choice("Ask after Ketil's Cove", "docks_ketil"),
          choice("Hear the Birchwood rumor", "docks_birch"),
          choice("Return to the homestead", "hub_saltvik", { hub: true }),
        ],
      };
    },

    docks_keels: function (state) {
      return {
        art: W().ART.whale,
        title: "A Keel That Can Be Saved",
        kicker: "Docks",
        paragraphs: paras(
          "The sprung strake is ugly and not fatal. Pitch, oak, and two days of honest work would make the ship honest again. The shipwright wants silver, or labor, or a promise that the first voyage is Saltvik's business and not a private raid.",
          "Without this keel, the skerries stay fog and rumor, and the whale-road stays a story for people with better boats. With it, the fjord becomes a set of choices instead of a wall.",
          "You have " + state.silver + " silver. The repair wants 16, or a day's work that costs stamina and earns the shipwright's respect."
        ),
        choices: [
          choice("Pay 16 silver for the repair", "docks_repair_pay"),
          choice("Work the strake yourself", "docks_repair_work"),
          choice("Leave the ship for now", "docks_enter"),
        ],
      };
    },

    docks_repair_pay: function (state) {
      const ok = state.silver >= 16;
      return {
        art: W().ART.docks,
        title: ok ? "Pitch and a Promise" : "Not Enough Silver",
        kicker: "Docks",
        paragraphs: paras(
          ok
            ? "Silver changes hands. The shipwright does not smile, which is how you know the work will be real. By dusk the strake is closed and the ship sits level. Men who would not meet your eye at breakfast now ask whether you need oars."
            : "The shipwright looks at your purse and shakes his head. \"Wood does not care about need. Come back with silver, or come back with your own hands.\"",
          ok
            ? "The skerries and the whale-road are no longer locked by timber. They are locked only by weather and nerve."
            : "The longship knocks the same tired knock against the piling. The raven has not moved.",
          "The docks still have rumors to sell. The homestead is a short walk uphill."
        ),
        choices: [
          choice(ok ? "Claim the repaired ship" : "Return to the keels", ok ? "docks_claimed" : "docks_keels", { effect: ok ? { silver: -16, vessel: true } : {}, unlock: ok ? { locations: ["skerries", "whale", "ketil"] } : {} }),
          choice("Work the strake yourself instead", "docks_repair_work"),
          choice("Return to the homestead", "hub_saltvik", { hub: true }),
        ],
      };
    },

    docks_repair_work: function (state) {
      return {
        art: W().ART.docks,
        title: "Hands in the Pitch",
        kicker: "Docks",
        paragraphs: paras(
          "You strip to the work. Pitch burns the wrists. The shipwright watches, then joins, because a claimant who labors is harder to cheat and harder to dismiss. By the time the light goes thin, the strake holds.",
          "Your shoulders shake. The ship does not. A boy brings water. Someone says the skerries have been bold because Saltvik had no keel worth fearing.",
          "The vessel is not beautiful. It is yours enough."
        ),
        choices: [
          choice("Claim the longship", "docks_claimed", { effect: { stamina: -18, vessel: true, kindred: { fjord: 1 } }, unlock: { locations: ["skerries", "whale", "ketil"] } }),
          choice("Rest before claiming anything", "camp_enter"),
        ],
      };
    },

    docks_claimed: function (state) {
      state.flags.vessel = true;
      state.unlocked.skerries = true;
      state.unlocked.whale = true;
      state.unlocked.ketil = true;
      return {
        art: W().ART.whale,
        title: "A Keel Under Your Hand",
        kicker: "Docks",
        paragraphs: paras(
          "You put a hand on the stem and the ship answers with a small living shift. Saltvik has a longship again. The raven finally leaves the piling, as if the omen had finished its watch.",
          "Ketil's Cove, the Whispering Skerries, and the open whale-road are now shores you can choose. They are not safe. They are simply reachable.",
          "The shipwright spits into the water. \"Bring it back,\" he says. \"Or do not come back asking for another.\""
        ),
        choices: [
          choice("Open the fjord map", "hub_saltvik", { hub: true, toast: "New shores: Ketil's Cove, the Skerries, and the Whale-Road." }),
          choice("Ask after Ketil's Cove", "docks_ketil"),
          choice("Return to the homestead", "hub_saltvik", { hub: true }),
        ],
      };
    },

    docks_ready: function (state) {
      return {
        art: W().ART.whale,
        title: "The Longship Waits",
        kicker: "Docks",
        paragraphs: paras(
          "The claimed ship sits ready, tar-dark and patient. Oars are stacked. The sail is furled. Beyond the fjord mouth the water is a road that does not care who owns Saltvik.",
          "You can take her to the open shores, check the stores, or leave her for a day when your wounds are less honest.",
          "A ship is a promise. The fjord collects on promises."
        ),
        choices: [
          choice("Check stores and crew", "docks_stores"),
          choice("Return to the homestead", "hub_saltvik", { hub: true }),
        ],
      };
    },

    docks_stores: function (state) {
      return {
        art: W().ART.docks,
        title: "Stores for a Hard Water",
        kicker: "Docks",
        paragraphs: paras(
          "Smoked fish, a spare oar, a coil of rope that has already survived one gale. It is not plenty. It is enough if the voyage is not stupid.",
          "The crew watches to see whether you count like a raider or like a keeper. You add a skin of water and say nothing grand.",
          "The ship is as ready as Saltvik can make her."
        ),
        choices: [
          choice("Return to the homestead", "hub_saltvik", { hub: true, effect: { smoked: 1 } }),
        ],
      };
    },

    docks_ketil: function (state) {
      state.unlocked.ketil = true;
      return {
        art: W().ART.ketil,
        title: "News of Ketil's Cove",
        kicker: "Docks",
        paragraphs: paras(
          "A trader with salt in his beard says Ketil still keeps a neutral cove. Silver talks there. So do rumors, contracts, and men who sell both. If Saltvik is going to live through winter, it will need that cove.",
          "The road is open now. It is not free of weather, and it is not free of people who watch who comes and goes.",
          "You can sail when you choose. The map will show the cove as a shore, not a locked rumor."
        ),
        choices: [
          choice("Mark Ketil's Cove on the map", "hub_saltvik", { hub: true, unlock: { locations: ["ketil"] }, toast: "New shore: Ketil's Trading Cove." }),
          choice("Ask about Birchwood instead", "docks_birch"),
        ],
      };
    },

    docks_birch: function (state) {
      state.unlocked.birch = true;
      return {
        art: W().ART.birch,
        title: "Wolf-Talk from Inland",
        kicker: "Docks",
        paragraphs: paras(
          "A hunter with a torn sleeve says Birchwood has gone quiet in the wrong way. Sheep vanish. Outlaws winter in the timber. Something pale has been seen at dusk, too large for a common wolf.",
          "The fjord-folk want the beast ended. They will remember who does it. They will also remember who laughed.",
          "Birchwood is open now. Take a weapon that is better than a boast."
        ),
        choices: [
          choice("Mark Birchwood on the map", "hub_saltvik", { hub: true, unlock: { locations: ["birch"] }, toast: "New shore: Birchwood Wastes." }),
          choice("Return to the docks", "docks_enter"),
        ],
      };
    },

    armory_enter: function (state) {
      return {
        art: W().ART.armory,
        title: "Armory and Smithy",
        kicker: "Saltvik",
        paragraphs: paras(
          "The smithy is heat and hammer-song. Iron hangs in useful shapes: seax, dane-axe, a shield boss waiting for a new face. Your chipped axe looks honest and insufficient beside them.",
          "The smith does not flatter. \"A better edge will not make you wise,\" he says. \"It will make a fight last long enough for wisdom to matter.\"",
          "You can browse the iron, ask what a byrnie costs, or take the chipped axe back into the day."
        ),
        choices: [
          choice("Browse weapons and armor", "armory_browse"),
          choice("Ask the smith about Skarde's iron", "armory_skarde"),
          choice("Return to the homestead", "hub_saltvik", { hub: true }),
        ],
      };
    },

    armory_browse: function (state) {
      return {
        art: W().ART.armory,
        title: "Iron for Sale",
        kicker: "Armory",
        paragraphs: paras(
          "The gear is laid out where you can weigh it. A Bearded Dane-Axe changes a fight. An Ulfberht blade changes a saga. An Iron Byrnie makes a heavy blow into a bruise instead of a grave.",
          "You have " + state.silver + " silver. The Gear tab will let you buy and equip what you can afford.",
          "The smith waits. He has other work if you are only looking."
        ),
        choices: [
          choice("Open the gear sheet", "armory_gear"),
          choice("Return to the smithy talk", "armory_enter"),
        ],
      };
    },

    armory_gear: function (state) {
      state.view = "gear";
      return SCENES.hub_saltvik(state);
    },

    armory_skarde: function (state) {
      return {
        art: W().ART.armory,
        title: "Skarde's Iron",
        kicker: "Armory",
        paragraphs: paras(
          "The smith says Ravenstead buys good iron and pays late. Some of that iron has already come back across the fjord in other men's wounds. \"If you mean to face Skarde,\" he says, \"do not do it with a chipped axe and a prayer.\"",
          "He offers to look at your edge for a little silver. The work is small. The advice is not.",
          "Ravenstead remains a political shore. The smith only cares whether you arrive able to stand."
        ),
        choices: [
          choice("Pay 6 silver to hone the edge", "armory_hone"),
          choice("Browse the better weapons", "armory_browse"),
          choice("Return to the homestead", "hub_saltvik", { hub: true }),
        ],
      };
    },

    armory_hone: function (state) {
      const ok = state.silver >= 6;
      return {
        art: W().ART.armory,
        title: ok ? "A Cleaner Edge" : "The Whetstone Waits",
        kicker: "Armory",
        paragraphs: paras(
          ok ? "The smith takes the silver and the axe. Sparks jump. When he hands it back, the chip is still there, but the edge is honest. It will bite cleaner until the next fight dulls it."
            : "\"Six silver,\" he says. \"I do not hone on credit for people who might be dead by dusk.\"",
          "The smithy heat stays on your face after you step back.",
          "The homestead is loud again beyond the door."
        ),
        choices: [
          choice("Take the honed axe", "hub_saltvik", { hub: true, effect: ok ? { silver: -6, legendary: 1 } : {} }),
          choice("Browse gear instead", "armory_browse"),
        ],
      };
    },

    hearth_enter: function (state) {
      return {
        art: W().ART.hearth,
        title: "Healer's Hearth",
        kicker: "Saltvik",
        paragraphs: paras(
          "The hearth is low and practical. A woman with burned wrists looks at your hands before your face. \"Sit,\" she says. \"If you are dying, do it after I have had a look.\"",
          "Yarrow, hot water, and a needle that has closed worse. She can put life and stamina back. She can also tell you whether the Völva's ward is still sitting in the blood.",
          "Healing is not free of time. It is free of speeches."
        ),
        choices: [
          choice("Let her bind and restore you", "hearth_bind"),
          choice("Ask what she saw the night Hrothgar died", "hearth_night"),
          choice("Return to the homestead", "hub_saltvik", { hub: true }),
        ],
      };
    },

    hearth_bind: function (state) {
      return {
        art: W().ART.hearth,
        title: "Bound and Breathing",
        kicker: "Healer",
        paragraphs: paras(
          "Hot water, a bitter drink, and hands that do not apologize. Cuts close enough to travel. Breath comes back. She makes you sit until the shaking stops.",
          "\"Do not waste this on a stupid fight,\" she says. \"Waste it on a necessary one.\"",
          "The hearth pops. Outside, Saltvik continues without asking whether you are ready."
        ),
        choices: [
          choice("Thank her and rise", "hub_saltvik", { hub: true, effect: { healFull: true, camp: true } }),
          choice("Ask about that night", "hearth_night"),
        ],
      };
    },

    hearth_night: function (state) {
      return {
        art: W().ART.witness,
        title: "The Night of the Cup",
        kicker: "Healer",
        paragraphs: paras(
          "She says Hrothgar was already cold in the hands when they brought him. The smell on his mouth was not only ale. She washed a cup and found a bitter film. \"I told the Hird,\" she says. \"They preferred a simpler grief.\"",
          "If you have not yet searched the vat, this is another road to the same crime. If you have, it confirms what the wood already knew.",
          "She goes back to her work. The dead are not her only patients."
        ),
        choices: [
          choice("Go to the ale-vat", "blood_vat"),
          choice("Return to the homestead", "hub_saltvik", { hub: true, quest: { blood: 1 } }),
        ],
      };
    },

    feast_enter: function (state) {
      return {
        art: W().ART.feast,
        title: "A Feast for the Hold",
        kicker: "Hall",
        paragraphs: paras(
          "A feast is politics with meat. If you spend silver, the hold eats, drinks, and remembers whose hand filled the cups. If you do not, the benches notice that too.",
          "You have " + state.silver + " silver. A proper feast wants 12. The Hird and the fjord-folk both watch who can still feed a hall after a murder.",
          "You can hold the feast, offer a smaller sharing, or leave the hall hungry."
        ),
        choices: [
          choice("Spend 12 silver on a feast", "feast_hold"),
          choice("Share what smoked meat you have", "feast_share"),
          choice("Leave the hall", "hub_saltvik", { hub: true }),
        ],
      };
    },

    feast_hold: function (state) {
      const ok = state.silver >= 12;
      return {
        art: W().ART.feast,
        title: ok ? "Meat, Mead, and Careful Eyes" : "An Empty Boast",
        kicker: "Feast",
        paragraphs: paras(
          ok ? "The hall eats. Cups go round. For an hour the murder is not the only story. People laugh carefully, then less carefully. Kindred is a thing you can buy if you also keep it afterward."
            : "You do not have the silver. The benches see the empty gesture. Hunger makes a hall unkind.",
          ok ? "Eirik makes a short verse that does not lie too much. That is as close as this hall comes to blessing."
            : "Someone mutters that Hrothgar never counted coins in public. You let it pass.",
          "The night ends. The work remains."
        ),
        choices: [
          choice("Let the feast settle", "hub_saltvik", { hub: true, effect: ok ? { silver: -12, kindred: { hird: 2, fjord: 2 }, legendary: 2 } : {} }),
        ],
      };
    },

    feast_share: function (state) {
      const ok = (state.provisions.smoked || 0) > 0;
      return {
        art: W().ART.feast,
        title: ok ? "A Smaller Sharing" : "Nothing to Share",
        kicker: "Feast",
        paragraphs: paras(
          ok ? "You put smoked meat on the board. It is not a feast. It is proof you will not eat alone. A few of the fjord-folk nod. The Hird wanted more theater."
            : "Your satchel has no meat to share. The hall notices the empty hands.",
          "Small generosities still count. They count less than a full hall fed.",
          "You can still spend silver if you have it."
        ),
        choices: [
          choice("Leave the sharing as it stands", "hub_saltvik", { hub: true, effect: ok ? { smoked: -1, kindred: { fjord: 1 } } : {} }),
          choice("Try a full feast instead", "feast_hold"),
        ],
      };
    },

    hird_enter: function (state) {
      if (state.flags.hirdFought) {
        return {
          art: W().ART.hird,
          title: "The Hird Knows Your Iron",
          kicker: "Hird",
          paragraphs: paras(
            "The Hird no longer laughs first. They ask where you mean to take Saltvik: west to Ravenstead, inland to Birchwood, or inward to the murder that is already named.",
            "A housecarl offers to stand with you if the next fight is for the hold and not for a boast. That is as close as these men come to love.",
            "You can take their counsel, ask for a spar, or leave them to the watch."
          ),
          choices: [
            choice("Take counsel on Ravenstead", "hird_counsel"),
            choice("Spar to keep the edge", "hird_spar"),
            choice("Return to the homestead", "hub_saltvik", { hub: true }),
          ],
        };
      }
      return SCENES.hall_hird(state);
    },

    hird_counsel: function (state) {
      return {
        art: W().ART.council,
        title: "Counsel of the Hird",
        kicker: "Hird",
        paragraphs: paras(
          "They say Skarde will offer guest-peace and keep spears behind the door. They say a champion will test you before the jarl does. They say wergild is possible and never clean.",
          "If Ravenstead is not yet open on your map, this talk is enough to make the far shore a real choice.",
          "The Hird wants a decision more than a speech."
        ),
        choices: [
          choice("Mark Ravenstead and leave", "hub_saltvik", { hub: true, unlock: { locations: ["ravenstead"] }, toast: "New shore: Ravenstead." }),
          choice("Return to the Hird", "hird_enter"),
        ],
      };
    },

    hird_spar: function (state) {
      return {
        art: W().ART.hird,
        title: "A Hard Spar",
        kicker: "Hird",
        paragraphs: paras(
          "Wooden blades still bruise. You trade blows until breath burns. The Hird watches footwork more than fury. A man who only cleaves is a man who will die tired.",
          "You learn again that a shield is a tool, not a pause. Stamina is a weapon if you spend it like one.",
          "The spar ends before blood. The lesson does not."
        ),
        choices: [
          choice("Take the lesson back to the homestead", "hub_saltvik", { hub: true, effect: { stamina: -12, legendary: 1 } }),
        ],
      };
    },

    camp_enter: function (state) {
      return {
        art: W().ART.survive,
        title: "Safe Camp",
        kicker: "Saltvik",
        paragraphs: paras(
          "You take a roof, a banked fire, and the small mercy of not being watched for one hour. Life comes back in pieces. Stamina returns like a tide that has decided to be kind.",
          "A safe camp is a promise to yourself: if the road kills you later, this night can be pulled back.",
          "The homestead will still be here when you wake. So will the empty seat."
        ),
        choices: [
          choice("Rest until morning", "hub_saltvik", { hub: true, effect: { rest: true, camp: true } }),
        ],
      };
    },

    thing_enter: function (state) {
      return {
        art: W().ART.council,
        title: "The Winter Thing",
        kicker: "Thing",
        paragraphs: paras(
          "The Thing gathers because winter makes law necessary. Kindred backing and a name the skalds will use have brought you here. The benches wait to hear whether you claim Saltvik, the skerries, or only the right to keep walking.",
          "This is not a fight. It is a judgment the fjord will repeat.",
          "Choose the name you mean to carry."
        ),
        choices: [
          choice("Claim the title the hold will give", "thing_claim"),
          choice("Step back from the Thing", "hub_saltvik", { hub: true }),
        ],
      };
    },

    thing_claim: function (state) {
      return {
        art: W().ART.jarl,
        title: "A Name the Fjord Will Use",
        kicker: "Thing",
        paragraphs: paras(
          "You stand. The Thing hears the deeds, the murder, the shores you opened. A title is not peace. It is a heavier kind of work.",
          "The saga does not end because a hall agrees to say your name. It only becomes harder to walk away.",
          "Saltvik watches to see if the name makes you careful or cruel."
        ),
        choices: [
          choice("Accept the Thing's judgment", "hub_saltvik", { hub: true, effect: { thing: true } }),
        ],
      };
    },

    hub_ketil: function (state) {
      return {
        art: W().ART.ketil,
        title: "Ketil's Trading Cove",
        kicker: "Ketil's Cove",
        paragraphs: paras(
          "Ketil's Cove is loud with trade and careful with knives. Rope, salt, iron, and news change hands under a sky that does not care who is grieving in Saltvik.",
          "Ketil himself smiles like a man who has survived other people's feuds by pricing them. Contracts sit on his board. Pelts buy silver. Rumors buy trouble.",
          "You can trade, listen, or leave before the cove decides what you are worth."
        ),
        choices: [
          choice("Browse the market", "ketil_market"),
          choice("Hear rumors and contracts", "ketil_rumors"),
          choice("Sell wolf pelts", "ketil_pelts"),
          choice("Return to the boat", "hub_ketil_leave"),
        ],
      };
    },

    hub_ketil_leave: function (state) {
      return {
        art: W().ART.ketil,
        title: "Leaving the Cove",
        kicker: "Ketil's Cove",
        paragraphs: paras(
          "The cove keeps talking after you turn away. That is its nature. You have what you came for, or you have learned that you came too light.",
          "The boat waits. Saltvik is a day of water away, if the weather agrees.",
          "The map is open. Choose the next shore when you are ready."
        ),
        choices: [
          choice("Stay in the cove", "hub_ketil"),
          choice("Open the fjord map", "map_prompt"),
        ],
      };
    },

    map_prompt: function (state) {
      state.view = "map";
      return SCENES["hub_" + state.location] ? SCENES["hub_" + state.location](state) : SCENES.hub_saltvik(state);
    },

    ketil_market: function (state) {
      state.view = "gear";
      return {
        art: W().ART.ketil,
        title: "Ketil's Market",
        kicker: "Market",
        paragraphs: paras(
          "Weapons, shields, and provisions, priced for people who may not come back. Ketil does not haggle with grief. He haggles with silver.",
          "The gear sheet is open. Buy what the road will actually use.",
          "A dane-axe here may be the difference between a long fight and a short grave."
        ),
        choices: [
          choice("Finish at the market", "hub_ketil"),
        ],
      };
    },

    ketil_rumors: function (state) {
      return {
        art: W().ART.rumors,
        title: "Rumors at the Cove",
        kicker: "Rumors",
        paragraphs: paras(
          "Ketil sells news with the same smile he sells rope. Skarde's supply boat. A spy in Saltvik. Fishers taken off the skerries. The stories change as days pass, and some of them are even true.",
          "A rumor can open a shore. A contract can fill a purse. Neither is free of risk.",
          "You can buy a rumor, take a contract from the Quests board, or keep your silver."
        ),
        choices: [
          choice("Buy a rumor of the Old Barrow", "ketil_barrow"),
          choice("Listen for Skerry talk", "ketil_skerry"),
          choice("Return to the cove", "hub_ketil"),
        ],
      };
    },

    ketil_barrow: function (state) {
      return {
        art: W().ART.barrow,
        title: "A Mound Above the Water",
        kicker: "Rumor",
        paragraphs: paras(
          "A one-eyed sailor says the Old Barrow has been sighing at night. Grave-silver, he claims, and a king who does not stay dead. He wants a drink for the tale. The tale may still be worth it.",
          "If the Völva has not already pointed you inland, this rumor will.",
          "The mound is not a market. Go armed, or do not go."
        ),
        choices: [
          choice("Mark the Old Barrow", "hub_ketil", { unlock: { locations: ["barrow"] }, toast: "New shore: The Old Barrow.", effect: { silver: -3 } }),
          choice("Keep your silver", "ketil_rumors"),
        ],
      };
    },

    ketil_skerry: function (state) {
      return {
        art: W().ART.skerries,
        title: "Skerry Talk",
        kicker: "Rumor",
        paragraphs: paras(
          "Fishers say the skerries have grown bold. Sea-kings take what Saltvik cannot guard. If you have a keel, the fog is now a destination.",
          "Without a vessel, this is only weather-talk.",
          "Ketil shrugs. \"I sell the rumor. The sea sells the rest.\""
        ),
        choices: [
          choice("Mark the skerries if you have a ship", "hub_ketil", { unlock: state.flags.vessel ? { locations: ["skerries"] } : {}, toast: state.flags.vessel ? "New shore: The Whispering Skerries." : "You still need a claimed keel." }),
          choice("Return to the cove", "hub_ketil"),
        ],
      };
    },

    ketil_pelts: function (state) {
      const n = state.provisions.pelts || 0;
      return {
        art: W().ART.ketil,
        title: "Pelt Trade",
        kicker: "Market",
        paragraphs: paras(
          n ? "Ketil weighs the pelts and names a price that is almost fair. Winter fur is silver if the buyer believes you killed the beast yourself."
            : "You have no pelts. Ketil looks almost sorry, which means he is not.",
          n ? "He offers " + (n * 7) + " silver for the lot."
            : "Hunt Birchwood, or come back when the satchel is heavier.",
          "Trade is finished when the silver moves."
        ),
        choices: [
          choice(n ? "Sell the pelts" : "Leave the stall", "hub_ketil", { effect: n ? { sellPelts: true } : {} }),
        ],
      };
    },

    hub_ravenstead: function (state) {
      return {
        art: W().ART.ravenstead,
        title: "Ravenstead",
        kicker: "Ravenstead",
        paragraphs: paras(
          "Ravenstead sits across the water like a held breath. Guest-peace here is a blade in a velvet sheath. Skarde's hall is warm, loud, and watching.",
          "You can parley, spy, challenge a champion, speak of wergild, raid the strand, or take the feud to Skarde himself.",
          "None of these choices leave the world unchanged."
        ),
        choices: [
          choice("Parley under guest-peace", "raven_parley"),
          choice("Spy the hall", "raven_spy"),
          choice("Challenge a champion", "raven_champion"),
          choice("Speak of wergild", "raven_wergild"),
          choice("Raid the strand", "raven_raid", { battle: "huscarl", afterBattle: "raven_after_raid" }),
          choice("Assault Skarde", "raven_skarde", { battle: "skarde", afterBattle: "raven_after_skarde" }),
        ],
      };
    },

    raven_parley: function (state) {
      return {
        art: W().ART.parley,
        title: "Parley",
        kicker: "Ravenstead",
        paragraphs: paras(
          "Skarde's man smiles with half his mouth. Guest-peace is offered. Spears stay ready. He asks whether Saltvik wants silver, silence, or a war it cannot feed through winter.",
          "You can take the smile as politics, spit on it, or ask what Skarde paid Hrolf.",
          "Parley is a scene, not a surrender."
        ),
        choices: [
          choice("Ask what Hrolf was paid", "raven_hrolf", { effect: { kindred: { skarde: 1 } } }),
          choice("Refuse the smile and leave", "hub_ravenstead"),
          choice("Demand Skarde face you", "raven_skarde", { battle: "skarde", afterBattle: "raven_after_skarde" }),
        ],
      };
    },

    raven_hrolf: function (state) {
      return {
        art: W().ART.spy,
        title: "A Price Named Softly",
        kicker: "Parley",
        paragraphs: paras(
          "The man does not deny the name. He says Hrolf was a tool, and tools are replaced. \"Skarde prefers a quiet fjord,\" he says. \"Quiet can be bought.\"",
          "You now know the far hall will not pretend innocence. That is useful. It is also a threat.",
          "Guest-peace still holds until someone breaks it."
        ),
        choices: [
          choice("Leave with the knowledge", "hub_ravenstead", { effect: { legendary: 2, kindred: { skald: 1 } } }),
          choice("Break guest-peace", "raven_skarde", { battle: "skarde", afterBattle: "raven_after_skarde" }),
        ],
      };
    },

    raven_spy: function (state) {
      return {
        art: W().ART.spy,
        title: "Spying Ravenstead",
        kicker: "Ravenstead",
        paragraphs: paras(
          "You count spears and hear a toast to Hrothgar's empty seat. The toast is not grief. It is inventory. A store-shed sits thinner than a confident hall should allow.",
          "You can carry the count home, sabotage a boat, or slip away before a dog decides you smell wrong.",
          "Spying is a choice with a second choice after it."
        ),
        choices: [
          choice("Carry the count back", "hub_ravenstead", { effect: { legendary: 2 } }),
          choice("Cut a store-boat loose", "raven_sabotage"),
        ],
      };
    },

    raven_sabotage: function (state) {
      return {
        art: W().ART.board,
        title: "A Boat Cut Loose",
        kicker: "Ravenstead",
        paragraphs: paras(
          "The rope parts. The boat kisses the current and goes. Somewhere a horn will sound too late. You have hurt Skarde's winter more than his pride.",
          "If you are caught, this becomes steel. If you are not, it becomes a story the Hird will like.",
          "Leave now."
        ),
        choices: [
          choice("Slip back to your own keel", "hub_ravenstead", { effect: { legendary: 3, kindred: { skarde: -2, hird: 1 } } }),
        ],
      };
    },

    raven_champion: function (state) {
      return {
        art: W().ART.champion,
        title: "Skarde's Champion",
        kicker: "Ravenstead",
        paragraphs: paras(
          "The champion is paid to be a wall. He rolls his shoulders and asks whether Saltvik still breeds people who can stand a real fight.",
          "This will not be two careless cleaves. Read him. Spend stamina like silver.",
          "You can fight, or you can decide the feud needs a different hour."
        ),
        choices: [
          choice("Take the champion's challenge", "raven_champion_fight", { battle: "champion", afterBattle: "raven_after_champion" }),
          choice("Decline for now", "hub_ravenstead"),
        ],
      };
    },

    raven_champion_fight: function (state) {
      return SCENES.raven_champion(state);
    },

    raven_after_champion: function (state) {
      return {
        art: W().ART.champion,
        title: "The Champion Yields or Breaks",
        kicker: "Ravenstead",
        paragraphs: paras(
          "The champion is finished. Ravenstead has seen Saltvik's iron up close. Skarde will hear of it before your boat clears the strand.",
          "You can press the feud to the jarl, or leave while the hall is still deciding whether to be angry or careful.",
          "Renown is a kind of weather. It changes what doors open."
        ),
        choices: [
          choice("Press on to Skarde", "raven_skarde", { battle: "skarde", afterBattle: "raven_after_skarde" }),
          choice("Leave Ravenstead", "hub_ravenstead", { effect: { legendary: 3 } }),
        ],
      };
    },

    raven_wergild: function (state) {
      return {
        art: W().ART.witness,
        title: "Wergild",
        kicker: "Ravenstead",
        paragraphs: paras(
          "Silver can close a feud. So can a refusal. Neither is clean. Skarde's man names a price that would empty a modest purse and buy a winter of uneasy quiet.",
          "You have " + state.silver + " silver. Twenty would pay it.",
          "The hall at home will judge whichever choice you make."
        ),
        choices: [
          choice("Pay twenty silver", "hub_ravenstead", { effect: { silver: -20, kindred: { skarde: 2, fjord: 1 } } }),
          choice("Refuse wergild", "hub_ravenstead", { effect: { legendary: 2, kindred: { hird: 1, skarde: -1 } } }),
        ],
      };
    },

    raven_raid: function (state) {
      return SCENES.hub_ravenstead(state);
    },

    raven_after_raid: function (state) {
      return {
        art: W().ART.board,
        title: "The Strand After Iron",
        kicker: "Ravenstead",
        paragraphs: paras(
          "The raid is done. Smoke, blood, and a strand that will remember. You have silver if you took it, and a feud that is no longer theoretical.",
          "Skarde will answer. The only question is whether you are still here when he does.",
          "Leave, or finish the jarl while the hall is disordered."
        ),
        choices: [
          choice("Leave the strand", "hub_ravenstead", { effect: { silver: 10 } }),
          choice("Assault Skarde now", "raven_skarde", { battle: "skarde", afterBattle: "raven_after_skarde" }),
        ],
      };
    },

    raven_skarde: function (state) {
      return {
        art: W().ART.champion,
        title: "Jarl Skarde",
        kicker: "Ravenstead",
        paragraphs: paras(
          "Skarde does not hide behind a champion now. The wolf-cloak, the paid iron, the smile that started a murder. He asks if you came for justice or for the seat.",
          "This fight will change at half his strength. Read the intents. Do not spend Heavy Cleave into a braced shield.",
          "The fjord is watching the only way a fjord can: by remembering who walked away."
        ),
        choices: [
          choice("Fight Jarl Skarde", "raven_skarde_fight", { battle: "skarde", afterBattle: "raven_after_skarde" }),
          choice("Withdraw under what peace remains", "hub_ravenstead"),
        ],
      };
    },

    raven_skarde_fight: function (state) {
      return SCENES.raven_skarde(state);
    },

    raven_after_skarde: function (state) {
      return {
        art: W().ART.legend,
        title: "Ravenstead After Skarde",
        kicker: "Ravenstead",
        paragraphs: paras(
          "Skarde is down. The hall does not cheer. Halls rarely cheer the end of a jarl, even a bad one. They calculate.",
          "Hrothgar's murder has an author who can no longer pay for silence. What Saltvik does with that fact is the next saga, not a single blow.",
          "You can take the victory home, or stand in the hall and let Ravenstead see you."
        ),
        choices: [
          choice("Take the victory home", "hub_ravenstead", { effect: { legendary: 6 } }),
        ],
      };
    },

    hub_skerries: function (state) {
      return {
        art: W().ART.skerries,
        title: "The Whispering Skerries",
        kicker: "Skerries",
        paragraphs: paras(
          "Fog, sea-stacks, and men who do not ask whose silver they take. The water whispers against stone. A wreck knocks somewhere you cannot yet see.",
          "Smugglers, wrecks, raiders, and caches are all possible here. None of them are simple errands.",
          "Choose the work, then live with the second choice it opens."
        ),
        choices: [
          choice("Deal with smugglers", "skerry_smuggle"),
          choice("Search a wreck", "skerry_wreck"),
          choice("Hunt sea-king raiders", "skerry_raiders"),
          choice("Seek a silver cache", "skerry_cache"),
        ],
      };
    },

    skerry_smuggle: function (state) {
      return {
        art: W().ART.skerries,
        title: "Smugglers in the Fog",
        kicker: "Skerries",
        paragraphs: paras(
          "They offer silver for silence. The sea-kings notice who deals cleanly and who deals at all. A crate knocks in their boat. It might be salt. It might be something Saltvik would hang a man for.",
          "You can take the silver, refuse and keep your name, or look inside the crate.",
          "Fog makes every choice feel private. It is not."
        ),
        choices: [
          choice("Take the silver and keep quiet", "skerry_after", { effect: { silver: 10, kindred: { seaking: 1 } } }),
          choice("Refuse the deal", "skerry_after", { effect: { kindred: { fjord: 1, seaking: -1 } } }),
          choice("Look inside the crate", "skerry_crate"),
        ],
      };
    },

    skerry_crate: function (state) {
      return {
        art: W().ART.wreck,
        title: "What the Crate Holds",
        kicker: "Skerries",
        paragraphs: paras(
          "Inside: hacksilver, a Ravenstead token, and letters that should not be on this water. The smugglers watch your face. You have seen enough to be dangerous.",
          "You can keep a token, throw the letters in the sea, or take the proof home.",
          "The fog thickens, helpfully or not."
        ),
        choices: [
          choice("Take the proof home", "skerry_after", { effect: { legendary: 2, kindred: { skald: 1 } } }),
          choice("Throw the letters overboard", "skerry_after", { effect: { kindred: { seaking: 1 } } }),
        ],
      };
    },

    skerry_wreck: function (state) {
      return {
        art: W().ART.wreck,
        title: "Wreck Search",
        kicker: "Skerries",
        paragraphs: paras(
          "Cold water, broken crates, and a chance the tide takes more than cargo. You cut your hands on iron straps and come up with silver and a drowned man's ring.",
          "The ring has a Saltvik mark. Someone from home died on this water.",
          "You can keep searching, take the find, or mark the wreck for the fjord-folk."
        ),
        choices: [
          choice("Take the silver and the ring", "skerry_after", { effect: { silver: 12, stamina: -8, legendary: 1 } }),
          choice("Mark the wreck for Saltvik", "skerry_after", { effect: { kindred: { fjord: 2 }, stamina: -6 } }),
        ],
      };
    },

    skerry_raiders: function (state) {
      return {
        art: W().ART.board,
        title: "Sea-King Raiders",
        kicker: "Skerries",
        paragraphs: paras(
          "A lean boat comes out of the fog with spears already decided. They want your stores or your life. The skerries do not host long conversations.",
          "This will be a real fight. Watch for flurries and braced shields.",
          "You can stand, or try to lose them in the stacks."
        ),
        choices: [
          choice("Stand and fight", "skerry_fight", { battle: "raider", afterBattle: "skerry_after" }),
          choice("Lose them in the stacks", "skerry_after", { effect: { stamina: -10 } }),
        ],
      };
    },

    skerry_fight: function (state) {
      return SCENES.skerry_raiders(state);
    },

    skerry_cache: function (state) {
      return {
        art: W().ART.skerries,
        title: "Hidden Cache",
        kicker: "Skerries",
        paragraphs: paras(
          "Under a flat stone, oilskin and silver. Someone will notice it gone. The cache is too neat to be forgotten. It is bait, savings, or both.",
          "You can take it, leave a marker, or wait to see who comes back for it.",
          "Greed is a kind of intent. Read it."
        ),
        choices: [
          choice("Take the silver", "skerry_after", { effect: { silver: 18, kindred: { seaking: -1 } } }),
          choice("Wait for the owner", "skerry_owner"),
        ],
      };
    },

    skerry_owner: function (state) {
      return {
        art: W().ART.knives,
        title: "The Owner Returns",
        kicker: "Skerries",
        paragraphs: paras(
          "A woman with a sea-knife comes back for the stone. She sees you and does not pretend surprise. \"Share, or bleed,\" she says. The fog makes her look like a rumor with a pulse.",
          "You can share, fight, or leave the cache and your pride.",
          "The skerries respect a clean bargain more than a loud one."
        ),
        choices: [
          choice("Share the cache", "skerry_after", { effect: { silver: 8, kindred: { seaking: 1 } } }),
          choice("Fight for all of it", "skerry_fight", { battle: "raider", afterBattle: "skerry_after" }),
        ],
      };
    },

    skerry_after: function (state) {
      return {
        art: W().ART.skerries,
        title: "Fog Closes Again",
        kicker: "Skerries",
        paragraphs: paras(
          "Whatever you did here, the fog takes the edges off it. The stacks remain. The water remains. Your choices stay in the satchel and in the names people will use later.",
          "You can work another skerries errand, or leave while the boat is still yours.",
          "The map is a day away in any direction."
        ),
        choices: [
          choice("Stay among the stacks", "hub_skerries"),
          choice("Make ready to leave", "hub_skerries"),
        ],
      };
    },

    hub_barrow: function (state) {
      return {
        art: W().ART.barrow,
        title: "The Old Barrow",
        kicker: "Barrow",
        paragraphs: paras(
          "The mound sits above the water. The stone mouth is open. The dark inside does not breathe like wind. Grave-cold leaks out and sits on the tongue.",
          "You can enter, delve deeper if you have already crossed the threshold, or face the Barrow King if the dead have already tested you.",
          "A ward from the Völva matters here. So does a shield."
        ),
        choices: [
          choice("Enter the mound", "barrow_enter"),
          choice("Delve the deep chamber", "barrow_delve"),
          choice("Face the Barrow King", "barrow_king"),
        ],
      };
    },

    barrow_enter: function (state) {
      state.quests.barrow = Math.max(state.quests.barrow || 0, 1);
      return {
        art: W().ART.barrow,
        title: "Into the Mound",
        kicker: "Barrow",
        paragraphs: paras(
          "Torchlight, wet stone, and the smell of old cloth. The passage narrows until your shoulders know the grave is a made thing, not a cave. Something has been walking here. The prints are bare and too long.",
          "A side niche holds a rusted sword and a child's bead. You leave the bead. You consider the sword.",
          "Deeper in, the air goes colder. The dead are not finished with this place."
        ),
        choices: [
          choice("Delve deeper", "barrow_delve"),
          choice("Withdraw to the mound mouth", "hub_barrow", { effect: { legendary: 1 } }),
        ],
      };
    },

    barrow_delve: function (state) {
      state.quests.barrow = Math.max(state.quests.barrow || 0, 2);
      return {
        art: W().ART.barrowDeep,
        title: "Deep Chamber",
        kicker: "Barrow",
        paragraphs: paras(
          "Grave-silver shines. The dead do not share. A draugr unfolds from the dark like a cloak remembering a body. Frost comes off it in a breath you can see.",
          "If the Völva's ward sits in your blood, the cold hesitates. If not, the chamber will teach you why people leave offerings at the mouth.",
          "Fight, or flee and come back with better iron."
        ),
        choices: [
          choice("Fight the draugr", "barrow_fight", { battle: "draugr", afterBattle: "barrow_after_draugr" }),
          choice("Flee the chamber", "hub_barrow", { effect: { stamina: -8 } }),
        ],
      };
    },

    barrow_fight: function (state) {
      return SCENES.barrow_delve(state);
    },

    barrow_after_draugr: function (state) {
      return {
        art: W().ART.barrowDeep,
        title: "The Draugr Down",
        kicker: "Barrow",
        paragraphs: paras(
          "The dead thing stops. Grave-silver is still there. So is a farther door, and a seated shape that has been listening.",
          "You can take silver and leave, or go on to the Barrow King while your blood is still up.",
          "The mound does not care which courage you choose. It only keeps what falls."
        ),
        choices: [
          choice("Take grave-silver and withdraw", "hub_barrow", { effect: { silver: 14 } }),
          choice("Face the Barrow King", "barrow_king"),
        ],
      };
    },

    barrow_king: function (state) {
      return {
        art: W().ART.barrowKing,
        title: "The Barrow King",
        kicker: "Barrow",
        paragraphs: paras(
          "He sits as if the mound were a hall and you were late. The crown is black with old blood. When he speaks, the voice is turf tearing. \"Bring a price,\" he says, \"or become one.\"",
          "At half his strength the chamber will worsen. Interrupt his gathering dread. Do not cleave into a grave counter-stance.",
          "This is a boss fight. Treat it like one."
        ),
        choices: [
          choice("Fight the Barrow King", "barrow_king_fight", { battle: "barrowking", afterBattle: "barrow_after_king" }),
          choice("Leave an offering and withdraw", "hub_barrow", { effect: { silver: -6, kindred: { volva: 1 } } }),
        ],
      };
    },

    barrow_king_fight: function (state) {
      return SCENES.barrow_king(state);
    },

    barrow_after_king: function (state) {
      return {
        art: W().ART.legend,
        title: "The Mound Goes Quiet",
        kicker: "Barrow",
        paragraphs: paras(
          "The king is down. The chamber is only stone again. A barrow-forged spear lies where his hand opened. The cold recedes like a tide that has been refused.",
          "You can take the spear, leave the grave its silence, and carry the tale to the Völva.",
          "Some victories make the living quieter. This is one."
        ),
        choices: [
          choice("Claim the spear and leave", "hub_barrow", { effect: { spear: true, legendary: 4 } }),
        ],
      };
    },

    hub_birch: function (state) {
      return {
        art: W().ART.birch,
        title: "Birchwood Wastes",
        kicker: "Birchwood",
        paragraphs: paras(
          "Wolf-haunted timber. Outlaws winter here. Something larger has been taking the fjord's sheep. The birches are pale as bone in the thin light.",
          "You can hunt, clear an outlaw camp, track the White Wolf, or face it if the trail is already known.",
          "The wood watches. So do the hungry."
        ),
        choices: [
          choice("Hunt pelts and meat", "birch_hunt"),
          choice("Clear an outlaw camp", "birch_outlaws"),
          choice("Track the White Wolf", "birch_track"),
          choice("Face the White Wolf", "birch_wolf"),
        ],
      };
    },

    birch_hunt: function (state) {
      return {
        art: W().ART.birch,
        title: "Hunting",
        kicker: "Birchwood",
        paragraphs: paras(
          "You take meat and a pelt. The wood takes a little warmth in return. Tracks cross yours: wolf, man, and something that makes both look small.",
          "A successful hunt fills the satchel. It also tells you the pale beast is not a story.",
          "You can follow the larger tracks, or take the meat home."
        ),
        choices: [
          choice("Take the kill and turn back", "hub_birch", { effect: { smoked: 1, pelts: 1, stamina: -10 } }),
          choice("Follow the larger tracks", "birch_track", { effect: { smoked: 1, pelts: 1, stamina: -10 } }),
        ],
      };
    },

    birch_outlaws: function (state) {
      return {
        art: W().ART.birch,
        title: "Outlaw Camp",
        kicker: "Birchwood",
        paragraphs: paras(
          "Smoke, stolen stores, and men who live by other people's winters. They see you and reach for bows. There is no parley worth trusting.",
          "Clear them, or leave and come back with the Hird.",
          "The fjord-folk will remember either choice."
        ),
        choices: [
          choice("Clear the camp", "birch_outlaw_fight", { battle: "outlaw", afterBattle: "birch_after_outlaws" }),
          choice("Withdraw and mark the camp", "hub_birch"),
        ],
      };
    },

    birch_outlaw_fight: function (state) {
      return SCENES.birch_outlaws(state);
    },

    birch_after_outlaws: function (state) {
      return {
        art: W().ART.birch,
        title: "The Camp Broken",
        kicker: "Birchwood",
        paragraphs: paras(
          "The outlaws are scattered or dead. Stolen stores can go back to the upper farms. The wood is not safe. It is less cruel.",
          "You can return the stores, keep a share, or push on toward the wolf trail.",
          "Birchwood still has a paler hunger."
        ),
        choices: [
          choice("Return the stores", "hub_birch", { effect: { kindred: { fjord: 2 }, silver: 6 } }),
          choice("Keep a raider's share", "hub_birch", { effect: { silver: 14, kindred: { fjord: -1 } } }),
        ],
      };
    },

    birch_track: function (state) {
      state.quests.wolf = Math.max(state.quests.wolf || 0, 1);
      state.unlocked.frostfang = true;
      return {
        art: W().ART.wolves,
        title: "Tracking the White Wolf",
        kicker: "Birchwood",
        paragraphs: paras(
          "Prints the size of a man's hand. The fjord-folk want this ended. The trail climbs toward colder ground, where Frostfang's ridge begins to show its teeth.",
          "You can follow now, or mark the trail and come back with a ward and a better weapon.",
          "The ridge is open if you want the colder road."
        ),
        choices: [
          choice("Face the White Wolf", "birch_wolf", { unlock: { locations: ["frostfang"] }, toast: "New shore: Frostfang Ridge." }),
          choice("Mark the trail and withdraw", "hub_birch", { unlock: { locations: ["frostfang"] } }),
        ],
      };
    },

    birch_wolf: function (state) {
      return {
        art: W().ART.whiteWolf,
        title: "The White Wolf",
        kicker: "Birchwood",
        paragraphs: paras(
          "It comes out of the birch shade like winter deciding to hunt. Pale fur, yellow eyes, a silence that makes ordinary wolves look noisy. This is the fjord's terror, not a camp dog.",
          "At half its strength it will rage. Interrupt that gathering. Raise the shield against the flurry.",
          "The sheep, the children, and the hold are all reasons. None of them will swing the axe for you."
        ),
        choices: [
          choice("Fight the White Wolf", "birch_wolf_fight", { battle: "whitewolf", afterBattle: "birch_after_wolf" }),
          choice("Withdraw from the trail", "hub_birch"),
        ],
      };
    },

    birch_wolf_fight: function (state) {
      return SCENES.birch_wolf(state);
    },

    birch_after_wolf: function (state) {
      return {
        art: W().ART.survive,
        title: "The Pale Terror Down",
        kicker: "Birchwood",
        paragraphs: paras(
          "The White Wolf is dead. The wood sounds like a wood again. You take pelts because the fjord-folk will want proof, and because winter is still coming.",
          "Birchwood will remember. So will Frostfang, if you choose to climb.",
          "A name like Wolf-Slayer is earned in blood and kept in talk."
        ),
        choices: [
          choice("Take the proof and leave", "hub_birch", { effect: { pelts: 3, legendary: 4 } }),
        ],
      };
    },

    hub_frostfang: function (state) {
      return {
        art: W().ART.ridge,
        title: "Frostfang Ridge",
        kicker: "Frostfang",
        paragraphs: paras(
          "Glacier pass and old runestones. Cold is a law. The Völva's homestead hut is far below, but her marks are here, cut where the wind can read them.",
          "You can read the stones, endure the cold, or look for the ridge shrine where she once wintered.",
          "Frostbite is a real wound on this road."
        ),
        choices: [
          choice("Read the runestones", "ridge_runes"),
          choice("Seek the ridge shrine", "ridge_shrine"),
          choice("Endure the cold", "ridge_cold"),
        ],
      };
    },

    ridge_runes: function (state) {
      return {
        art: W().ART.runes,
        title: "Runestones",
        kicker: "Frostfang",
        paragraphs: paras(
          "Old marks, weathered into scars. They do not glow. They remember. One names a king under a mound. Another names a wolf that would not die of ordinary hunger.",
          "Reading them is a kind of oath. The cold watches to see if you mean it.",
          "You can copy a mark into memory, or leave the stones to the wind."
        ),
        choices: [
          choice("Keep the marks in mind", "hub_frostfang", { effect: { legendary: 2 }, unlock: { locations: ["barrow"] }, toast: "New shore: The Old Barrow." }),
          choice("Leave the stones", "hub_frostfang"),
        ],
      };
    },

    ridge_shrine: function (state) {
      return {
        art: W().ART.volva,
        title: "The Ridge Shrine",
        kicker: "Frostfang",
        paragraphs: paras(
          "A lean-to of stone and hide. Offerings: bone, amber, a child's tooth. The Völva is not here. Her absence is still a presence. You can leave silver, ask the wind for a ward, or take nothing and go.",
          "If frost has entered you, this is a place to admit it.",
          "The homestead hut remains the surer counsel. This is older and less kind."
        ),
        choices: [
          choice("Leave silver and ask for warmth", "hub_frostfang", { effect: { silver: -4, ward: 1, cure: true, kindred: { volva: 1 } } }),
          choice("Take nothing", "hub_frostfang"),
        ],
      };
    },

    ridge_cold: function (state) {
      return {
        art: W().ART.camp,
        title: "Cold Camp",
        kicker: "Frostfang",
        paragraphs: paras(
          "You endure the ridge night. Frost takes a little life and leaves a harder name. Fingers go stupid. The fire is a small argument against the dark.",
          "If you wake with the cold still in the joints, the Völva can drive it out. If you do not wake well, the ridge will keep you.",
          "Morning, if it comes, is a pale blade."
        ),
        choices: [
          choice("See the night through", "hub_frostfang", { effect: { life: -6, legendary: 2, frostbite: true } }),
        ],
      };
    },

    hub_whale: function (state) {
      return {
        art: W().ART.whale,
        title: "The Open Whale-Road",
        kicker: "Whale-Road",
        paragraphs: paras(
          "Open water beyond the fjord mouth. Raids, escorts, gales, and ships that do not come home. The horizon is a hard line. The sail is a small courage.",
          "You can raid a coastal farm, escort a merchant, hunt a rival longship, or weather a gale.",
          "The whale-road pays in silver and in names. It also collects."
        ),
        choices: [
          choice("Raid a coastal farm", "whale_raid"),
          choice("Escort a merchant", "whale_escort"),
          choice("Hunt a rival longship", "whale_ship"),
          choice("Weather a gale", "whale_gale"),
        ],
      };
    },

    whale_raid: function (state) {
      return {
        art: W().ART.ravenstead,
        title: "Coastal Farm",
        kicker: "Whale-Road",
        paragraphs: paras(
          "A farm sits where the land forgets to be kind. Dogs bark. A man comes out with a spear that has seen more seals than battles. You can raid, trade, or leave them their winter.",
          "A raid is a fight. Trade is a smaller silver. Mercy is a Kindred choice.",
          "The whale-road watches what kind of sailor you are."
        ),
        choices: [
          choice("Raid the farm", "whale_raid_fight", { battle: "raider", afterBattle: "whale_after" }),
          choice("Trade for stores", "whale_after", { effect: { silver: -6, smoked: 2 } }),
          choice("Leave them their winter", "whale_after", { effect: { kindred: { fjord: 1 } } }),
        ],
      };
    },

    whale_raid_fight: function (state) {
      return SCENES.whale_raid(state);
    },

    whale_escort: function (state) {
      return {
        art: W().ART.whale,
        title: "Escort",
        kicker: "Whale-Road",
        paragraphs: paras(
          "Traders with nervous guards ask for escort. Their oxen are not here. Their boat is. They will pay to see another shore without feeding raiders.",
          "You can take the escort, demand a higher toll, or warn them and sail on.",
          "An escort can still become a fight if the water disagrees."
        ),
        choices: [
          choice("Escort them through", "whale_after", { effect: { silver: 16, kindred: { fjord: 1 }, stamina: -8 } }),
          choice("Demand a higher toll", "whale_after", { effect: { silver: 10, kindred: { fjord: -1 } } }),
        ],
      };
    },

    whale_ship: function (state) {
      return {
        art: W().ART.ravenShip,
        title: "Rival Longship",
        kicker: "Whale-Road",
        paragraphs: paras(
          "A dark sail. Shields on the rail. They have seen you and decided you are either prey or a problem. The whale-road does not host neutral meetings for long.",
          "You can close and fight, give sea-room, or shadow them for a later reckoning.",
          "A ship fight is still a fight. Read the intent when steel meets."
        ),
        choices: [
          choice("Close and fight", "whale_ship_fight", { battle: "huscarl", afterBattle: "whale_after" }),
          choice("Give sea-room", "whale_after", { effect: { stamina: -6 } }),
        ],
      };
    },

    whale_ship_fight: function (state) {
      return SCENES.whale_ship(state);
    },

    whale_gale: function (state) {
      return {
        art: W().ART.gale,
        title: "North Sea Gale",
        kicker: "Whale-Road",
        paragraphs: paras(
          "The sky falls sideways. Spray hits like gravel. The steer bucks. Njord is not listening, or is listening too well.",
          "You can lash down and endure, cut sail and run, or pray and hold. None of these are clean.",
          "The gale takes its tithe in bruises, fear, or worse."
        ),
        choices: [
          choice("Lash down and endure", "whale_after", { effect: { stamina: -12, legendary: 2 } }),
          choice("Cut sail and run bare poles", "whale_after", { effect: { life: -8, stamina: -8 } }),
          choice("Hold the steer and pray", "whale_after", { effect: { life: -12, legendary: 1 } }),
        ],
      };
    },

    whale_after: function (state) {
      return {
        art: W().ART.whale,
        title: "The Whale-Road Continues",
        kicker: "Whale-Road",
        paragraphs: paras(
          "The water does not applaud. It only continues. Your ship is still under you, or it is not. The horizon has not moved closer.",
          "You can take another whale-road errand, or turn the stem toward a known shore.",
          "Open water is freedom with a bill attached."
        ),
        choices: [
          choice("Stay on the whale-road", "hub_whale"),
          choice("Make for a known shore", "hub_whale"),
        ],
      };
    },
  };

  function get(id, state) {
    const fn = SCENES[id] || SCENES.hub_saltvik;
    return fn(state);
  }

  function hubId(location) {
    return "hub_" + location;
  }

  root.SAGA_SCENES = { get: get, hubId: hubId, SCENES: SCENES };
})(window);
