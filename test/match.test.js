import assert from 'node:assert/strict';
import test from 'node:test';
import { STARTER, VENDORS } from '../src/content.js';
import { canPlace, choosePlay, getScores, laneCapacity, newMatch, resolveRound, RIVAL } from '../src/match.js';
import { deckFor, freshSave } from '../src/progression.js';

function game(level = 1) {
  return newMatch({ vendorId: 'rook', level, deck: deckFor(freshSave()), seed: 618 });
}
const play = (id, lane) => ({ id, lane });
const handCard = id => ({ id, tier: 1 });
const placed = (id, bonus = 0) => ({ id, tier: 1, bonus, round: 1 });

test('five rounds use the Focus curve, draw schedule and lane wins', () => {
  let match = game();
  assert.equal(match.hands[0].length, 4);
  match.board = [
    [[placed('posy', 20)], [], []],
    [[], [placed('posy')], [placed('posy')]],
  ];
  for (let round = 1; round <= 5; round++) {
    assert.equal(match.round, round);
    match = resolveRound(match, [[], []]);
  }
  assert.equal(match.hands[0].length, 8);
  assert.deepEqual(match.result, { winner: RIVAL, lanes: [1, -1, -1] });
});

test('staging respects Focus and slots and a resolved round leaves the input alone', () => {
  const match = game();
  match.hands[0] = [handCard('posy'), handCard('pastry')];
  assert(!canPlace(match, 0, [], 'pastry', 0));
  assert(!canPlace(match, 0, [play('posy', 0)], 'posy', 0));
  assert.throws(() => resolveRound(match, [[play('pastry', 0)], []]), /Invalid round/);
  const next = resolveRound(match, [[play('posy', 0)], []]);
  assert.deepEqual(getScores(next)[0], [2, 0, 0]);
  assert.equal(match.board[0][0].length, 0);
  assert.equal(match.hands[0].length, 2);
});

test('reveal order resolves friendly buffs while a lane restriction preserves earlier cards', () => {
  let match = game(6);
  match.round = 2;
  match.hands[0] = [handCard('posy'), handCard('seat')];
  match.board[0][2] = [placed('button')];
  assert.equal(laneCapacity(match, 2), 3);
  match = resolveRound(match, [[play('posy', 2), play('seat', 2)], []]);
  assert.equal(laneCapacity(match, 2), 2);
  assert.equal(match.board[0][2].length, 3);
  assert.deepEqual(getScores(match)[0], [0, 0, 6]);
});

test('end of match cards and the vendor signature resolve once', () => {
  const match = game(10);
  match.vendorId = 'pip';
  match.lanes = ['sweet', 'roof', 'band'].map(id => ({ id, reveal: 1 }));
  match.round = 5;
  match.hands[0] = [handCard('lights')];
  match.board[0][0] = [placed('posy')];
  match.board[0][2] = [placed('sketch')];
  const next = resolveRound(match, [[play('lights', 1)], []]);
  assert.deepEqual(getScores(next)[0], [5, 9, 9]);
  assert.deepEqual(getScores(next)[0], [5, 9, 9]);
});

test('all vendors field singleton decks and the rival ignores the player’s private state', () => {
  for (const vendor of VENDORS) {
    for (let level = 1; level <= 10; level++) {
      const match = newMatch({ vendorId: vendor.id, level, deck: deckFor(freshSave()), seed: 81 });
      const deck = [...match.hands[1], ...match.decks[1]];
      assert.equal(new Set(deck.map(({ id }) => id)).size, STARTER.length);
      assert.equal(deck.some(({ tier }) => tier === 5), level === 10);
    }
  }
  const match = game(10);
  match.round = 4;
  const pick = choosePlay(match, RIVAL);
  match.hands[0] = [handCard('lights'), handCard('key')];
  match.decks[0] = [];
  assert.deepEqual(choosePlay(match, RIVAL), pick);
});
