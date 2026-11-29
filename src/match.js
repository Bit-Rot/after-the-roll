import { CARD, STARTER, VENDOR } from './content.js';

export const PLAYER = 0;
export const RIVAL = 1;
export const LAST_ROUND = 5;
const LIGHT_PHASE = ['walk', 'sweet', 'canal'];
const LANE_ORDER = [1, 2, 3];

export function randomFrom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let number = Math.imul(state ^ (state >>> 15), state | 1);
    number ^= number + Math.imul(number ^ (number >>> 7), number | 61);
    return ((number ^ (number >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(cards, random) {
  const deck = [...cards];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

const TIERS = [
  [], [], [2], [2, 2], [2, 2, 2], [3, 2, 2, 2], [3, 3, 2, 2, 2, 2],
  [4, 3, 3, 3], [4, 4, 3, 3, 3, 3], [5, 4, 4, 3, 3, 3, 3],
];

export function rivalDeck(vendor, level) {
  const replacements = vendor.swaps.filter((_, i) => level >= [2, 3, 5, 8][i]);
  const swaps = Object.fromEntries(replacements);
  const ids = STARTER.map(id => swaps[id] ?? id);
  const priorities = [...new Set([
    ...replacements.map(([, id]) => id).reverse(),
    ...['button', 'sketch', 'umbrella', 'lantern', 'ribbon', 'seat', 'toast'],
  ])].filter(id => ids.includes(id));
  return ids.map(id => ({ id, tier: TIERS[level - 1][priorities.indexOf(id)] ?? 1 }));
}

export function matchLanes(vendor, level) {
  const [light, other] = vendor.light;
  const third = LIGHT_PHASE.find(lane => !vendor.light.includes(lane));
  const plans = [
    ['square', 'square', 'square'],
    ['square', light, 'square'],
    [other, light, 'square'],
    ['square', 'band', 'square'],
    [light, 'band', 'square'],
    ['square', 'band', 'bridge'],
    ['square', 'bridge', 'band'],
    [light, 'band', 'bridge'],
    [other, vendor.signature, third],
    vendor.late,
  ];
  return plans[level - 1].map((id, position) => ({
    id,
    reveal: level < 4 || id === 'square' ? 1 : LANE_ORDER[[1, 0, 2][position]],
  }));
}

export function newMatch({ vendorId, level, deck, seed, practice = false }) {
  const vendor = VENDOR[vendorId];
  const random = randomFrom(seed);
  const decks = [shuffle(deck, random), shuffle(rivalDeck(vendor, level), random)];
  return {
    vendorId, level, seed, practice,
    round: 1,
    lastRound: 0,
    lanes: matchLanes(vendor, level),
    hands: decks.map(stack => stack.splice(0, 4)),
    decks,
    board: [[], []].map(() => [[], [], []]),
    history: [[], []].map(() => [0, 0, 0]),
    pendingPower: [[], []].map(() => [0, 0, 0]),
    result: null,
  };
}

export function isActive(match, lane) {
  return match.round >= match.lanes[lane].reveal;
}

export function activeRule(match, lane) {
  return isActive(match, lane) ? match.lanes[lane].id : 'square';
}

export function laneCapacity(match, lane) {
  return activeRule(match, lane) === 'bridge' ? 2 : 3;
}

export const queueCost = queue => queue.reduce((sum, play) => sum + CARD[play.id].focus, 0);

export function canPlace(match, side, queue, id, lane) {
  const card = CARD[id];
  return !match.result && Number.isInteger(lane) && lane >= 0 && lane < 3 &&
    match.hands[side].some(item => item.id === id) && !queue.some(item => item.id === id) &&
    queueCost(queue) + card.focus <= match.round &&
    match.board[side][lane].length + queue.filter(item => item.lane === lane).length < laneCapacity(match, lane);
}

const adjacent = lane => [lane - 1, lane + 1].filter(index => index >= 0 && index < 3);
const cardPower = card => CARD[card.id].power + card.tier - 1 + card.bonus;

export function getScores(match, final = Boolean(match.result)) {
  return match.board.map((lanes, side) => {
    const crossLane = [0, 0, 0];
    if (final) {
      lanes.forEach((cards, lane) => {
        if (cards.some(card => card.id === 'lights')) {
          for (const index of adjacent(lane)) {
            if (lanes[index].length) crossLane[index] += 3;
          }
        }
      });
    }
    return lanes.map((cards, lane) => {
      const played = match.history[side][lane];
      let total = crossLane[lane];
      for (const card of cards) {
        let power = cardPower(card);
        if (card.id === 'umbrella' && cards.length > 1) power += 3;
        if (card.id === 'sketch' && cards.length === 1) power += 3;
        if (final && card.id === 'promise' && (played & 8) && !(played & (16 | 32))) power += 4;
        if (final && card.id === 'tickets') power += 2 * adjacent(lane).filter(i => lanes[i].length >= 2).length;
        if (final && card.id === 'key' && cards.length === 1) power += 4;
        total += power;
      }
      if (final && activeRule(match, lane) === 'canal' && cards.length === 1) total += 2;
      if (final && activeRule(match, lane) === 'roof') total += 2 * adjacent(lane).filter(i => lanes[i].length).length;
      return total;
    });
  });
}

export function displayedPower(match, side, lane, card) {
  const count = match.board[side][lane].length;
  let power = cardPower(card);
  if (card.id === 'umbrella' && count > 1) power += 3;
  if (card.id === 'sketch' && count === 1) power += 3;
  return power;
}

function reveal(match, side, queue) {
  const lanes = match.board[side];
  for (const play of queue) {
    const { lane, id } = play;
    const handCard = match.hands[side].find(item => item.id === id);
    const definition = CARD[id];
    const here = lanes[lane];
    const card = { ...handCard, bonus: match.pendingPower[side][lane], round: match.round };
    match.pendingPower[side][lane] = 0;
    for (const key of ['sweet', 'table']) {
      card[key] = false;
    }
    switch (activeRule(match, lane)) {
      case 'walk':
        if (!here.length) card.bonus++;
        break;
      case 'sweet':
        if (definition.focus <= 2 && !here.some(previous => previous.sweet)) {
          card.sweet = true;
          card.bonus += 2;
        }
        break;
      case 'band':
        if (match.round === 4) card.bonus += 2;
        break;
      case 'table':
        if (definition.focus === match.round && !here.some(previous => previous.table)) {
          card.table = true;
          card.bonus += 3;
        }
        break;
      case 'press':
        if (here.length === 2) card.bonus += 3;
        break;
      case 'candle':
        if (queue.filter(item => item.lane === lane).length === 1) card.bonus += 2;
        break;
    }
    switch (id) {
      case 'seat':
        if (here.length) here[0].bonus += 2;
        break;
      case 'button':
        if (!here.length) card.bonus += 2;
        break;
      case 'ribbon':
        for (const index of adjacent(lane)) {
          if (lanes[index].length) lanes[index][0].bonus++;
        }
        break;
      case 'secret':
        for (const other of here) other.bonus += 2;
        break;
      case 'toast':
        card.bonus += lanes.filter((cards, index) => lane !== index && cards.length).length;
        break;
      case 'marbles':
        if (queue.length > 1) card.bonus += 2;
        break;
      case 'weight':
        if (queueCost(queue) === match.round) card.bonus += 2;
        break;
      case 'seal':
        if (here.length === 2) card.bonus += 2;
        break;
      case 'page':
        match.pendingPower[side][lane] += 3;
        break;
      case 'measure':
        if (queue.length === 1) card.bonus += 3;
        break;
    }
    here.push(card);
    match.history[side][lane] |= 1 << match.round;
    match.hands[side] = match.hands[side].filter(item => item.id !== id);
  }
}

function copyBoard(match) {
  return {
    ...match,
    board: match.board.map(lanes => lanes.map(cards => cards.map(card => ({ ...card })))),
    history: match.history.map(side => [...side]),
    pendingPower: match.pendingPower.map(side => [...side]),
    hands: match.hands.map(side => [...side]),
  };
}

export function revealOrder(round) {
  return round % 2 ? [PLAYER, RIVAL] : [RIVAL, PLAYER];
}

export function resolveRound(match, queues) {
  if (match.result || queues.length !== 2 || queues.some((queue, side) =>
    queue.some((play, index) => !canPlace(match, side, queue.slice(0, index), play.id, play.lane)))) {
    throw new Error('Invalid round');
  }
  const next = copyBoard(match);
  for (const side of revealOrder(next.round)) reveal(next, side, queues[side]);
  next.lastRound = next.round;
  if (next.round === LAST_ROUND) {
    const scores = getScores(next, true);
    const lanes = scores[0].map((score, i) => Math.sign(score - scores[1][i]));
    const advantage = lanes.reduce((sum, rank) => sum + rank, 0);
    next.result = { lanes, winner: advantage > 0 ? PLAYER : (advantage < 0 ? RIVAL : null) };
  } else {
    next.round++;
    next.decks = match.decks.map((deck, side) => {
      if (deck.length) next.hands[side].push(deck[0]);
      return deck.slice(1);
    });
  }
  return next;
}

function rankBoard(match, side, plan, style) {
  const final = match.round === LAST_ROUND;
  const [mine, theirs] = side === PLAYER ? getScores(match, final) : getScores(match, final).reverse();
  const margins = mine.map((score, lane) => score - theirs[lane]);
  const ordered = [...margins].sort((a, b) => b - a);
  const won = margins.reduce((sum, margin) => sum + Math.sign(margin), 0);
  const squeeze = margin => Math.tanh(margin / 7);
  let value = final ? 100 * won : 0;
  value += squeeze(ordered[1]) * (final ? 8 : 20) + squeeze(ordered[0]) * (final ? 4 : 11) + squeeze(ordered[2]) * 5;
  value += mine.reduce((sum, power, lane) => sum + power * (theirs[lane] - power > 10 ? 0.16 : 0.38), 0);
  if (!final) {
    const lanes = match.board[side];
    value -= lanes.filter((cards, lane) => cards.length >= laneCapacity(match, lane)).length * (LAST_ROUND - match.round) * 0.55;
    value += 0.3 * queueCost(plan);
    if (style === 'pip') value += lanes.filter(cards => cards.length > 0).length * 0.9;
    if (style === 'iona') value += lanes.filter(cards => cards.length === 2).length * 0.65;
    if (style === 'sable') value += lanes.filter(cards => cards.length === 1).length * 0.6;
  }
  return value;
}

function planOptions(match, side, style, depth, random) {
  const options = [];
  function visit(plays) {
    const projected = copyBoard(match);
    reveal(projected, side, plays);
    const value = rankBoard(projected, side, plays, style) + random() * depth;
    options.push({ plays, value });
    for (const item of match.hands[side]) {
      for (let lane = 0; lane < 3; lane++) {
        if (canPlace(match, side, plays, item.id, lane)) visit([...plays, { id: item.id, lane }]);
      }
    }
  }
  visit([]);
  return options.sort((a, b) => b.value - a.value);
}

export function choosePlay(match, side) {
  const random = randomFrom(match.seed + match.round * 131 + side * 37);
  const opponent = 1 - side;
  // Hide all unrevealed opponent information before planning.
  const snapshot = { ...match, hands: [[], []], decks: [[], []] };
  snapshot.hands[side] = match.hands[side];
  const level = side === RIVAL ? match.level : 8;
  const style = side === RIVAL ? match.vendorId : 'player';
  const options = planOptions(snapshot, side, style, level === 1 ? 4.5 : level < 4 ? 2 : 0.15, random);
  if (level < 5) return options[0].plays;

  const played = new Set(match.board[opponent].flat().map(card => card.id));
  const unseen = shuffle(STARTER.filter(id => !played.has(id)), random);
  const assumedTier = level >= 9 ? 3 : level >= 7 ? 2 : 1;
  const replies = [0, 4].map(offset => {
    const publicModel = { ...snapshot, hands: snapshot.hands.map(hand => [...hand]) };
    publicModel.hands[opponent] = unseen.slice(offset, offset + 5).map(id => ({ id, tier: assumedTier }));
    return [publicModel, planOptions(publicModel, opponent, '', 0, random)[0].plays];
  });
  return options.slice(0, 14).map(option => {
    let total = option.value;
    for (const [model, reply] of replies) {
      const projected = copyBoard(model);
      for (const actor of revealOrder(projected.round)) reveal(projected, actor, actor === side ? option.plays : reply);
      total += rankBoard(projected, side, option.plays, style);
    }
    return { ...option, value: total };
  }).sort((a, b) => b.value - a.value)[0].plays;
}
