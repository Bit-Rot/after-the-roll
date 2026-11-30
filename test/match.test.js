import assert from 'node:assert/strict';
import test from 'node:test';
import { STARTER, VENDORS } from '../src/content.js';
import { canPlace, choosePlay, getScores, laneCapacity, laneRuleText, matchLanes, newMatch, resolveRound, RIVAL } from '../src/match.js';
import { deckFor, freshSave } from '../src/progression.js';

function game(level = 1, vendorId = 'rook') {
  return newMatch({ vendorId, level, deck: deckFor(freshSave()), seed: 618 });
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
  let match = game(6, 'iona');
  match.round = 2;
  match.hands[0] = [handCard('posy'), handCard('seat')];
  match.board[0][2] = [placed('button')];
  assert.equal(laneCapacity(match, 2), 3);
  match = resolveRound(match, [[play('posy', 2), play('seat', 2)], []]);
  assert.equal(laneCapacity(match, 2), 2);
  assert.equal(match.board[0][2].length, 3);
  assert.deepEqual(getScores(match)[0], [0, 0, 6]);
});

test('end-of-match effects resolve once during scoring', () => {
  const match = game(10, 'pip');
  match.lanes = ['sweet', 'canal', 'band'].map(id => ({ id, reveal: 1 }));
  match.round = 5;
  match.hands[0] = [handCard('lights')];
  match.board[0][0] = [placed('posy')];
  match.board[0][2] = [placed('sketch')];
  const next = resolveRound(match, [[play('lights', 1)], []]);
  assert.deepEqual(getScores(next)[0], [5, 7, 9]);
  assert.deepEqual(getScores(next)[0], [5, 7, 9]);
});

test('each affection challenge increases a strategy bonus or adds a themed lane', () => {
  for (const vendor of VENDORS) {
    let previous = [0, 0, 0];
    for (let level = 1; level <= 10; level++) {
      const lanes = matchLanes(vendor, level);
      const bonuses = lanes.map(lane => lane.bonus);
      assert.equal(bonuses.reduce((sum, bonus) => sum + bonus), level);
      assert(bonuses.every((bonus, i) => bonus >= previous[i]));
      assert(lanes.every(lane => lane.theme === (lane.bonus ? vendor.strategy : null)));
      previous = bonuses;
    }
    assert.deepEqual(previous, [3, 4, 3]);
  }
});

test('Rook’s Ongoing bonus follows the current lane and does not stack on score reads', () => {
  const match = game(3);
  match.board[0][1] = [placed('dial')];
  assert.equal(getScores(match)[0][1], 4);
  match.board[0][0] = [placed('posy')];
  match.board[0][2] = [placed('pastry')];
  assert.equal(getScores(match)[0][1], 6);
  assert.equal(getScores(match)[0][1], 6);
  assert.match(laneRuleText(match, 1), /Ongoing cards here have \+2/);
});

test('Pip’s lane boosts On Reveal cards from either side once', () => {
  const match = game(3, 'pip');
  match.round = 3;
  match.hands = [[handCard('seat'), handCard('bell')], [handCard('button')]];
  const next = resolveRound(match, [[play('seat', 1), play('bell', 1)], [play('button', 1)]]);
  assert.deepEqual(getScores(next), [[0, 9, 0], [0, 5, 0]]);
});

test('Iona’s Move bonus follows the arriving card and respects committed slots', () => {
  const match = game(5, 'iona');
  match.round = 3;
  match.board[0][0] = [placed('bookmark')];
  match.hands[0] = [handCard('cart'), handCard('seat')];
  const moved = resolveRound(match, [[play('cart', 1)], []]);
  assert.deepEqual(moved.board[0].map(lane => lane.map(card => card.id)), [[], ['cart', 'bookmark'], []]);
  assert.deepEqual(getScores(moved)[0], [0, 10, 0]);
  assert.equal(moved.board[0][1][1].round, 1);
  assert(!moved.playedCards[0].includes('bookmark'));

  match.board[0][1] = [placed('pastry')];
  const reserved = resolveRound(match, [[play('cart', 1), play('seat', 1)], []]);
  assert.equal(reserved.board[0][1].length, 3);
  assert.equal(reserved.board[0][0][0].id, 'bookmark');
});

test('Sable’s sacrifice frees a slot, applies the lane boost, and reduces the strongest rival', () => {
  const match = game(8, 'sable');
  match.round = 3;
  match.hands[0] = [handCard('shears')];
  match.board[0][1] = [placed('wick'), placed('posy', 1)];
  match.board[1][1] = [placed('lantern'), placed('pastry')];
  const next = resolveRound(match, [[play('shears', 1)], []]);
  assert.deepEqual(next.board[0][1].map(card => card.id), ['posy', 'shears']);
  assert.deepEqual(next.board[0][1].map(card => card.bonus), [3, 4]);
  assert.deepEqual(next.board[1][1].map(card => card.bonus), [-3, 0]);
  assert.equal(match.board[0][1][0].id, 'wick');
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
