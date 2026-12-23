// What becomes of a tune when others hum it. Whoever stops by the brook takes
// the tune of the chimes home, and each has a way of getting it wrong that is
// always the same. The others have it from them, wrong in two ways. Nobody
// says so: it can only be heard (docs/DESIGN.md, “Water”).
// `low`: the voice lies an octave down.
export const HUMMERS = {
  halvard: { how: 'slow', low: true,
    own: 'It has settled in my hands. I plane in time to it now, and it is a slow plank.',
    from: 'I have it from {who}. It wanted a little more time, so I gave it some.',
    mine: 'Somebody down by the brook has got it right at last. That is how it goes.' },
  isa: { how: 'double', low: false,
    own: 'I hum it to the hives. They say everything twice, so now I do too.',
    from: 'It came over the fence from {who}. The bees have been at it since.',
    mine: 'Did you hear? The water has started to say it like the bees do.' },
  tobben: { how: 'short', low: true,
    own: 'I hum it while I watch the kiln. I always wake up before the end.',
    from: '{who} hums it, I think. I have never been awake for the last of it.',
    mine: 'The brook stops where I stop. That is the kindest thing anybody has done.' },
  raskin: { how: 'up', low: false,
    own: 'I whistle it to the tops. They are a good bit up, so I start higher.',
    from: '{who} had it first. I have only lifted it, so that it clears the branches.',
    mine: 'It hangs higher now, by the water. I noticed. So did the spruce.' },
  solve: { how: 'again', low: false,
    own: 'I know it by heart! Almost. I begin again every time I get to the hard bit.',
    from: '{who} taught me. Well. {who} hummed, and I was standing there.',
    mine: 'That is MY mistake it is playing! I would know it anywhere!' },
};
export const FIRST = { kicker: 'In the valley', title: 'Somebody is humming', line: 'You know that tune. Or do you?' };
export const LEAST = 3;      // notes before anybody would call it a tune
export const LONGEST = 12;   // as much of it as anybody remembers
export const TOLD_ON = 0.4;  // how likely, of a morning, that one has it from another
export const BETWEEN = [34, 60]; // seconds from one humming to the next
