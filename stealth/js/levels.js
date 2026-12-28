(function (root) {
  "use strict";

  var LEVELS = [
    {
      id: 1,
      name: "The Tide Ledger",
      place: "Brinehollow Docks",
      art: "level_1_docks",
      targetName: "Harbormaster Silas Vane",
      targetArt: "target_1",
      width: 9,
      height: 13,
      tiles: [
        "#########",
        "#P,,..,H#",
        "#.##.##.#",
        "#,,....R#",
        "#.##.##.#",
        "#N......#",
        "#...B...#",
        "#,,.c.,,#",
        "#.##.##.#",
        "#H.T...X#",
        "#.......#",
        "#..C.S.L#",
        "#########"
      ],
      player: { x: 1, y: 1, facing: 2 },
      exit: { x: 7, y: 9 },
      target: { x: 3, y: 9, facing: 1, name: "Silas Vane" },
      guards: [
        { id: "g1", x: 3, y: 6, facing: 1, patrol: [[3, 6], [6, 6], [6, 7], [3, 7]], pistol: false }
      ],
      extraGuards: [
        { id: "gx", x: 5, y: 10, facing: 3, patrol: [[5, 10], [7, 10], [7, 11], [5, 11]], pistol: false }
      ],
      rats: [{ id: "r1", x: 2, y: 10 }],
      items: [
        { id: "ledger", x: 7, y: 5, kind: "pickup", label: "Smuggler ledger" },
        { id: "locker", x: 5, y: 11, kind: "plant", needs: "ledger", flag: "planted", label: "Customs locker" },
        { id: "chain", x: 3, y: 11, kind: "finish", needs: "planted", flag: "trapped", label: "Harbor chain" }
      ],
      notes: [
        {
          x: 1, y: 5,
          title: "A dockhand's scrap",
          text: "Vane keeps a second ledger of untaxed whale-oil. Slip it into the customs locker on the south quay, then drop the harbor chain. His ship will sit in the cut until the watch comes. No knife required."
        }
      ],
      runes: [{ x: 7, y: 3 }],
      lamps: [{ x: 7, y: 11, on: true }],
      tools: { darts: 2, bolts: 3, bottles: 1, razors: 0 },
      mana: 5,
      brief: [
        "They found the magistrate face-down in the tide, and they found your knife in his coat. By morning the posters called you the Ashmark, as if a brand on a wrist were proof enough.",
        "Old Calder rowed you out past the chain-lights with one eye on the water and one on the patrol boats. He did not ask if you were innocent. He asked if you could stay quiet.",
        "On the black water a pale figure stood where no boat should hold. The Void Stranger laid a cold hand on your marked skin and left a violet heat behind. Shadowstep, they said. Spend it wisely.",
        "Harbormaster Silas Vane signed the warrant that named you. He walks the south quay tonight with a lantern and a clean conscience he does not deserve. Take him, or take the truth he buried in his ledger."
      ],
      after: [
        "Vane's fate is sealed, one way or another. Calder waits under the warehouse stilts, listening to the harbor bells.",
        "The Void Stranger's mark still burns. Somewhere inland, the people who framed you are already spending the magistrate's silence."
      ],
      tutorial: [
        { id: "move", text: "Tap a glowing tile to move. You have 2 actions each turn." },
        { id: "cone", text: "Yellow cones are guard vision. Walls and crates block sight. Stay out of the light." },
        { id: "shadow", text: "Dark tiles are shadow. Guards see less far there. Lamps make you easier to spot." },
        { id: "end", text: "When your actions are spent, tap END TURN. Guards walk, look, and listen." },
        { id: "shadowstep", text: "Shadowstep spends mana and one action. You jump to a tile you can see, even a ledge." },
        { id: "takedown", text: "Stand behind a guard or above them. Choke is quiet and slow. The blade is instant and loud in the city's memory." },
        { id: "body", text: "Bodies left in view get found. Carry them to a crate, closet, or dumpster and hide them." }
      ]
    },
    {
      id: 2,
      name: "The Tasting Vial",
      place: "Crane Distillery",
      art: "level_2_distillery",
      targetName: "Madam Odile Crane",
      targetArt: "target_2",
      width: 9,
      height: 14,
      tiles: [
        "#########",
        "#P,,..,H#",
        "#.##=##.#",
        "#,,.=.L.#",
        "#.#.=.#.#",
        "#N....+.#",
        "#.##B##.#",
        "#,,...c,#",
        "#.#.#.#.#",
        "#H.....R#",
        "#.##.##.#",
        "#..T...X#",
        "#..V.S..#",
        "#########"
      ],
      player: { x: 1, y: 1, facing: 2 },
      exit: { x: 7, y: 11 },
      target: { x: 3, y: 11, facing: 1, name: "Odile Crane" },
      guards: [
        { id: "g1", x: 3, y: 5, facing: 1, patrol: [[3, 5], [6, 5], [6, 7], [3, 7]], pistol: false },
        { id: "g2", x: 5, y: 9, facing: 3, patrol: [[5, 9], [2, 9], [2, 10], [5, 10]], pistol: false }
      ],
      extraGuards: [
        { id: "gx", x: 7, y: 3, facing: 2, patrol: [[7, 3], [7, 5]], pistol: true }
      ],
      rats: [{ id: "r1", x: 1, y: 7 }, { id: "r2", x: 6, y: 12 }],
      items: [
        { id: "recipe", x: 1, y: 7, kind: "pickup", label: "Private recipe" },
        { id: "draught", x: 7, y: 7, kind: "pickup", needs: "recipe", label: "Sleeping draught" },
        { id: "vial", x: 3, y: 12, kind: "finish", needs: "draught", flag: "swapped", label: "Tasting vial" }
      ],
      notes: [
        {
          x: 1, y: 5,
          title: "A stained recipe card",
          text: "Crane toasts the night shift with a silver vial. The recipe is in the west vat-room. Mix the sleeping draught from the east locker, then swap her tasting vial before she drinks. She will wake in irons, not in the river."
        }
      ],
      runes: [{ x: 7, y: 9 }],
      lamps: [{ x: 6, y: 3, on: true }],
      tools: { darts: 2, bolts: 3, bottles: 2, razors: 1 },
      mana: 5,
      brief: [
        "Calder spat into the canal when he heard Crane's name. She refined the oil that lit the magistrate's last supper, and she paid the watch to look at the ceiling.",
        "The distillery breathes heat. Brass tanks tick. Catwalks hang over amber vats like ribs. A fall here would not kill you quickly.",
        "The Void Stranger walks the steam as if it were fog. They offer a second gift: Darkvision, a moment in which walls forget to be walls.",
        "Odile Crane will taste tonight's batch at the south gallery. You can open her throat, or you can let her drink a quieter truth."
      ],
      after: [
        "The vats keep boiling. Somewhere a clerk will find a ledger, a body, or a woman asleep beside a swapped glass.",
        "Calder says the next name is already on the wind: Watch Captain Bram Holloway, who locked the tenements and sold the keys."
      ]
    },
    {
      id: 3,
      name: "The Quarantine Keys",
      place: "Plague Tenements",
      art: "level_3_tenements",
      targetName: "Watch Captain Bram Holloway",
      targetArt: "target_3",
      width: 11,
      height: 14,
      tiles: [
        "###########",
        "#P,,...H,.#",
        "#.##.#.##.#",
        "#,,..L....#",
        "#.##.#.##.#",
        "#N...+....#",
        "#.#B#.#.#.#",
        "#,,..c..,,#",
        "#.##.#.##.#",
        "#H.......R#",
        "#.##.#.##.#",
        "#...T....X#",
        "#..K...S..#",
        "###########"
      ],
      player: { x: 1, y: 1, facing: 2 },
      exit: { x: 9, y: 11 },
      target: { x: 4, y: 11, facing: 1, name: "Bram Holloway" },
      guards: [
        { id: "g1", x: 4, y: 5, facing: 1, patrol: [[4, 5], [8, 5], [8, 7], [4, 7]], pistol: false },
        { id: "g2", x: 6, y: 9, facing: 3, patrol: [[6, 9], [2, 9], [2, 10], [6, 10]], pistol: true }
      ],
      extraGuards: [
        { id: "gx", x: 9, y: 3, facing: 2, patrol: [[9, 3], [9, 6]], pistol: true }
      ],
      rats: [{ id: "r1", x: 1, y: 8 }, { id: "r2", x: 8, y: 12 }],
      items: [
        { id: "letters", x: 1, y: 9, kind: "pickup", label: "Bribe letters" },
        { id: "board", x: 8, y: 12, kind: "plant", needs: "letters", flag: "posted", label: "Precinct board" },
        { id: "cell", x: 3, y: 12, kind: "finish", needs: "posted", flag: "locked", label: "Holding cell" }
      ],
      notes: [
        {
          x: 1, y: 5,
          title: "A child's slate",
          text: "Holloway takes coin to keep the sick streets sealed. His bribe letters sit in the west closet. Pin them to the precinct board, then lock him in his own holding cell. The street will try him without your knife."
        }
      ],
      runes: [{ x: 9, y: 9 }],
      lamps: [{ x: 5, y: 3, on: true }],
      tools: { darts: 3, bolts: 3, bottles: 2, razors: 1 },
      mana: 6,
      unlocks: ["possession"],
      brief: [
        "The tenements smell of vinegar and wet wool. Arc-pylons crackle at the checkpoint. Rats run the gutters as if they own the quarantine.",
        "Holloway's men chalk doors and take bread from the living. Calder knew some of the names on those doors. He does not say them aloud.",
        "The Void Stranger shows you a rat standing on its hind legs, eyes bright as coins. Possession, they say. Wear a smaller life. Walk where a masked killer cannot.",
        "Bram Holloway inspects the south barricade at the change of watch. End his command, or let his own letters hang him."
      ],
      after: [
        "The pylons still crackle. Behind the boards, someone coughs and does not stop.",
        "Two names remain in the city's silk: the Hale twins, who buy plague-orphans for their bathhouse games."
      ]
    },
    {
      id: 4,
      name: "Steam and Silk",
      place: "Hale Bathhouse",
      art: "level_4_bathhouse",
      targetName: "Lucan and Petrus Hale",
      targetArt: "target_4",
      width: 9,
      height: 14,
      tiles: [
        "#########",
        "#P,,..H.#",
        "#.##.##.#",
        "#,,.L...#",
        "#.#=.#=.#",
        "#N..+...#",
        "#.##B##.#",
        "#,,.c.,,#",
        "#.#.#.#.#",
        "#H.....R#",
        "#.##.##.#",
        "#.T.T..X#",
        "#.F...S.#",
        "#########"
      ],
      player: { x: 1, y: 1, facing: 2 },
      exit: { x: 7, y: 11 },
      target: { x: 2, y: 11, facing: 1, name: "Lucan Hale" },
      target2: { x: 4, y: 11, facing: 3, name: "Petrus Hale" },
      guards: [
        { id: "g1", x: 3, y: 5, facing: 1, patrol: [[3, 5], [6, 5], [6, 7], [3, 7]], pistol: false },
        { id: "g2", x: 5, y: 9, facing: 3, patrol: [[5, 9], [2, 9]], pistol: true }
      ],
      extraGuards: [
        { id: "gx", x: 7, y: 3, facing: 2, patrol: [[7, 3], [7, 6]], pistol: true }
      ],
      rats: [{ id: "r1", x: 1, y: 7 }],
      items: [
        { id: "photos", x: 7, y: 5, kind: "pickup", label: "Blackmail photos" },
        { id: "suite", x: 6, y: 12, kind: "plant", needs: "photos", flag: "photoset", label: "Private suite" },
        { id: "valve", x: 2, y: 12, kind: "finish", needs: "photoset", flag: "steamed", label: "Boiler valve" }
      ],
      notes: [
        {
          x: 1, y: 5,
          title: "A folded bath ticket",
          text: "The twins keep photographs in the east steam-room. Leave them in the private suite, then open the boiler valve. The marble halls will fill, the doors will swell shut, and the Hales will wait for the watch in their own heat."
        }
      ],
      runes: [{ x: 7, y: 9 }],
      lamps: [{ x: 4, y: 3, on: true }],
      tools: { darts: 3, bolts: 4, bottles: 2, razors: 1 },
      mana: 6,
      brief: [
        "The bathhouse is warm enough to forget the plague. Velvet, marble, gaslight. Laughter that never quite reaches the eyes.",
        "Calder will not come inside. He says the twins once offered him coin for a girl who sold flowers on the quay. He still has the coin. He never spent it.",
        "The Void Stranger's gift sits heavier tonight. You feel the second heartbeat of every guard in the building.",
        "Lucan and Petrus Hale take the south pool after midnight. Two throats, or one locked door and a room full of steam."
      ],
      after: [
        "The gaslights hiss. Outside, the city pretends it did not hear a thing.",
        "Lady Evangeline Marrow is hosting a masquerade. She holds the pardon that could have saved you, and she sold it."
      ]
    },
    {
      id: 5,
      name: "The Masquerade Pardon",
      place: "Marrow Manor",
      art: "level_5_manor",
      targetName: "Lady Evangeline Marrow",
      targetArt: "target_5",
      width: 11,
      height: 15,
      tiles: [
        "###########",
        "#P,,...H,.#",
        "#.##.#.##.#",
        "#,,..L....#",
        "#.#=.#.=#.#",
        "#N...+....#",
        "#.#B#.#.#.#",
        "#,,..c..,,#",
        "#.##.#.##.#",
        "#H.......R#",
        "#.##.#.##.#",
        "#...T....X#",
        "#.........#",
        "#..G...S..#",
        "###########"
      ],
      player: { x: 1, y: 1, facing: 2 },
      exit: { x: 9, y: 11 },
      target: { x: 4, y: 11, facing: 1, name: "Evangeline Marrow" },
      guards: [
        { id: "g1", x: 4, y: 5, facing: 1, patrol: [[4, 5], [8, 5], [8, 7], [4, 7]], pistol: false },
        { id: "g2", x: 6, y: 9, facing: 3, patrol: [[6, 9], [2, 9], [2, 10], [6, 10]], pistol: true },
        { id: "g3", x: 8, y: 12, facing: 3, patrol: [[8, 12], [5, 12]], pistol: false }
      ],
      extraGuards: [
        { id: "gx", x: 9, y: 3, facing: 2, patrol: [[9, 3], [9, 6]], pistol: true }
      ],
      rats: [{ id: "r1", x: 1, y: 8 }, { id: "r2", x: 2, y: 13 }],
      items: [
        { id: "signet", x: 1, y: 9, kind: "pickup", label: "Marrow signet" },
        { id: "cards", x: 8, y: 13, kind: "plant", needs: "signet", flag: "swappedcards", label: "Speech cards" },
        { id: "toast", x: 3, y: 13, kind: "finish", needs: "swappedcards", flag: "exposed", label: "Toast bell" }
      ],
      notes: [
        {
          x: 1, y: 5,
          title: "A dance card",
          text: "Marrow will toast the magistrate at midnight. Steal her signet from the west gallery, swap the speech cards in the east salon, then ring the toast bell. She will read her own treason aloud. The guests will do the rest."
        }
      ],
      runes: [{ x: 9, y: 9 }],
      lamps: [{ x: 5, y: 3, on: true }],
      tools: { darts: 3, bolts: 4, bottles: 2, razors: 2 },
      mana: 6,
      unlocks: ["timestop"],
      brief: [
        "Masks everywhere. Feathers, gilt, whale-oil chandeliers. For one night the rich pretend the city is not dying under their floors.",
        "Calder waits in a stolen servant's coat by the coal hatch. He says Marrow danced with the magistrate the week he died. She wore white.",
        "The Void Stranger stands in a mirror that reflects no ballroom. Bend Time, they whisper. Let the dancers freeze while you walk between them.",
        "Lady Evangeline Marrow will raise a glass at the south dais. Break the glass, or make her drink the truth in public."
      ],
      after: [
        "The music falters, then starts again, because music is what this house knows how to do.",
        "One name remains. High Inquisitor Thorne, who lit the pyres and signed your death in advance."
      ]
    },
    {
      id: 6,
      name: "The Last Lamp",
      place: "Storm Lighthouse",
      art: "level_6_lighthouse",
      targetName: "High Inquisitor Thorne",
      targetArt: "target_6",
      width: 9,
      height: 15,
      tiles: [
        "#########",
        "#P,,..H.#",
        "#.##=##.#",
        "#,,.=.L.#",
        "#.#.=.#.#",
        "#N..+...#",
        "#.##B##.#",
        "#,,.c.,,#",
        "#.#.#.#.#",
        "#H.....R#",
        "#.##.##.#",
        "#..T...X#",
        "#.......#",
        "#.E...S.#",
        "#########"
      ],
      player: { x: 1, y: 1, facing: 2 },
      exit: { x: 7, y: 11 },
      target: { x: 3, y: 11, facing: 1, name: "Thorne" },
      guards: [
        { id: "g1", x: 3, y: 5, facing: 1, patrol: [[3, 5], [6, 5], [6, 7], [3, 7]], pistol: true },
        { id: "g2", x: 5, y: 9, facing: 3, patrol: [[5, 9], [2, 9], [2, 10], [5, 10]], pistol: true },
        { id: "g3", x: 6, y: 12, facing: 3, patrol: [[6, 12], [3, 12]], pistol: false }
      ],
      extraGuards: [
        { id: "gx", x: 7, y: 3, facing: 2, patrol: [[7, 3], [7, 6]], pistol: true }
      ],
      rats: [{ id: "r1", x: 1, y: 7 }, { id: "r2", x: 1, y: 13 }],
      items: [
        { id: "seal", x: 7, y: 5, kind: "pickup", label: "Inquisitor seal" },
        { id: "lens", x: 6, y: 13, kind: "plant", needs: "seal", flag: "sabotaged", label: "Clockwork lens" },
        { id: "stair", x: 2, y: 13, kind: "finish", needs: "sabotaged", flag: "barred", label: "Stair bar" }
      ],
      notes: [
        {
          x: 1, y: 5,
          title: "A salt-stiff order",
          text: "Thorne means to signal the fleet from the lens. Take his seal from the east gallery, break the clockwork with it, then bar the stair. He will stand in a dark tower while the ships turn back. The city can try him in daylight."
        }
      ],
      runes: [{ x: 7, y: 9 }],
      lamps: [{ x: 6, y: 3, on: true }],
      tools: { darts: 3, bolts: 4, bottles: 2, razors: 2 },
      mana: 7,
      brief: [
        "The cliff road is all wind and iron. The lighthouse turns like a slow eye. Below, the sea throws itself at the rocks as if it wants the city back.",
        "Calder holds the boat in the lee and does not pretend this is only another job. If Thorne lights the signal, the fleet comes, and Brinehollow burns clean.",
        "The Void Stranger is almost kind. They say the mark on your hand was never a brand of guilt. It was a door. You may close it, or walk through.",
        "High Inquisitor Thorne waits at the lamp gallery. End him, or leave him alive in a tower that can no longer speak."
      ],
      afterGhost: [
        "Dawn finds the rooftops wet and quiet. You leave no parade of corpses behind you, only locked doors and sleeping men.",
        "Calder rows without speaking. The Void Stranger does not appear. For the first time since the magistrate died, the mark on your hand is only a mark.",
        "Brinehollow will tell this story badly. That is all right. The living get to keep their mornings."
      ],
      afterChaos: [
        "The city burns in patches, and the rats come up from the drains to finish what the knives began.",
        "You stand on a roof and watch the harbor glow. No one will frame you again. No one will forget you either.",
        "Calder's boat is a small dark shape on a red sea. He does not wave. The Void Stranger smiles as if this was always the easier road."
      ]
    }
  ];

  var HELP = [
    "Ashmark is a turn-based stealth puzzle. Plan two actions, then tap END TURN and watch the guards.",
    "Tap a glowing tile to walk. Tap a power or tool, then tap a target tile. UNDO rewinds this turn. PREVIEW shows where guards will step next.",
    "Yellow cones are vision. Walls and crates block sight. Shadows shorten it. Lamps make you easier to see. Shoot a lamp or stand beside it to snuff it.",
    "Guards go from calm, to a question mark, to an alert mark. Noise and bodies draw them. Alert guards ring bells and hunt you. If an alert guard stands beside you, you are caught.",
    "Shadowstep jumps to a seen tile. Darkvision shows every guard and route. Later, Possession lets you wear a rat or a guard, and Bend Time makes the watch skip a turn.",
    "Sleep darts drop a guard quietly. Bolts and the blade kill, and killing raises Chaos. A bottle draws eyes. A spring razor punishes a patrol step.",
    "From behind or from a ledge above, Choke knocks out, Blade kills. Carry bodies to crates, closets, or dumpsters.",
    "Each target can die, or be removed another way. Read notes. Low Chaos leaves the city quieter. High Chaos fills later streets with more watchmen and a darker ending."
  ];

  var api = { LEVELS: LEVELS, HELP: HELP };
  root.AshmarkLevels = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
