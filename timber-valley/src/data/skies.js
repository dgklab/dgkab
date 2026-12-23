// Days unlike the others. Every third or fourth day the whole valley is
// something else for a few hours: gone in fog, full of geese, green all over
// at night. Somebody has a feeling about it the evening before. On such a day
// stories and tales take a rest, and there is something to do that can only be
// done then (docs/DESIGN.md, “Days unlike the others”).
//
// seasons, from, to – when; the hours as parts of a day (0.5 is noon)
// weather – what the weather has to be meanwhile
// omen  – the evening before: a sign, never an announcement
// title, text – when it begins
// says  – what people say while it lasts; after: the day after
// was   – for the story of the year: “One day …”
// day   – what there is to do (data/days.js); next: it is there the morning after
export const SKIES = [
  { id: 'fog', seasons: ['spring', 'autumn'], from: 0.24, to: 0.56, weather: 'clear', day: 'fog_bell',
    omen: 'The water is steaming a little this evening, like soup.', title: 'The valley is gone', text: 'One can see as far as the next tree, and then it stops.',
    says: ['I went out to the woodpile, and came home to the wrong house.', 'Say something, so that I know where you are.', 'It is as if somebody had not finished drawing us.'],
    after: 'There was so much here this morning! I had forgotten half of it.', was: 'the fog took the valley, and gave it back after lunch' },
  { id: 'wind', seasons: ['spring', 'autumn'], from: 0.29, to: 0.7, weather: 'clear', day: 'wind_pages',
    omen: 'I have taken in the washing. Do not ask me why. My knee asked for it.', title: 'Everything that can fly is flying', text: 'Hold on to your hat.',
    says: ['WHAT? I SAID, GOOD DAY!', 'I have seen my own hat go by twice.', 'The trees are all talking at once today, like us.'],
    after: 'It is so quiet. I said good morning to a bush, very loudly.', was: 'it blew so hard that everything which could fly did' },
  { id: 'fluff', seasons: ['summer'], from: 0.32, to: 0.7, weather: 'clear', day: 'last_clock',
    omen: 'The dandelions have all gone grey since yesterday. I know how they feel.', title: 'It is snowing, and it is warm', text: 'Fluff, from every dandelion there is, all at once.',
    says: ['One has to wish for each of them. I am eleven hundred behind.', 'I have sneezed four times, and nobody has blessed me yet.', 'Open your hand. No, do not catch it. Just open it.'],
    after: 'There was one in my tea this morning. I let it stay.', was: 'it snowed in the middle of summer, from the dandelions' },
  { id: 'geese', seasons: ['spring', 'autumn'], from: 0.34, to: 0.68, weather: 'clear', day: 'one_goose',
    omen: 'The ducks are looking up. All of them, at nothing.', title: 'They are going over', text: 'Hundreds of them, high up, all talking at once.',
    says: ['I counted to ninety. Then they turned, and I had to start again.', 'They have been to places. One can hear it.', 'Every year I think: take me. And then I think of my bed.'],
    after: 'There was a feather on my step. I think that it was a thank you.', was: 'the geese went over, all day long' },
  { id: 'stars', seasons: ['summer', 'autumn'], from: 0.78, to: 0.995, weather: 'clear', day: 'fallen_star', next: true,
    omen: 'Do not go to bed too early tomorrow. That is all I am saying.', title: 'The stars are coming loose', text: 'One there. And there! Stay up for a while.',
    says: ['I have used up all my wishes. May I borrow one?', 'THERE! No. You looked the wrong way. There!', 'My grandmother said that each of them is somebody who has just remembered something.'],
    after: 'One of them came down on this side of the water. I heard it. It said “pff”.', was: 'the stars came loose, and people stayed up' },
  { id: 'aurora', seasons: ['winter'], from: 0.76, to: 0.995, weather: 'clear', day: 'lie_down',
    omen: 'My hair is standing on end, and I have not seen anything frightening. Not yet.', title: 'The sky has caught fire, and it is green', text: 'It makes no sound. One would think that it ought to.',
    says: ['Whisper. I do not know why. One just does.', 'They say that one must not whistle at it. I have never dared to find out what happens.', 'I went in for my mittens and came out without them.'],
    after: 'I dreamed in green.', was: 'the sky burned green over the snow, without a sound' },
  { id: 'snow', seasons: ['winter'], from: 0.24, to: 0.74, weather: 'snow', day: 'snow_room',
    omen: 'It smells of iron, and the sky has gone yellow at the edge.', title: 'It has been saving up', text: 'So much snow that there is no edge to anything any more.',
    says: ['I have shovelled my path. I believe that it was my path.', 'Listen. No, that is it. That is what I wanted you to hear.', 'My door opens inwards. I have never been so pleased with a door.'],
    after: 'I found the path again this morning. It had moved.', was: 'it snowed until there was no edge to anything' },
  { id: 'moon', seasons: ['summer', 'autumn', 'winter'], from: 0.76, to: 0.995, weather: 'clear', day: 'moon_pail',
    omen: 'It is pulling at me already. At the porridge, too.', title: 'The moon has come closer', text: 'One could read out here. Somebody is.',
    says: ['I came out to see what was shining. It was everything.', 'I have two shadows this evening. The other one is better at dancing.', 'One ought to go to bed. One ought to do so many things.'],
    after: 'Did you sleep? Nor did I. It was not that sort of night.', was: 'the moon came so close that nobody went to bed' },
];
export const SKY_BY_ID = Object.fromEntries(SKIES.map((k) => [k.id, k]));
