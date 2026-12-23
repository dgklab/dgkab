// What is it for? Sooner or later a neighbour stops by the thing the brook
// turns (data/turning.js) and asks. They have looked closely, and guess from
// what is fastened to it. Your answer goes up on a sign. The morning after,
// they have taken you at your word; a few days later it has gone further than
// anybody meant (systems/purposes.js; docs/DESIGN.md, “Water”).
//   of   – any of these being turned makes the guess possible; none: always
//   say  – your answer; name: what the sign says from then on; reply: theirs
//   then – [the next morning, three days on]: { line, put }. What stands there
//          the second time takes the place of what stood there the first.
const put = (model, n = 1, opts, kind = 'solid') => ({ model, n, opts, kind });
const flowers = (n) => put('t_bloom', n, undefined, 'flat');

export const ASKS = [
  'I have walked round it three times. I give up. What is it for?',
  'I do not want to be the one who asks. But what is it for?',
  'It is very fine. I stood here for a good while. What does it do, when it is done?',
];
export const AGAIN = 'You have been building on it. Is it still “{name}”?';
export const TITLE = 'What is it for?';
export const PURPOSES = [
  { id: 'owls', of: ['owl_shelf', 'carving'], say: 'It is a school for owls', name: 'The School for Owls', reply: 'I thought as much. They have that look, as if somebody had just asked them something. Is there room for more pupils?',
    then: [{ line: 'Four small stools have been set out in front, in a row. Nobody has admitted to it. The owls have been told to sit up straight.', put: [put('t_stool', 3)] },
      { line: 'The first owl has passed its exam. It was asked what a tree is, and said nothing for so long that they gave it full marks.', put: [put('t_stool', 2), put('t_bunting')] }] },
  { id: 'goose', of: ['wicker_goose', 'beehive'], say: 'It is a dancing school', name: 'The Dancing School', reply: 'And the goose is the teacher. Of course. I had thought it was a pupil, and a slow one.',
    then: [{ line: 'Somebody has carried a drum here. Everybody says that they were only passing. Everybody was out of breath.', put: [put('t_drum')] },
      { line: 'They all know the waddle by now. It is one step to the left, one to the right, and an offended look over the shoulder.', put: [put('t_drum'), put('t_lantern', 2)] }] },
  { id: 'cat', of: ['cat_basket', 'bench', 'bench_two', 'arbour', 'rowboat'], say: 'It rocks people to sleep', name: 'The Rocking Place', reply: 'I shall not try it. I only want to see how it is fastened. I shall sit down for just a moment.',
    then: [{ line: 'Yesterday’s inspection lasted until dark. A seat has been put beside it, for those who wait their turn.', put: [put('t_seat')] },
      { line: 'There is a list now, of who sleeps when. The cat has written itself in on every line. Nobody knows how.', put: [put('t_seat'), put('t_lantern')] }] },
  { id: 'clock', of: ['cabin', 'home_solve', 'year_pole', 'home_raskin', 'home_halvard', 'home_isa', 'home_tobben'], say: 'It is a clock', name: 'The Brook Clock', reply: 'What time is it, then? …Aha. It says that it is now. That is correct. I have never seen one that was so exact.',
    then: [{ line: 'All the neighbours have set themselves by it. Dinner was at now, and everybody came in time.', put: [put('t_stones')] },
      { line: 'It rained, and the brook ran faster. The whole valley was finished with Tuesday by two o’clock.', put: [put('t_stones'), flowers(3)] }] },
  { id: 'round', of: ['birdhouse', 'planter', 'lantern', 'snow_lantern', 'year_pole'], say: 'It is a merry-go-round', name: 'The Merry-go-round', reply: 'For whom? …Oh, for them. I looked in through the little door, and there was somebody in there with their eyes shut, smiling.',
    then: [{ line: 'There is bunting up, and a stool for whoever sells the tickets. A ticket costs one leaf. It is a different leaf every day.', put: [put('t_bunting'), put('t_stool')] },
      { line: 'So many leaves have been paid that somebody has had to rake the till. Two snails have gone round since yesterday, and refuse to get off.', put: [put('t_bunting'), put('t_potatoes', 2)] }] },
  { id: 'band', of: ['log_rack', 'woodpile', 'cairn', 'sawmill', 'carpentry', 'lathe'], say: 'It is an orchestra', name: 'The Brook Orchestra', reply: 'I wondered why my foot was going. Is it allowed to join in, or is that for later?',
    then: [{ line: 'There were three drums here this morning. By lunch there was one. The other two have been asked to practise at home.', put: [put('t_drum'), put('t_stool', 2)] },
      { line: 'They held a concert. It had one note, but a very good one, and it was played for as long as anybody wanted.', put: [put('t_drum'), put('t_stool', 2), put('t_lantern')] }] },
  { id: 'ship', of: ['ship_vane', 'rowboat'], say: 'It is a ship', name: 'The Ship That Stays', reply: 'Then she has the best harbour I have seen. She has not left it once. When do we cast off?',
    then: [{ line: 'A barrel of water and some trays of food have been carried on board. One should be ready. It is a long way, whichever way it is.', put: [put('t_barrel'), put('t_trays')] },
      { line: 'They have been at sea for three days now. The captain reports grass on all sides, and that the crew is in good spirits.', put: [put('t_barrel'), put('t_bunting')] }] },
  { id: 'waiting', of: ['bench', 'bench_two', 'arbour', 'notice_board', 'fence', 'wattle'], say: 'It is a waiting room', name: 'The Waiting Room', reply: 'For what? …No, do not say it. I shall sit down and find out.',
    then: [{ line: 'Two seats have been added, because there was a queue. Nobody in it knew what for, but it was moving forward nicely.', put: [put('t_seat', 2)] },
      { line: 'It came yesterday. Everybody who was here agrees that it was worth waiting for. Nobody quite saw what it was.', put: [put('t_seat', 2), flowers(3)] }] },
  { id: 'kitchen', of: ['campfire', 'garden_bed', 'kiln', 'nursery'], say: 'It cooks by itself', name: 'The Kitchen Nobody Is In', reply: 'By itself! And who tastes it? …I only ask because I happen to have a spoon with me.',
    then: [{ line: 'There are seven spoons here this morning, and baskets of potatoes. It does cook by itself. It does not eat by itself.', put: [put('t_potatoes', 3)] },
      { line: 'It has invented a soup. There is something in it that nobody recognises, and everybody has had two helpings.', put: [put('t_feast'), put('t_potatoes', 2)] }] },
  { id: 'polite', of: ['torch', 'notice_board', 'owl_shelf'], say: 'It teaches manners', name: 'The Machine for Good Manners', reply: 'It nodded to me. I nodded back. Then it nodded again. I have been here since breakfast.',
    then: [{ line: 'Somebody has carved a face and set it opposite, so that the machine has someone to greet when we are at home.', put: [put('t_face')] },
      { line: 'They have been nodding to each other for three days. Neither wants to be the one who stops first. It is a great friendship.', put: [put('t_face'), flowers(4)] }] },
  { id: 'nothing', of: null, say: 'Nothing at all', name: 'The Thing That Is for Nothing', reply: 'Nothing at all. Do you know, I have been looking for one of those. Everything I have at home is for something.',
    then: [{ line: 'Somebody has planted flowers round it. They are not for anything either. They are said to get on well.', put: [flowers(5)] },
      { line: 'People have begun to come here when they have nothing to do. It is busy, but in a very quiet way.', put: [flowers(5), put('t_seat')] }] },
  { id: 'ask', of: null, say: 'I was hoping you would know', name: 'The Mystery', reply: 'Me? …Give me until tomorrow. I shall ask around, without letting anybody notice that we do not know.',
    then: [{ line: 'It got out. Every neighbour has an explanation, and there is a trestle here with six drawings on it. All of them are the right way up, except possibly one.', put: [put('t_trestle')] },
      { line: 'They have agreed at last. It is for finding out what it is for. It is working very well.', put: [put('t_trestle'), put('t_bunting')] }] },
];
export const PURPOSE_BY_ID = Object.fromEntries(PURPOSES.map((p) => [p.id, p]));
export const LEAST = 3;      // different things that turn, before anybody wonders
export const DAYS = [1, 3];  // after the answer
