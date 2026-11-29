import assert from 'node:assert/strict';
import test from 'node:test';
import { VENDORS } from '../src/content.js';
import {
  awardAffection, bestTier, buyUpgrade, craftCard, deckFor, finishExpedition, fixtureSave, freshSave,
  gachaOdds, isOpen, mergeCards, pullCard, salvageCard, swapCard, upgradePrice,
} from '../src/progression.js';

test('expeditions reveal shops in order and Rook’s upgrades require affection', () => {
  const state = freshSave();
  assert.deepEqual(VENDORS.filter(vendor => isOpen(state, vendor)).map(v => v.id), ['rook']);
  assert(!buyUpgrade(state, 'rerolls'));
  assert(!awardAffection(state, 'rook', 2));
  assert(awardAffection(state, 'rook', 1));
  assert(!awardAffection(state, 'rook', 1));
  assert(buyUpgrade(state, 'rerolls'));
  assert.equal(state.marks, 60);
  assert(!buyUpgrade(state, 'rerolls'));
  assert.deepEqual(Array.from({ length: 5 }, (_, i) => upgradePrice(i)), [30, 50, 80, 135, 220]);
  assert.deepEqual(Array.from({ length: 3 }, () => finishExpedition(state, [2, 5, 4]).discovered.id), ['pip', 'iona', 'sable']);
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
