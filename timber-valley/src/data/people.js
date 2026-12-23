// The people behind the notes: how they look and what they say. They come
// ashore, walk up to the notice board, pin a note and go home again
// (systems/visitors.js). Nobody waits for an answer, and nobody is ever
// disappointed; the longer you have known each other, the more they tell you.
//
// `lines` are grouped by how many commissions you have fulfilled for them:
// 0, 1–2, 3–5 and 6 or more. `thanks` is about the last thing you made:
// {item} is its name, already in lower case.
import { SKINS, HAIR_COLORS, HAT_COLORS, JACKET_COLORS, TROUSER_COLORS, SCARF_COLORS, PAINTS } from './look.js';

export const PEOPLE = {
  tobben: {
    look: { skin: SKINS[2], hairColor: HAIR_COLORS[4], hair: 'short', beard: 'full', hatStyle: 'cap', hat: HAT_COLORS[0], jacket: JACKET_COLORS[4], trousers: TROUSER_COLORS[1], coat: 'apron', pack: 'frame' },
    about: 'Minds three charcoal kilns on the mainland shore, and a small one across your stream, and has not slept a whole night since spring.',
    lines: [
      ['You must be the forester. Good smoke to you.', 'I follow the smoke home. It has never lied to me.'],
      ['The kilns burn evenly now. That is your doing.', 'Dry birch cracks when it talks. Pine only mutters.'],
      ['I saved you the quiet spot by the big kiln, should you ever cross.', 'My father stacked wood the way you do. Bark down, and no hurry.'],
      ['I tell the apprentices about this vale. They think I made it up.', 'You know, I slept last night. All of it.'],
    ],
    evenings: [
      'Once I let a kiln burn too fast because I was listening to an owl. Worst charcoal of my life. Good owl.',
      'A fire like this one wants nothing from you. The kilns always want something.',
      'My grandmother could tell the wood from the crackle, in the dark, with her back turned. I am at four kinds.',
      'There was a forester here before you. Always bought one sack more than anybody needs, and never said why.',
    ],
    thanks: ['Each {item} caught on the first spark.', 'The last {item} saw me through the cold week.'],
  },
  isa: {
    look: { skin: SKINS[4], hairColor: HAIR_COLORS[0], hair: 'curly', beard: 'none', hatStyle: 'brim', hat: HAT_COLORS[4], jacket: JACKET_COLORS[1], pack: 'basket', paint: PAINTS[1] },
    about: 'Keeps forty hives on the south slopes and talks to every one of them.',
    lines: [
      ['Walk slowly and they never mind you. Bees, I mean. People too.', 'So much clover here. My bees would lose their heads.'],
      ['The new swarm has settled in. They like the smell of birch bark.', 'A bee told me you had been busy.'],
      ['I named a queen after your vale. She is very calm.', 'Linden honey this year. It tastes like the end of June.'],
      ['I think of this as the good valley. The others are only valleys.', 'If you hear humming in the oaks, that will be a cousin of mine.'],
    ],
    evenings: [
      'The hives hum lower in the evening. If you put your ear to the wood it is like a very small choir.',
      'I got lost up here as a child. I followed a bumblebee home. It was in no hurry, so nor was I.',
      'They dance to tell each other where the flowers are. I have tried it at parties. Nobody found the food.',
      'Whoever had your cabin kept bees for one summer. They came back to us with a note: “We got on too well.”',
    ],
    thanks: ['The {item} came home full, both trips.', 'I hung the {item} by the door. The bees approve.'],
  },
  raskin: {
    look: { skin: SKINS[1], hairColor: HAIR_COLORS[2], hair: 'bun', beard: 'none', hatStyle: 'none', hat: HAT_COLORS[1], jacket: JACKET_COLORS[3], trousers: TROUSER_COLORS[3], coat: 'checked', pack: 'basket' },
    about: 'Forester over the ridge, where the fire went through. Plants by hand, row by crooked row.',
    lines: [
      ['Another forester. That makes two of us who look up when we walk.', 'It was all oak, once. It will be again, if I am stubborn.'],
      ['The first rows are ankle high. I measured. Twice.', 'Things grow back. It only looks like waiting.'],
      ['There was a wren on the ridge this morning. The first since the fire.', 'I leave the crooked ones standing. They have the best stories.'],
      ['You can hardly see the black any more. Come and look some day.', 'In a hundred years somebody will rest in that shade and never know our names. Good.'],
    ],
    evenings: [
      'The night of the fire we carried water until morning. Then it rained. We sat down in it and laughed.',
      'I planted a row the day my sister was married. It is taller than her now. She is very cross.',
      'You can hear a wood at night, if it is old enough. The new one is still learning.',
      'I learned to plant from the one before you. Hand on the soil, count to three. I still count.',
    ],
    thanks: ['Nearly every {item} came up. Nearly every one!', 'I gave each {item} a stone for shelter from the wind.'],
  },
  maren: {
    look: { skin: SKINS[0], hairColor: HAIR_COLORS[3], hair: 'long', beard: 'none', hatStyle: 'beanie', hat: HAT_COLORS[2], jacket: JACKET_COLORS[2], coat: 'knitted', pack: 'none' },
    about: 'Rows the ferry in all weathers. Everyone who comes to the vale has come in that boat.',
    lines: [
      ['Mind the third plank if you ever cross with me.', 'Flat water today. I do not trust it, but I enjoy it.'],
      ['She rides higher since you mended her. The ferry, not me.', 'I can see your chimney smoke from the middle of the sound.'],
      ['People ask for this shore by name now.', 'I row past slowly at dusk, for the light in your windows.'],
      ['No fare for you. Not ever. Do not argue with a ferry.', 'Some days I cross with nobody aboard, only to look at the trees.'],
    ],
    evenings: [
      'I carried a piano across once. Halfway over somebody began to play. I rowed very slowly after that.',
      'There is a seal that follows the boat on still nights. We do not talk about it. We only nod.',
      'In fog I steer by the smell of the shore. Yours smells of cut pine. I could find it asleep.',
      'My first boat was a gift. The old forester rowed it over, gave me the oars, and walked home the long way round.',
    ],
    thanks: ['Every {item} went straight into the deck. Not a creak.', 'Dry feet for a week, and not one {item} has warped.'],
  },
  halvard: {
    look: { skin: SKINS[1], hairColor: HAIR_COLORS[4], hair: 'none', beard: 'full', hatStyle: 'beanie', hat: HAT_COLORS[1], jacket: JACKET_COLORS[2], coat: 'apron', pack: 'none' },
    about: 'Has built sixty-one boats and remembers the trees they came from.',
    lines: [
      ['Let me look at your trees a moment. Yes. That one is a mast.', 'I only build slowly. The sea does the quick part.'],
      ['The keel is laid. Straightest I have had in years.', 'Knock on a beam and listen. A sound one answers.'],
      ['Sixty-two will carry a leaf on her bow, for this place.', 'My knees say rain. My knees are often wrong.'],
      ['I was going to stop at sixty. Then I met your oak.', 'She is in the water. She did not even hesitate.'],
    ],
    evenings: [
      'My first boat sank at the quay. Very politely, while everybody was having cake.',
      'I name each boat after somebody who was kind to me. I am not going to run out.',
      'When a boat is done I sleep in her for one night, on land. So that she knows what it is to be a house.',
      'I tarred a boat for the old forester for thirty springs. We never spoke of anything but tar. I miss that.',
    ],
    thanks: ['The {item} took the curve without complaint.', 'I ran my hand along the {item} for an hour before I dared to cut.'],
  },
  solve: {
    look: { skin: SKINS[3], hairColor: HAIR_COLORS[0], hair: 'short', beard: 'none', hatStyle: 'none', hat: HAT_COLORS[3], jacket: JACKET_COLORS[0], face: 'glasses', coat: 'checked', paint: PAINTS[2] },
    about: 'A carver’s apprentice with a bandage on every other finger and a pocket full of half-made birds.',
    lines: [
      ['Master says look at real work. So I am looking. Is that all right?', 'I have made eleven owls. Nine of them are potatoes.'],
      ['I see how you did the joint now. I did not see it before.', 'The trick is to stop just before you want to. Is that right?'],
      ['Master hung one of mine in the window. At the back. But in the window!', 'I carved a wren. Raskin knew it was a wren!'],
      ['I start on my own piece this winter. It will be of this valley.', 'Someone asked who taught me. I said two people.'],
    ],
    evenings: [
      'I carved a spoon by a fire like this. Then I dropped it in the soup. It floated! So it is also a boat.',
      'Master never says that anything is good. Master just stops talking. Yesterday it was quiet for an hour!',
      'If I sit really still I can see faces in the embers. I am going to carve that one. Do not let it go out.',
      'There is a very small door in a very big willow, down in the meadows. I know that knife. It is in my drawer.',
    ],
    thanks: ['I drew the {item} from every side.', 'The {item} is on my bench. I am not allowed to touch it before supper.'],
  },
  // Lives in the High Valley, and is at home when you call.
  ylva: {
    look: { skin: SKINS[0], hairColor: HAIR_COLORS[1], hair: 'braids', beard: 'none', hatStyle: 'beanie', hat: HAT_COLORS[3], jacket: JACKET_COLORS[3], face: 'freckles', neck: 'scarf', scarf: SCARF_COLORS[1], coat: 'knitted' },
    about: 'Keeps the snow refuge in the High Valley. The door has no lock; Ylva says a lock is only a rude sort of sign.',
    lines: [
      ['Come in, or stay out, as you like. The door does not mind.', 'You came by boat? Then you have a notice board, I should think. I will write.', 'Three days of snow, once. Eleven of us in there, and one accordion.'],
      ['The stove draws better. I think it likes you.', 'Listen. No, listen. That is the ice, turning over in its sleep.'],
      ['There is a hook with your name by the door now.', 'I counted forty chamois this morning. Or ten, four times.'],
      ['When I am old I shall sit right here and do exactly this.', 'Walkers ask who mended the place. I point down the valley.'],
    ],
    thanks: ['Every {item} is where it should be. We were warm.', 'The {item} held all night, and what a night.'],
  },
  // Lives in the Water Meadows, and is at home when you call.
  linnea: {
    look: { skin: SKINS[2], hairColor: HAIR_COLORS[4], hair: 'bun', beard: 'none', hatStyle: 'brim', hat: HAT_COLORS[1], jacket: JACKET_COLORS[2], trousers: TROUSER_COLORS[2], face: 'glasses', neck: 'scarf', scarf: SCARF_COLORS[3], coat: 'apron', pack: 'basket', paint: PAINTS[3] },
    about: 'Weaves baskets in a hut in the Water Meadows that is an island every April. Linnea has never owned a boat; boats come by.',
    lines: [
      ['Mind the wet. All of it is the wet, but mind it anyway.', 'You came by boat? Then I can write to you. I have so much paper, and it is getting damp.', 'That one is not a basket yet. It is only thinking about it.'],
      ['The water goes where it likes and the willows agree with it. I only pick up afterwards.', 'You have forester’s hands. You could learn this in a winter.'],
      ['The heron stands closer to the house now. I think it is because of you.', 'I put your initials in the bottom of one. Somebody in a town will wonder.'],
      ['When the cherries flower I do not weave at all. I have told people it is an old custom.', 'I had forty years of quiet here, and then you. That turned out to be quiet too.'],
    ],
    thanks: ['I use the {item} every day, and look at it twice.', 'The {item} came dry! I do not know how you did that.'],
  },
};

export const TIERS = [0, 1, 3, 6];
export const TIER_NAMES = ['A new face', 'Acquainted', 'A friend of the vale', 'An old friend'];

// What the host says to whoever comes by (systems/visits.js).
export const HOST_LINES = [
  'You came! Look around for as long as you like.',
  'Mind the stumps. I always say I will clear them tomorrow.',
  'Sit down somewhere. That is what I do when nobody is looking.',
  'I would show you my favourite tree, but I keep changing my mind.',
];

// When two of them sit down with you on the same evening: who begins, what
// they say, and what the other one answers. One for every pair.
export const DUETS = {
  'isa+tobben': ['isa', 'You smell of smoke, Tobben. My bees fall asleep when you walk past.', 'Then somebody around here sleeps.'],
  'raskin+tobben': ['raskin', 'I plant them, and you burn them.', 'Only the crooked ones. And I say thank you first.'],
  'maren+tobben': ['tobben', 'I can see your lantern from the kilns, on the late crossing.', 'I know. I swing it once when I pass.'],
  'halvard+tobben': ['tobben', 'You never did sell me that little boat.', 'You never did stay awake through the price.'],
  'solve+tobben': ['solve', 'Can you carve charcoal?', 'You can. Once.'],
  'isa+raskin': ['raskin', 'There was clover on the ridge this year. Was that you?', 'That was four thousand of us.'],
  'isa+maren': ['maren', 'You still owe me for forty hives. They sang the whole way over.', 'That was the payment.'],
  'halvard+isa': ['halvard', 'There is a bee asleep in your hat.', 'She is not asleep. She is listening to you.'],
  'isa+solve': ['solve', 'I carved a bee! It has too many legs.', 'Give it here. I know one who would be glad of the spare.'],
  'maren+raskin': ['raskin', 'Two hundred seedlings, and you never let one get wet.', 'I got wet. That was the arrangement.'],
  'halvard+raskin': ['halvard', 'That oak you planted will make a good keel.', 'In a hundred and fifty years. Do try to be patient, Halvard.'],
  'raskin+solve': ['solve', 'Which wood is the best one?', 'The one that is still standing. Then lime.'],
  'halvard+maren': ['maren', 'She pulls a little to the left, your ferry.', 'She is looking at the view. I built her that way.'],
  'maren+solve': ['solve', 'I fell in on the way over.', 'Twice. The second time was to fetch the hat.'],
  'halvard+solve': ['halvard', 'That is a fine spoon, lad.', 'It is an oar!'],
};
// What they say when you ask them over for the evening.
export const YES = {
  maren: 'I will make it the last crossing, then nobody can hurry me.',
  isa: 'I shall bring nothing. Last time I brought bees.',
  raskin: 'Gladly. I have been talking to seedlings all week.',
  halvard: 'If my knees will have it. They have been asking about you.',
  tobben: 'Then somebody else will have to mind the kiln. Or I will just look over my shoulder.',
  solve: 'Yes! I mean, I will have to see. Yes.',
};
export const duetOf = (a, b) => DUETS[[a, b].sort().join('+')] ?? null;
