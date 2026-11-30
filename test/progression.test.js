import assert from 'node:assert/strict';
import test from 'node:test';
import { VENDORS } from '../src/content.js';
import {
  bestTier, buyUpgrade, canFlirt, clearSave, craftCard, deckFor, fixtureSave, freshSave, gachaOdds, isOpen,
  mergeCards, pullCard, readSave, recordFlirtWin, salvageCard, simulateRun, swapCard, upgradePrice, writeSave,
} from '../src/progression.js';

test('reset removes the game save and preserves other storage', () => {
  const stored = new Map([['unrelated', 'keep']]);
  const storage = { getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, value), removeItem: key => stored.delete(key) };
  const progress = fixtureSave('workbench');
  progress.flirtWonSinceRun = true;
  progress.choices = { rook: { 5: 'warm' } };
  writeSave(storage, progress);
  assert.deepEqual(readSave(storage), progress);
  assert(clearSave(storage));
  assert.deepEqual(readSave(storage), freshSave());
  assert.deepEqual([...stored], [['unrelated', 'keep']]);
});

test('simulated runs reveal shops in order and Rook’s upgrades require affection', () => {
  const state = freshSave();
  assert.deepEqual(VENDORS.filter(vendor => isOpen(state, vendor)).map(v => v.id), ['rook']);
  assert(!buyUpgrade(state, 'rerolls'));
  assert(!recordFlirtWin(state, 'rook', 2));
  assert(recordFlirtWin(state, 'rook', 1));
  assert(!recordFlirtWin(state, 'rook', 1));
  assert(buyUpgrade(state, 'rerolls'));
  assert.equal(state.gems, 0);
  assert.equal(state.coins, 60);
  assert(!buyUpgrade(state, 'loadedDie'));
  assert(!buyUpgrade(state, 'rerolls'));
  assert.deepEqual(Array.from({ length: 5 }, (_, i) => upgradePrice(i)), [30, 50, 80, 135, 220]);
  assert.deepEqual(Array.from({ length: 3 }, () => simulateRun(state, () => 0.5).discovered.id), ['pip', 'iona', 'sable']);
});

test('a win locks every vendor across reloads, including wins on a replay', () => {
  const storage = {
    getItem: () => storage.saved,
    setItem: (key, value) => { storage.saved = value; },
  };
  const oldSave = fixtureSave('workbench');
  delete oldSave.flirtWonSinceRun;
  writeSave(storage, oldSave);

  const state = readSave(storage);
  assert(canFlirt(state));
  assert(recordFlirtWin(state, 'rook', 2));
  assert.equal(state.affection.rook, 6);
  writeSave(storage, state);

  const reloaded = readSave(storage);
  assert(!canFlirt(reloaded));
  assert(!recordFlirtWin(reloaded, 'pip', 1));
  assert.equal(reloaded.affection.pip, 0);
  assert(simulateRun(reloaded, () => 0.5).flirtingRestored);
  assert(canFlirt(reloaded));
  assert(recordFlirtWin(reloaded, 'pip', 1));
  assert.equal(reloaded.affection.pip, 1);
});

test('run simulation keeps the best reroll and applies starting upgrades', () => {
  const state = freshSave();
  Object.assign(state.upgrades, { rerolls: 2, coins: 1, shields: 2 });
  const draws = [0, 0, 0, 0.9, 0.9, 0.9, 0.5, 0.5, 0.5];
  const { coins, gems } = simulateRun(state, () => draws.shift());
  assert.deepEqual([coins, gems], [90, 45]);
  assert.deepEqual([state.coins, state.gems], [150, 75]);
  assert.equal(state.expeditions, 1);
  assert.equal(draws.length, 0);
});

test('loaded dice can trigger pair and six bonuses in the same run', () => {
  const state = freshSave();
  Object.assign(state.upgrades, { loadedDie: 1, pairBonus: 2, sixBonus: 3 });
  const draws = [0.1, 0.2, 0.9];
  const { coins, gems } = simulateRun(state, () => draws.shift());
  assert.deepEqual([coins, gems], [70, 35]);
});

test('version-one saves split Marks and keep existing upgrades and flirt progress', () => {
  const { coins, gems, ...old } = freshSave();
  old.version = 1;
  old.marks = 91;
  old.upgrades = { rerolls: 2, coins: 1, shields: 0 };
  old.affection.rook = 3;
  old.flirtWonSinceRun = true;
  const state = readSave({ getItem: () => JSON.stringify(old) });
  assert.equal(state.version, 2);
  assert.deepEqual([state.coins, state.gems], [61, 30]);
  assert.equal(state.upgrades.rerolls, 2);
  assert.equal(state.upgrades.loadedDie, 0);
  assert.equal(state.upgrades.pairBonus, 0);
  assert.equal(state.upgrades.sixBonus, 0);
  assert.equal(state.affection.rook, 3);
  assert(!canFlirt(state));
  assert.deepEqual(state.deck, old.deck);
});

test('capsules spend Coins, improve at each level, and always yield a tier-I card', () => {
  const state = freshSave();
  assert.equal(pullCard(state, () => 0), null);
  state.expeditions = 1;
  state.affection.pip = 10;
  assert.deepEqual(gachaOdds(0), [85, 14, 1]);
  assert.deepEqual(gachaOdds(10), [45, 44, 11]);
  state.coins = 29;
  assert.equal(pullCard(state, () => 0), null);
  state.coins = 60;
  const draws = [0.95, 0];
  const result = pullCard(state, () => draws.shift());
  assert.deepEqual(result, { id: 'lights', tier: 1, isNew: true });
  assert.equal(state.coins, 30);
  assert.equal(state.gems, 30);
});

test('merging, salvage and crafting preserve the deck identity and gates', () => {
  const state = fixtureSave('workbench');
  const startingCoins = state.coins;
  state.coins = 9;
  assert(!mergeCards(state, 'posy', 1));
  assert.equal(state.inventory.posy[0], 4);
  assert.equal(state.coins, 9);
  state.coins = startingCoins;
  assert(mergeCards(state, 'posy', 1));
  assert(mergeCards(state, 'posy', 1));
  assert(!mergeCards(state, 'posy', 2));
  assert(!salvageCard(state, 'posy', 2));
  state.affection.iona = 3;
  assert(mergeCards(state, 'posy', 2));
  assert.equal(state.coins, startingCoins - 40);
  assert.equal(state.gems, 120);
  assert.equal(bestTier(state, 'posy'), 3);
  assert.equal(deckFor(state).find(card => card.id === 'posy').tier, 3);
  assert(craftCard(state, 'posy'));
  assert(salvageCard(state, 'posy', 1));
  assert.equal(state.shards, 24);
  state.affection.sable = 10;
  assert(!salvageCard(state, 'posy', 3));
  assert(!swapCard(state, 'posy', 'button'));
  assert(swapCard(state, 'posy', 'marbles'));
  assert.equal(deckFor(state).length, 12);
});
