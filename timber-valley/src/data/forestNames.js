// Names for a forest, for whoever would rather be given one. Each is made of
// words one could find on an old map; none is a real place we know of being
// meant. At least a hundred, and none longer than 22 letters (a test).
export const FOREST_NAMES = `Fernbrook Hollow|Whispering Pines|Amberwood Grove|Mosswater Valley|Foxglove Ridge|Silverleaf Forest|Cedarfall|Willowmere|Pinehaven|Autumn Hollow|Birchwood Creek|Elderwood
Mossy Hollow|Lantern Woods|Birchwater|Quiet Pines|Heron’s Rest|Amber Glade|Fernlight|Cedar Bend|Snowberry Vale|Oxbow Wood|Thistledown|Kettle Lake|Larkspur Hill|Embers End|Willow Reach|Stillwater
Hazel Hollow|Owlwood|Badger’s Bank|Rowan Rise|Linden Lea|Alderbrook|Juniper Slope|Heatherfold|Bramble Down|Sorrel Glen|Clover Bottom|Wren’s Thicket|Otter Bend|Marten Wood|Deerwalk|Hare’s Corner
Lichen Rock|Stonefern|Mistlemere|Dewfall|Evenmere|Morning Ridge|First Light Wood|Longshadow|Candle Hill|Hearthwood|Woodsmoke Vale|Lamplit Hollow|Moonwater|Starling Wood|Northlight|Winterfold
Oakenshore|Old Oak Landing|Ashgrove|Beechen Bank|Sprucefell|Larch Lane|Tall Timber|Rootwell|Seven Birches|Crooked Pine|The Leaning Oak|Pinecone Pass|Acorn Bay|Bark and Bracken|Greenmantle|Leafmeadow
Ripplebrook|Pebble Ford|Trout Pool Wood|Reedwhistle|Ferryman’s Wood|Slow River|Little Falls|Rainwood|Silver Shallows|Lilypad Cove|Brookside Rest|Wellspring Wood|Driftwood End|Quiet Shore|Loon Lake|Bluebell Bank
Wild Thyme Hill|Honeywood|Beeling Meadow|Foxfire Glen|Mushroom Ring|Cranberry Moss|Cloudberry Fell|Bilberry Side|Meadowsweet|Goldenrod Hollow|Nettlecombe|Primrose Steps|Harebell Heath|Cotton Grass Moor|Yarrow Field|Tansy Lane
Hollow Hill|Nobody’s Wood|Far Enough|Homeward Wood|Slumber Hill|Wanderer’s Rest|The Long Quiet|Kindling Hill|Mapmaker’s Wood|Patience Wood|Gentle Rise|Later Lake|Feather Hill|Echo Dell|Tomorrow’s Wood|Hushwood`.split(/[|\n]/);

// Another one than `last`, and not one of the few that were just shown.
export function nameNext(seen = [], rnd = Math.random) {
  const left = FOREST_NAMES.filter((n) => !seen.slice(-40).includes(n));
  return left[Math.floor(rnd() * left.length)];
}
