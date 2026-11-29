import assert from 'node:assert/strict';
import test from 'node:test';
import { VENDORS } from '../src/content.js';
import {
  bestTier, buyUpgrade, canFlirt, craftCard, deckFor, fixtureSave, freshSave, gachaOdds, isOpen,
  mergeCards, pullCard, readSave, recordFlirtWin, salvageCard, simulateRun, swapCard, upgradePrice, writeSave,
} from '../src/progression.js';

test('simulated runs reveal shops in order and Rook’s upgrades require affection', () => {
  const state = freshSave();
  assert.deepEqual(VENDORS.filter(vendor => isOpen(state, vendor)).map(v => v.id), ['rook']);
  assert(!buyUpgrade(state, 'rerolls'));
  assert(!recordFlirtWin(state, 'rook', 2));
  assert(recordFlirtWin(state, 'rook', 1));
  assert(!recordFlirtWin(state, 'rook', 1));
  assert(buyUpgrade(state, 'rerolls'));
  assert.equal(state.marks, 60);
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
  const { earned } = simulateRun(state, () => draws.shift());
  assert.equal(earned, 135);
  assert.equal(state.marks, 225);
  assert.equal(state.expeditions, 1);
  assert.equal(draws.length, 0);
});

test('capsules spend Marks, improve at each level, and always yield a tier-I card', () => {
  const state = freshSave();
  assert.equal(pullCard(state, () => 0), null);
  state.expeditions = 1;
  state.affection.pip = 10;
  assert.deepEqual(gachaOdds(0), [85, 14, 1]);
  assert.deepEqual(gachaOdds(10), [45, 44, 11]);
  const draws = [0.95, 0];
  const result = pullCard(state, () => draws.shift());
  assert.deepEqual(result, { id: 'lights', tier: 1, isNew: true });
  assert.equal(state.marks, 60);
});

test('merging, salvage and crafting preserve the deck identity and gates', () => {
  const state = fixtureSave('workbench');
  assert(mergeCards(state, 'posy', 1));
  assert(mergeCards(state, 'posy', 1));
  assert(!mergeCards(state, 'posy', 2));
  assert(!salvageCard(state, 'posy', 2));
  state.affection.iona = 3;
  assert(mergeCards(state, 'posy', 2));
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
