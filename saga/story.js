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
        "The hall smells of peat smoke, wet wool, and the iron-sweet stink of a throat opened in the night. Jarl Hrothgar sits the high seat as if sleep had merely forgotten to leave him. His beard is white with ash. His eyes are not closed so much as emptied. On his right arm the oath-ring still gleams, dark where blood has dried into the twist of the silver.",
        "No one has washed him. No one has dared. The hird stands in two ranks along the carved posts, mail dull, breath smoking in the cold that comes through the open door. A raven sits on the beam above the smoke-hole and watches the room the way a creditor watches a debtor. Outside, the fjord is the color of a whetstone. Across the water, Ravenstead's smoke climbs as if Jarl Skarde already knows the old man is dead.",
        "\"He was alive at the third watch,\" mutters the door-warden, and then stops, because saying it aloud makes it worse. Someone has washed their hands in the ale-vat. The water there is pink. The benches remember more than they will volunteer.",
        "You are close enough to the high seat to smell the wound. The hall is waiting to see whether you will become a knife, an oath, an omen, or a question. In the north, those are the only roads that matter.",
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
        "The ring is heavier than silver has any right to be. When you close your fist around it, the dried blood cracks against your palm. The hall does not cheer. Men kneel because an oath is a kind of weather: once it arrives, you live inside it whether you like the sky or not.",
        "\"Say it where the dead can hear,\" says old Ketil, who has buried three jarls and trusts none of the living. You say it. Vengeance for Hrothgar. No guest-peace for the hand that opened him. The words taste of salt and old smoke. Across the fjord, a longship is already being dragged down the strand at Ravenstead. Someone there is not waiting for your grief to finish.",
        "An oath is a road with no inn at the end. You can take it by sea, where the whale-road keeps its own law. You can take it by counsel, into the birch wood where the völva sits with her yarn and her small fire. Or you can take it inland, over the mountain track, where Jarl Haki still keeps spears and sells them dear.",
        "The ring sits on your arm now. Every man in Saltvik can see it. That is the point. An oath spoken in private is only a wish. An oath spoken in a hall is a debt the living will collect, or die trying.",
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
        "Hrothgar's axe lies on the bench where he left it after the last feast, as if he meant to pick it up again before the night was done. The bit is chipped where it met a shield-rim last summer. The haft is dark with hand-oil and old blood that no one ever quite scrubbed out. When you lift it, the hall goes quieter than it did for the corpse.",
        "Taking the axe is not an oath. It is worse, in some ways. An oath can be argued. Iron in the hand is a sentence already half-carried out. Ketil looks at the weapon, then at you, and says, \"He killed a man with that for less than a stolen cow. Mind you do not become the kind of fool who swings first and asks the dead for permission after.\"",
        "The kitchen door is still unbarred. Snow outside holds prints that are already softening. Someone left in a hurry, and someone else may still be inside the hall, smiling into a cup. The axe wants work. The question is whether you hunt the living, force the hall to name the knife, or take a boat alone onto the whale-road and let the sea decide what kind of vengeance you are fit for.",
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
        "The raven drops from the beam and flies the hall-door as if it has been waiting for you to notice it. You follow because not following feels like refusing a summons. The path down to the fjord is slick with frost. Your breath smokes. Behind you the hall is a dark mouth; ahead, the water is black glass broken only by the tide's slow thought.",
        "The bird lands on a dragon-prow and looks back. One eye is a bead of wet jet. A feather sticks to your cloak when the wind turns. The crew on the strand pretend not to see it. Odin's birds do not waste journeys, and they do not comfort. They arrive when a road is about to cost someone a life.",
        "\"If you take that for luck, you are a fool,\" says a shipwright, not looking up from a seam. \"If you take it for a warning, you may still be a fool. Either way, the tide is thinking about leaving.\" The raven does not move. It is waiting to see whether you will board, wait, or follow it inland toward the birch wood where older powers keep their own counsel.",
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
        "Eirik the skald has not slept. Mead has dried in his beard like old honey. His harp lies unstrung across his knees, the wood split near the pegs as if someone gripped it too hard. When you crouch beside him, he smells of smoke and fear that has gone stale.",
        "\"I sang until the lamps failed,\" he says. His voice is hoarse, but it is still a skald's voice: trained to make a hall believe. \"When I woke, the jarl was quiet, and someone had washed their hands in the ale-vat. I saw a shape at the kitchen door. I did not see a face. A skald who invents a face is worse than a murderer, because the hall will hang the wrong man and call it justice.\"",
        "He glances toward the high seat, then away. \"There is silver in this, and not Saltvik silver. I found a scrap of sailcloth by the vat. Ravenstead weave. Or a clever man's idea of Ravenstead weave.\" He smiles without humor. \"Believe me, accuse me, or ask who else stood the hall. Any of those roads can end with a knife. The difference is whose.\"",
        "Around you the hird listens without seeming to. In a hall after a murder, every ear is a weapon.",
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
        "Saltvik's longships take the fjord in a line of wet oars. The water slaps the hulls with a sound like hands. Spray needles the face. Men row with their mouths shut, because talk on a war-road is a way of spending courage too early. The wind is rising out of the north, and it smells of ice and open sea.",
        "A dark sail sits on the horizon like a closed fist. It does not hurry. It does not need to. Ravenstead's hall-smoke leans the same way, a grey rope pulled taut between two shores that have smiled at each other for years and sharpened knives in private. \"That sail is Skarde's, or a man paid to look like him,\" says the steersman. \"Either way, it wants us to choose.\"",
        "You can close with the dark sail and make the fight honest. You can hug the skerries and land unseen, if the rocks and the seals allow it. Or you can run for open sea and try to outflank the hall, which is a proud plan and a good way to meet weather that does not care about oaths.",
        "Behind you, Saltvik shrinks to smoke and a dark hall-door. Ahead, the whale-road widens. Once the fjord mouth is behind you, there is no council left but the one in your own chest.",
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
        "The birch wood is quiet in the way that means something is listening. Snow crusts the roots. Your boots break through with a sound like small bones. She sits where the trees lean together, a woman in a dark hood and fur, a staff wound with yarn and old beads planted in the snow beside her. The fire is small and mean. It gives more smoke than comfort.",
        "\"Hrothgar was not killed for silver,\" she says, before you have finished standing. Her eyes are pale and unkind. \"Silver is what men say when they want a simple song. He was killed so a hungrier hall could drink from your fjord. The living killer will smile at a feast. The dead already know the killer's road, and they charge for the telling.\"",
        "She prods the fire. Sparks climb and die. \"You can ask me to read the omen you carry, if you carry one. You can go to the barrow I will not name, and pay the dead in person. Or you can go back and call a feast, and watch who will not drink. Feasts are where guest-peace goes to be murdered. I have buried enough fools to know.\"",
        "The wind moves through the birch like a hand through hair. Somewhere farther in, a branch ticks. She does not look toward it. \"Choose,\" she says. \"The north does not wait for a clean conscience.\"",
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
        "The inland track climbs out of the fjord country into a world of wind and thin snow. Your breath comes hard. The horses, if you have them, steam. If you do not, your legs learn the mountain's opinion of soft hall-folk. Jarl Haki keeps a hall of turf and old grudges beyond the pass. His riders can reach Saltvik in two days if the ridge allows it. The ridge does not often allow it.",
        "\"Haki will help if the price is right,\" says one of the Saltvik men who knows the road. \"He hated Hrothgar for a cattle-feud twenty winters old, and he hates Skarde for being younger and luckier. Hate is a kind of currency up here. Spend it carefully.\"",
        "Wolves have been writing their names on the snow. You see the prints: large, unhurried, circling the track as if the pack has already decided you are weather that might become meat. The light is going. Dusk on a mountain is not a color. It is a closing door.",
        "You can ride with the men to Haki's camp and bargain like a lord. You can turn back when the howling starts, and meet the wood on its own terms. Or you can press on alone as dusk takes the ridge, which is either courage or a story the wolves will finish.",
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
        "The killers left the hall by the kitchen door. That much the snow agrees on. In the birch wood the tracks are already softening, but blood keeps better than footprints. A drop on a root. A smear where someone knelt, perhaps to bind a cut, perhaps because the cold had already begun to take the fingers. The night smells of wet bark and iron.",
        "You move with the axe or the knife close, listening past your own breath. An owl does not call. That is wrong. Owls call when the wood is merely wood. Farther on, the earth itself looks recently troubled: turf cut, stones shifted, a path that does not belong to hunters. The barrow country begins where the birches thin and the fjord wind finds you again.",
        "Then you hear it: a wet cough, human. A man lies against a birch with a wound in his side and snow melting pink beneath him. He is not dressed like a stranger. He is dressed like Saltvik. \"Don't,\" he whispers, when you come close. \"They said the hall would thank us. They lied.\" His eyes slide toward the deeper dark, where something larger than a man has been waiting.",
        "You can follow the blood deeper, toward whatever is hunting the hunters. You can take the fresh-dug path toward the mound. Or you can drag the wounded man back to the hall and make him speak where fire and witnesses can hear.",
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
        "You set Hrothgar's axe across the high seat and tell the hall to speak. The iron looks small against the carved wood, and heavier than any crown. Benches creak. A child is sent out. The door is barred. Smoke hangs under the roof like a held breath.",
        "\"Name the knife,\" you say. No one does. Someone laughs, too late, and the laugh dies without help. Guest-cups sit untouched along the nearest bench. In a hall that has just lost its jarl, untouched drink is its own confession. Men look at their hands. Hands that washed in the ale-vat would still smell of it.",
        "Ketil stands. \"If you mean to accuse, accuse. If you mean to feast, feast. A hall that sits in silence after murder becomes a hall of accomplices.\" His voice is flat. He has seen this before, in other fjords, and the endings were rarely clean.",
        "You can follow the blood they tried to wash from the boards. You can call a feast and watch who will not drink. Or you can name the skald as the knife, and see whether the hall is hungry enough for a simple villain.",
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
        "The boat is small enough to hide and small enough to die in. You take it because a crowd is a kind of witness, and tonight you do not want witnesses. The oars bite. Salt spray stings the cuts on your hands. Saltvik shrinks to a smear of smoke and a hall that still holds a dead man.",
        "At the fjord mouth the swell lengthens. The boat lifts and drops with a sick patience. Ahead, skerries break the water like black teeth. Seals lift their heads and watch you pass, incurious as judges. Farther out, the weather is building a wall: a bruise of cloud, a whitening of the horizon, the first hard gust that makes the little mast complain.",
        "\"Alone is a kind of honesty,\" Hrothgar used to say, usually before doing something the hall would later call reckless. Alone also means no one to bail, no one to hold the steer if your arms fail, no one to pull you out if the sea decides you are cargo.",
        "You can keep to the skerries and use the rocks as cover. You can drive into the rising weather and trust your arms. Or you can hail the distant dark sail and find out whether the whale-road still recognizes a lone boat as a person, or only as prey.",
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
        "The raven rides the dragon-head as if it paid for the passage. No one tries to shoo it. The crew row quieter than usual, oars dipping in a rhythm that sounds like a held prayer. Wet wool steams. The fjord mouth opens ahead, and beyond it the sea is the color of a whetstone under a low sky.",
        "\"Birds don't steer ships,\" mutters a young oarsman, and then flinches when the raven turns its head toward him. The steersman spits over the side. \"No. But men who ignore them tend to meet rocks.\" Out past the skerries, something with a dark sail is already using the same water. It keeps its distance like a wolf keeping the edge of the firelight.",
        "The feather on your cloak stirs. The raven looks seaward, then toward the dark sail, then back at the tide-line as if the ebb itself were a message. Omens are not instructions. They are pressures. You still have to choose.",
        "You can take the steer and follow the bird into open water with the other ships. You can turn toward the dark sail and make the meeting early. Or you can wait, because the bird seems to want the tide, and the tide is the only clock the sea respects.",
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
        "You wait. Waiting is harder than rowing. The tide leaves a road of wet stones and bladderwrack, a brown shining path that will be gone when the water returns. Gulls pick at the weed. The raven has not moved from its watching place. The wind smells of coming rain.",
        "Ravenstead's beach will be reachable by dusk if the wind does not change its mind. From here you can see the dark crescent of their strand and, farther in, the smoke of a hall that has not yet decided whether you are guests or meat. A fishing boat works the nearer water, nets dripping, men who will sell news to whoever pays first.",
        "\"Ebb is for leaving,\" says the steersman. \"Flood is for arriving where you are not wanted. Choose which sin you prefer.\" He is not joking. In the north, timing is a weapon. A keel on the wrong tide is a gift to the men waiting with spears.",
        "You can launch on the ebb toward the skerries. You can beach-run the longship onto Ravenstead's strand and make the landing a fact. Or you can reef and wait, because the weather is turning, and the sea has begun to speak in a harder voice.",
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
        "Eirik says the silver came from Ravenstead, wrapped in a scrap of sailcloth. He lays the cloth on the bench. It is coarse, tar-dark, the weave tighter than Saltvik's. Whether he is true or merely useful, the name is now in the hall. Names, once spoken, become roads.",
        "Men look at their spears. Spears look back. A few of the younger hird want to launch at once and burn Skarde's hall before the story cools. Older men remember that Skarde has more ships, and that a feud begun on a skald's word can eat a fjord for a generation. \"If he paid for the knife,\" Ketil says, \"he will expect us to come angry and stupid. Angry is fine. Stupid is how halls die.\"",
        "You can sail on Skarde at once and let iron ask the questions. You can invite him to a guest-feast and test whether he will sit under your roof with clean hands. Or you can seek mountain allies first, because a jarl who fights alone is often a jarl who dies correctly and uselessly.",
        "The dead man on the high seat does not care which road you take. The living do. That is the uglier truth.",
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
        "You name Eirik. The hall takes the accusation the way a wound takes salt: a flinch, then heat. His face does not break. It empties. That is worse. A guilty man often performs. An innocent man, or a very good liar, goes still.",
        "\"If I wanted the high seat,\" he says, \"I would have sung you into giving it. I have no sons. I have no ship. I have a harp and a memory, and both are easier to kill than a jarl.\" Behind him, a cup-bearer slips toward the passage with a tray held too carefully. No one else seems to notice. Or everyone notices and decides not to.",
        "Ketil's hand rests on his knife. \"Careful,\" he tells you, not kindly. \"A hall that hangs a skald for a murder it cannot prove will hang the next man for less. And Skarde will laugh across the water.\"",
        "You can drag the skald before the hird and make the accusation public. You can drink with him and try to loosen his tongue with mead, which is either wisdom or a second murder waiting to happen. Or you can follow the cup-bearer when he leaves, because frightened servants often carry the truth in their feet.",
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
        "The thrall who poured the mead will not meet your eye. His hands are red from cold and washing. When you ask where he stood at the third watch, he says, \"By the vat, lord,\" and then, quieter, \"I heard the door. I did not look. Looking is how thralls die.\"",
        "The door-warden has a cut along his forearm that he says came from firewood. The cut is clean, the kind a knife makes when it is turned aside. He is a big man, ashamed of being hurt in his own hall. \"I stood the door,\" he says. \"Someone opened it from inside. I woke on the boards with my mouth full of blood. If you want a villain, look for the one who knew which bar to lift.\"",
        "The benches remember more than they volunteer. Night is already leaning on the smoke-hole. The fire pops. Somewhere a cup is set down too hard. In a hall after murder, silence is not peace. It is calculation.",
        "You can follow the thrall who poured the mead. You can question the shield-bearer who stood the door until pain or pride makes him useful. Or you can call everyone to the feast and watch, because people who will not drink under a dead jarl's roof are often the ones who already know how the night will end.",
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
        "The dark sail belongs to a lean warship with too many spears and not enough cargo. Shields hang along the rail, painted and scarred. The oars move like a single animal. Spray bursts white at the prow. The sea between you is a short, ugly field, and both crews know it.",
        "A man in a wolf-cloak lifts a horn. It may be Skarde himself, or a captain wearing his arrogance like a borrowed cloak. \"Saltvik!\" he calls, voice carrying over the slap of water. \"Your jarl is dead, and you come out like dogs after a scent. Turn back, and we can talk like neighbors. Come closer, and we will talk like wolves.\"",
        "Your steersman looks at you. The crew wait with that particular stillness that means they will obey, and remember. Boarding is honest and bloody. Parley is a white shield and a chance to be lied to at spear-range. Shearing away as the swell rises may save the ship and spend your name.",
        "The wolf-cloak smiles. He has already decided what kind of man he thinks you are. The sea does not care who is right. It only keeps the drowned.",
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
        "The skerries take the wind and give you cover. Water boils white in the gaps. The hull scrapes once, a sound that makes every man flinch, then slides free. Seals bark from the rocks like bored gods. Their breath smokes. They have seen ships die here and have not been improved by the sight.",
        "From this hidden road, Ravenstead's beach is a dark crescent. You can see figures moving near the hall, small as lice. A fishing boat is picking its way home with nets and, perhaps, news. Fishermen sell silence until someone offers a better price. In a feud, news is a kind of spear.",
        "\"We can land at dusk and be on their stones before they finish arguing,\" says the steersman. \"Or we can hail that boat and learn whether Skarde is at home, or already hunting us.\" The wind is rising. The skerries that shelter you now will become teeth if the swell grows.",
        "You can land on Ravenstead's beach at dusk. You can hail the fishing boat for news. Or you can run for open water as the wind rises, and trade cover for sea-room before the rocks decide the matter.",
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
        "Land becomes a rumor. The swell lengthens until the ship climbs and falls like a chest breathing. Spray comes aboard in cold sheets. Your lips taste of salt. The crew bail without being told. Out here, the whale-road is not a metaphor. It is a place that has drowned better sailors than you for smaller mistakes.",
        "Your ship is a small argument against a very large god. Njord does not answer. The sky lowers. Far off, a sail appears and vanishes, as if the sea were practicing hiding things. It might be Skarde. It might be weather playing tricks with distance. Either way, it is a decision.",
        "\"We can hold course and take what comes,\" the steersman says. \"Or you can go up and reef before the sail tears itself to rags. Or we turn and meet that distant sail while we still have steerage.\" He does not add that all three choices can kill you. He does not need to.",
        "The mast creaks. A man vomits over the side and is laughed at, briefly, because laughter is cheaper than fear. Then the next wave arrives, and no one laughs.",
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
        "The völva drops a raven-feather into the flames. It does not burn at once. The fire draws back from it as if offended, then takes it in a sudden bright bite. Smoke climbs in a shape that might be a hall, or a mound, or a man falling. She watches without blinking.",
        "\"The living killer drinks in a hall,\" she says. \"The dead killer waits under a mound. Choose which truth you can survive. The living will smile and pour. The dead will tell you the name, and ask for a price that is not always silver.\"",
        "She looks at your hands, at whatever iron or ring you carry, and makes a small sound that is not quite a laugh. \"Vengeance is a fire. It warms the hall and then eats the roof. Hrothgar knew that. It did not save him. Knowing is not the same as being spared.\"",
        "You can go to the barrow she points toward, where the trees thin and the fjord wind returns. You can hunt the wood for the living killer while the tracks are still honest. Or you can carry her warning back to the hall and set a feast like a trap, knowing that traps catch the setter as often as the prey.",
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
        "The barrow sits above the fjord like a sleeping shoulder of earth and old grass. The sea below is iron-grey and loud. Mist hangs in the hollows. A raven turns overhead, black against a sky the color of wet slate. Someone has opened the mouth recently: turf rolled back, stones scraped, a smell of wet iron and old cloth leaking from the dark.",
        "The entrance is a low throat of fitted stone, lintel heavy, no bright writing to welcome you. Whatever marks the builders cut have weathered into the rock like scars. You stand with a torch that gutters in the wind. The flame leans toward the opening, then away, as if the dark inside breathed.",
        "\"People who go in for silver come out quieter, if they come out,\" the völva said, or perhaps you only remember her saying it. The earth sighs. It is not wind. It is the mound settling, or something inside shifting its weight after a long sit.",
        "You can enter with the torch and learn what the dead keep. You can flee when the earth sighs, and take your chances with the wood and the wolves. Or you can leave silver on the threshold and go back to the völva, buying meaning instead of walking into the mouth yourself.",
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
        "Jarl Haki's camp is a ring of hides, stacked spears, and a fire that refuses to die even in this wind. The smoke is greasy with fat and peat. Men watch you arrive with the flat attention of people who have already counted your weapons. Haki himself is broad, grey at the temples, a scar pulling one side of his mouth into a permanent half-smile.",
        "He hears of Hrothgar and does not pretend grief. \"Your old man took cattle from my winter pasture and called it justice,\" he says. \"Now he is meat for the worms, and you come asking for spears. Spears cost. So does crossing my ridge in this weather. Choose which price you can pay.\"",
        "Around the fire, his riders eat in silence. One of them has wolf-blood on his boot. Another sharpens a seax with slow, insulting care. This is not hospitality. It is a market. Haki will sell you strength if you survive his country long enough to take delivery.",
        "You can climb the ridge at first light and prove you are not hall-soft. You can take the ice-stair the herders use, which is faster and more likely to kill you. Or you can stand watch, because the wolves are close, and a camp that sleeps through howling does not wake whole.",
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
        "The howl starts far and ends near. Birch trunks become bars. Breath smokes and vanishes. The snow, which looked clean a moment ago, is suddenly a map of prints that are not human: wide, deep, circling. Yellow eyes appear and disappear between the pale trunks, patient as hunger.",
        "Somewhere behind you the hall-lights of Saltvik are a rumor. Ahead, the wood goes on. A wolf does not hate you. Hate would be warmer. It measures you: speed, iron, fear, the smell of blood if you carry any. The pack writes a circle and waits for the first mistake.",
        "\"If you run, they decide,\" whispers the man beside you, if you have one. If you are alone, the thought arrives anyway. Climbing a birch buys time and spends skin. Standing buys a fight. Running toward the hall lights may save you, or may only move the killing closer to witnesses.",
        "The lead animal steps into a patch of moonlight, pale as dirty snow, and waits to see what kind of meat you intend to be. Somewhere behind the birches, another wolf answers, closer than the first.",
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
        "The wounded man, or the door-warden, talks because pain is a better skald than fear. He sits on a bench with a cloth pressed to his side, face grey, breath short. \"They paid in foreign silver,\" he says. \"Not much. Enough. The door was opened from inside. I saw the cup-bearer's hands. They were shaking, and not from cold.\"",
        "Blood leads to the store-passage, where someone tried to wash the boards and only spread the stain. A guest-cup lies cracked near the threshold, mead dried to a dark sweet crust. The ale-vat still smells wrong. Whoever washed there left a ring of pink on the rim, careless or hurried.",
        "Ketil looks at the stain and spits. \"So it is one of ours. Or one of ours paid by one of theirs. Either way, the hall is not clean. If you feast now, you feast with the knife still in the room.\"",
        "You can follow the blood trail to the passage and catch whoever is still moving. You can wash the high seat and call a feast, forcing the traitor to sit where you can watch. Or you can challenge the hall again, louder, and see who breaks when the accusation has a direction.",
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
        "The hall fills with meat-smoke, wet wool, and careful laughter. Torches throw gold on faces that do not quite trust the gold. Skarde's people, or Saltvik's own, sit where they can see the door. Benches are crowded. Knives lie beside trenchers, because in the north a feast is never only a feast.",
        "A man carries a drinking horn toward you on a tray of polished wood. The horn is bound in silver. Steam rises from the mead. Hospitality is a law older than any jarl. So is murder. The two have shared halls for as long as there have been halls. \"Drink, and be welcome,\" someone says. The words are correct. The eyes around the fire are not.",
        "You see who watches the horn and who watches you. You see who has not touched their own cup. Eirik, if he is here, has his harp and no song. The fire pops. Fat drips. Somewhere a bench creaks as a man shifts his weight toward a weapon.",
        "You can drink the welcome horn and trust the oldest law. You can spill the horn and watch the benches, forcing the room to show its teeth. Or you can leave the feast and follow the cup-bearer, because the hand that pours is often the hand that knows what was added.",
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
        "Grapples bite. The ships grind together with a scream of wet wood. The fight becomes a crowded room that happens to be floating. Shields slam. A spear takes a man under the arm and he sits down as if suddenly tired. Another goes overboard without a sound the sea bothers to keep. Blood makes the deck treacherous. Salt spray mixes with it and runs pink through the scuppers.",
        "Someone is screaming a name. Someone else is laughing, high and wrong. You smell wet wool, iron, and the opened belly of the fight. Through the press you see the wolf-cloak, still standing, still directing, as if this were a hunt he had paid for in advance.",
        "\"Hold the rail!\" your steersman bellows. Holding means the fight may spill to shore if the ships drift. Driving at Skarde means spending men to reach one throat. Cutting free means living, and living with the knowledge that you left the work unfinished.",
        "A hook jerks. The deck tilts. You have a heartbeat to choose before the next spear arrives, and the sea is already reaching for whoever falls.",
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
        "You raise the white shield. It looks small against the grey water. Skarde's captain smiles with half his mouth. Behind him, spears stay ready, points bright with spray. Parley at sea is not peace. It is a pause in which both sides count oars.",
        "\"Guest-peace in my jarl's hall,\" he calls. \"Or blood on this water. The sea does not care which you pick. Come under our roof, eat our meat, and we will speak of Hrothgar like men. Stay out here, and the gulls will speak for you.\"",
        "Your crew mutter. Some want the hall, because a hall has walls and a fire. Some want the fight, because a smile at spear-range is often a knife with better manners. The fishing boat, if that is who you hailed, may be carrying the same offer in a smaller voice. News and traps often travel together.",
        "You can accept guest-peace and go to his hall. You can decide it is a trick and close to fight. Or you can break off toward the skerries and keep your ship, your doubts, and your unfinished vengeance.",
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
        "The longship grinds onto Ravenstead's stones. The keel complains. Men jump into cold water to their thighs and curse without poetry. Above the beach, a shield-wall is already forming, painted lime and red, spears lifting like a hedge of iron. The hall-door inland glows. Smoke leans inland. Someone has been expecting you, or expecting someone.",
        "\"They knew the tide,\" the steersman says, teeth clenched. \"Or they never sleep.\" A goat-path climbs toward the rear of the buildings, narrow and mean. A herald could walk up the strand with empty hands and ask for guest-right. Or you can form your own wall on the stones and meet them where the sea can watch.",
        "The first spear thrown from their line sticks in the wet sand and quivers. It is not meant to kill. It is meant to measure your nerve. Behind you, the ship is a way home and a trap, depending on how the next minutes go.",
        "You can form the shield-wall on the stones. You can send a herald and ask for guest-right, knowing guest-right has already been murdered once this week. Or you can slip inland toward the hall's rear and look for the quieter knife.",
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
        "The gale arrives like a thrown door. One moment the sea is merely hard. The next, the sky is in the water and the water is in the ship. Waves come aboard as if they paid fare. Men go to their knees. A bailer is torn from a hand and vanishes. The mast complains in a voice older than the ship, a deep wooden groan that means the tree remembers being alive.",
        "Cold finds every gap in your clothes. Your fingers stop being clever. Somewhere a man is praying to Njord. Somewhere another is praying to anyone. The steersman's face is a mask of salt and effort. \"If we lose the steer, we lose the ship,\" he shouts, and the wind takes half the words.",
        "You can lash yourself to the mast and hold, becoming a knot the gale cannot easily untie. You can cut the sail and run under bare poles, which may save the mast and will certainly hurt. Or you can trust the steer to Njord — and to the raven's luck, if you carry it. Without that luck, the sea has a simpler answer.",
        "The next wave rises black against the sky. It does not look personal. That is the worst of it.",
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
        "The chamber is larger than the mound promised. The torch makes a small, nervous country of light. Beyond it, darkness sits like water. A dead man occupies a driftwood throne: rings on his arms, a sword across his knees, mail gone green with age. His face is leather and bone. Grave-silver shines on the floor like a dare. The air is cold enough to hurt the teeth, and it smells of old cloth, wet earth, and something sweeter that should not be sweet.",
        "Marks on the walls catch the torch and hold a faint, unhealthy light. They are not sleeping. You feel watched by a patience older than Saltvik. The völva's warning sits in your mouth: the dead know the killer's road. They may also want a toll. Grave-goods are not treasure. They are property, and the owner is still in the room.",
        "\"Speak, or steal, or leave,\" the silence seems to say. Your breath smokes. A drop of water falls from the roof and ticks on stone. The seated king does not move. That is not the same as being absent.",
        "You can speak and ask the dead for the killer's name. You can take the grave-silver and learn what greed costs underground. If you carry Hrothgar's chipped axe, you can offer it as a guest-gift, iron for truth. Or you can back out while the marks still hold their faint light, and keep your life unspent.",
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
        "The ridge is a knife with snow on it. Wind erases the track as fast as you make it. Your eyelashes crust. Below, the fjord is a dark thread between white shoulders of mountain. Ahead, the whiteout is a wall that does not care about oaths, jarls, or the difference between courage and stupidity.",
        "Each step is a negotiation with ice. Your lungs burn. The cold has gone past discomfort into a bright, dangerous clarity. Men have walked off ridges in weather like this because the snow made every direction look like the right one. Haki's camp, if you left it, is already a rumor behind you.",
        "If a raven cries somewhere in the white, it may be a bird, or it may be the only guide that still knows the lee path. Without that cry, pressing on is a wager against the mountain, and the mountain does not bluff. Turning back is shame only if you believe shame keeps you warm. The lee path to the ice-stair is longer and slightly less murderous.",
        "The wind rises. Snow needles the face. You have to choose while your hands can still feel the choice.",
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
        "The lead wolf is pale as dirty snow and patient as hunger. The others fan out, low, tails stiff. Torchlight makes their eyes coins. Breath smokes from open mouths. You can smell them: wet fur, old blood, the rank heat of animals that have already decided the night's work.",
        "Fire helps. A brand thrust at a muzzle buys a step. Iron helps more. A belt-knife is a poor argument against a jaw that can crack a deer's leg. Running helps the wolves. They are built for the chase, and the snow will hold your prints like a confession.",
        "If you climbed the birch, your hands are torn and one sleeve is dark. The pack waited you out because waiting is free for them. Now they are closer. If you have Hrothgar's axe, the haft is slick and the chipped bit still bites. If you do not, you have whatever nerve and fire you brought.",
        "The lead wolf lowers its head. The circle tightens. This is the moment when a person becomes either a hunter or a carcass the ravens will inventory at dawn.",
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
        "The passage smells of spilled mead, wet wool, and the close sourness of fear. A door stands ajar. The cup-bearer is there, and not alone: a knife on a barrel, a purse of Ravenstead silver spilled open, a face that has practiced innocence and is tired of the practice. Behind you, the feast is still laughing. The sound comes down the passage like a lie told in another room.",
        "\"You weren't meant to come this way,\" the cup-bearer says. The voice cracks. \"They said the old man was already half-dead. They said Skarde would pay, and Saltvik would have a stronger jarl, and no one would need to starve next winter.\" The silver on the barrel catches the torch. It is enough to buy a life. It is not enough to buy it back.",
        "If you confront them here, the passage becomes a killing floor, narrow and honest. If you let them think you unknowing, you can walk back into the feast and drink with murderers. If you go alone into the dark storehouse, following a sound or a shadow, you may find the second knife — the one that does not bother with speeches.",
        "The torch gutters. Somewhere a rat moves. The feast laughs again. Guest-peace is a thin cloth, and someone has already cut it.",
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
        "The horn is warm. The mead smells of honey, smoke, and something floral that does not belong in a winter hall. The hall watches without seeming to. Somewhere a harp starts and stops. Fat pops in the fire. A dog under the bench lifts its head, then lowers it, uneasy.",
        "If this is guest-peace, it has a taste. If it is murder, it has already been poured. You think of Hrothgar on the high seat, throat opened, ring still on his arm. You think of how easy it is to kill a person who has agreed to drink. The law of hospitality is holy because it is fragile. Break it once, and every hall becomes a battlefield with better furniture.",
        "\"Drink,\" someone says, smiling. The smile does not reach the eyes. Across the fire, a man has his hand under the bench. Another has not blinked in too long. Your own people wait to see whether you will trust the horn or insult the roof that covers you.",
        "You can drain the horn and let the night decide. You can pretend to drink, then watch the benches rise. Or you can dash the horn into the fire and see who moves when the mead burns blue and sweet.",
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
        "Skarde is younger than the stories and meaner than the smile. Blood stripes his cheek. His wolf-cloak is wet and heavy. Around you the deck is a wreck of shields, dropped spears, and men who will not stand again. The sea slaps the hull as if impatient for a verdict.",
        "\"Hrothgar was old,\" he says. His breath smokes. \"Fjords belong to the living. He kept Saltvik like a miser keeps a chest. I paid for a door to open. I did not tell the knife to enjoy it.\" He lifts his sword a fraction. \"Kill me, and you inherit a feud with my sons. Spare me, and you inherit a hostage who will smile until the rope is cut. Ask me for the hall-killer, and I may give you a name that ruins your own benches.\"",
        "This is the ugly arithmetic of vengeance. A clean blow can end a jarl and begin a legend, or end you. A demand can drag the truth into the light and find it wearing Saltvik clothes. Mercy can buy peace and leave the knife-hand alive.",
        "The wolf-cloak waits. Behind him, the sea waits too. Neither is sentimental.",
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
        "The beach is mud, blood, and wet stone. Shields meet with a sound like doors kicked in a storm. Spears test the rims and come back red. Men grunt, slip, recover, or do not. The sea hisses at your backs. Smoke from the hall drifts over the fight and makes every face look already half-dead.",
        "This is not a song. It is weight and breath and the ugly work of keeping a line. A man beside you takes a spear through the shield and into the forearm; the bone shows white for a heartbeat before blood covers it. He stays standing because the line requires it. That is the old arithmetic: hold, or become a story told by the other side.",
        "If you have Hrothgar's axe, the chipped bit still opens shields. If you have the oath-ring, some of the hird will break themselves to keep the oath visible. If you have neither, you have a borrowed shield and the knowledge that borrowed luck runs out. Charging the enemy jarl is a way to spend your life where the skalds can see it. Giving ground to the boats is a way to live, if the ring on your arm does not forbid retreat.",
        "The enemy line surges. Mud sucks at your boots. You choose, and the beach remembers.",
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
        "You are a knot on a spar. Rope bites your wrists. The sail, or what remains of it, cracks like a whip and then tears with a sound like cloth screaming. Spray hits so hard it feels like thrown gravel. Your world shrinks to wood, rope, and the next impact of water.",
        "Through the spray you glimpse skerries, or think you do. A dark tooth of rock. A line of white. The ship is still a ship. That is not nothing. Below, men cling to thwarts and shout orders the wind eats. Someone is praying. Someone is laughing again, the bad laugh, the one that comes when fear has nowhere left to go.",
        "If you hold until the gale breaks, you may come out of this with a crew that will follow a harder wind. If the mast cracks and you leap for the rocks, the sea may take you before the stones do. If you steer for any fire on a hostile shore, you trade drowning for a beach that may already have spears waiting.",
        "The mast shudders. A stay parts with a crack. The gale is not finished with you. You have one more choice before it chooses for you.",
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
        "The seated dead opens eyes like wet stones. Grave-cold fills the chamber. Frost feathers the silver on the floor. The corpse rises with the slow certainty of something that has already outlasted kings. Mail hangs in rotten strips. The sword in its hand is older than your grandfather's grandfather, and still bright along the edge. Marks on the walls burn a cold blue-white, lighting a skull-face and a reaching hand.",
        "\"You want a name,\" it says. The voice is turf tearing, roots breaking. \"Names cost. Silver costs more. Leaving costs most of all.\" It steps down from the throne. The ground seems to dislike the weight. Your torch shrinks. Behind you, the passage back to the living world looks suddenly very far.",
        "If you fight with axe or oath-iron, you may break the thing and take a truth the living will not like. If you fight with only a torch and nerve, the barrow will keep you. If you still carry the oath-ring, you can give it over for the killer's name and walk out poorer and better informed. If you run, the dead do not need to hurry. They only need to close the door.",
        "The draugr lifts its hand. The chamber smells of opened earth. Choose, while your breath is still your own.",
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
        "The ice-stair is a frozen waterfall the herders cut with axes. Blue ice, old snow, a drop that does not forgive. One slip is a long conversation with the rocks, and the rocks do not answer. Above, Haki's smoke. Below, the fjord like a dark blade. The wind is deciding whether you are weather or meat.",
        "Ropes, if you have them, are stiff with ice. Hands ache. A herder's kindness is a cruel thing: a path that exists because someone needed to move goats and was willing to die for the shortcut. You can see where previous feet have polished the ice to a treacherous shine.",
        "Crossing slowly, roped, may win Haki's spears and the right to call yourself a person who kept a hard bargain. Rushing the ice before the light fails is how the mountain collects its tithe. Turning back to the ridge returns you to white weather and the choices you already fled.",
        "The ice ticks as it shifts. Somewhere below, a stone falls and is gone. You put your weight on the next cut step, or you do not.",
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
        "The benches go over. Trenchers spill. Knives appear where hospitality should have been. The fire throws every face into a mask: gold on one side, black on the other. A man you drank with last winter comes at you with a seax and no speech. This is the moment halls become battlefields, and guests become meat.",
        "Someone screams. Someone else laughs, the bad laugh. A torch falls and rolls, setting a cloak smoking. The smell of burning wool joins the smell of blood. Guest-peace, once broken, does not mend in the same night. Whatever happens next will be remembered as either justice or butchery, depending on who remains to tell it.",
        "If you trust the guest-cup even now, you trust a law that has already been murdered. If you draw steel and you have the chipped axe, you have a chance to end the fight as a jarl rather than a corpse. If you draw only a feast-knife, the hall may swallow you. If you raise the oath-ring, some of the hird may remember who they swore to, and the killing may stop short of a massacre.",
        "The benches are down. The knives are out. Choose quickly. Halls do not wait for a clean conscience.",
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

  const endingPages = {
    end_drown: {
      kicker: "The North Sea",
      title: "The Gale Collects Its Due",
      scene: "end_drown",
      ending: "end_drown",
      paragraphs: [
        "The wave does not look personal. It takes the steer, the breath, and then the sky. Cold closes over you with a completeness that feels almost like mercy, until the mercy runs out and there is only pressure, salt, and the animal panic of lungs that have nothing left to bargain with. An oar turns above you, useless as a prayer. Bubbles climb. You reach for a surface that has become a rumor.",
        "Down here the whale-road is only dark. Debris drifts: a shield, a scrap of sail, a hand that is not yours. Somewhere far above, a torch still burns on a ship that may or may not still be a ship. Ran's hall has room. The sea does not hate you. It simply keeps what it takes, and the gulls will not bother to argue.",
        "No skald sees the last moment. That is the final insult, and also a kind of privacy. The north is full of unnamed dead. Tonight you join them, and the gale goes on without noticing the difference.",
      ],
    },
    end_shieldwall: {
      kicker: "Ravenstead strand",
      title: "A Gap in the Lime-Wood",
      scene: "end_shieldwall",
      ending: "end_shieldwall",
      paragraphs: [
        "The shield-rim jumps. A spear finds the place your neighbor's shield should have been. The point goes in under the mail with a intimacy that feels like a betrayal by your own body. Heat, then cold. The beach comes up hard. Wet stone against your cheek. Your shield, painted and scarred, lies beside you like a dropped coin.",
        "Above you the wall closes again, because walls do that. Green shields, raised axes, torches smoking in the wind. Men step over the fallen without looking down. The saga does not wait for the dying to finish dying. Blood runs between the stones and meets the sea, and the sea takes it without comment.",
        "Someone says your name once. Then the next spear arrives, and the sound of the fight moves on. You watch the sky, which is the color of old iron, and understand that the line held for everyone except the one gap that mattered.",
      ],
    },
    end_freeze: {
      kicker: "The high ridge",
      title: "Snow Writes Over the Track",
      scene: "end_freeze",
      ending: "end_freeze",
      paragraphs: [
        "The cold stops hurting, which is the last kindness it has. You sit because standing has become a rumor. The ridge keeps its white counsel. Wind moves snow across your boots, then your knees, then the edge of your cloak. Your hands are pale and stupid. The fjord below is a dark thread you can no longer quite believe in.",
        "You think of fire. You think of the hall. The thoughts arrive slowly, like travelers who have lost the road. Somewhere below, a fire is burning for people who turned back. They will say you were brave, or foolish, or both. The mountain does not care which word they choose.",
        "Snow writes over your tracks. In the morning there will be a shape, then a drift, then nothing a hurried searcher would call a person. The north keeps its dead quietly when it can.",
      ],
    },
    end_betray: {
      kicker: "A jarl's hall",
      title: "The Horn Was the Knife",
      scene: "end_betray",
      ending: "end_betray",
      paragraphs: [
        "The mead is sweet, then wrong. Heat blooms behind the breastbone, then a numbness that climbs the throat. Benches scrape. A smile you trusted becomes a stranger's. Guest-peace, that oldest northern law, has been sold for a purse of foreign silver, and you are the receipt.",
        "You try to stand. The hall tilts. Faces lean in, some shocked, some relieved, some already calculating who will sit the high seat now. A knife finishes what the horn began, or perhaps the horn is enough. Either way, the fire keeps burning. Halls are practical. They do not stop being halls because a guest has died badly in them.",
        "Someone will tell the story as an accident, or as justice, or as necessity. The dead do not get a verse unless the living find it useful. Tonight the useful story is not yours.",
      ],
    },
    end_draugr: {
      kicker: "The burial mound",
      title: "Cold Hands, Older Hunger",
      scene: "end_draugr",
      ending: "end_draugr",
      paragraphs: [
        "The draugr does not hurry. Dead things rarely need to. Its grip is grave-earth and iron. Cold goes into the bone and stays there. You smell opened earth, old mail, and the sweet wrongness of a body that should have finished dying centuries ago. The torch falls. The chamber becomes a mouth.",
        "Grave-silver shines one last time, indifferent. The marks on the walls flare, as if embarrassed to witness theft or failure. Then the mound takes back what the living were foolish enough to bring inside. Stone grinds. Turf sighs. The passage you entered by is no longer a passage.",
        "Above, the raven turns over the fjord. Saltvik will learn not to whistle after dark. Your name may be spoken for a season, then folded into the older fear: that some doors should stay shut, and some debts should not be collected by the living.",
      ],
    },
    end_wolf: {
      kicker: "The birch wood",
      title: "Yellow Eyes, Then Dark",
      scene: "end_wolf",
      ending: "end_wolf",
      paragraphs: [
        "The pack does not hate you. Hate would be warmer. They work like winter works: patient, thorough, without a speech. The first bite is a shock of heat. The second is weight. Snow fills your mouth. Birch branches tick overhead, indifferent as witnesses who have seen this before.",
        "You fight until fighting becomes a memory of fighting. The wolves are efficient. They do not waste motion on cruelty. When the ravens come, they come as clerks to a finished account, black shapes against a paling sky, tidy and unhurried.",
        "By dawn the snow is written in red, then covered, then forgotten by everyone except the hall that will count one fewer at the bench. The wood keeps its own law. Tonight you learned it from the inside.",
      ],
    },
    end_valhalla: {
      kicker: "The battlefield",
      title: "A Rider of the Slain",
      scene: "end_valhalla",
      ending: "end_valhalla",
      paragraphs: [
        "You fall facing the work. The noise goes far away. Mud and blood hold you. Torches burn in the smoke. Your axe is still in your hand, or near it. The pain becomes distant, then formal, like a debt being closed. You have spent your life where the living can see it. That is not comfort. It is a kind of completion.",
        "Then the sky tears. A horse of pale fire, a rider in mail with a spear like dawn, hair bright against the storm. She does not ask whether you are ready. The chosen rarely are. She reaches down, and the battlefield becomes a road. Valhalla is not a reward for goodness. It is a hall that keeps its promises to those who died with iron in the work.",
        "Behind you, the living will argue about whether your death was necessary. The dead do not attend those arguments. The hall of spears makes room. Your name, at least, will not be left to the gulls.",
      ],
    },
    end_survive: {
      kicker: "Saltvik fjord",
      title: "Breath, Then Home",
      scene: "end_survive",
      ending: "end_survive",
      paragraphs: [
        "You come back with fewer boasts and more weather in the bones. The ship, or what remains of the company, finds Saltvik's smoke. It is ordinary smoke, peat and fish and wet wood, and therefore holy. Your hands shake when you finally stop using them. Someone binds a cut. Someone else does not ask what you saw.",
        "The high seat is still a problem for another day. Hrothgar is still dead. Skarde may still be alive. The fjord does not care that you survived; it only notes that you did. Tonight it is enough that the living can count you among them. Survival is not glory. It is the chance to decide, later, what kind of person the surviving will make you.",
        "You sit by a fire that does not need to be heroic. Outside, the water keeps moving. Inside, the hall breathes. For one night, that is the whole of the victory.",
      ],
    },
    end_jarl: {
      kicker: "Saltvik hall",
      title: "The High Seat, Warm Again",
      scene: "end_jarl",
      ending: "end_jarl",
      paragraphs: [
        "The hird sets you where Hrothgar sat. The wood is still cold from his absence. The fire has been built up. Men who doubted you now wait to hear what kind of jarl you will be: generous, harsh, careful, or merely alive. The oath-work is not finished. Skarde's shadow, or the traitor's, may still lie across the fjord. But the high seat has a keeper, and a hall without a keeper is only a barn with better carving.",
        "Outside, the fjord takes the evening as it always has. Ships knock softly at their moorings. Inside, meat is brought, and mead, and the first cautious jokes. You feel the weight of every choice that led here: iron, oath, blood, bargains. A jarl is not a hero. A jarl is the person who remains when the songs are done and the winter stores must still be counted.",
        "You put your hand on the arm of the seat. The hall watches. Tomorrow there will be judgments, and funerals, and the long work of making Saltvik harder to kill. Tonight, the seat is warm again.",
      ],
    },
    end_legend: {
      kicker: "The whale-road and the hall",
      title: "A Name That Travels",
      scene: "end_legend",
      ending: "end_legend",
      paragraphs: [
        "Skalds are already arguing about the order of the deeds. One wants the sea-fight first. Another wants the barrow. A third wants the moment the oath-ring caught the firelight and the hird remembered itself. Silver rings change arms. Ravens approve in their unhelpful way, sitting on the hall-roof like black judges who have already heard the verdict.",
        "You have become the kind of story other fjords tell when the fire is high and the young want a road. That is dangerous. Stories make targets. They also make allies. Skarde's name, if he fell, becomes a warning. If he lived, he becomes a problem for another season. Either way, Saltvik's smoke is watched now by more than neighbors.",
        "Legend is not peace. It is a louder kind of weather. You stand where the living can see you, and understand that the saga has begun to travel without asking your permission. The north keeps what it sings. Tonight, it is singing you.",
      ],
    },
    end_peace: {
      kicker: "Two halls, one fjord",
      title: "Hostages and Hard Bread",
      scene: "end_peace",
      ending: "end_peace",
      paragraphs: [
        "No hall burns. That is not nothing. Hostages share benches and watch each other's hands. Bread is hard. Mead is measured. Men who wanted a cleaner ending mutter into their cups. Peace in the north is a shield leaned by the door: useful, heavy, and never truly asleep.",
        "Skarde, or his people, have given something up. So have you. A hostage is a living treaty and a living threat. At night you hear them breathing in the hall and remember that guest-peace, once broken, leaves a stain even when it is patched. The fjord lies between the two halls like a held breath.",
        "You have chosen the harder mercy. It will not make a short song. It may make a longer life for people who never asked to die for a jarl's pride. In the morning, there will still be work, and watching, and the knowledge that peace is only as strong as the next hungry winter.",
      ],
    },
    end_seaking: {
      kicker: "The skerries at dawn",
      title: "What the Storm Could Not Finish",
      scene: "end_seaking",
      ending: "end_seaking",
      paragraphs: [
        "Morning finds you on black rock with salt in the teeth and a crew that will follow a harder wind. The ship is battered and still afloat. Men wring out cloaks. Someone laughs, the good laugh this time, cracked and disbelieving. The skerries shine. Seals watch. The gale has gone elsewhere to kill other people.",
        "Home is a fire you can see from the water, not a chain. The whale-road has not killed you. It has hired you. A sea-king is not a jarl with a hall and a high seat. A sea-king is a person the storm failed to finish, and who learned from the failure. Your crew looks at you differently. They have seen you hold when holding was the only skill that mattered.",
        "You will go back to Saltvik, or you will not, or you will go and leave again. The north is wide. The dead jarl's work may still wait. But tonight the sea has given you back, and that is a rarer gift than silver.",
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
