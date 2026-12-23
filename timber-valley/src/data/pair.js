// Something between two. A part from your lathe goes down the brook, and the
// morning after it is back with another part on top, turned by whoever lives
// down there. Then it is your turn. Nobody has said what it is to be, and
// neither of you can decide it alone (systems/pair.js; docs/DESIGN.md, “Water”).
export const MOST_PARTS = 6, STANDING = 2;
export const PAIR = {
  to: 'Somebody downstream',
  on: 'On top of the other',
  sent: { title: 'And off it goes', line: 'Round the bend, and out of sight. Somebody will wonder what it is.' },
  back: { kicker: 'By the spring', title: 'It has grown', line: 'Somebody has put a part of their own on top of yours.' },
  says: 'something between two',
  yours: 'Your turn. The next part comes from the lathe.',
  full: 'It cannot go any higher. It would never get out under the stone.',
  up: 'It stands where it stands now. Nobody is quite sure if it is finished.',
};
// What is written on the back, by the shape you sent. Twice the same shape is
// something one can have an opinion about.
export const NOTES = {
  waist: ['It is thin in the middle, so I thought it had been holding its breath. I have given it something to breathe out with.', 'Another one with a waist! I have put on something round, so that there is one of us who eats.'],
  thin: ['So thin! I hardly dared to touch it. I have put on a hat, against the wind.', 'You are saving wood, I can see. I am not. Here you are.'],
  bowl: ['It opened upwards, as if it was waiting for something. I did not have the heart to say no.', 'It is still asking for more. I know somebody who is like that at breakfast.'],
  bell: ['It stood so well that I put it on the table and forgot that I was to do anything with it. It is a day late in my head.', 'Broad below again. You are somebody who likes to know where your feet are. So do I.'],
  block: ['You had stopped just when it was getting interesting. Or just before. I have gone on from there.', 'I turned it round and round to see what you meant. Then I understood that it was my turn to mean something.'],
};
// What has become of it, by how it ends at the top. And of the other one:
// there are two, for whoever lives down there has made the same.
export const BECAME = {
  nest: { says: 'a house for somebody', title: 'Somebody has moved in at the top', line: 'Two wagtails, and a great deal of straw. They did not ask, but they look very pleased.', twin: 'I made one like it, part for part, to have here. This morning there was a hen on it. She will not come down.' },
  light: { says: 'a light to come home by', title: 'It is lit', line: 'There is a small light at the top, and nobody has said who climbs up to it in the evening.', twin: 'I made one like it, part for part, to have here. I put a candle on it yesterday. Did yours go on as well? I thought that I could see it in the water.' },
  vane: { says: 'something that knows about the wind', title: 'It has begun to turn', line: 'There is a wooden fish at the top now. It points at the weather, a little before the weather comes.', twin: 'I made one like it, part for part, to have here. I put a fish on top, since it is the water that we have in common. They must be pointing at each other half the time.' },
};
