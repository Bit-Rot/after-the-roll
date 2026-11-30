import { CARD, CARDS, CRAFT_COST, DUST_YIELD, MERGE_COSTS, PULL_COST, STARTER, UPGRADES, VENDORS } from './content.js';

export const SAVE_KEY = 'after-the-roll-v1';
const VERSION = 2;
export const upgradePrice = rank => Math.round(30 * 1.65 ** rank / 5) * 5;
export const upgradeGate = rank => rank * 2 + 1;
export const mergeLimit = affection => 1 + Math.floor(affection / 3);
export const mergePrice = tier => MERGE_COSTS[tier - 1];
export const salvageLimit = affection => Math.min(5, 1 + Math.floor(affection / 2));
export const gachaOdds = affection => [85 - 4 * affection, 14 + 3 * affection, 1 + affection];

const emptyUpgrades = () => Object.fromEntries(UPGRADES.map(({ id }) => [id, 0]));

function splitCurrency(total) {
  const coins = Math.round(total * 2 / 3);
  return { coins, gems: total - coins };
}

export function freshSave() {
  return {
    version: VERSION,
    ...splitCurrency(90),
    shards: 0,
    expeditions: 0,
    flirtWonSinceRun: false,
    affection: Object.fromEntries(VENDORS.map(vendor => [vendor.id, 0])),
    upgrades: emptyUpgrades(),
    inventory: Object.fromEntries(STARTER.map(id => [id, [1, 0, 0, 0, 0]])),
    deck: [...STARTER],
  };
}

export function readSave(storage) {
  try {
    const stored = JSON.parse(storage.getItem(SAVE_KEY));
    if (stored?.deck?.length === 12) {
      if (stored.version === VERSION) return stored;
      if (stored.version === 1) {
        const { marks, ...previous } = stored;
        return { ...previous, ...splitCurrency(marks), upgrades: { ...emptyUpgrades(), ...previous.upgrades }, version: VERSION };
      }
    }
  } catch {
    // Private browsing and invalid saves both start with a fresh state.
  }
  return freshSave();
}

export function writeSave(storage, state) {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // The session stays playable when the browser has disabled persistence.
  }
}

export function clearSave(storage) {
  try {
    storage?.removeItem(SAVE_KEY);
    return true;
  } catch {
    return false;
  }
}

export const owned = (state, id) => state.inventory[id]?.reduce((sum, count) => sum + count, 0) ?? 0;
export const bestTier = (state, id) => 1 + (state.inventory[id]?.findLastIndex(count => count > 0) ?? -1);
export const deckFor = state => state.deck.map(id => ({ id, tier: bestTier(state, id) }));

export function isOpen(state, vendor) {
  return state.expeditions >= vendor.unlock;
}

function vendorOpen(state, id) {
  return isOpen(state, VENDORS.find(vendor => vendor.id === id));
}

function add(state, id, tier, count) {
  state.inventory[id] ??= [0, 0, 0, 0, 0];
  state.inventory[id][tier - 1] += count;
}

export function canUpgrade(state, id) {
  const rank = state.upgrades[id];
  return rank < 5 && state.affection.rook >= upgradeGate(rank) && state.gems >= upgradePrice(rank);
}

export function buyUpgrade(state, id) {
  if (!canUpgrade(state, id)) return false;
  state.gems -= upgradePrice(state.upgrades[id]);
  state.upgrades[id]++;
  return true;
}

export function pullCard(state, random) {
  if (!vendorOpen(state, 'pip') || state.coins < PULL_COST) return null;
  const roll = random() * 100;
  const [common, rare] = gachaOdds(state.affection.pip);
  const rarity = roll < common ? 'Common' : roll < common + rare ? 'Rare' : 'Very Rare';
  const pool = CARDS.filter(card => card.rarity === rarity);
  const card = pool[Math.floor(random() * pool.length)];
  const isNew = owned(state, card.id) === 0;
  state.coins -= PULL_COST;
  add(state, card.id, 1, 1);
  return { id: card.id, tier: 1, isNew };
}

export function canMerge(state, id, tier) {
  return vendorOpen(state, 'iona') && tier >= 1 && tier < 5 && tier <= mergeLimit(state.affection.iona) &&
    state.inventory[id]?.[tier - 1] >= 2 && state.coins >= mergePrice(tier);
}

export function mergeCards(state, id, tier) {
  if (!canMerge(state, id, tier)) return false;
  state.coins -= mergePrice(tier);
  add(state, id, tier, -2);
  add(state, id, tier + 1, 1);
  return true;
}

export function canSalvage(state, id, tier) {
  return vendorOpen(state, 'sable') && tier >= 1 && tier <= salvageLimit(state.affection.sable) &&
    state.inventory[id]?.[tier - 1] > 0 && owned(state, id) > 1;
}

export function salvageCard(state, id, tier) {
  if (!canSalvage(state, id, tier)) return false;
  add(state, id, tier, -1);
  state.shards += DUST_YIELD[tier - 1];
  return true;
}

export function canCraft(state, id) {
  return vendorOpen(state, 'sable') && owned(state, id) > 0 && state.shards >= CRAFT_COST[CARD[id].rarity];
}

export function craftCard(state, id) {
  if (!canCraft(state, id)) return false;
  state.shards -= CRAFT_COST[CARD[id].rarity];
  add(state, id, 1, 1);
  return true;
}

export function swapCard(state, outgoing, incoming) {
  const slot = state.deck.indexOf(outgoing);
  if (slot < 0 || !owned(state, incoming) || state.deck.includes(incoming)) return false;
  state.deck[slot] = incoming;
  return true;
}

export function canFlirt(state) {
  return !state.flirtWonSinceRun;
}

export function recordFlirtWin(state, vendor, level) {
  const affection = state.affection[vendor];
  if (!canFlirt(state) || !vendorOpen(state, vendor) || !Number.isInteger(level) ||
      level < 1 || level > 10 || level > affection + 1) return false;
  state.flirtWonSinceRun = true;
  state.affection[vendor] = Math.max(affection, level);
  return true;
}

export function simulateRun(state, random) {
  const upgrades = state.upgrades;
  let bestScore = 0;
  for (let attempt = 0; attempt <= upgrades.rerolls; attempt++) {
    const dice = Array.from({ length: 3 }, () => 1 + Math.floor(random() * 6));
    const lowest = dice.indexOf(Math.min(...dice));
    dice[lowest] = Math.min(6, dice[lowest] + upgrades.loadedDie);
    const pair = new Set(dice).size < dice.length ? upgrades.pairBonus : 0;
    const six = dice.includes(6) ? upgrades.sixBonus : 0;
    bestScore = Math.max(bestScore, dice[0] + dice[1] + dice[2] + pair + six);
  }
  const reward = splitCurrency(30 + (bestScore + upgrades.coins + upgrades.shields) * 5);
  const discovered = VENDORS.find(vendor => vendor.unlock === state.expeditions + 1);
  const flirtingRestored = !canFlirt(state);
  state.coins += reward.coins;
  state.gems += reward.gems;
  state.expeditions++;
  state.flirtWonSinceRun = false;
  return { ...reward, discovered, flirtingRestored };
}

export function fixtureSave(fixture) {
  const state = freshSave();
  if (!['late', 'upgraded', 'workbench'].includes(fixture)) return null;
  Object.assign(state, splitCurrency(360));
  state.shards = 36;
  state.expeditions = 3;
  state.affection.rook = 6;
  if (fixture !== 'late') {
    Object.entries({ button: 2, umbrella: 2, waltz: 3, sketch: 3, lantern: 2, toast: 3, seal: 2, weight: 2 })
      .forEach(([id, tier]) => add(state, id, tier, 1));
    swapCard(state, 'promise', 'seal');
    swapCard(state, 'pastry', 'weight');
  }
  if (fixture === 'workbench') {
    add(state, 'posy', 1, 3);
    add(state, 'ribbon', 1, 3);
    add(state, 'lantern', 1, 3);
    add(state, 'marbles', 1, 1);
  }
  return state;
}
