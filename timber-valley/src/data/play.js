// The play. One morning there is a little stage by your cabin. Your neighbours
// have made a puppet play about somebody who came to a valley, and only one
// part is still free. Every scene is something that has happened here, in this
// very valley, more or less as they remember it (systems/play.js).
export const PLAY = {
  up: { kicker: 'By your cabin', title: 'Somebody has built a stage', line: 'It is very small, and there are chairs. One part is still free.' },
  again: { kicker: 'By your cabin', title: 'There is a new play', line: 'It is said to be about the same person. Things have happened to them since.' },
  title: 'The forester and the valley', part: 'We all know our parts by heart. Only one is free, and it is the longest. Who plays the forester?',
  none: 'A stick with a hat on', begin: 'Up with the curtain', hint: 'Move the forester with a finger', next: 'Go on', more: 'Once more', asks: 'What does the forester say?',
  after: 'They have left it standing. One never knows when there will be more.',
};
// When a play is sent to somebody (systems/play.js: On tour).
export const TOUR = {
  send: 'Send it to somebody', copied: 'Copied · send it to somebody who likes the theatre', text: (name, link) => `A very small play about ${name}. The leading part is free. ${link}`,
  kicker: 'A play on tour', title: (n) => `From ${n}`, part: 'The forester of that valley could not come. Would you mind? It is the leading part, but there is hardly anything to learn.',
  there: (n, say) => `In ${n}, the forester said this instead: ${say}`, same: (n) => `That is what the forester in ${n} said, too. Word for word.`, unsaid: (n) => `In ${n}, nobody has said the last line yet.`, silent: (n) => `In ${n}, the forester said nothing at all.`,
  tell: 'Tell them what you said', told: 'Copied · send it to them', untold: 'Could not be copied', reply: (n, w) => `I played the leading part in the play about ${n}. At the end I said ${w.id === 'quiet' ? 'nothing at all.' : `${w.say.replace(/”$/, '')}${/[?!]”$/.test(w.say) ? '' : '.'}”`}`,
  own: 'What would a play about you be about?', go: 'Find out', back: 'Back to your valley', bad: 'That play could not be opened. Has all of it come along?',
};
export const LEAST = 6, SCENES = 4, AGAIN = 4; // scenes to choose from before the first; in each play; days between
// prop – what is on the stage (ui/stageDraw.js). a – before the forester has
// got there, b – after. {…} is filled in with what is true here.
export const ALWAYS = { id: 'door', prop: 'door', a: 'Once there was a valley where nobody knew what a door was for.', b: 'Then somebody came and made one. After that there was a great deal of coming and going.' };
export const SCENE = [
  { id: 'trees', prop: 'tree', a: 'The forester used to talk to the trees. It is said that they answered by lying down.', b: 'That made {felled} of them. And {planted} small ones got up instead, and asked what had happened.' },
  { id: 'cat', prop: 'cat', a: 'Then there was {cat}, who owned the forester.', b: 'The part of {cat} was offered to {cat}, who said no. This is a spoon.' },
  { id: 'water', prop: 'spring', a: 'One morning there was water in the grass. Everybody looked at it. It looked back.', b: 'The forester drew a line in the ground with one finger. “Oh,” said the water. “THERE.”' },
  { id: 'tune', prop: 'bells', a: 'The brook could sing. It knew {notes} notes, and was very proud of them.', b: 'Everybody here has had it in their heads ever since. We are not complaining. We are humming.' },
  { id: 'wheel', prop: 'cog', a: 'There was also a machine. Nobody dared to ask what it was for.', b: '“{purpose},” said the forester. And so it was. That is how things are decided here.' },
  { id: 'given', prop: 'gift', a: 'The forester gave {who} a piece of wood, and did not say what it was.', b: '“{Took}!” cried {who}. The forester nodded, as if that had been the idea all along.' },
  { id: 'colour', prop: 'house', a: 'It was an ordinary house, on an ordinary morning. And then came the forester with a brush.', b: '{Colour}! By the end of the week nobody could remember it any other way. Mind the wall. It is still wet.' },
  { id: 'pair', prop: 'boat', a: 'By the same water, far away, sat somebody whom nobody had met.', b: 'They made something together, those two, half each. It is standing by the spring. One of them has still not seen it.' },
  { id: 'advice', prop: 'chair', a: 'Now and then somebody asked the forester for advice, which is a thing one should be careful with.', b: 'And since then {says}. Nobody regrets it. Nobody much, at least.' },
  { id: 'fish', prop: 'lake', a: 'The forester sat by the lake for a long time, and looked at a piece of string.', b: 'The part of the fish is played by a real fish, who could not come.' },
  { id: 'night', prop: 'moon', a: 'In the evenings there was a light in the window, up at the forester’s.', b: 'We have never said so, but it is by that light that we find our way home.' },
];
export const END = {
  prop: 'moon', a: 'And one evening the forester stood and looked out over all of it. It was quite quiet. And the forester said:',
  ways: [
    { id: 'more', say: '“It is not finished”', line: 'And everybody was so relieved to hear it that they forgot to clap. Then they remembered.', later: '“It is not finished.” I say it to myself in the mornings now. It gets me out of bed.' },
    { id: 'food', say: '“Shall we eat?”', line: 'It is regarded as the finest line in the whole play. The audience had left before the curtain came down, in the direction of the soup.', later: 'We are still quoting you. “Shall we eat?” It suits almost any situation.' },
    { id: 'quiet', say: 'Nothing at all', line: 'It was so quiet that one could hear the trees grow. Somebody sniffed. It was the producer.', later: 'That bit at the end, where you said nothing. I have thought about what you meant by it. I agree.' },
    { id: 'thanks', say: '“Thank you for coming”', line: '“But it was YOU who came,” said the whole front row, all at once. That was not in the script.', later: '“Thank you for coming,” you said. And there we sat, who had only walked across the grass.' },
  ],
};
