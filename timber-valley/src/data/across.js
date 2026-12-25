// Tobben, on the other side of the stream (systems/across.js): there is smoke
// over there from the first day, and somebody beside it. What they say.
export const WHO = 'tobben';
export const A_DAY = 3;          // trees they see to in a day
export const LEAVE = 2;          // of each kind, always left standing
export const HAIL = 16;          // how far away one can be and still be waved at
export const CALL = 19;          // … and be heard
export const SAYS = {
  // Before there is a bridge.
  first: 'Hello over there! I have two good hands, and nobody to lend them to! If only one could get across!',
  calls: ['Oak would do for a bridge! Four good beams! I would come over the same day!', 'I have put up a post where the bank is firm! You will see the red rag!', 'It is very quiet on this side! Good quiet, but still!'],
  coming: ['Coming! Coming! Do not go anywhere!', 'It holds! Look, it holds!'],
  wrong: ['A handsome bridge! But it comes ashore on your own side! The post with the red rag, that is me!'],
  blocked: ['There is the bridge! And there is a tree right in front of it! If somebody with an axe would see to it, I am on my way!'],
  // The first thing said on your side.
  comes: 'Both feet dry! Do you know how long I have looked at this side? Put a mark on the trees you want down, and I will see to some of them every morning.',
  // On the job, on the way, and when there is nothing marked.
  busy: ['This one? You chose well. It will fall that way. I think.', 'You take that one and I take this one. Then we both have something to do.', 'I count the rings afterwards. It would be rude not to.'],
  carry: ['These go to your place. Mind your toes.', 'Heavy is good. Heavy burns long. Not that I would burn yours.'],
  none: ['Nothing is marked, so I mind my kiln. Say the word when there is something.', 'No marks today. That is a fine day too.'],
  waits: ['I look in on the one that is to grow old. It says there is no hurry.', 'Waiting for a tree is the easiest work I have had.'],
  lone: ['There are hardly any of that kind left, so I walked past it. We can plant a few first.'],
  done: ['That is my share for today. My back agrees.', 'The rest can stand until tomorrow. Trees are good at that.'],
  night: ['I sit up with the kiln. You go to bed. One of us should.', 'I can see your light from here now. It used to be just dark.'],
  cut: ['The bridge is gone! Never mind. I have my kiln, and you know where I am.'],
  // When they come on an errand later, and once they live here.
  ruin: 'There is an old workshop in the grove behind my kiln. I have only looked in through the window. Somebody left in the middle of a chair.',
  knows: ['I still look down between the boards when I walk over. The water is in a hurry. I am not.', 'I used to only see your smoke. Now I know what is for dinner.'],
  settled: 'I came over your bridge with one shovel. And now look. I have a door.',
};
