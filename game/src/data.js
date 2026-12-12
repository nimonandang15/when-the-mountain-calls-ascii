// data.js — the mountain's cast and catalogue: nine regions, twenty-six kinds
// of enemy, forty pieces of gear with real tradeoffs, shrine blessings, quest
// shapes and the words the pass speaks. Pure data; world.js and engine.js
// decide what to do with it. Art direction: "lantern-lit ink" — a near-black
// pass, one warm lantern radius around @, each biome a two-colour ink wash,
// danger always drawn in the same alarm red so threats read at a glance.

export const REGIONS = [
  { name: 'Emberfoothills', biome: 'ash-grass foothills', floor: '.', wall: '#', hazard: '*', hazardName: 'thorn scrub',
    ink: '#c8b280', wallInk: '#6b5a43', hazardInk: '#7fae4c', accent: '#ffb454',
    flavor: 'Ash-grass and old watch-fires. The pass begins kindly, which is its first lie.',
    enemies: ['rat', 'goat', 'brigand'], weather: 'warm ash-wind' },
  { name: 'Pinefall', biome: 'black pine forest', floor: '.', wall: 'T', hazard: '*', hazardName: 'bramble',
    ink: '#9db98a', wallInk: '#2e5d3a', hazardInk: '#4c7a3f', accent: '#d8e6a0',
    flavor: 'Pines so tall the noon light arrives as green dusk. Something nests above the trail.',
    enemies: ['wolf', 'spider', 'poacher'], weather: 'pine-sap drizzle' },
  { name: 'The Drowned Stair', biome: 'flooded switchbacks', floor: '.', wall: '#', hazard: '~', hazardName: 'black meltwater',
    ink: '#8fb8c8', wallInk: '#3d5a6b', hazardInk: '#2e7fae', accent: '#a0e0ff',
    flavor: 'A stair built for pilgrims, now a waterfall with opinions. Mind the wet stone.',
    enemies: ['eel', 'heron', 'drowned'], weather: 'cold spray' },
  { name: 'Cinder Gallery', biome: 'volcanic galleries', floor: '.', wall: '#', hazard: '^', hazardName: 'ember vents',
    ink: '#d8a078', wallInk: '#7a4632', hazardInk: '#ff6a2a', accent: '#ffd23f',
    flavor: 'Old lava tubes, still warm. The walls tick as they cool, like a clock counting you.',
    enemies: ['salamander', 'cinderimp', 'miner'], weather: 'sulphur breath' },
  { name: 'Bellows Pass', biome: 'wind-scoured saddle', floor: '.', wall: '#', hazard: ':', hazardName: 'scree slope',
    ink: '#cfd4dc', wallInk: '#5a6270', hazardInk: '#9aa4b4', accent: '#ffffff',
    flavor: 'The wind here has a voice and uses it. Loose scree slides under every third step.',
    enemies: ['harpy', 'goat', 'windwraith'], weather: 'howling crosswind' },
  { name: 'The Glasswood', biome: 'frost-glass forest', floor: '.', wall: 'Y', hazard: '~', hazardName: 'thin ice',
    ink: '#bfe3ea', wallInk: '#5f8a96', hazardInk: '#7fd4e8', accent: '#eaffff',
    flavor: 'Trees of frozen sap, chiming when touched. Everything here is beautiful and breakable.',
    enemies: ['frostfox', 'icewisp', 'poacher'], weather: 'diamond dust' },
  { name: 'Tomb of Bells', biome: 'buried bell-tombs', floor: '.', wall: '#', hazard: '*', hazardName: 'grave thorns',
    ink: '#c4b5d8', wallInk: '#55486e', hazardInk: '#8a6fc0', accent: '#e0c8ff',
    flavor: 'Bells buried mouth-down so the dead would not hear them. Lately, something rings back.',
    enemies: ['acolyte', 'bellghoul', 'spider'], weather: 'still, listening air' },
  { name: 'The White Teeth', biome: 'glacier fangs', floor: '.', wall: '#', hazard: '~', hazardName: 'crevasse melt',
    ink: '#e8f2f8', wallInk: '#7d94a8', hazardInk: '#4aa8d8', accent: '#ffffff',
    flavor: 'Ice spires like a jaw about to close. The summit weather starts here and means it.',
    enemies: ['yeti', 'frostfox', 'harpy'], weather: 'whiteout gusts' },
  { name: 'Summit Shrine', biome: 'the roof of the pass', floor: '.', wall: '#', hazard: '^', hazardName: 'sky-fire scorch',
    ink: '#f0dca8', wallInk: '#8a744a', hazardInk: '#ffb02a', accent: '#fff3c8',
    flavor: 'A shrine above the clouds, where the quest waits — and whatever guards it.',
    enemies: ['acolyte', 'windwraith', 'yeti'], weather: 'thin, holy cold' },
];

// Enemy kinds. ai: chase | pack | ranged | charger | spitter | summoner |
// skittish | ambush | boss. Telegraphs: ranged/charger/spitter/boss announce
// their next blow a turn early (drawn in alarm red) so positioning matters.
// weak: gear element that hits for double. resist: element halved.
export const ENEMIES = {
  rat:        { glyph: 'r', name: 'ash rat',        hp: 5,  atk: 2, def: 0, xp: 2,  ai: 'pack',     ink: '#b09a7a', weak: 'fire',  note: 'Bold in numbers, cowardly alone. Corner one and its cousins scatter.' },
  goat:       { glyph: 'g', name: 'pass goat',      hp: 9,  atk: 3, def: 0, xp: 3,  ai: 'charger',  ink: '#d8d2c4', weak: 'shock', note: 'Paws the ground, lowers its horns, then charges in a straight line. Step aside.' },
  brigand:    { glyph: 'b', name: 'toll brigand',   hp: 12, atk: 4, def: 1, xp: 5,  ai: 'chase',    ink: '#c86a4a', weak: 'frost', note: 'Charges a toll of blood. Carries the gold of everyone who paid before you.' },
  wolf:       { glyph: 'w', name: 'pine wolf',      hp: 10, atk: 4, def: 0, xp: 5,  ai: 'pack',     ink: '#aab4c0', weak: 'fire',  note: 'Hunts the flank, never the front. A wall at your back halves its courage.' },
  spider:     { glyph: 's', name: 'bell spider',    hp: 8,  atk: 3, def: 0, xp: 5,  ai: 'ambush',   ink: '#9a7fc0', weak: 'fire',  note: 'Drops from the dark; its bite leaves poison that ticks while you dither.' },
  poacher:    { glyph: 'p', name: 'glass poacher',  hp: 11, atk: 4, def: 1, xp: 6,  ai: 'ranged',   ink: '#7fae6a', weak: 'shock', note: 'Aims for a full turn — the red line is honest. Break it with a tree or a step.' },
  eel:        { glyph: 'e', name: 'stair eel',      hp: 9,  atk: 4, def: 0, xp: 6,  ai: 'spitter',  ink: '#5fd4c8', weak: 'shock', resist: 'frost', note: 'Spits shocking arcs from the meltwater. Dry stone is your friend.' },
  heron:      { glyph: 'h', name: 'grey heron',     hp: 8,  atk: 5, def: 0, xp: 6,  ai: 'skittish', ink: '#cfd8e2', weak: 'fire',  note: 'Strikes once, hard, then flutters away. Corner it or throw a stone.' },
  drowned:    { glyph: 'd', name: 'drowned pilgrim',hp: 16, atk: 5, def: 1, xp: 8,  ai: 'chase',    ink: '#6a9ab0', weak: 'fire',  resist: 'frost', note: 'Still climbing the stair it died on. It grabs; wet hands slow your steps.' },
  salamander: { glyph: 'l', name: 'ember salamander',hp: 13,atk: 5, def: 1, xp: 8,  ai: 'spitter',  ink: '#ff9a3c', weak: 'frost', resist: 'fire', note: 'Spits ember globs that leave burning ground. Frost gear ends it fast.' },
  cinderimp:  { glyph: 'i', name: 'cinder imp',     hp: 7,  atk: 4, def: 0, xp: 7,  ai: 'skittish', ink: '#ffb02a', weak: 'frost', resist: 'fire', note: 'Dances in, burns you, dances out. Wait for it beside a doorway.' },
  miner:      { glyph: 'm', name: 'mad miner',      hp: 18, atk: 6, def: 2, xp: 10, ai: 'charger',  ink: '#d88a5a', weak: 'shock', note: 'Charges with a pick held high. The telegraph line is where he will be — not you.' },
  harpy:      { glyph: 'H', name: 'bellows harpy',  hp: 13, atk: 6, def: 0, xp: 10, ai: 'charger',  ink: '#e8c8e0', weak: 'shock', note: 'Screams, folds its wings, and stoops. Scree and high ground break the stoop.' },
  windwraith: { glyph: 'W', name: 'wind wraith',    hp: 15, atk: 6, def: 1, xp: 12, ai: 'summoner', ink: '#e8f4ff', weak: 'fire',  resist: 'shock', note: 'Calls smaller winds to itself. Kill the caller, not the called.' },
  frostfox:   { glyph: 'f', name: 'frost fox',      hp: 12, atk: 6, def: 0, xp: 11, ai: 'pack',     ink: '#dff4ff', weak: 'fire',  resist: 'frost', note: 'White on white until it moves. Its bite numbs: frozen feet, slower turns.' },
  icewisp:    { glyph: 'o', name: 'ice wisp',       hp: 9,  atk: 5, def: 0, xp: 11, ai: 'ranged',   ink: '#a0e8ff', weak: 'fire',  resist: 'frost', note: 'A lantern of cold that aims true. Fire gear pops it like a soap bubble.' },
  acolyte:    { glyph: 'a', name: 'bell acolyte',   hp: 16, atk: 6, def: 1, xp: 13, ai: 'summoner', ink: '#c8a8e8', weak: 'shock', note: 'Rings hand-bells and the tomb answers. Silence the ringer first.' },
  bellghoul:  { glyph: 'G', name: 'bell ghoul',     hp: 24, atk: 8, def: 2, xp: 16, ai: 'chase',    ink: '#a888c8', weak: 'fire',  note: 'Wears a bell for a head. Every step it takes is announced; use the warning.' },
  yeti:       { glyph: 'Y', name: 'white-teeth yeti',hp: 30,atk: 9, def: 2, xp: 20, ai: 'charger',  ink: '#ffffff', weak: 'fire',  resist: 'frost', note: 'Charges through scree and shrine alike. Let it charge past you into the wall.' },
  summitguard:{ glyph: 'K', name: 'summit guard',   hp: 34, atk: 9, def: 3, xp: 26, ai: 'chase',    ink: '#ffd23f', weak: 'shock', note: 'The shrine keeps one guard, and the guard keeps the shrine. It braces well.' },
  beast:      { glyph: 'B', name: 'THE BEAST OF THE PASS', hp: 70, atk: 11, def: 3, xp: 80, ai: 'boss', ink: '#ff4a3c', weak: 'fire', note: 'It has eaten every toll, bell and pilgrim for a hundred years. It telegraphs honestly.' },
  cursewarden:{ glyph: 'C', name: 'curse warden',   hp: 55, atk: 10, def: 3, xp: 70, ai: 'boss',    ink: '#c05aff', weak: 'shock', note: 'The curse given hands. Break its stones and it weakens; ignore them and it feeds.' },
  relickeeper:{ glyph: 'R', name: 'relic keeper',   hp: 58, atk: 10, def: 3, xp: 70, ai: 'boss',    ink: '#ffb454', weak: 'frost', note: 'It does not want the relic. It wants no one to have it. There is a difference, and it kills.' },
  stormwolf:  { glyph: 'w', name: 'storm wolf',     hp: 18, atk: 8, def: 1, xp: 16, ai: 'pack',     ink: '#8fd0ff', weak: 'fire',  note: 'The return storm hunts in packs. These were pine wolves, once, before the pass changed.' },
  awakened:   { glyph: 'A', name: 'awakened pilgrim',hp: 26,atk: 9, def: 2, xp: 22, ai: 'chase',    ink: '#ff8a6a', weak: 'fire',  note: 'Your passing woke it. On the way back, everything you spared remembers you.' },
  galeimp:    { glyph: 'i', name: 'gale imp',       hp: 12, atk: 7, def: 0, xp: 14, ai: 'skittish', ink: '#c8f0ff', weak: 'shock', note: 'The storm made small and spiteful. It steals a turn, then a meal, then your nerve.' },
};

// Gear. slot: weapon | armor | charm | pack. Every piece trades something:
// weight slows the dash, cursed pieces are strong and sticky, elemental
// pieces counter whole biomes. dmg/def are the honest core; mods are flavour
// the engine reads (reach, knock, crit, resist, light, regen, thorns...).
export const GEAR = [
  { id: 'stick',      glyph: '/', name: 'walking stick',       slot: 'weapon', dmg: 3,  price: 0,   note: 'Better than fists. Barely. The mountain respects honesty.' },
  { id: 'knife',      glyph: '/', name: 'toll-knife',          slot: 'weapon', dmg: 4,  crit: 20, price: 18, note: '+20% crit. Brigands carry these; now so do you.' },
  { id: 'spear',      glyph: '/', name: 'pilgrim spear',       slot: 'weapon', dmg: 5,  reach: 2, price: 30, note: 'Reach 2: strike over a hazard, a doorway, a friend-shaped problem.' },
  { id: 'hammer',     glyph: '/', name: 'miner hammer',        slot: 'weapon', dmg: 7,  knock: 1, heavy: 1, price: 42, note: 'Knocks enemies back a tile. Heavy: dashing costs double stamina.' },
  { id: 'emberblade', glyph: '/', name: 'ember blade',         slot: 'weapon', dmg: 6,  element: 'fire', price: 65, note: 'Fire: double harm to frost and tomb things. Melts thin ice underfoot, careful.' },
  { id: 'frostbrand', glyph: '/', name: 'frostbrand',          slot: 'weapon', dmg: 6,  element: 'frost', price: 65, note: 'Frost: double harm to ember things; slows what it cuts.' },
  { id: 'stormlance', glyph: '/', name: 'storm lance',         slot: 'weapon', dmg: 6,  element: 'shock', reach: 2, price: 80, note: 'Shock + reach 2. Harpies and acolytes hate this one trick.' },
  { id: 'bellmaul',   glyph: '/', name: 'bell maul',           slot: 'weapon', dmg: 9,  knock: 2, heavy: 1, cursed: 1, price: 90, note: 'CURSED: huge harm, knocks 2 tiles, will not leave your hand until a shrine lifts it.' },
  { id: 'glassbow',   glyph: '}', name: 'glasswood bow',       slot: 'weapon', dmg: 5,  ranged: 6, price: 70, note: 'Throw-key (f) shoots arrows instead of stones: 6 tiles, honest telegraphs of your own.' },
  { id: 'goathorn',   glyph: '/', name: 'goat-horn dagger',    slot: 'weapon', dmg: 5,  crit: 30, price: 48, note: '+30% crit, and goats nod at you with professional respect.' },
  { id: 'ashcloak',   glyph: '[', name: 'ash cloak',           slot: 'armor', def: 1, price: 15, note: 'Light, warm, smells of watch-fires. +1 defence.' },
  { id: 'pinebark',   glyph: '[', name: 'pinebark cuirass',    slot: 'armor', def: 2, resist: 'poison', price: 38, note: '+2 defence, poison cannot take hold. Splinters, though.' },
  { id: 'waxcoat',    glyph: '[', name: 'waxcloth coat',       slot: 'armor', def: 2, resist: 'frost', price: 40, note: '+2 defence, frost bites and water cannot slow you.' },
  { id: 'cinderplate',glyph: '[', name: 'cinder plate',        slot: 'armor', def: 3, resist: 'fire', heavy: 1, price: 72, note: '+3 defence, fireproof. Heavy: dashing costs double stamina.' },
  { id: 'glassmail',  glyph: '[', name: 'glass mail',          slot: 'armor', def: 3, thorns: 2, price: 78, note: '+3 defence; attackers take 2 back from the shards. Beautiful, antisocial.' },
  { id: 'bellvest',   glyph: '[', name: 'bell vest',           slot: 'armor', def: 4, heavy: 1, cursed: 1, price: 95, note: 'CURSED: +4 defence, rings when you sneak (you cannot sneak), shrine or nothing.' },
  { id: 'summitmail', glyph: '[', name: 'summit mail',         slot: 'armor', def: 5, resist: 'frost', heavy: 1, price: 130, note: '+5 defence, frostproof. The best coat on the mountain, and it knows it.' },
  { id: 'lantern',    glyph: '"', name: 'brass lantern',       slot: 'charm', light: 3, price: 25, note: '+3 lantern radius. Seeing the telegraph early is a kind of armour.' },
  { id: 'embercharm', glyph: '"', name: 'ember charm',         slot: 'charm', resist: 'fire', price: 34, note: 'Fire and burning ground cannot hurt you.' },
  { id: 'frostcharm', glyph: '"', name: 'frost charm',         slot: 'charm', resist: 'frost', price: 34, note: 'Cold, ice and numb bites cannot slow you.' },
  { id: 'stormcharm', glyph: '"', name: 'storm charm',         slot: 'charm', resist: 'shock', price: 34, note: 'Shock arcs and spits slide off you.' },
  { id: 'thorncharm', glyph: '"', name: 'thorn charm',         slot: 'charm', thorns: 3, price: 44, note: 'Attackers take 3. The pass learns to keep its hands to itself.' },
  { id: 'heartcharm', glyph: '"', name: 'heart charm',         slot: 'charm', regen: 1, price: 58, note: 'Regain 1 HP every 6 turns. Slow, then suddenly the reason you lived.' },
  { id: 'luckbell',   glyph: '"', name: 'luck bell',           slot: 'charm', crit: 15, price: 52, note: '+15% crit. It rings, very softly, just before you get lucky.' },
  { id: 'windboots',  glyph: '"', name: 'wind boots',          slot: 'charm', dash: 1, price: 60, note: 'Dash costs no stamina and crosses hazards unharmed. The scree envies you.' },
  { id: 'curseeye',   glyph: '"', name: 'curse eye',           slot: 'charm', light: 2, crit: 10, cursed: 1, price: 66, note: 'CURSED: +2 light, +10% crit, and the tomb things always know where you are.' },
  { id: 'rope',       glyph: '%', name: 'climbing rope',       slot: 'pack', price: 20, note: 'Scree and meltwater cannot slide or slow you. A rope is a promise.' },
  { id: 'pitons',     glyph: '%', name: 'iron pitons',         slot: 'pack', price: 22, note: 'High ground gives you +3 harm instead of +2. Own the ledge.' },
  { id: 'salt',       glyph: '%', name: 'tomb salt',           slot: 'pack', price: 24, note: 'Tomb and curse things take +3 from every blow you land.' },
  { id: 'rations',    glyph: '%', name: 'trail rations',       slot: 'pack', price: 12, note: 'Eat with (e) in the pack: +8 HP, no turn spent in danger is wasted.' },
];

// Consumables: used from the pack (i, then letter) or quick keys q / e.
export const CONSUMABLES = [
  { id: 'potion', glyph: '!', name: 'red potion',    price: 16, note: 'Drink (q): +14 HP. Tastes of cherries and decisions.' },
  { id: 'elixir', glyph: '!', name: 'summit elixir', price: 40, note: 'Drink: full HP, clears poison, burn, freeze and curse-gloom.' },
  { id: 'bomb',   glyph: '*', name: 'cinder bomb',   price: 26, note: 'Throw (f with bomb chosen): 12 fire harm in a 3x3, friend or foe.' },
  { id: 'scroll', glyph: '?', name: 'scroll of storms', price: 34, note: 'Read: lightning strikes every visible enemy for 8. Loud. Worth it.' },
  { id: 'bread',  glyph: '%', name: 'hearth bread',  price: 8,  note: 'Eat: +6 HP and +full stamina. Someone baked this for the road.' },
  { id: 'antidote',glyph: '!', name: 'antidote draught', price: 14, note: 'Drink: cures poison and bleeding at once.' },
];

// Shrine blessings: bought with gold at a shrine (_), one per shrine visit.
export const BLESSINGS = [
  { id: 'mend',   name: 'Mend the road-worn', cost: 20, note: 'Heal to full.' },
  { id: 'lift',   name: 'Lift a curse',       cost: 30, note: 'A cursed piece leaves your hand/body at last.' },
  { id: 'might',  name: 'Blessing of Might',  cost: 45, note: '+1 harm on every blow, for the whole run.' },
  { id: 'ward',   name: 'Blessing of Warding',cost: 45, note: '+1 defence, for the whole run.' },
  { id: 'heart',  name: 'Blessing of the Heart', cost: 55, note: '+8 maximum HP, healed by the same.' },
  { id: 'lantern',name: 'Blessing of Lanterns', cost: 35, note: '+2 lantern radius, for the whole run.' },
];

// The three quest shapes a seed can set. Each has a true clue, a gear answer
// somewhere on the pass, and a guard at the summit.
export const QUESTS = {
  relic: {
    title: 'Recover the Relic',
    goal: 'Take the Sun Relic from the Summit Shrine and carry it back down.',
    relicName: 'the Sun Relic', guard: 'relickeeper',
    clues: [
      'The relic sleeps in region 9, the Summit Shrine, behind its keeper.',
      'The keeper fears frost: a frostbrand or frost charm turns its guard aside.',
      'Take the relic and the pass will change behind you. Do not dawdle on the way down.',
    ],
  },
  curse: {
    title: 'Break the Curse',
    goal: 'Shatter the three curse stones (regions 7, 8, 9), then face the warden.',
    relicName: 'the broken curse', guard: 'cursewarden',
    clues: [
      'Three curse stones hum in regions 7, 8 and 9. Break all three (bump them).',
      'The warden feeds on unbroken stones and fears shock and tomb salt.',
      'When the curse breaks, the pass will change behind you. Run kindly, run fast.',
    ],
  },
  beast: {
    title: 'Drive Out the Beast',
    goal: 'Slay the Beast of the Pass in region 9 and bring back its bell.',
    relicName: "the Beast's bell", guard: 'beast',
    clues: [
      'The Beast dens in region 9. It charges, it stoops, it always telegraphs.',
      'Fire is its old fear: an ember blade or cinder bombs open its hide.',
      'Kill it and the pass will change behind you. The way down is a second quest.',
    ],
  },
};

export const PASS_NAMES = ['the Ninefold Pass', 'the Lantern Stair', 'the Bell Road', 'the Long Throat'];
export const TRAVELLER_NAMES = ['Ash', 'Briar', 'Cinder', 'Dawn', 'Ember', 'Frost', 'Gale', 'Hollow', 'Iris', 'Juniper'];
export const CLUE_STONE_WORDS = [
  'carved by someone who made it back', 'the letters are warm', 'fresh chisel marks over old ones',
  'a pilgrim paid a mason in bread for this', 'the stone hums when the wind drops',
];
export const RETURN_OMENS = [
  'The wind turns. Somewhere below, a bell rings that no hand touched.',
  'Snow begins to fall upward past the shrine. The pass is changing behind you.',
  'Every footprint you left is filling with black water. Do not follow them. Make new ones.',
  'The mountain has noticed you. The way down will not be the way up.',
];
export const DEATH_EPITAPHS = [
  'The pass keeps what it catches. Your lantern joins the others on the stair.',
  'Somewhere a toll brigand is wearing your boots. They fit him terribly.',
  'The bells toll once, politely, and the snow covers the rest.',
  'You were brave and the mountain was patient. Both things can be true.',
];
export const WIN_LINES = [
  'You come down out of the storm with the quest done and your shadow still attached.',
  'At the foothills the watch-fires are lit. Someone was waiting. Someone always is.',
  'The pass closes behind you like a book that respects its reader.',
];
export const SHOPKEEPER_LINES = [
  '"Gear is just decisions you carry," says the pedlar. "Choose ones you can lift."',
  '"No refunds on cursed stock," says the pedlar, not looking up. "Shrines, though. Shrines forgive."',
  '"You look like weather," says the pedlar. "Buy something warm."',
];
export const HELP_LINES = [
  'MOVE   arrows / WASD / vi-keys (hjklyubn)   bump an enemy to attack',
  'WAIT   . or 5        BRACE  z or space (half harm, regain stamina)',
  'DASH   Shift+move (2 tiles, costs stamina, crosses the telegraph)',
  'PICKUP g             PACK   i (letter, then Enter use/equip, x drop)',
  'QUAFF  q (best potion)   THROW f then direction (stone / arrow / bomb)',
  'LOOK   x then arrows (examine anything)   HELP ?   SEED N (new run)',
  'STAIRS > next region, < previous.  SHOP step on $   SHRINE step on _',
  'RED TILES are telegraphed blows: step off them, brace, or kill the teller.',
  '^ high ground: +2 harm.  Choke a doorway: only one enemy can reach you.',
  'Death is permanent. The seed is not: press n and try the same mountain again.',
];
