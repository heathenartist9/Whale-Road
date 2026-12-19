/* The Oath-Ring — handcrafted CYOA graph. All links are node ids. */
(function (root) {
  const ITEMS = {
    oathRing: "Oath-ring",
    chippedAxe: "Chipped axe",
    ravenToken: "Raven's token",
    wound: "A wound",
    trueName: "The dead man's name",
    mountainAid: "Mountain spears",
  };

  const ENDINGS = {
    end_drown: {
      kind: "death",
      title: "Taken by the Gale",
      banner: "THE NORTH SEA KEEPS YOU",
      epitaph: "The whale-road opened. Salt filled the boast. No skald found the body, only a broken oar and a name the gulls would not keep.",
    },
    end_shieldwall: {
      kind: "death",
      title: "Fallen in the Shield-Wall",
      banner: "THE LINE DID NOT HOLD",
      epitaph: "Shield to shield they stood, and the stones drank. Your name was spoken once, then the next spear arrived, and the saga moved on without you.",
    },
    end_freeze: {
      kind: "death",
      title: "Frozen on the Ridge",
      banner: "THE MOUNTAIN TAKES ITS TITHE",
      epitaph: "Snow wrote over your tracks. In spring a herder found a cloak, an arm-ring, and a silence that had finished its work.",
    },
    end_betray: {
      kind: "death",
      title: "Betrayed in the Mead-Hall",
      banner: "GUEST-PEACE WAS A KNIFE",
      epitaph: "The horn was sweet. The benches rose. In a jarl's hall the oldest law is hospitality, and someone had already sold it.",
    },
    end_draugr: {
      kind: "death",
      title: "Dragged into the Barrow",
      banner: "THE DEAD DO NOT SHARE",
      epitaph: "Grave-silver shone. Cold hands closed. The mound sighed shut, and Saltvik learned not to whistle after dark.",
    },
    end_wolf: {
      kind: "death",
      title: "Taken by Birch-Wolves",
      banner: "THE WOOD WAS HUNGRIER",
      epitaph: "Yellow eyes in the birch. Breath like winter. The ravens came after, tidy as clerks, and left the snow written in red.",
    },
    end_valhalla: {
      kind: "glory",
      title: "Chosen for Valhalla",
      banner: "THE VALKYRIE DESCENDS",
      epitaph: "You fell with the jarl's work unfinished and your axe still singing. A rider of the slain took the name you had earned, and the hall of spears made room.",
    },
    end_survive: {
      kind: "survive",
      title: "Hard-Won Survival",
      banner: "YOU COME HOME BREATHING",
      epitaph: "Not every saga needs a throne. You kept your breath, a few friends, and a story that does not lie about the cost.",
    },
    end_jarl: {
      kind: "victory",
      title: "Jarl of Saltvik",
      banner: "THE HIGH SEAT IS YOURS",
      epitaph: "The hird set the oath-ring's work in your keeping. Saltvik's fires burned for a living lord, and the fjord learned your steer.",
    },
    end_legend: {
      kind: "victory",
      title: "A Name the Skalds Keep",
      banner: "LEGENDARY GLORY",
      epitaph: "Silver rang. Ravens approved. Children in other fjords will grow up under a story that began on the morning Hrothgar died.",
    },
    end_peace: {
      kind: "survive",
      title: "An Uneasy Peace",
      banner: "OATHS, THEN SILENCE",
      epitaph: "No hall burned that night. Hostages sat the bench. Peace in the north is a shield leaned by the door: useful, and never asleep.",
    },
    end_seaking: {
      kind: "survive",
      title: "Sea-King of the Skerries",
      banner: "THE STORM DID NOT FINISH YOU",
      epitaph: "You came off the whale-road with salt in the teeth and a crew that would follow a harder wind. Home was a fire you could see, not a chain.",
    },
  };

  const nodes = {
    dawn: {
      kicker: "Saltvik · Grey dawn",
      title: "The High Seat Is Quiet",
      scene: "dawn",
      paragraphs: [
        "Grey light finds Saltvik before the fire does. Jarl Hrothgar sits the high seat as if he only slept, but the oath-ring on his arm is dark with blood, and the hall-door still bangs in the wind. A raven watches from the beam. The hird waits to see what you will become.",
      ],
      choices: [
        { label: "Take the oath-ring and swear vengeance", to: "oath", set: { oathRing: true } },
        { label: "Take Hrothgar's chipped axe from the bench", to: "axe", set: { chippedAxe: true } },
        { label: "Follow the raven down to the fjord", to: "raven", set: { ravenToken: true } },
        { label: "Ask the skald what his eyes saw", to: "skald" },
      ],
    },

    oath: {
      kicker: "The hall · An oath spoken",
      title: "Silver That Remembers",
      scene: "oath",
      paragraphs: [
        "The ring is heavier than silver. When you close your fist around it, the hall kneels without being told. Across the fjord, Ravenstead's smoke climbs as if Jarl Skarde already knows the old man is dead.",
        "An oath is a road. You can take it by sea, by counsel, or by the mountain track where other jarls still keep spears.",
      ],
      choices: [
        { label: "Launch the longships for Ravenstead", to: "fjord_sail" },
        { label: "Seek the völva in the birch wood first", to: "volva" },
        { label: "Send riders over the mountain for spears", to: "riders" },
      ],
    },

    axe: {
      kicker: "The hall · Iron chosen",
      title: "The Haft Still Remembers",
      scene: "axe",
      paragraphs: [
        "Hrothgar's axe is chipped where it met a shield-rim last summer. The haft still holds the shape of his hand. Taking it is not an oath, but every eye in Saltvik treats it as one.",
      ],
      choices: [
        { label: "Hunt the killers through the night wood", to: "hunt" },
        { label: "Challenge the hall to name the knife", to: "challenge" },
        { label: "Take a boat alone onto the whale-road", to: "lone_sea" },
      ],
    },

    raven: {
      kicker: "The fjord · A black omen",
      title: "The Bird Looks Back",
      scene: "raven",
      paragraphs: [
        "The raven drops from the beam and flies the hall-door. You follow it down to the fjord, where the tide is thinking about leaving. It lands on a dragon-prow and looks back at you, black as a closed eye.",
        "A feather sticks to your cloak. The crew pretend not to see it. Odin's birds do not waste journeys.",
      ],
      choices: [
        { label: "Board the nearest ship; the raven flies seaward", to: "raven_ship" },
        { label: "Wait for the tide as the bird waits", to: "tide" },
        { label: "Follow it inland, toward the birch wood", to: "volva" },
      ],
    },

    skald: {
      kicker: "The hall · A witness who sings",
      title: "Eirik's Unstrung Harp",
      scene: "skald",
      paragraphs: [
        "Eirik the skald has not slept. Mead has dried on his beard, and his harp is unstrung. \"I sang until the lamps failed,\" he says. \"When I woke, the jarl was quiet, and someone had washed their hands in the ale-vat.\"",
      ],
      choices: [
        { label: "Believe him: Skarde paid for the knife", to: "believe" },
        { label: "Accuse the skald of selling the song", to: "accuse" },
        { label: "Ask who else stood the hall that night", to: "witness" },
      ],
    },

    fjord_sail: {
      kicker: "The whale-road · Oars out",
      title: "Smoke Across the Water",
      scene: "fjord_sail",
      paragraphs: [
        "Saltvik's longships take the fjord in a line of wet oars. The wind is rising out of the north, and a dark sail sits on the horizon like a closed fist. Ravenstead's hall-smoke leans the same way.",
      ],
      choices: [
        { label: "Close with the dark sail", to: "dark_sail" },
        { label: "Hug the skerries and land unseen", to: "skerries" },
        { label: "Run for open sea to outflank the hall", to: "open_sea" },
      ],
    },

    volva: {
      kicker: "Birch wood · Seiðr smoke",
      title: "The Völva's Fire",
      scene: "volva",
      paragraphs: [
        "She sits where the birches lean together, a small fire, a staff wound with yarn. \"Hrothgar was not killed for silver,\" she says. \"He was killed so a hungrier hall could drink from your fjord. The dead already know the killer's road.\"",
      ],
      choices: [
        { label: "Ask her to read the raven-omen", to: "wood_omen" },
        { label: "Go to the barrow she will not name", to: "barrow_mouth" },
        { label: "Return and call a feast to draw the traitor", to: "feast" },
      ],
    },

    riders: {
      kicker: "The inland track · Breath in the cold",
      title: "Spears Beyond the Pass",
      scene: "riders",
      paragraphs: [
        "The mountain jarl, Haki, keeps a hall of turf and old grudges. His riders can reach Saltvik in two days if the ridge allows it. Wolves have been writing their names on the snow.",
      ],
      choices: [
        { label: "Ride with them to Haki's camp", to: "mountain_camp" },
        { label: "Turn back when the wolves begin to howl", to: "night_wolves" },
        { label: "Press on alone as dusk takes the ridge", to: "ridge" },
      ],
    },

    hunt: {
      kicker: "Night wood · Blood on birch",
      title: "A Trail That Does Not Hurry",
      scene: "hunt",
      paragraphs: [
        "The killers left the hall by the kitchen door. In the birch wood the snow holds a print, then another, then a smear where someone knelt. Farther on, the earth itself looks recently troubled.",
      ],
      choices: [
        { label: "Follow the blood deeper into the wood", to: "night_wolves" },
        { label: "Take the fresh-dug path toward a barrow", to: "barrow_mouth" },
        { label: "Drag a wounded man back to the hall", to: "hall_blood" },
      ],
    },

    challenge: {
      kicker: "The hall · Axes on benches",
      title: "Name the Knife",
      scene: "challenge",
      paragraphs: [
        "You set Hrothgar's axe across the high seat and tell the hall to speak. Benches creak. Someone laughs too late. Guest-cups sit untouched, which is its own kind of confession.",
      ],
      choices: [
        { label: "Follow the blood they tried to wash away", to: "hall_blood" },
        { label: "Call a feast and watch who will not drink", to: "feast" },
        { label: "Name the skald as the knife", to: "accuse" },
      ],
    },

    lone_sea: {
      kicker: "A single boat · The fjord mouth",
      title: "No Crew but the Wind",
      scene: "lone_sea",
      paragraphs: [
        "The boat is small enough to hide and small enough to die in. Saltvik shrinks to a smear of smoke. Ahead, skerries break the swell, and farther out the weather is building a wall.",
      ],
      choices: [
        { label: "Keep to the skerries", to: "skerries" },
        { label: "Drive into the rising weather", to: "gale" },
        { label: "Hail the distant dark sail", to: "dark_sail" },
      ],
    },

    raven_ship: {
      kicker: "Longship · The omen aboard",
      title: "A Bird on the Prow",
      scene: "raven_ship",
      paragraphs: [
        "The raven rides the dragon-head as if it paid for the passage. The crew row quieter. Out past the fjord mouth the sea is the color of a whetstone, and something with a dark sail is already using it.",
      ],
      choices: [
        { label: "Take the steer and follow the bird seaward", to: "fjord_sail" },
        { label: "The raven turns toward the dark sail", to: "dark_sail" },
        { label: "Wait; the bird wants the tide", to: "tide" },
      ],
    },

    tide: {
      kicker: "The strand · Ebb water",
      title: "The Sea Pulls Its Breath",
      scene: "tide",
      paragraphs: [
        "You wait. The tide leaves a road of wet stones and bladderwrack. Ravenstead's beach will be reachable by dusk if the wind does not change its mind. The raven has not moved.",
      ],
      choices: [
        { label: "Launch on the ebb toward the skerries", to: "skerries" },
        { label: "Beach-run the longship onto Ravenstead's strand", to: "beach_land" },
        { label: "The weather turns; reef and wait", to: "gale" },
      ],
    },

    believe: {
      kicker: "The hall · A name given",
      title: "Skarde's Shadow",
      scene: "believe",
      paragraphs: [
        "Eirik says the silver came from Ravenstead, wrapped in a scrap of sailcloth. Whether he is true or merely useful, the name is now in the hall. Men look at their spears. Spears look back.",
      ],
      choices: [
        { label: "Sail on Skarde at once", to: "fjord_sail" },
        { label: "Invite Skarde to a guest-feast and test him", to: "feast" },
        { label: "Seek mountain allies before steel is drawn", to: "riders" },
      ],
    },

    accuse: {
      kicker: "The hall · A skald accused",
      title: "The Song Turns",
      scene: "accuse",
      paragraphs: [
        "You name Eirik. His face does not break; it empties. \"If I wanted the high seat,\" he says, \"I would have sung you into giving it.\" Behind him, a cup-bearer slips toward the passage.",
      ],
      choices: [
        { label: "Drag the skald before the hird", to: "hall_blood" },
        { label: "Drink with him to loosen his tongue", to: "mead_poison" },
        { label: "Follow the cup-bearer when he leaves", to: "traitor" },
      ],
    },

    witness: {
      kicker: "The hall · Three mouths",
      title: "Who Stood the Door",
      scene: "witness",
      paragraphs: [
        "The thrall who poured the mead will not meet your eye. The door-warden has a cut he says came from firewood. The benches remember more than they volunteer. Night is already leaning on the smoke-hole.",
      ],
      choices: [
        { label: "Follow the thrall who poured the mead", to: "traitor" },
        { label: "Question the shield-bearer who stood the door", to: "hall_blood" },
        { label: "Call everyone to the feast and watch", to: "feast" },
      ],
    },

    dark_sail: {
      kicker: "Open water · Shields on the rail",
      title: "Skarde's Snekkja",
      scene: "dark_sail",
      paragraphs: [
        "The dark sail belongs to a lean warship with too many spears and not enough cargo. A man in a wolf-cloak lifts a horn: Skarde himself, or a captain wearing his arrogance. The sea between you is a short, ugly field.",
      ],
      choices: [
        { label: "Close and board them", to: "board_fight" },
        { label: "Offer parley under a white shield", to: "parley_sea" },
        { label: "Shear away as the swell rises", to: "gale" },
      ],
    },

    skerries: {
      kicker: "Black rocks · Barking seals",
      title: "A Hidden Road of Stone",
      scene: "skerries",
      paragraphs: [
        "The skerries take the wind and give you cover. Seals watch like bored gods. From here Ravenstead's beach is a dark crescent, and a fishing boat is picking its way home with news, or with spies.",
      ],
      choices: [
        { label: "Land on Ravenstead's beach at dusk", to: "beach_land" },
        { label: "Hail the fishing boat for news", to: "parley_sea" },
        { label: "The wind rises; run for open water", to: "gale" },
      ],
    },

    open_sea: {
      kicker: "The North Sea · No land in sight",
      title: "The Whale-Road Widens",
      scene: "open_sea",
      paragraphs: [
        "Land becomes a rumor. The swell lengthens. Your ship is a small argument against a very large god. Far off, a sail appears and vanishes, as if the sea were practicing hiding things.",
      ],
      choices: [
        { label: "Hold course through the building swell", to: "gale" },
        { label: "Climb to reef the sail yourself", to: "storm_mast" },
        { label: "Turn to meet the distant sail", to: "dark_sail" },
      ],
    },

    wood_omen: {
      kicker: "Birch wood · Yarn and ash",
      title: "What the Fire Showed",
      scene: "wood_omen",
      paragraphs: [
        "The völva drops a raven-feather into the flames. It does not burn at once. \"The living killer drinks in a hall,\" she says. \"The dead killer waits under a mound. Choose which truth you can survive.\"",
      ],
      choices: [
        { label: "Go to the barrow she points toward", to: "barrow_mouth" },
        { label: "Hunt the wood for the living killer", to: "hunt" },
        { label: "Carry her warning back to the hall", to: "feast" },
      ],
    },

    barrow_mouth: {
      kicker: "The mound · Earth that remembers",
      title: "A Door of Turf and Stone",
      scene: "barrow_mouth",
      paragraphs: [
        "The barrow sits above the fjord like a sleeping shoulder. Someone has opened the mouth recently: turf rolled back, a smell of wet iron and old cloth. Runes on the lintel shine faintly, as if they have been waiting for a reader.",
      ],
      choices: [
        { label: "Enter with a torch", to: "barrow_deep" },
        { label: "Flee when the earth sighs", to: "night_wolves" },
        { label: "Leave silver and seek the völva's meaning", to: "wood_omen" },
      ],
    },

    mountain_camp: {
      kicker: "High camp · Turf smoke",
      title: "Haki's Cold Welcome",
      scene: "mountain_camp",
      paragraphs: [
        "Jarl Haki's camp is a ring of hides and stubborn fire. He hears of Hrothgar and does not pretend grief. \"Spears cost,\" he says. \"So does crossing my ridge in this weather. Choose which price you can pay.\"",
      ],
      choices: [
        { label: "Climb the ridge at first light", to: "ridge" },
        { label: "Take the ice-stair the herders use", to: "ice_choice" },
        { label: "Stand watch; wolves are close", to: "wolf_fight" },
      ],
    },

    night_wolves: {
      kicker: "Birch wood · Yellow eyes",
      title: "The Pack Writes a Circle",
      scene: "night_wolves",
      paragraphs: [
        "The howl starts far and ends near. Birch trunks become bars. Breath smokes. Somewhere behind you the hall-lights of Saltvik are a rumor, and ahead the snow is clean except for prints that are not human.",
      ],
      choices: [
        { label: "Stand and meet the pack", to: "wolf_fight" },
        { label: "Climb a birch and wait them out", to: "wolf_fight", set: { wound: true } },
        { label: "Run for the hall lights", to: "hall_blood" },
      ],
    },

    hall_blood: {
      kicker: "Saltvik hall · Washed boards",
      title: "What the Ale-Vat Hid",
      scene: "hall_blood",
      paragraphs: [
        "The wounded man, or the door-warden, talks because pain is a better skald than fear. Blood leads to the store-passage, where a guest-cup lies cracked. Someone in this hall opened the door from inside.",
      ],
      choices: [
        { label: "Follow the blood trail to the passage", to: "traitor" },
        { label: "Wash the high seat and call a feast", to: "feast" },
        { label: "Challenge the hall again, louder", to: "challenge" },
      ],
    },

    feast: {
      kicker: "Mead-hall · Fire and suspicion",
      title: "The Welcome Horn",
      scene: "feast",
      paragraphs: [
        "The hall fills with meat-smoke and careful laughter. Skarde's people, or Saltvik's own, sit where they can see the door. A horn is carried toward you on a tray of polished wood. Hospitality is a law. So is murder.",
      ],
      choices: [
        { label: "Drink the welcome horn", to: "mead_poison" },
        { label: "Spill the horn and watch the benches", to: "hall_knives" },
        { label: "Leave the feast and follow the cup-bearer", to: "traitor" },
      ],
    },

    board_fight: {
      kicker: "Warship deck · Salt and iron",
      title: "Hooks in the Gunwale",
      scene: "board_fight",
      paragraphs: [
        "Grapples bite. The fight becomes a crowded room that happens to be floating. Shields slam. A man goes overboard without a sound the sea bothers to keep. Through the press you see the wolf-cloak, still standing.",
      ],
      choices: [
        { label: "Drive through the press at Skarde", to: "skarde_deck" },
        { label: "Lock shields; the fight will spill to shore", to: "shield_wall" },
        { label: "Cut free and run before the weather", to: "gale" },
      ],
    },

    parley_sea: {
      kicker: "Between ships · A white shield",
      title: "Words Across Wet Wood",
      scene: "parley_sea",
      paragraphs: [
        "You raise the white shield. Skarde's captain smiles with half his mouth. \"Guest-peace in my jarl's hall,\" he calls. \"Or blood on this water. The sea does not care which you pick.\" Behind him, spears stay ready.",
      ],
      choices: [
        { label: "Accept guest-peace and go to his hall", to: "feast" },
        { label: "It is a trick; close and fight", to: "board_fight" },
        { label: "Break off toward the skerries", to: "skerries" },
      ],
    },

    beach_land: {
      kicker: "Ravenstead strand · Wet stones",
      title: "Keels on a Hostile Beach",
      scene: "beach_land",
      paragraphs: [
        "The longship grinds onto Ravenstead's stones. Above the beach, a shield-wall is already forming, painted lime and red. Inland, the hall-door glows. To the side, a goat-path climbs toward the rear of the buildings.",
      ],
      choices: [
        { label: "Form the shield-wall on the stones", to: "shield_wall" },
        { label: "Send a herald and ask for guest-right", to: "feast" },
        { label: "Slip inland toward the hall's rear", to: "traitor" },
      ],
    },

    gale: {
      kicker: "North Sea · A black gale",
      title: "The Sky Falls Sideways",
      scene: "gale",
      paragraphs: [
        "The gale arrives like a thrown door. Waves come aboard as if they paid fare. The mast complains in a voice older than the ship. Somewhere a man is praying to Njord; somewhere another is praying to anyone.",
      ],
      choices: [
        { label: "Lash yourself to the mast and hold", to: "storm_mast" },
        { label: "Cut the sail and run under bare poles", to: "storm_mast", set: { wound: true } },
        {
          label: "Trust the steer to Njord and the raven's luck",
          to: "storm_mast",
          require: { ravenToken: true },
        },
        {
          label: "Trust the steer to Njord alone",
          to: "end_drown",
          unless: { ravenToken: true },
        },
      ],
    },

    barrow_deep: {
      kicker: "Inside the mound · Torch and cold",
      title: "Grave-Goods and a Seated King",
      scene: "barrow_deep",
      paragraphs: [
        "The chamber is larger than the mound promised. A dead man sits a driftwood throne, rings on his arms, a sword across his knees. Grave-silver shines like a dare. The runes on the walls are not sleeping.",
        "The völva's warning sits in your mouth: the dead know the killer's road. They may also want a toll.",
      ],
      choices: [
        { label: "Speak, and ask the dead for the killer's name", to: "draugr_rise" },
        { label: "Take the grave-silver", to: "end_draugr" },
        {
          label: "Offer Hrothgar's chipped axe as guest-gift",
          to: "draugr_rise",
          require: { chippedAxe: true },
          set: { trueName: true },
        },
        { label: "Back out while the runes still glow", to: "barrow_mouth" },
      ],
    },

    ridge: {
      kicker: "Mountain ridge · White weather",
      title: "The Path Becomes a Guess",
      scene: "ridge",
      paragraphs: [
        "The ridge is a knife with snow on it. Wind erases the track as fast as you make it. Below, the fjord is a dark thread. Ahead, the whiteout is a wall that does not care about oaths.",
      ],
      choices: [
        {
          label: "Follow the raven's cry through the whiteout",
          to: "ice_choice",
          require: { ravenToken: true },
        },
        {
          label: "Press on through the whiteout",
          to: "end_freeze",
          unless: { ravenToken: true },
        },
        { label: "Turn back toward the camp", to: "mountain_camp" },
        { label: "Take the lee path to the ice-stair", to: "ice_choice" },
      ],
    },

    wolf_fight: {
      kicker: "Snow and birch · The pack closes",
      title: "Teeth in the Torchlight",
      scene: "wolf_fight",
      paragraphs: [
        "The lead wolf is pale as dirty snow and patient as hunger. The others fan out. Fire helps. Iron helps more. Running helps the wolves.",
      ],
      choices: [
        {
          label: "Meet the lead wolf with Hrothgar's axe",
          to: "mountain_camp",
          require: { chippedAxe: true },
          set: { mountainAid: true },
        },
        {
          label: "Meet the lead wolf with a belt-knife",
          to: "end_wolf",
          unless: { chippedAxe: true },
        },
        { label: "Drive them off with firebrands and shouting", to: "mountain_camp" },
        { label: "Break and run into the dark", to: "end_wolf" },
      ],
    },

    traitor: {
      kicker: "Hall passage · A door ajar",
      title: "The Cup-Bearer's Road",
      scene: "traitor",
      paragraphs: [
        "The passage smells of spilled mead and wet wool. The cup-bearer is there, and not alone: a knife, a purse of Ravenstead silver, a face that has practiced innocence. Behind you, the feast is still laughing.",
      ],
      choices: [
        { label: "Confront them in the passage", to: "hall_knives" },
        { label: "Let them think you unknowing", to: "mead_poison" },
        { label: "Go alone into the dark storehouse", to: "end_betray" },
      ],
    },

    mead_poison: {
      kicker: "The feast · A horn in your hand",
      title: "Sweet Mead, Bitter Law",
      scene: "mead_poison",
      paragraphs: [
        "The horn is warm. The hall watches without seeming to. Somewhere a harp starts and stops. If this is guest-peace, it has a taste. If it is murder, it has already been poured.",
      ],
      choices: [
        { label: "Drain the horn", to: "end_betray" },
        { label: "Pretend to drink, then watch the benches rise", to: "hall_knives" },
        { label: "Dash the horn into the fire", to: "traitor" },
      ],
    },

    skarde_deck: {
      kicker: "Enemy deck · The wolf-cloak",
      title: "Face to Face with Skarde",
      scene: "skarde_deck",
      paragraphs: [
        "Skarde is younger than the stories and meaner than the smile. Blood stripes his cheek. \"Hrothgar was old,\" he says. \"Fjords belong to the living.\" Behind him the sea waits to judge whoever falls.",
      ],
      choices: [
        {
          label: "Strike for the throat, oath-ring on your arm",
          to: "end_legend",
          require: { oathRing: true },
        },
        {
          label: "Strike for the throat",
          to: "end_valhalla",
          unless: { oathRing: true },
        },
        { label: "Demand he name the hall-killer", to: "traitor" },
        { label: "Spare him as a hostage for peace", to: "end_peace" },
      ],
    },

    shield_wall: {
      kicker: "Rocky beach · Lime and red",
      title: "The Wall of Shields",
      scene: "shield_wall",
      paragraphs: [
        "Shields overlap until the beach becomes a wooden cliff with eyes. Spears test the rims. The sea hisses at your backs. This is the old arithmetic: hold, or become a story told by the other side.",
      ],
      choices: [
        {
          label: "Hold the center with Hrothgar's axe",
          to: "end_jarl",
          require: { chippedAxe: true },
        },
        {
          label: "Hold the center with a borrowed shield",
          to: "end_shieldwall",
          unless: { chippedAxe: true },
        },
        { label: "Charge the enemy jarl and spend your life well", to: "end_valhalla" },
        {
          label: "Call the hird by the oath-ring and break their line",
          to: "end_legend",
          require: { oathRing: true },
        },
        {
          label: "Give ground to the boats and live",
          to: "end_survive",
          unless: { oathRing: true },
        },
      ],
    },

    storm_mast: {
      kicker: "The mast · Gale-lashed",
      title: "Rope, Salt, and a Breaking Sky",
      scene: "storm_mast",
      paragraphs: [
        "You are a knot on a spar. The sail, or what remains of it, cracks like a whip. Through spray you glimpse skerries, or think you do. The ship is still a ship. That is not nothing.",
      ],
      choices: [
        { label: "Hold until the gale breaks", to: "end_seaking" },
        { label: "Leap for the rocks when the mast cracks", to: "end_drown" },
        { label: "Steer for any fire on a hostile shore", to: "beach_land" },
      ],
    },

    draugr_rise: {
      kicker: "The barrow · The dead stand",
      title: "The King Leaves His Throne",
      scene: "draugr_rise",
      paragraphs: [
        "The seated dead opens eyes like wet stones. Grave-cold fills the chamber. \"You want a name,\" it says, voice like turf tearing. \"Names cost. Silver costs more. Leaving costs most of all.\"",
      ],
      choices: [
        {
          label: "Fight it with axe or oath-iron",
          to: "end_legend",
          requireAny: ["chippedAxe", "oathRing"],
          set: { trueName: true },
        },
        {
          label: "Fight it with only a torch and nerve",
          to: "end_draugr",
          unlessAny: ["chippedAxe", "oathRing"],
        },
        {
          label: "Give it the oath-ring for the killer's name",
          to: "feast",
          require: { oathRing: true },
          clear: { oathRing: true },
          set: { trueName: true },
        },
        { label: "Run for the barrow mouth", to: "end_draugr" },
      ],
    },

    ice_choice: {
      kicker: "Ice-stair · A blue drop",
      title: "The Herders' Dangerous Kindness",
      scene: "ice_choice",
      paragraphs: [
        "The ice-stair is a frozen waterfall the herders cut with axes. One slip is a long conversation with the rocks. Above, Haki's smoke. Below, the fjord. The wind is deciding whether you are weather or meat.",
      ],
      choices: [
        {
          label: "Cross slowly, roped, and win Haki's spears",
          to: "end_jarl",
          set: { mountainAid: true },
        },
        { label: "Rush the ice before the light fails", to: "end_freeze" },
        { label: "Turn back to the ridge", to: "ridge" },
      ],
    },

    hall_knives: {
      kicker: "Mead-hall · Benches rising",
      title: "Guest-Peace Breaks",
      scene: "hall_knives",
      paragraphs: [
        "The benches go over. Knives appear where hospitality should have been. The fire throws every face into a mask. This is the moment halls become battlefields, and guests become meat.",
      ],
      choices: [
        { label: "Trust the guest-cup even now", to: "end_betray" },
        {
          label: "Draw steel; the chipped axe knows this work",
          to: "end_jarl",
          require: { chippedAxe: true },
        },
        {
          label: "Draw steel with a feast-knife",
          to: "end_betray",
          unless: { chippedAxe: true },
        },
        {
          label: "Raise the oath-ring; some of the hird remember",
          to: "end_peace",
          require: { oathRing: true },
        },
      ],
    },
  };

  // Ending pages: prose + illustration; UI supplies rewind / new saga.
  const endingPages = {
    end_drown: {
      kicker: "The North Sea",
      title: "The Gale Collects Its Due",
      scene: "end_drown",
      ending: "end_drown",
      paragraphs: [
        "The wave does not look personal. It takes the steer, the breath, and then the sky. Cold closes over the boast you were still making. Down here the whale-road is only dark, and Ran's hall has room.",
      ],
    },
    end_shieldwall: {
      kicker: "Ravenstead strand",
      title: "A Gap in the Lime-Wood",
      scene: "end_shieldwall",
      ending: "end_shieldwall",
      paragraphs: [
        "The shield-rim jumps. A spear finds the place your neighbor's shield should have been. The beach comes up hard. Above you the wall closes again, because walls do that, and the saga does not wait for the fallen to finish falling.",
      ],
    },
    end_freeze: {
      kicker: "The high ridge",
      title: "Snow Writes Over the Track",
      scene: "end_freeze",
      ending: "end_freeze",
      paragraphs: [
        "The cold stops hurting, which is the last kindness it has. You sit because standing has become a rumor. The ridge keeps its white counsel. Somewhere below, a fire is burning for people who turned back.",
      ],
    },
    end_betray: {
      kicker: "A jarl's hall",
      title: "The Horn Was the Knife",
      scene: "end_betray",
      ending: "end_betray",
      paragraphs: [
        "The mead is sweet, then wrong. Benches scrape. A smile you trusted becomes a stranger's. Guest-peace, that oldest northern law, has been sold for a purse of foreign silver, and you are the receipt.",
      ],
    },
    end_draugr: {
      kicker: "The burial mound",
      title: "Cold Hands, Older Hunger",
      scene: "end_draugr",
      ending: "end_draugr",
      paragraphs: [
        "The draugr does not hurry. Dead things rarely need to. Its grip is grave-earth and iron. The runes flare once, as if embarrassed, and the mound takes back what the living were foolish enough to bring inside.",
      ],
    },
    end_wolf: {
      kicker: "The birch wood",
      title: "Yellow Eyes, Then Dark",
      scene: "end_wolf",
      ending: "end_wolf",
      paragraphs: [
        "The pack does not hate you. Hate would be warmer. They work like winter works: patient, thorough, without a speech. Birch branches tick. When the ravens come, they come as clerks to a finished account.",
      ],
    },
    end_valhalla: {
      kicker: "The battlefield",
      title: "A Rider of the Slain",
      scene: "end_valhalla",
      ending: "end_valhalla",
      paragraphs: [
        "You fall facing the work. The noise goes far away. Then a horse of pale fire, a woman in mail with a spear like dawn, and a hand that does not ask whether you are ready. Valhalla is not comfort. It is a hall that keeps its promises.",
      ],
    },
    end_survive: {
      kicker: "Saltvik fjord",
      title: "Breath, Then Home",
      scene: "end_survive",
      ending: "end_survive",
      paragraphs: [
        "You come back with fewer boasts and more weather in the bones. Saltvik's smoke is ordinary and therefore holy. The high seat is still a problem for another day. Tonight it is enough that the living can count you among them.",
      ],
    },
    end_jarl: {
      kicker: "Saltvik hall",
      title: "The High Seat, Warm Again",
      scene: "end_jarl",
      ending: "end_jarl",
      paragraphs: [
        "The hird sets you where Hrothgar sat. The oath-work is not finished, but it has a keeper. Outside, the fjord takes the evening as it always has. Inside, men who doubted you now wait to hear what kind of jarl you will be.",
      ],
    },
    end_legend: {
      kicker: "The whale-road and the hall",
      title: "A Name That Travels",
      scene: "end_legend",
      ending: "end_legend",
      paragraphs: [
        "Skalds are already arguing about the order of the deeds. Silver rings change arms. Ravens approve in their unhelpful way. You have become the kind of story other fjords tell when the fire is high and the young want a road.",
      ],
    },
    end_peace: {
      kicker: "Two halls, one fjord",
      title: "Hostages and Hard Bread",
      scene: "end_peace",
      ending: "end_peace",
      paragraphs: [
        "No hall burns. That is not nothing. Hostages share benches and watch each other's hands. Peace in the north is a shield leaned by the door: useful, heavy, and never truly asleep.",
      ],
    },
    end_seaking: {
      kicker: "The skerries at dawn",
      title: "What the Storm Could Not Finish",
      scene: "end_seaking",
      ending: "end_seaking",
      paragraphs: [
        "Morning finds you on black rock with salt in the teeth and a crew that will follow a harder wind. Home is a fire you can see from the water. The whale-road has not killed you. It has hired you.",
      ],
    },
  };

  Object.assign(nodes, endingPages);

  root.SAGA_STORY = {
    title: "The Oath-Ring",
    start: "dawn",
    items: ITEMS,
    endings: ENDINGS,
    nodes: nodes,
  };
})(window);
