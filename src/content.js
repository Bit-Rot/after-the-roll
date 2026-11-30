const card = (id, name, focus, power, rule = '', rarity = 'Common') =>
  ({ id, name, focus, power, rule, rarity });

export const CARDS = [
  card('posy', 'Pocket Posy', 1, 2),
  card('seat', 'A Seat Saved', 1, 1, 'Give your earliest other card here +2.'),
  card('button', 'Lucky Button', 1, 1, 'On reveal, gain +2 if you have no other card here.'),
  card('pastry', 'Market Pastry', 2, 4),
  card('umbrella', 'Borrowed Umbrella', 2, 2, 'While you have another card here, gain +3.'),
  card('ribbon', 'Ribbon Trail', 2, 2, 'Give your earliest card in each adjacent lane +1.'),
  card('waltz', 'Waltz Lesson', 3, 5),
  card('sketch', 'River Sketch', 3, 3, 'While this is your only card here, gain +3.'),
  card('promise', 'Quiet Promise', 3, 3, 'At the end, gain +4 if you played here in round 3 and skipped it in rounds 4–5.'),
  card('lantern', 'Festival Lantern', 4, 7),
  card('secret', 'Shared Secret', 4, 4, 'Give each other card of yours here +2.'),
  card('toast', 'Midnight Toast', 5, 7, 'On reveal, gain +1 for each other lane where you have a card.'),
  card('marbles', 'Glass Marbles', 1, 1, 'On reveal, gain +2 if you played another card this round.'),
  card('weight', 'Counterweight', 2, 3, 'On reveal, gain +2 if you spent all your Focus this round.'),
  card('seal', 'Wax Seal', 3, 4, 'On reveal, gain +2 if this is your third card here.'),
  card('tickets', 'Two Tickets', 2, 2, 'At the end, gain +2 per adjacent lane with two of your cards.', 'Rare'),
  card('page', 'Fresh Page', 3, 4, 'Give the next card you reveal here +3.', 'Rare'),
  card('key', 'Museum Key', 4, 5, 'At the end, gain +4 if this is your only card here.', 'Rare'),
  card('lights', 'String of Lights', 4, 5, 'At the end, give your earliest card in each adjacent lane +3.', 'Very Rare'),
  card('measure', 'Perfect Measure', 5, 8, 'On reveal, gain +3 if this was your only play this round.', 'Very Rare'),
].map((definition, art) => ({ ...definition, art }));

export const CARD = Object.fromEntries(CARDS.map(definition => [definition.id, definition]));
export const STARTER = CARDS.slice(0, 12).map(({ id }) => id);

export const LANES = {
  square: { name: 'Open Square', rule: '', icon: 'arch', color: '#625746' },
  walk: { name: 'Lantern Walk', rule: 'Each side’s first card here gains +1.', icon: 'lantern', color: '#745836' },
  sweet: { name: 'Sweet Stall', rule: 'Each side’s first card here costing 2 or less gains +2.', icon: 'capsule', color: '#794e52' },
  canal: { name: 'Canal Steps', rule: 'At the end, each side’s sole card here gains +2.', icon: 'water', color: '#3d6263' },
  band: { name: 'Bandstand', rule: 'Cards revealed here on round 4 gain +2.', icon: 'music', color: '#6f4f62' },
  bridge: { name: 'Paper Bridge', rule: 'Two slots per side once active. Earlier cards stay.', icon: 'bridge', color: '#426568' },
  table: { name: 'Calibration Table', rule: 'Each side’s first card here costing as much as the round number gains +3.', icon: 'dice', color: '#786343' },
  roof: { name: 'Arcade Roof', rule: 'At the end, each side gains +2 here for each adjacent lane it occupies.', icon: 'spark', color: '#7a4965' },
  press: { name: 'Press Room', rule: 'Each side’s third card here gains +3.', icon: 'book', color: '#685b3d' },
  candle: { name: 'Last Candle', rule: 'A card here gains +2 if it is its side’s only play here this round.', icon: 'flame', color: '#845b42' },
};

export const VENDORS = [
  {
    id: 'rook', name: 'Rook', place: 'Brass Bench', role: 'Dicewright', icon: 'dice',
    map: [37, 49], color: '#eac591', unlock: 0, light: ['walk', 'canal'], signature: 'table',
    late: ['band', 'table', 'bridge'],
    intro: ['Hold that die up to the light. See how the corners catch?', 'Back from the road? I’ve kept your seat clear.'],
    swaps: [['pastry', 'weight'], ['waltz', 'seal'], ['promise', 'page'], ['toast', 'measure']],
    scenes: [
      'That was a fine hand. I usually drink my tea alone. Will you stay for a cup?',
      'Two cups, same place. I can get used to this.',
      'I polished that one crooked on purpose. It reminded me of your last play.',
      'There’s a stall past the bridge that serves breakfast after midnight. Come with me?',
      'Green or gold for the inlay? I trust your eye.',
      'I’ve been carrying this unfinished die for years. I thought finishing it might make me miss the person who taught me.',
      'I look for your light in the square at the end of every run.',
      'I used the inlay you chose. It catches the light when you turn it.',
      'I could make room for a second workbench. Or we could leave the road open awhile.',
      'It’s finished. Keep it with you. I’d like to hear where it takes you.',
    ],
  },
  {
    id: 'pip', name: 'Pip', place: 'Sugarwheel Arcade', role: 'Arcade Mechanic', icon: 'capsule',
    map: [85, 29], color: '#f2a7a3', unlock: 1, light: ['sweet', 'walk'], signature: 'roof',
    late: ['sweet', 'roof', 'band'],
    intro: ['Give the crank a good turn. The good luck is mostly mechanical.', 'I was saving the next pull for you. The machine can wait a minute.'],
    swaps: [['button', 'marbles'], ['pastry', 'tickets'], ['lantern', 'lights'], ['umbrella', 'weight']],
    scenes: [
      'You’ve got a good poker face. Want to see the part of the arcade nobody else gets to visit?',
      'I started putting your favorite color in the machine first.',
      'It didn’t jam. It was applauding.',
      'Come up to the roof. We can hear the whole arcade from here.',
      'Should I leave the sign on tonight? The stars look good with it off.',
      'I keep it loud downstairs. Quiet has always made me restless, except up here.',
      'I’m glad you keep climbing the stairs.',
      'I kept the capsule from that first night. Your color, of course.',
      'Would you take me on the road someday? I’d like to see something past the market.',
      'The machine’s winding down. Stay up here with me for a while?',
    ],
  },
  {
    id: 'iona', name: 'Iona', place: 'Threadbound Bindery', role: 'Bookbinder', icon: 'book',
    map: [54, 28], color: '#f5b6a0', unlock: 2, light: ['walk', 'sweet'], signature: 'press',
    late: ['walk', 'press', 'band'],
    intro: ['Mind the wet ink. Oh, there’s a spare stool by the press.', 'Your bookmark is still where you left it.'],
    swaps: [['waltz', 'page'], ['promise', 'seal'], ['button', 'marbles'], ['toast', 'measure']],
    scenes: [
      'You have an eye for arrangement. Would you help me pick cloth for a new book?',
      'I set out a fresh sheet whenever I expect you.',
      'An extra stitch for luck. You’ll have me doing that on every binding now.',
      'There’s a little reading room across the canal. It will be empty at this hour.',
      'One page for the things we know. One for what we still want to find.',
      'I used to leave the last page blank. Endings are difficult to get right.',
      'I’ve been filling these pages faster since I met you.',
      'I bound it in the cloth you picked. You can still smell the dye.',
      'Which shelf should we leave it on, yours or mine?',
      'Let’s start a second volume. You can write the first line.',
    ],
  },
  {
    id: 'sable', name: 'Sable', place: 'Candle Salvage', role: 'Conservator', icon: 'flame',
    map: [79, 64], color: '#d3b4e5', unlock: 3, light: ['canal', 'walk'], signature: 'candle',
    late: ['canal', 'candle', 'bridge'],
    intro: ['Everything on that shelf was once somebody’s favorite.', 'I found something by the canal. I thought you should see it.'],
    swaps: [['secret', 'key'], ['pastry', 'weight'], ['waltz', 'page'], ['toast', 'measure']],
    scenes: [
      'Pick a drawer. I’ll tell you where I found what’s inside.',
      'I’ll leave the candle in the window on the nights you’re out.',
      'I labeled that broken button “dangerously lucky.” It felt right.',
      'Walk with me to the canal. That’s where I go when I need to hear myself think.',
      'Which memory would you put in this locket?',
      'Some things I hold onto because I’m afraid I’ll forget who I was when I found them.',
      'When you’re here, I find I’m looking forward more often.',
      'I saved a place beside the candle for your keepsake.',
      'We could start a shelf for things we find together.',
      'Light the last candle with me. I want to remember tonight as it is.',
    ],
  },
];

export const VENDOR = Object.fromEntries(VENDORS.map(vendor => [vendor.id, vendor]));

export const UPGRADES = [
  { id: 'rerolls', name: 'Spare Throw', icon: 'dice', unit: '+1 Reroll' },
  { id: 'shields', name: 'Field Kit', icon: 'shield', unit: '+1 Starting Shield' },
  { id: 'coins', name: 'Travel Purse', icon: 'coin', unit: '+1 In-Run Coin' },
  { id: 'loadedDie', name: 'Loaded Die', icon: 'dice', unit: '+1 to Lowest Die, Max 6' },
  { id: 'pairBonus', name: 'Pair Bonus', icon: 'cards', unit: '+1 Run Score With a Pair' },
  { id: 'sixBonus', name: 'High Roller', icon: 'spark', unit: '+1 Run Score With a Six' },
];

export const DUST_YIELD = [6, 12, 24, 48, 96];
export const CRAFT_COST = { Common: 18, Rare: 24, 'Very Rare': 30 };
export const PULL_COST = 30;
export const MERGE_COSTS = [10, 20, 30, 40];
