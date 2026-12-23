// What they say about you. A tale begins with something you really did, and is
// told three times, by whoever lives here. What you say about it the first two
// times decides how it goes on: agree (or only smile) and it grows; say that
// it was not quite like that and it turns modest, which is worse. The third
// time it is finished, and is carved into the story post by the fire.
// Ember’s legend (data/legend.js) came about in exactly this way.
//
// check – (s) => the number it begins with, or 0 as long as there is no tale
// sign  – what is carved: see t_storypost in world/folkModels.js
// tell  – [first, { up, down }, { up, down }]; {n} is the number, as it was
import { felledIn } from './legend.js';

const at = (n, min) => (n >= min ? n : 0);
export const TALES = [
  { id: 'trees', title: 'The trees', sign: 'tree', check: (s) => at(felledIn(s), 40), truth: 'You have felled {n} trees, one at a time.',
    tell: ['I counted your stumps. {n} of them! When do you do it all?',
      { up: 'They say that you felled {n} trees in one morning, and were home for coffee.', down: 'They say that you did not fell {n} trees at all. You asked them, politely, and they lay down.' },
      { up: 'You looked at a hill, they say, and the trees on it stacked themselves in order of size. The hill apologised.', down: 'You have never touched a tree, they say. You only sat beside each of them until it was ready. Some took a hundred years. You had brought sandwiches.' }] },
  { id: 'planted', title: 'The seedlings', sign: 'sprout', check: (s) => at(s.stats.planted || 0, 25), truth: 'You have planted {n} trees.',
    tell: ['{n} seedlings. I walked round and looked at them, and there was not one that I did not like.',
      { up: 'They say you plant with both hands and one foot. {n} trees before the kettle boiled.', down: 'They say you only dropped a bag with a hole in it, and that the forest was too well brought up to say anything.' },
      { up: 'Where you walk, they say, there is forest behind you. That is why you never go indoors in a straight line.', down: 'The trees plant themselves, they say, so as to be near you. The oaks have a queue.' }] },
  { id: 'clean', title: 'The axe', sign: 'axe', check: (s) => at(s.stats.cleanStrikes || 0, 60), truth: 'Every other stroke or so lands right. It is mostly listening.',
    tell: ['I stood still and listened when you were chopping. It was like somebody knocking on a door, and being let in.',
      { up: 'You can split a hair with that axe, they say. And then put it together again.', down: 'They say that it is not you, it is the axe. You only hold on to it so that it does not walk off.' },
      { up: 'Your axe is heard in the next valley, they say, and people there set their clocks by it. Two of the clocks have married.', down: 'You have no axe, they say. It is a spoon. Nobody has dared to tell you.' }] },
  { id: 'moved', title: 'The house that moved', sign: 'house', check: (s) => at(s.stats.moved || 0, 3), truth: 'You have moved {n} things, to where they looked better.',
    tell: ['Was that not standing over there yesterday? I thought that I was the one who had moved.',
      { up: 'They say you lift whole houses, with people in them, and that the coffee does not even spill.', down: 'They say you do not move anything. You wait until the house feels like it, and walk beside it.' },
      { up: 'You once put the valley a little more to the left, they say. For the view. It has been better ever since.', down: 'The houses here walk about at night, they say, and you tuck them in again in the morning. One of them is afraid of the dark.' }] },
  { id: 'ancient', title: 'The old one', sign: 'ring', check: (s) => at(s.stats.ancientFelled || 0, 1), truth: 'It was very old, and you asked first.',
    tell: ['So you took down one of the really old ones. I heard it all the way home. Then I heard that you sat down by it, afterwards.',
      { up: 'They say it took three days to fall, it was that tall. People had time to go and fetch their relations.', down: 'They say that it was tired, and that you were the first who had asked in four hundred years.' },
      { up: 'It has not landed yet, they say. On clear evenings one can see it, on its way.', down: 'It was not felled, they say. It handed itself over, and took your address.' }] },
  { id: 'sleep', title: 'The sleeper', sign: 'moon', check: (s) => at(s.stats.nights || 0, 3), truth: 'You slept until it was light.',
    tell: ['You sleep well, I hear. I do hear it, too, when the wind is from your side.',
      { up: 'They say you slept so soundly that a bird built a nest in your hat, and moved out again when the young had flown.', down: 'They say you never sleep. You only close your eyes so as not to disturb the night.' },
      { up: 'When you lie down, they say, it gets dark. One year you had a cold, and it was November until March.', down: 'You lend your sleep to whoever needs it, they say. There was a baby on the other side of the water who slept through until school.' }] },
  { id: 'boat', title: 'Over the water', sign: 'boat', check: (s) => at(s.poi?.alpine_landing ? 1 : 0, 1), truth: 'You sailed to the High Valley, and came back.',
    tell: ['You have been over to the High Valley. They asked who you were. I said: a person with wet socks.',
      { up: 'They say you rowed all the way without oars. You thanked the water, and it did the rest.', down: 'They say you lost your way, and were too polite to turn round until you had greeted everybody.' },
      { up: 'You did not take the boat, they say. You asked the other shore to come over here. It stayed for supper.', down: 'You have never left, they say. It is the other valleys that come past, slowly, to have a look at you.' }] },
  { id: 'cat', title: 'The cat', sign: 'cat', check: (s) => (s.cat?.name ? 1 : 0), truth: 'A cat moved in with you. It was the cat’s idea.',
    tell: ['Is it your cat, or are you its forester? I only ask because it answered when I called you.',
      { up: 'They say that your cat speaks four languages, and that you translate to the fifth.', down: 'They say that it is the cat who runs the place, and that you are very good at your job.' },
      { up: 'It is not a cat, they say. It is a lynx who retired. It reads your letters, and has corrected some of them.', down: 'You ARE the cat, they say. The tall one in the hat is somebody it knows.' }] },
  { id: 'notes', title: 'The one who helps', sign: 'heart', check: (s) => at(s.stats.commissions || 0, 6), truth: 'You have done {n} errands for other people.',
    tell: ['{n} notes on that board, and you have seen to every one. I only pin things up now to find out if you are at home.',
      { up: 'They say that one only has to think of a chair, and you come round the corner with it.', down: 'They say you do it to get some peace. It is not working. We like you.' },
      { up: 'Somebody over the mountains sneezed, they say, and there you were with a handkerchief, in oak.', down: 'It is not you who does it, they say. It is seven people who look alike. That would explain a good deal.' }] },
  { id: 'feast', title: 'The evening by the fire', sign: 'fire', check: (s) => at(s.stats.feasts || 0, 1), truth: 'Everybody came, and stayed until the fire went down.',
    tell: ['I still find crumbs in my pocket from that evening. I am saving them.',
      { up: 'They say that we danced until the trees joined in. The birches lead. The oaks step on people’s feet.', down: 'They say it was a very quiet evening, and that somebody hummed. The valley has been humming since.' },
      { up: 'That evening is still going on, they say. If one goes far enough into the wood one can hear the kantele, and somebody asking for more soup.', down: 'There was no fire at all, they say. Everybody was just that glad.' }] },
  { id: 'tunes', title: 'The music', sign: 'note', check: (s) => at(s.stats.tunes || 0, 2), truth: 'You played a little one evening, for nobody in particular.',
    tell: ['It was you who played, was it not? I stood outside until my feet were cold. No, no. Go on.',
      { up: 'They say that the river stopped to listen, and that there was a flood of politeness upstream.', down: 'They say you only touched the strings by mistake, looking for your glasses. It was the best thing we have heard.' },
      { up: 'You played so softly, they say, that spring came early in order not to miss the end.', down: 'It was the instrument that played you, they say. You were in tune.' }] },
  { id: 'figured', title: 'The wood with pictures', sign: 'eye', check: (s) => at(s.stats.figured || 0, 2), truth: 'You have found figured timber {n} times. You looked closely.',
    tell: ['How do you find those trees with the patterns in them? I have walked past the same ones for years, and seen wood.',
      { up: 'They say that you see right through bark. People have begun to button their coats.', down: 'They say that you talk to the trees, and that the vain ones cannot keep it to themselves.' },
      { up: 'In one of your boards, they say, there was a map of the whole valley, with a cross where you were standing. And you were surprised.', down: 'There are no patterns, they say. It is only that things look better when you have looked at them.' }] },
  { id: 'mornings', title: 'The curious one', sign: 'foot', check: (s) => at(s.stats.days || 0, 4), truth: 'You went and had a look, {n} mornings.',
    tell: ['You are always the first to go and look when there is something. It is nice to have somebody who looks.',
      { up: 'They say you followed some tracks for three weeks, and that they were your own. You were very pleased to meet yourself.', down: 'They say that it is you who lays the tracks, and that the rest of us are the ones who are being led home.' },
      { up: 'You have met whoever walks here in the night, they say. You play cards on Thursdays. You are not allowed to tell, and you have told everybody.', down: 'There is nobody who walks here in the night, they say. It is the valley, and it only wants you to come out.' }] },
  { id: 'answers', title: 'The one they ask', sign: 'talk', check: (s) => at(Object.keys(s.folk?.done ?? {}).length, 5), truth: 'They have asked you {n} times, and you said what you thought.',
    tell: ['We could decide things for ourselves, you know. It is only that it is more fun to ask you.',
      { up: 'They say a king came here to ask what to do with his country. You said: a bench. They are said to be very happy there.', down: 'They say you only answer “hm”. It is all in how you say it.' },
      { up: 'The weather comes and asks, they say. That was you, with the rain on Wednesday. It was a good choice.', down: 'You have never answered anything, they say. People hear what they wanted to say themselves, and go home and do it.' }] },
];
export const TALE_BY_ID = Object.fromEntries(TALES.map((t) => [t.id, t]));
// What each of them says before it.
export const OPENERS = {
  halvard: ['They were talking about you down by the water.', 'I heard it from a man in a boat.', 'I only pass on what the wind says.'],
  isa: ['The bees had this from somebody.', 'I was not listening. I was only standing very near.', 'Do sit down. This is about you.'],
  tobben: ['I heard this at the kiln, at three in the morning, so it is as true as anything.', 'It is not for me to say. So I will say it quickly.', 'Smoke gets everywhere, and so does this.'],
  raskin: ['I do not pass on gossip. This is a report.', 'I have made a note of it, with the date.', 'My sources are two finches and a cousin.'],
  solve: ['Have you HEARD?', 'You will never guess what they say about you!', 'I did not make this up. I only helped it a little.'],
};
export const REPLIES = [
  { say: 'That is exactly how it was', up: true, back: ['I knew it! I shall tell it just like that. More or less.', 'That is what I said. Nobody wanted to believe the part with the hat.', 'Good. It is so much easier to tell when it is true.'] },
  { say: 'It was not quite like that', up: false, back: ['No, that is what they said that you would say.', 'So modest. That will have to go in as well.', 'I see. I will put it right the next time. In my own way.'] },
  { say: 'Say nothing, and smile', up: true, back: ['Aha. AHA. I saw that.', 'That smile is going into the story.', 'One does not have to say anything. It says itself.'] },
];
export const DONE = ['It is finished now. One cannot put anything more on that one. We have carved it into the post.', 'There. That is how it will be told when we are all gone. It is on the post, so now it is true.'];
