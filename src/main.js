import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/cormorant-garamond/latin-700.css';
import '@fontsource/instrument-sans/latin-400.css';
import '@fontsource/instrument-sans/latin-500.css';
import '@fontsource/instrument-sans/latin-600.css';
import '@fontsource/instrument-sans/latin-700.css';
import '@phosphor-icons/web/regular';
import './style.css';

import { CARD, VENDOR } from './content.js';
import { canPlace, choosePlay, getScores, newMatch, PLAYER, queueCost, randomFrom, resolveRound, RIVAL } from './match.js';
import { buyUpgrade, canFlirt, clearSave, craftCard, deckFor, fixtureSave, isOpen, mergeCards, pullCard, readSave, recordFlirtWin, salvageCard, SAVE_KEY, simulateRun, swapCard, writeSave } from './progression.js';
import { createStage } from './stage.js';
import { deckView, matchView, runView, shell, shopView, talkView, townView } from './views.js';

const outlet = document.querySelector('#interface');
const status = document.querySelector('#status');
const stage = createStage(document.querySelector('#scene'));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const params = new URLSearchParams(location.search);
const fixture = fixtureSave(params.get('fixture'));
const requestedSeed = params.get('seed');
const seed = requestedSeed !== null && /^\d+$/.test(requestedSeed) ? Number(requestedSeed) >>> 0 : null;
const random = seed === null ? Math.random : randomFrom(seed);
const storage = (() => { try { return window.localStorage; } catch { return null; } })();
const state = fixture ?? readSave(storage);

let screen = 'town';
let vendor = VENDOR.rook;
let match;
let run;
let story;
let matchSerial = 0;
let pulled;
let pulling = false;
let pullSerial = 0;
let salvageTab = 'salvage';
let transaction;
let deckSelected;
let deckIncoming;
let play;
let dragCard;
let menu = null;
let resetting = false;

function save() {
  if (!fixture && !resetting) writeSave(storage, state);
}

function announce(message) {
  status.textContent = message;
}

function delay(recurring, duration) {
  return window.setTimeout(recurring, reducedMotion.matches ? 40 : duration);
}

function render(focusAction) {
  if (resetting) return;
  const active = outlet.contains(document.activeElement) ? document.activeElement : null;
  const oldAction = active?.dataset.action;
  const oldValue = active?.dataset.value;
  const scroll = outlet.querySelector('.scroll-stock, .deck-shelves')?.scrollTop ?? 0;
  const sameScreen = outlet.dataset.screen === screen;
  const visibleMatch = play?.busy ? { ...match, round: match.lastRound } : match;
  const views = {
    town: () => townView(state),
    talk: () => talkView(state, vendor, story),
    shop: () => shopView(state, vendor, { pulled, pulling, transaction, salvageTab }),
    deck: () => deckView(state, deckSelected, deckIncoming),
    run: () => runView(run),
    match: () => matchView(visibleMatch, play, state.affection[vendor.id]),
  };
  outlet.innerHTML = shell(state, screen, views[screen](), fixture, menu);
  outlet.dataset.screen = screen;
  document.querySelector('#app').dataset.scene = screen;
  stage?.show(screen);

  const scroller = outlet.querySelector('.scroll-stock, .deck-shelves');
  if (sameScreen && scroller) scroller.scrollTop = scroll;
  const modal = outlet.querySelector('[aria-modal=true]');
  if (modal) {
    const inputs = [...modal.querySelectorAll('button:not(:disabled)')];
    (inputs.find(input => input.dataset.action === focusAction) ??
      inputs.find(input => input.dataset.action === oldAction) ?? inputs[0])?.focus({ preventScroll: true });
  } else if (focusAction || (oldAction && sameScreen)) {
    const buttons = [...outlet.querySelectorAll('button:not(:disabled)')];
    (buttons.find(node => node.dataset.action === (focusAction ?? oldAction) &&
      (focusAction || node.dataset.value === oldValue)) ?? buttons.find(node => node.dataset.action === focusAction))?.focus({ preventScroll: true });
  }
}

function openScreen(next, focusAction) {
  screen = next;
  render(focusAction);
}

function enterMatch(level = Math.min(10, state.affection[vendor.id] + 1)) {
  if (!canFlirt(state)) return;
  match = newMatch({
    vendorId: vendor.id,
    level,
    deck: deckFor(state),
    seed: seed === null ? Math.floor(random() * 0x100000000) : (seed + matchSerial++) >>> 0,
    practice: level <= state.affection[vendor.id],
  });
  play = { queue: [], selected: null, busy: false, leave: false, inspected: null, laneRule: null };
  dragCard = null;
  openScreen('match');
  outlet.querySelector('.hand-card:not(.unaffordable)')?.focus({ preventScroll: true });
  announce(vendor.name + ', affection challenge ' + level + '. Round 1.');
}

function place(id, lane) {
  if (!play?.busy && id && canPlace(match, PLAYER, play.queue, id, lane)) {
    play.queue.push({ id, lane });
    play.selected = null;
    render('unstage');
    announce(CARD[id].name + ' staged in lane ' + (lane + 1));
  }
}

function commit() {
  if (play.busy || match.result) return;
  const queues = [play.queue, choosePlay(match, RIVAL)];
  play.scoreBefore = getScores(match);
  const awaiting = resolveRound(match, queues);
  match = awaiting;
  play.busy = true;
  play.queue = [];
  play.selected = null;
  const won = match.result?.winner === PLAYER;
  if (won && recordFlirtWin(state, match.vendorId, match.level)) save();
  render();
  delay(() => {
    if (screen !== 'match' || match !== awaiting) return;
    play.busy = false;
    if (match.result) {
      announce(won ? 'Date won' : match.result.winner === null ? 'A draw' : vendor.name + ' wins');
      render(won ? (match.practice ? 'end-match' : 'win-scene') : 'rematch');
    } else {
      render('commit');
      announce('Round ' + match.round + '. ' + match.round + ' Focus.');
    }
  }, 700);
}

function responseFor(level) {
  if (level === 5) return {
    rook: ['Gold inlay', 'Green inlay'], pip: ['Leave it on', 'Turn it off'],
    iona: ['What we know', 'What we hope to find'], sable: ['The market', 'The canal'],
  }[vendor.id];
  return ([
    ['Stay a while', 'Another time'], ['Continue'], ['Continue'], ['I’d like that', 'Another time'],
    null, ['Continue'], ['I feel the same', 'Take it slow'], ['Continue'], ['Continue'], ['Stay together', 'Take it slow'],
  ])[level - 1];
}

function showStory() {
  const level = match.level;
  let line = vendor.scenes[level - 1];
  const keepsake = state.choices?.[vendor.id]?.[5];
  if (level === 8 && keepsake && vendor.id === 'rook') {
    line = 'I used the ' + (keepsake === 'warm' ? 'gold' : 'green') + ' inlay. It catches the light when you turn it.';
  }
  const [accept, decline] = responseFor(level);
  story = { line, accept, decline, level };
  openScreen('talk', 'respond');
}

function enterRun() {
  run = { mode: 'ready' };
  openScreen('run', 'simulate-run');
}

function startRunSimulation() {
  if (run.mode !== 'ready') return;
  run.mode = 'simulating';
  announce('Simulating run');
  render();
  delay(() => {
    run = { mode: 'complete', result: simulateRun(state, random) };
    save();
    announce('Simulated run complete. Earned ' + run.result.coins + ' Coins and ' + run.result.gems + ' Gems.');
    render('town');
  }, 800);
}

function openCapsule() {
  if (pulling || vendor.id !== 'pip') return;
  const card = pullCard(state, random);
  if (!card) return;
  save();
  pulling = true;
  const serial = ++pullSerial;
  pulled = card;
  render();
  delay(() => {
    if (serial !== pullSerial) return;
    pulling = false;
    if (screen === 'shop' && vendor.id === 'pip') {
      render('pull');
      announce('Drew ' + CARD[card.id].name);
    }
  }, 810);
}

function confirmTransaction() {
  if (!transaction) return;
  const { action, id, tier } = transaction;
  const modify = { merge: mergeCards, salvage: salvageCard, craft: craftCard }[action];
  if (modify(state, id, tier)) {
    save();
    announce(CARD[id].name + (action === 'merge' ? ' upgraded' : action === 'salvage' ? ' disenchanted' : ' crafted'));
  }
  transaction = null;
  render('prepare');
}

function reloadGame() {
  if (resetting) return;
  resetting = true;
  window.location.reload();
}

function resetGame() {
  if (!fixture && !clearSave(storage)) {
    menu = 'error';
    render('cancel-reset');
    return;
  }
  reloadGame();
}

const actions = {
  'open-menu': () => { menu = 'menu'; render('close-menu'); },
  'close-menu': () => { menu = null; render('open-menu'); },
  'show-reset': () => { menu = 'confirm'; render('cancel-reset'); },
  'cancel-reset': () => { menu = 'menu'; render('show-reset'); },
  'confirm-reset': resetGame,
  town: () => {
    if (screen === 'match') {
      actions['leave-match']();
    } else if (screen !== 'run' || run.mode !== 'simulating') {
      story = null;
      openScreen('town', screen === 'run' ? 'run' : 'visit');
    }
  },
  visit: id => {
    if (!isOpen(state, VENDOR[id])) return;
    vendor = VENDOR[id];
    story = null;
    openScreen('talk', 'shop');
  },
  'back-talk': () => openScreen('talk', 'shop'),
  shop: () => {
    transaction = null;
    salvageTab = 'salvage';
    pulled = null;
    pulling = false;
    pullSerial++;
    openScreen('shop');
  },
  flirt: () => enterMatch(),
  replay: level => enterMatch(Number(level)),
  'win-scene': showStory,
  respond: value => {
    if (story) {
      state.choices ??= {};
      state.choices[vendor.id] ??= {};
      state.choices[vendor.id][story.level] = value;
      save();
      story = null;
      render('shop');
    }
  },
  upgrade: id => {
    if (buyUpgrade(state, id)) {
      save();
      announce('Upgrade purchased');
      render();
    }
  },
  pull: openCapsule,
  'salvage-tab': tab => { salvageTab = tab; render(); },
  prepare: value => {
    const [action, id, tier] = value.split('/');
    transaction = { action, id, tier: Number(tier) };
    render();
  },
  transact: confirmTransaction,
  'cancel-transaction': () => { transaction = null; render('prepare'); },
  deck: () => {
    deckIncoming = null;
    openScreen('deck', 'deck-card');
  },
  'deck-card': id => {
    if (deckIncoming && swapCard(state, id, deckIncoming)) {
      deckSelected = deckIncoming;
      deckIncoming = null;
      save();
      announce(CARD[deckSelected].name + ' equipped');
      render('deck-card');
    } else {
      deckSelected = id;
      render();
    }
  },
  'deck-extra': id => {
    deckSelected = id;
    deckIncoming = deckIncoming === id ? null : id;
    render();
  },
  'cancel-swap': () => { deckIncoming = null; render('deck-card'); },
  run: enterRun,
  'simulate-run': startRunSimulation,
  'select-card': id => {
    if (play.busy) return;
    const item = match.hands[PLAYER].find(card => card.id === id);
    if (!item) return;
    if (CARD[id].focus > match.round - queueCost(play.queue)) {
      play.inspected = item;
    } else {
      play.selected = id === play.selected ? null : id;
    }
    render(play.selected ? 'place' : undefined);
  },
  place: lane => place(play.selected, Number(lane)),
  unstage: id => {
    if (play.busy) return;
    play.queue = play.queue.filter(item => item.id !== id);
    play.selected = id;
    render('select-card');
  },
  inspect: value => {
    const [id, tier] = value.split('/');
    play.inspected = { id, tier: Number(tier) };
    render();
  },
  'lane-rule': lane => { play.laneRule = Number(lane); render(); },
  'close-detail': () => {
    const wasLane = play.laneRule !== null;
    play.inspected = null;
    play.laneRule = null;
    render(wasLane ? 'lane-rule' : 'select-card');
  },
  commit,
  rematch: () => enterMatch(match.level),
  'leave-match': () => {
    if (play.busy) return;
    if (match.result) {
      actions['end-match']();
    } else {
      play.leave = true;
      render();
    }
  },
  stay: () => { play.leave = false; render('leave-match'); },
  'end-match': () => {
    story = null;
    openScreen('talk', canFlirt(state) ? 'flirt' : 'shop');
  },
};

outlet.addEventListener('click', event => {
  if (resetting) return;
  if (event.target.classList.contains('menu-backdrop')) {
    actions['close-menu']();
    return;
  }
  const source = event.target.closest('button[data-action]');
  if (!source || source.disabled) return;
  if (outlet.querySelector('[aria-modal=true]') && !source.closest('[aria-modal=true]')) return;
  actions[source.dataset.action]?.(source.dataset.value);
});

outlet.addEventListener('dragstart', event => {
  const card = event.target.closest('[data-card]');
  if (!card || screen !== 'match' || play.busy || card.classList.contains('unaffordable')) {
    event.preventDefault();
    return;
  }
  dragCard = card.dataset.card;
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', dragCard);
});
outlet.addEventListener('dragover', event => {
  const lane = event.target.closest('[data-lane]');
  if (!lane || !dragCard || !canPlace(match, PLAYER, play.queue, dragCard, Number(lane.dataset.lane))) return;
  event.preventDefault();
  lane.classList.add('drag-over');
  event.dataTransfer.dropEffect = 'move';
});
outlet.addEventListener('dragleave', event => {
  const lane = event.target.closest('[data-lane]');
  if (lane && !lane.contains(event.relatedTarget)) lane.classList.remove('drag-over');
});
outlet.addEventListener('drop', event => {
  const lane = event.target.closest('[data-lane]');
  if (!lane || !dragCard) return;
  event.preventDefault();
  lane.classList.remove('drag-over');
  place(dragCard, Number(lane.dataset.lane));
  dragCard = null;
});
outlet.addEventListener('dragend', () => {
  dragCard = null;
  outlet.querySelectorAll('.drag-over').forEach(lane => lane.classList.remove('drag-over'));
});

document.addEventListener('keydown', event => {
  const modal = outlet.querySelector('[aria-modal=true]');
  if (event.key === 'Tab' && modal) {
    const inputs = [...modal.querySelectorAll('button:not(:disabled)')];
    const at = inputs.indexOf(document.activeElement);
    const next = event.shiftKey ? (at > 0 ? at - 1 : inputs.length - 1) : (at + 1) % inputs.length;
    event.preventDefault();
    inputs[next]?.focus();
  }
  if (event.key !== 'Escape') return;
  if (menu === 'menu') actions['close-menu']();
  else if (menu) actions['cancel-reset']();
  else if (transaction) actions['cancel-transaction']();
  else if (screen === 'match') {
    if (play.inspected || play.laneRule !== null) actions['close-detail']();
    else if (play.leave) actions.stay();
    else if (play.selected) { play.selected = null; render(); }
    else actions['leave-match']();
  } else if (screen === 'shop') actions['back-talk']();
  else if (screen !== 'town') actions.town();
});

window.addEventListener('storage', event => {
  if (!fixture && event.storageArea === storage && event.key === SAVE_KEY && event.newValue === null) reloadGame();
});

render();
