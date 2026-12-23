// Somebody has been here. One morning, or when you come back after some hours,
// there is something outside your cabin that was not there before. Nobody says
// whose doing it was. Ask them: whoever it was says so, and the others have
// seen something, each a little more than the last (systems/traces.js).
export const TRACE = {
  up: { kicker: 'Outside your cabin', title: 'Somebody has been here' }, ask: 'Was it you?',
  hint: 'Nobody says who it was. Somebody may have seen something.', heard: 'What they have seen', done: (n) => `It was ${n}.`,
  under: 'Somebody has been at your cabin', back: 'And somebody has been at your cabin.',
};
export const LEAST = 3, STAYS = 3, AGAIN = 3; // neighbours needed; days it lies there; days between two
// why – what they say about it; cat – what became clear, if it was the cat.
export const TRACES = [
  { id: 'stool', model: 't_stool', says: 'a stool, turned towards the view', line: 'It is not yours. The grass around it is quite flat, and the seat is warm.', why: 'Yes. One sees the whole valley from there. I was only going to sit for a minute, and then it was dark.', cat: 'There are hairs on the seat. They are {cat}’s. How the stool got here is another question.' },
  { id: 'light', model: 't_lantern', says: 'a lantern, lit, in broad daylight', line: 'Somebody has hung it up outside your cabin, and gone.', why: 'It was dark at your place last night. I did not like it. So I hung one up and slept much better.', cat: 'There are paw marks on the glass. {cat} has been hunting moths by it all night, and wants it left where it is.' },
  { id: 'stones', model: 't_cairn', opts: { n: 2 }, says: 'five stones, one on top of the other', line: 'They have been put there with great care. The smallest one is on top.', why: 'You noticed! It is one stone for every time you have helped me. I ran out of flat ones.', cat: 'The topmost stone is on the ground again. {cat} looks at it, and then at you. Now it is as it should be.' },
  { id: 'washing', model: 't_washing', says: 'washing, on a line', line: 'None of it is yours. It smells good, and one of the socks has no partner.', why: 'You have the best wind in the valley. I did not think that anybody would mind. Do you happen to have seen a sock?', cat: 'Under the porch you find a sock, and on the sock lies {cat}. That is one thing cleared up, at least.' },
  { id: 'picnic', model: 't_picnic', says: 'a blanket, and crumbs', line: 'Two have eaten here. One of them has taken only the crusts.', why: 'I had meant to ask you to breakfast, but you were not in. So I ate with a sparrow. It did not say much.', cat: 'There is a piece of cheese missing, and {cat} smells of cheese. The case may be regarded as closed.' },
  { id: 'leaves', model: 't_leaves', says: 'leaves, raked into a heap', line: 'And in the middle of the heap is a hollow, just as large as somebody who has jumped.', why: 'I was raking for you, as a kindness. And then nobody was looking. Were you looking?', cat: 'The heap moves. Two ears come up out of it. It was {cat}, and it still is.' },
  { id: 'page', model: 't_page', says: 'a page out of a book', line: 'It is the last one. Somebody has read it here, on your step, and forgotten it.', why: 'So that is where it was! I did not dare to read the end on my own. Your step is a good place for endings.', cat: 'It has been folded the way things are when somebody has slept on them. {cat} has read it lying down.' },
  { id: 'parcel', model: 't_parcel', says: 'a parcel, with nothing in it', line: 'There is a ribbon round it. You have looked twice. It is quite empty.', why: 'Oh no. Is it empty? Then I know what I have got standing at home on the table, wrapped up in my scarf.', cat: 'It is not empty any longer. It is full of {cat}, who has been waiting for somebody to come and open it.' },
];
// What lies beside it: always true of two of them, so there is somewhere to begin.
export const BESIDE = [
  { of: ['tobben', 'halvard'], line: 'A grey hair has caught on a straw beside it, and it is rather curly.' },
  { of: ['isa', 'raskin'], line: 'Beside it the grass is pressed flat, as when somebody has put down a basket.' },
  { of: ['solve', 'cat'], line: 'The tracks around it are small and light, and turn back once to have another look.' },
];
// What the others have seen, the vaguest first. All of it can be seen on them
// (data/people.js), and some of it is true of more than one.
export const SEEN = {
  tobben: ['They yawned. I could hear it all the way over here.', 'There was a grey beard. That much I saw.', 'They had a red cap on, and an apron.', 'It smelled of smoke afterwards, and nothing was on fire.'],
  halvard: ['They stood for a long time and looked at the weather.', 'There was a grey beard. That much I saw.', 'There was something yellow on their head.', 'I trod in something sticky where they had stood. Tar, I should say.'],
  isa: ['They were talking to somebody, but there was nobody there.', 'They had a basket on their back.', 'A large, pale hat. I never saw the face under it.', 'There was a bee that waited for them. Politely.'],
  raskin: ['They stopped on the way and patted a tree, as one does with a horse.', 'They had no hat. That I am sure of.', 'Green coat, and the hair up in a knot.', 'There were acorns on the ground afterwards. Somebody has a hole in a pocket.'],
  solve: ['They dropped something, and said sorry to it.', 'They had no hat. That I am sure of.', 'Something glittered in their face. Glasses, perhaps.', 'There were shavings on the grass afterwards, as thin as paper.'],
  cat: ['They were in no hurry at all, and did not answer when I said good evening.', 'They had no hat. That I am sure of.', 'It was quite a small person, I thought. With very good posture.', 'They went out through the window. I did not want to say anything.'],
};
export const DENY = {
  tobben: 'Me? I was asleep. For once!', halvard: 'No, no. I should have remembered it. I think.', isa: 'It was not me. But I wish I had thought of it.',
  raskin: 'I was up with the oaks. They will tell you the same.', solve: 'Not this time. Is it bad? It is not bad, is it?',
  cat: '{cat} looks at you for a long while. No. And {cat} is a little disappointed in you.',
};
