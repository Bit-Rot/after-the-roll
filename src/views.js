import { CARD, CARDS, CRAFT_COST, DUST_YIELD, LANES, PULL_COST, UPGRADES, VENDOR, VENDORS } from './content.js';
import { canPlace, displayedPower, getScores, isActive, laneCapacity, laneRuleText, PLAYER, queueCost, revealOrder, RIVAL } from './match.js';
import { bestTier, canCraft, canFlirt, canMerge, canSalvage, canUpgrade, gachaOdds, isOpen, mergeLimit, mergePrice, owned, salvageLimit, upgradeGate, upgradePrice } from './progression.js';
import { asset } from './stage.js';

const GLYPHS = {
  arch: 'bank', book: 'book-open-text', bridge: 'bridge', capsule: 'circles-three-plus', cards: 'cards-three',
  check: 'check', close: 'x', coin: 'coin', dice: 'dice-five', flame: 'flame', heart: 'heart-straight',
  lantern: 'lamp-pendant', lock: 'lock-simple', map: 'map-trifold', music: 'music-notes', plus: 'plus',
  retreat: 'door-open', gem: 'diamond', shard: 'triangle', shield: 'shield', spark: 'sparkle', trail: 'footprints', water: 'waves',
  info: 'info', caret: 'caret-left', eye: 'eye', menu: 'list', swirl: 'arrows-clockwise',
};

export function icon(name, extra = '') {
  return '<i class="ph ph-' + (GLYPHS[name] ?? name) + ' ' + extra + '" aria-hidden="true"></i>';
}

const roman = tier => ['I', 'II', 'III', 'IV', 'V'][tier - 1];
const disabled = value => value ? ' disabled' : '';
const attr = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const CURRENCY_NAME = { coin: 'Coins', gem: 'Gems', shard: 'Shards' };
const STRATEGY_NAME = { ongoing: 'Ongoing', reveal: 'On Reveal', move: 'Move', sacrifice: 'Sacrifice' };

function button(label, action, { style = '', symbol = '', data = '', off = false } = {}) {
  return '<button class="game-button ' + style + '" data-action="' + action + '"' +
    (data ? ' data-value="' + data + '"' : '') + disabled(off) + '>' + (symbol ? icon(symbol) : '') +
    '<span>' + label + '</span></button>';
}

function currency(amount, type = 'coin') {
  const name = CURRENCY_NAME[type];
  return '<span class="currency ' + type + '" role="img" title="' + name + '" aria-label="' + amount + ' ' + name + '">' +
    icon(type) + '<b>' + amount + '</b></span>';
}

export function shell(state, screen, content, fixture, menu) {
  return '<header class="hud"><button class="brand" data-action="town" aria-label="After the Roll, town">' +
    '<span class="brand-mark">' + icon('dice') + '</span><span class="brand-title">After the Roll</span></button>' +
    '<div class="hud-controls"><div class="wallet">' + currency(state.coins) + currency(state.gems, 'gem') +
    (isOpen(state, VENDOR.sable) ? currency(state.shards, 'shard') : '') +
    '</div><button class="quiet-button menu-toggle" data-action="open-menu" aria-label="Menu" aria-haspopup="dialog" aria-expanded="' +
    Boolean(menu) + '"' + (menu ? ' aria-controls="game-menu"' : '') + '>' + icon('menu') +
    '</button></div></header><main class="game-main ' + screen + '-main">' + content + '</main>' +
    (!['match', 'run'].includes(screen) ? navigation(screen) : '') +
    (fixture ? '<span class="fixture-indicator" aria-label="Temporary playtest save"></span>' : '') +
    menuView(menu, fixture);
}

function menuView(menu, fixture) {
  if (!menu) return '';
  if (menu === 'menu') {
    return '<div class="modal-backdrop menu-backdrop"><section id="game-menu" class="game-modal menu-panel" role="dialog" ' +
      'aria-modal="true" aria-labelledby="menu-title"><div class="menu-heading"><h2 id="menu-title">Menu</h2>' +
      '<button class="quiet-button" data-action="close-menu" aria-label="Close menu">' + icon('close') +
      '</button></div>' + button('Reset Game', 'show-reset', { style: 'reset-button', symbol: 'swirl' }) + '</section></div>';
  }
  const description = fixture ? 'Restart this playtest from its original setup.' :
    'This clears your saved progress, collection, upgrades, and currencies.';
  return '<div class="modal-backdrop"><section id="game-menu" class="game-modal" role="dialog" aria-modal="true" ' +
    'aria-labelledby="menu-title" aria-describedby="reset-description"><h2 id="menu-title">Reset Game?</h2>' +
    '<p id="reset-description">' + description + '</p>' +
    (menu === 'error' ? '<p class="reset-error" role="alert">The browser couldn’t clear the save.</p>' : '') +
    '<div class="actions">' + button('Cancel', 'cancel-reset') + button('Reset Game', 'confirm-reset', { style: 'reset-button' }) +
    '</div></section></div>';
}

function navigation(screen) {
  const items = [
    ['town', 'map', 'Town', ['town', 'talk', 'shop'].includes(screen)],
    ['deck', 'cards', 'Deck', screen === 'deck'],
  ];
  return '<nav class="game-nav" aria-label="Game screens">' + items.map(([action, symbol, label, current]) =>
    '<button data-action="' + action + '"' + (current ? ' aria-current="page"' : '') + '>' + icon(symbol) +
    '<span>' + label + '</span></button>').join('') + '</nav>';
}

export function townView(state) {
  const vendors = VENDORS.filter(vendor => isOpen(state, vendor));
  return '<div class="town-stage" style="--town-image:url(' + asset('town.webp') + ')"><div class="map-world">' +
    vendors.map(vendor =>
      '<button class="map-pin" data-action="visit" data-value="' + vendor.id + '" style="--x:' + vendor.map[0] +
      '%;--y:' + vendor.map[1] + '%;--accent:' + vendor.color + '" aria-label="Visit ' + vendor.place + '">' +
      '<span class="pin-stem"></span><span class="pin-disc">' + icon(vendor.icon) + '</span>' +
      '<span class="pin-label">' + vendor.place + '</span></button>').join('') +
    '<button class="map-pin run-pin" data-action="run" aria-label="Run at Canal Bridge">' +
    '<span class="pin-stem"></span><span class="pin-disc">' + icon('trail') + '</span>' +
    '<span class="pin-label">Run</span></button></div></div>' +
    '<div class="town-inscription"><span>' + icon('lantern') + '</span><h1>Night Market</h1></div>' +
    '<div class="town-roster" aria-label="Open shops">' + vendors.map(vendor =>
      '<button class="roster-vendor" data-action="visit" data-value="' + vendor.id + '">' +
      '<img src="' + asset('portraits/' + vendor.id + '.webp') + '" alt=""><span><b>' + vendor.name +
      '</b><small>' + vendor.role + '</small></span>' + icon('heart') +
      '<em aria-label="Affection ' + state.affection[vendor.id] + '">' + state.affection[vendor.id] + '</em></button>').join('') + '</div>' +
    '<div class="map-compass" aria-hidden="true"><span>N</span><i></i><b>✧</b></div>';
}

function affection(state, vendor) {
  const level = state.affection[vendor.id];
  return '<div class="affection" aria-label="Affection ' + level + ' of 10">' + icon('heart') +
    '<span class="heart-track">' + Array.from({ length: 10 }, (_, i) => '<i class="' + (i < level ? 'filled' : '') + '"></i>').join('') +
    '</span><span>' + level + ' / 10</span></div>';
}

function talkScene(vendor, inner, mode) {
  const room = { rook: 'lanes/table.webp', pip: 'shops/pip.webp', iona: 'lanes/press.webp', sable: 'lanes/candle.webp' }[vendor.id];
  return '<section class="vendor-scene ' + mode + '-scene" style="--accent:' + vendor.color +
    ';--room:url(' + asset(room) + ')">' +
    '<div class="vendor-stage"><img class="vendor-portrait" src="' + asset('portraits/' + vendor.id + '.webp') +
    '" alt="' + vendor.name + '" fetchpriority="high"></div>' + inner + '</section>';
}

export function talkView(state, vendor, scene) {
  const level = state.affection[vendor.id];
  const flirtAvailable = canFlirt(state);
  let actions;
  if (scene) {
    actions = button(scene.accept, 'respond', { style: 'primary', symbol: 'heart', data: 'warm' }) +
      (scene.decline ? button(scene.decline, 'respond', { data: 'neutral' }) : '');
  } else {
    actions = button('Shop', 'shop', { symbol: vendor.icon }) +
      button('Flirt', 'flirt', { style: 'primary', symbol: flirtAvailable ? 'heart' : 'lock', off: !flirtAvailable });
  }
  const line = scene?.line ?? vendor.intro[Number(level > 0)];
  return talkScene(vendor, '<div class="dialogue-box"><div class="venue-name">' + vendor.place +
    '</div><h1>' + vendor.name + '</h1>' + affection(state, vendor) +
    '<blockquote>“' + line + '”</blockquote><div class="actions">' + actions + '</div>' +
    (!scene && !flirtAvailable ? '<p class="flirt-lock">Complete a run to flirt again.</p>' : '') +
    (level && !scene && flirtAvailable ? '<details class="replays"><summary>Past dates</summary><div>' +
      Array.from({ length: level }, (_, i) => button(i + 1, 'replay', { data: i + 1 })).join('') + '</div></details>' : '') +
    '</div>', 'talk');
}

function shopHeader(state, vendor) {
  return '<div class="shop-header"><button class="quiet-button" data-action="back-talk">' + icon('caret') +
    ' <span>' + vendor.name + '</span></button>' + affection(state, vendor) + '</div><h1>' + vendor.place + '</h1>';
}

function tabBar(tabs, current, action) {
  return '<div class="tabs">' + tabs.map(([id, label]) =>
    '<button data-action="' + action + '" data-value="' + id + '" aria-pressed="' + (id === current) + '">' + label + '</button>').join('') + '</div>';
}

function compactCard(id, tier) {
  return '<img class="mini-art" src="' + asset('cards/' + CARD[id].art + '.webp') + '" alt="">' +
    '<span class="inventory-card-name"><b>' + CARD[id].name + '</b><small>' + CARD[id].rarity + ' · Tier ' + roman(tier) + '</small></span>';
}

function upgradeStock(state) {
  return '<div class="stock-list scroll-stock upgrade-stock">' + UPGRADES.map(upgrade => {
    const rank = state.upgrades[upgrade.id];
    const gate = upgradeGate(rank);
    return '<div class="stock-row"><span class="shop-emblem">' + icon(upgrade.icon) + '</span><div class="stock-name"><b>' +
      upgrade.name + '</b><small>' + upgrade.unit + ' · ' + rank + '/5</small></div>' + (rank === 5
        ? '<span class="shop-gate">' + icon('check') + ' Max</span>'
        : state.affection.rook < gate
          ? '<span class="shop-gate">' + icon('lock') + ' ' + icon('heart') + ' ' + gate + '</span>'
          : button(currency(upgradePrice(rank), 'gem'), 'upgrade', { data: upgrade.id, off: !canUpgrade(state, upgrade.id) })) +
      '</div>';
  }).join('') + '</div>';
}

function capsuleStock(state, rolling, pulled) {
  const odds = gachaOdds(state.affection.pip);
  return '<div class="capsule-stock"><div class="capsule-tray ' + (rolling ? 'is-rolling' : '') + '">' +
    (pulled && !rolling ? '<div class="capsule-result"><div class="capsule-card">' + cardFace(pulled.id, 1) +
      '</div><span>' + (pulled.isNew ? 'New card' : CARD[pulled.id].rarity) + '</span></div>' :
      '<div class="capsule-shell"><span></span></div>') + '</div><div class="capsule-footer"><div class="odds">' +
    ['Common', 'Rare', 'Very Rare'].map((name, i) => '<span class="rarity-' + i + '">' + name + ' <b>' + odds[i] + '%</b></span>').join('') +
    '</div>' + button('Pull ' + currency(PULL_COST), 'pull',
      { style: 'primary', symbol: 'capsule', off: rolling || state.coins < PULL_COST }) + '</div></div>';
}

function binderyStock(state, selected) {
  const limit = mergeLimit(state.affection.iona);
  const entries = CARDS.flatMap(({ id }) => (state.inventory[id] ?? []).slice(0, 4)
    .flatMap((count, i) => count >= 2 ? [{ id, tier: i + 1, count }] : []));
  return '<div class="supply-line">Merge tiers ' + (limit > 1 ? 'I–' + roman(limit) : 'I') + ' ' +
    (limit < 4 ? '<span>' + icon('lock') + ' Tier ' + roman(limit + 1) + ' · ' + icon('heart') + ' ' + limit * 3 + '</span>' : '') +
    '</div>' + (entries.length ? '<div class="stock-list scroll-stock">' + entries.map(({ id, tier, count }) =>
      '<div class="stock-row">' + compactCard(id, tier) + '<small class="copy-count">×' + count + '</small>' +
      button('Merge ' + currency(mergePrice(tier)), 'prepare', { data: 'merge/' + id + '/' + tier, off: !canMerge(state, id, tier) }) +
      '</div>').join('') +
      '</div>' : '<div class="stock-empty">' + icon('book') + '<p>No matching pairs</p></div>') +
    transactionPreview(selected);
}

function salvageStock(state, tab, selected) {
  const highest = salvageLimit(state.affection.sable);
  const entries = CARDS.flatMap(({ id }) => {
    if (tab === 'craft') return owned(state, id) ? [{ id, tier: 1 }] : [];
    return owned(state, id) > 1 ? state.inventory[id].flatMap((count, i) => count ? [{ id, tier: i + 1, count }] : []) : [];
  });
  return tabBar([['salvage', 'Disenchant'], ['craft', 'Craft']], tab, 'salvage-tab') +
    (tab === 'salvage' ? '<div class="supply-line">Disenchant tiers ' + (highest > 1 ? 'I–' + roman(highest) : 'I') +
      (highest < 5 ? '<span>' + icon('lock') + ' Tier ' + roman(highest + 1) + ' · ' + icon('heart') + ' ' + highest * 2 + '</span>' : '') +
      '</div>' : '') +
    (entries.length ? '<div class="stock-list scroll-stock">' + entries.map(({ id, tier, count }) =>
      '<div class="stock-row">' + compactCard(id, tier) +
      (count ? '<small class="copy-count">×' + count + '</small>' : '') +
      button(currency(tab === 'craft' ? CRAFT_COST[CARD[id].rarity] : '+' + DUST_YIELD[tier - 1], 'shard'), 'prepare', {
        data: tab + '/' + id + '/' + tier, off: !(tab === 'craft' ? canCraft(state, id) : canSalvage(state, id, tier)),
      }) + '</div>').join('') + '</div>' :
      '<div class="stock-empty">' + icon('shard') + '<p>No spare cards</p></div>') + transactionPreview(selected);
}

function transactionPreview(selected) {
  if (!selected) return '';
  const { action, id, tier } = selected;
  const title = { merge: 'Merge cards', salvage: 'Disenchant card', craft: 'Craft copy' }[action];
  const message = {
    merge: '2 × Tier ' + roman(tier) + ' ⟶ Tier ' + roman(tier + 1) + ' · ' + (CARD[id].power + tier - 1) +
      ' ⟶ ' + (CARD[id].power + tier) + ' Power',
    salvage: '1 × Tier ' + roman(tier) + ' ⟶ ' + DUST_YIELD[tier - 1] + ' Shards',
    craft: CRAFT_COST[CARD[id].rarity] + ' Shards ⟶ 1 × Tier I',
  }[action];
  return '<div class="modal-backdrop"><section class="game-modal transaction" role="dialog" aria-modal="true" aria-label="' + title +
    '"><h2>' + title + '</h2><div class="transaction-card">' + compactCard(id, action === 'craft' ? 1 : tier) +
    '</div><p>' + message + '</p><div class="actions">' + button('Cancel', 'cancel-transaction') +
    button('Confirm' + (action === 'merge' ? ' ' + currency(mergePrice(tier)) : ''), 'transact', { style: 'primary' }) +
    '</div></section></div>';
}

export function shopView(state, vendor, ui) {
  const stock = {
    rook: () => upgradeStock(state),
    pip: () => capsuleStock(state, ui.pulling, ui.pulled),
    iona: () => binderyStock(state, ui.transaction),
    sable: () => salvageStock(state, ui.salvageTab, ui.transaction),
  }[vendor.id]();
  return talkScene(vendor, '<div class="shop-panel">' + shopHeader(state, vendor) + stock + '</div>', 'shop');
}

function cardFace(id, tier, power = CARD[id].power + tier - 1) {
  const def = CARD[id];
  const rarity = ['Common', 'Rare', 'Very Rare'].indexOf(def.rarity);
  return '<span class="card-face rarity-' + rarity + '"><img src="' + asset('cards/' + def.art + '.webp') +
    '" alt="" draggable="false"><span class="card-focus" title="Focus">' + def.focus +
    '</span><span class="card-power" title="Power">' + power + '</span><span class="card-name">' + def.name +
    '</span><span class="tier-mark" title="Tier ' + tier + '">' + roman(tier) + '</span></span>';
}

function cardAria(id, tier, power = CARD[id].power + tier - 1) {
  const card = CARD[id];
  return attr(card.name + ', ' + card.focus + ' Focus, ' + power + ' Power, Tier ' + tier + (card.rule ? '. ' + card.rule : ''));
}

function inspectText(id, tier) {
  const card = CARD[id];
  return '<div class="inspect-text"><h2>' + card.name + '</h2><small>' + card.rarity + ' · Tier ' + roman(tier) +
    ' · ' + card.focus + ' Focus · ' + (card.power + tier - 1) + ' Power</small>' +
    (card.rule ? '<p>' + card.rule + '</p>' : '') + '</div>';
}

export function deckView(state, selected, incoming) {
  const collection = CARDS.filter(card => owned(state, card.id));
  const extraCards = collection.filter(card => !state.deck.includes(card.id));
  const current = selected && owned(state, selected) ? selected : state.deck[0];
  return '<div class="deck-screen"><header class="deck-header"><div><h1>My Deck</h1><span>12 / 12</span></div>' +
    '<p>' + icon('cards') + ' ' + collection.length + ' / ' + CARDS.length + '</p></header><div class="deck-body">' +
    '<div class="deck-shelves"><div class="deck-grid">' + state.deck.map(id =>
      '<button class="deck-card' + (current === id ? ' selected' : '') + (incoming ? ' swappable' : '') +
      '" data-action="deck-card" data-value="' + id + '" aria-label="' + cardAria(id, bestTier(state, id)) +
      (incoming ? ', replace with ' + CARD[incoming].name : '') + '">' + cardFace(id, bestTier(state, id)) + '</button>').join('') +
    '</div>' + (extraCards.length ? '<h2>Collection</h2><div class="deck-grid spare">' + extraCards.map(({ id }) =>
      '<button class="deck-card' + (incoming === id ? ' selected' : '') + '" data-action="deck-extra" data-value="' + id +
      '" aria-pressed="' + (incoming === id) + '" aria-label="' + cardAria(id, bestTier(state, id)) +
      '">' + cardFace(id, bestTier(state, id)) + '</button>').join('') + '</div>' : '') + '</div>' +
    '<aside class="deck-inspect"><div class="inspect-card">' + cardFace(current, bestTier(state, current)) + '</div>' +
    inspectText(current, bestTier(state, current)) + '<div class="deck-owned">' + icon('cards') + ' ' + owned(state, current) +
    ' owned</div>' + (incoming ? button('Cancel swap', 'cancel-swap') : '') + '</aside></div></div>';
}

export function runView(run) {
  const title = { ready: 'Simulate a Run', simulating: 'Simulating Run…', complete: 'Simulated Run Complete' }[run.mode];
  let content;
  if (run.mode === 'complete') {
    const { coins, gems, discovered, flirtingRestored } = run.result;
    content = '<div class="run-reward"><div class="run-payout"><div>' + currency('+' + coins) +
      '<small aria-hidden="true">Coins</small></div><div>' + currency('+' + gems, 'gem') +
      '<small aria-hidden="true">Gems</small></div></div>' +
      (discovered ? '<span class="discovered">' + icon(discovered.icon) + ' ' + discovered.place + ' opened</span>' : '') +
      (flirtingRestored ? '<span class="discovered">' + icon('heart') + ' Flirting available</span>' : '') +
      '</div><div class="actions">' + button('Return to Town', 'town', { style: 'primary', symbol: 'map' }) + '</div>';
  } else if (run.mode === 'simulating') {
    content = '<progress class="run-progress" aria-label="Simulating run"></progress>';
  } else {
    content = '<div class="actions">' + button('Back to Town', 'town') +
      button('Simulate Run', 'simulate-run', { style: 'primary', symbol: 'trail' }) + '</div>';
  }
  return '<div class="run-screen"><div class="road-window" style="--town-image:url(' + asset('town.webp') + ')"></div>' +
    '<section class="run-panel"><div class="run-emblem">' + icon('trail') + '</div>' +
    '<div class="venue-name">Canal Bridge</div><h1>' + title + '</h1>' + content + '</section></div>';
}

function laneSlots(match, side, lane, queue, selected, busy) {
  const cards = match.board[side][lane];
  const queued = side === PLAYER ? queue.filter(item => item.lane === lane) : [];
  const capacity = Math.max(laneCapacity(match, lane), cards.length);
  const slots = cards.map(card => {
    const power = displayedPower(match, side, lane, card);
    const first = side === revealOrder(match.lastRound)[0];
    const moved = card.movedRound === match.lastRound;
    const flipped = card.round === match.lastRound;
    const motion = busy && (moved || flipped) ? (moved ? ' move-arrive' : ' turn-flip') + (first ? '' : ' flip-second') : '';
    const weakened = busy && card.weakenedRound === match.lastRound ? ' power-drop' : '';
    const sacrificed = busy && card.sacrificedRound === match.lastRound ? ' sacrifice-flare' : '';
    return '<button class="board-card revealed' + motion + weakened + sacrificed + '" data-action="inspect" data-value="' +
      card.id + '/' + card.tier + '" aria-label="' + cardAria(card.id, card.tier, power) + '">' +
      cardFace(card.id, card.tier, power) + '</button>';
  }).join('') +
    queued.map(card => {
      const tier = match.hands[side].find(item => item.id === card.id).tier;
      return '<button class="board-card staged" data-action="unstage" data-value="' + card.id + '" title="Recall ' +
        CARD[card.id].name + '" aria-label="Recall ' + CARD[card.id].name + '">' + cardFace(card.id, tier) + '</button>';
    }).join('');
  const playable = selected && !busy && side === PLAYER && canPlace(match, side, queue, selected, lane);
  const empty = Array.from({ length: Math.max(capacity - cards.length - queued.length, 0) }, (_, index) => playable ?
    '<button class="slot playable" data-action="place" data-value="' + lane + '" aria-label="Play ' + CARD[selected].name + ' at ' +
    LANES[match.lanes[lane].id].name + ', lane ' + (lane + 1) + ', slot ' + (index + 1) + '">' + icon('plus') + '</button>' :
    '<span class="slot">' + icon('spark') + '</span>').join('');
  return '<div class="lane-slots ' + (side === PLAYER ? 'player-slots' : 'rival-slots') + '">' + slots + empty + '</div>';
}

function laneView(match, lane, scores, queue, selected, busy) {
  const { id, theme, bonus, reveal } = match.lanes[lane];
  const location = LANES[id];
  const rule = laneRuleText(match, lane);
  const active = isActive(match, lane);
  const lead = Math.sign(scores[0][lane] - scores[1][lane]);
  const art = match.level === 1 && id === 'square' ? ['walk', 'square', 'canal'][lane] : id;
  const background = 'url(' + asset('lanes/' + art + '.webp') + ')';
  const badge = theme ? '<span class="lane-bonus">' + STRATEGY_NAME[theme] + ' +' + bonus + '</span>' :
    rule ? '<span>' + icon('info') + '</span>' : '';
  return '<article class="lane ' + (lead > 0 ? 'lead-player' : lead < 0 ? 'lead-rival' : 'lead-tied') + '" data-lane="' + lane +
    '" style="--lane-accent:' + location.color + ';--lane-art:' + background + '">' +
    laneSlots(match, RIVAL, lane, queue, selected, busy) + '<div class="lane-center ' + (active ? '' : 'dormant') + '">' +
    '<span class="lane-score rival-score" aria-label="Vendor Power ' + scores[1][lane] + '">' + scores[1][lane] + '</span>' +
    '<button class="lane-name" data-action="lane-rule" data-value="' + lane + '" aria-label="' + location.name +
    (active ? (rule ? '. ' + attr(rule) : '') : ', reveals round ' + reveal) + '">' +
    icon(active ? location.icon : 'lock') + '<b>' + location.name + '</b>' +
    (active ? badge : '<span>Round ' + reveal + '</span>') + '</button>' +
    '<span class="lane-score player-score" aria-label="Your Power ' + scores[0][lane] + '">' + scores[0][lane] + '</span></div>' +
    laneSlots(match, PLAYER, lane, queue, selected, busy) + '</article>';
}

function matchDialog(match, ui) {
  if (ui.leave) return '<div class="modal-backdrop"><section class="game-modal" role="dialog" aria-modal="true" aria-label="Leave date">' +
    '<h2>Leave the date?</h2><div class="actions">' + button('Keep Playing', 'stay', { style: 'primary' }) +
    button('Leave', 'end-match') + '</div></section></div>';
  if (ui.inspected) {
    const { id, tier } = ui.inspected;
    return '<div class="modal-backdrop"><section class="game-modal rule-modal" role="dialog" aria-modal="true" aria-label="' + CARD[id].name + '">' +
      '<div class="inspect-card">' + cardFace(id, tier) + '</div>' + inspectText(id, tier) +
      '<div class="actions">' + button('Close', 'close-detail') + '</div></section></div>';
  }
  if (ui.laneRule !== null) {
    const index = ui.laneRule;
    const lane = LANES[match.lanes[index].id];
    return '<div class="modal-backdrop"><section class="game-modal rule-modal" role="dialog" aria-modal="true" aria-label="' + lane.name +
      '">' + icon(lane.icon) + '<h2>' + lane.name + '</h2><p>' + (isActive(match, index) ?
        laneRuleText(match, index) || 'Standard scoring' : 'Reveals in round ' + match.lanes[index].reveal) +
      '</p><div class="actions">' + button('Close', 'close-detail') + '</div></section></div>';
  }
  return '';
}

export function matchView(match, ui, affectionLevel) {
  const vendor = VENDOR[match.vendorId];
  const initiative = revealOrder(match.round)[0];
  const energy = match.round - queueCost(ui.queue);
  const final = Boolean(match.result);
  const scores = ui.busy ? ui.scoreBefore : getScores(match, final);
  const won = final && match.result.winner === PLAYER;
  const draw = final && match.result.winner === null;
  const rounds = '<div class="rounds"><span>Round</span>' + Array.from({ length: 5 }, (_, i) =>
    '<i class="' + (i + 1 === match.round ? 'current' : i + 1 < match.round ? 'spent' : '') + '">' + (i + 1) + '</i>').join('') + '</div>';
  const hand = '<div class="hand">' + match.hands[PLAYER].filter(item => !ui.queue.some(queued => queued.id === item.id))
    .map(({ id, tier }) => '<button class="hand-card' + (ui.selected === id ? ' selected' : '') +
      (CARD[id].focus > energy ? ' unaffordable' : '') + '" draggable="' + (!ui.busy && CARD[id].focus <= energy) + '" data-card="' + id +
      '" data-action="select-card" data-value="' + id + '" aria-pressed="' + (ui.selected === id) + '" aria-label="' +
      cardAria(id, tier) + '" title="' + attr(CARD[id].rule || CARD[id].name) + '">' + cardFace(id, tier) + '</button>').join('') + '</div>';
  const chosen = ui.selected ? match.hands[PLAYER].find(card => card.id === ui.selected) : null;
  const resultLabel = won ? 'Date Won' : draw ? 'A Draw' : vendor.name + ' Wins';
  const footer = final && !ui.busy ?
    '<div class="match-result"><div><h2>' + resultLabel + '</h2>' +
    (won && !match.practice ? '<span>' + icon('heart') + ' Affection ' + affectionLevel + '</span>' : '') + '</div>' +
    '<div class="actions">' + (won ? (match.practice ? button('Return', 'end-match', { style: 'primary' }) :
      button('Continue', 'win-scene', { style: 'primary', symbol: 'heart' })) :
      button('Rematch', 'rematch', { style: 'primary', symbol: 'swirl' }) + button('Return', 'end-match')) + '</div></div>' :
    '<div class="hand-bar"><div class="focus-meter"><span>' + icon('spark') + ' <b>' + (ui.busy ? '·' : energy) +
    '</b> / ' + match.round + '</span><small>Focus</small></div>' + hand + '<div class="match-commit">' +
    button(ui.busy ? 'Reveal' : ui.queue.length ? 'Commit' : 'Pass', 'commit', { style: 'primary', off: ui.busy || final }) +
    '</div></div>';
  return '<section class="match-screen"><header class="match-header"><div class="opponent">' +
    '<img src="' + asset('portraits/' + vendor.id + '.webp') + '" alt=""><div><h1>' + vendor.name + '</h1><span>' +
    icon('heart') + ' ' + match.level + (match.practice ? ' · Replay' : '') + '</span></div></div>' + rounds +
    '<div class="match-tools"><span class="initiative">' + icon('spark') + ' ' +
    (ui.busy ? 'Revealing' : final ? 'Final scores' : initiative === PLAYER ? 'You reveal first' : vendor.name + ' reveals first') +
    '</span><button class="quiet-button retreat" data-action="leave-match" aria-label="Leave date" title="Leave date">' +
    icon('retreat') + '</button></div></header>' +
    '<div class="match-lanes" aria-label="Three scoring lanes">' + [0, 1, 2].map(lane =>
      laneView(match, lane, scores, ui.queue, ui.selected, ui.busy)).join('') + '</div>' +
    (chosen && !ui.busy && !final ? '<div class="hand-rule">' + icon('info') + '<span>' +
      (CARD[chosen.id].rule || CARD[chosen.id].name) + '</span><button data-action="inspect" data-value="' + chosen.id +
      '/' + chosen.tier + '" aria-label="Inspect ' + CARD[chosen.id].name + '">' + icon('eye') + '</button></div>' :
      '<div class="hand-rule clear"></div>') + footer + matchDialog(match, ui) + '</section>';
}
