// main.js — run flow: title → chart of stacks → rooms → boss. Owns the state,
// routes clicks and keys into combat.js, and sets up the deterministic
// ?shot=cover|combat|map|reward&seed=1 states used for screenshots.
import { makeRng, seedFromQuery } from './rng.js';
import { makeCard, starterDeck, rollRewardCards, RELICS, cardName } from './cards.js';
import { makeEnemy, encounterFor } from './enemies.js';
import { generateMap, nodeById, reachableIds } from './map.js';
import { startCombat, playCard, endTurn, needsTarget, alive } from './combat.js';
import { render, floatEvents, toast } from './render.js';
import { sfx } from './audio.js';

const EVENTS = [
  { title: 'A Dry Page', body: 'One page in this flooded room is perfectly dry, and warm. It is blank except for a space exactly the shape of your hand.',
    choices: [
      { label: 'Press your palm to it', hint: 'Something is written. (+ a rare card, -6 HP)', run: (s) => { s.hp = Math.max(1, s.hp - 6); const id = rollRewardCards(s.rng, true)[0]; s.deck.push(makeCard(id)); return `The page writes ${cardName(makeCard(id))} into your deck.`; } },
      { label: 'Leave it dry', hint: 'Walk on. (+25 shells found in the margin)', run: (s) => { s.gold += 25; return 'You pocket 25 shells and keep your skin.'; } },
    ] },
  { title: 'The Drowned Bell', body: 'A ship bell hangs under black water, still swinging. Each toll sounds closer than the last.',
    choices: [
      { label: 'Ring it properly', hint: 'A relic answers. (-8 HP from the cold)', run: (s) => { s.hp = Math.max(1, s.hp - 8); const r = gainRelic(s); return r ? `The bell gives up the ${RELICS[r].name}.` : 'The bell only tolls. (+40 shells)'; } },
      { label: 'Muffle it with your coat', hint: 'Rest a moment. (heal 12 HP)', run: (s) => { s.hp = Math.min(s.maxHp, s.hp + 12); return 'Silence, and a little warmth. +12 HP.'; } },
    ] },
  { title: 'Salt Merchant\'s Ghost', body: 'A translucent merchant offers to buy a memory. She pays in shells and does not say which memory.',
    choices: [
      { label: 'Sell a memory', hint: 'Lose a random card, gain 90 shells', run: (s) => { const i = s.rng.int(0, s.deck.length - 1); const [gone] = s.deck.splice(i, 1); s.gold += 90; return `You forget ${cardName(gone)}. +90 shells.`; } },
      { label: 'Buy one back instead', hint: 'Pay 50 shells, upgrade a random card', run: (s) => { if (s.gold < 50) return 'You cannot afford your own past.'; s.gold -= 50; const plain = s.deck.filter((c) => !c.upgraded); if (plain.length) { const c = s.rng.pick(plain); c.upgraded = true; return `${cardName(c)} returns, brighter.`; } return 'Nothing to brighten.'; } },
    ] },
];

function gainRelic(state) {
  const missing = Object.keys(RELICS).filter((id) => !state.relics.includes(id));
  if (!missing.length) { state.gold += 40; return null; }
  const id = state.rng.pick(missing);
  state.relics.push(id);
  if (id === 'brassLung') { state.maxHp += 8; state.hp = Math.min(state.maxHp, state.hp + 8); }
  return id;
}

function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng, screen: 'title', shot: null,
    hp: 72, maxHp: 72, gold: 60, deck: starterDeck(), relics: [],
    map: generateMap(rng), currentNodeId: null, visited: [], floorLabel: '—',
    combat: null, selectedCard: null, reward: null, shop: null, event: null,
    shopRemoving: false, restUpgrading: false, showDeck: false,
    kills: 0, log: ['The lantern is lit. The stacks are waiting.'],
  };
}

let state = newRun(seedFromQuery());

function log(text) { state.log.push(text); if (state.log.length > 30) state.log.shift(); }

function enterNode(id) {
  if (!reachableIds(state).includes(id)) return;
  const node = nodeById(state.map, id);
  state.currentNodeId = id;
  state.visited.push(id);
  state.floorLabel = `${node.floor + 1} / 9`;
  state.selectedCard = null;
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
    const ids = encounterFor(state.rng, node.floor, node.kind);
    const enemies = ids.map((eid) => makeEnemy(eid, state.rng, node.floor));
    startCombat(state, enemies);
    state.screen = 'combat';
    log(`${node.kind === 'boss' ? 'The Final Catalogue opens itself.' : 'Something moves between the shelves…'} (${enemies.map((e) => e.name).join(', ')})`);
    sfx.bell();
  } else if (node.kind === 'shop') {
    const cards = rollRewardCards(state.rng).map((cid) => ({
      id: cid, price: state.rng.int(45, 95), sold: false,
    }));
    const missing = Object.keys(RELICS).filter((r) => !state.relics.includes(r));
    state.shop = { cards, relic: missing.length ? state.rng.pick(missing) : null, relicPrice: 150 };
    state.shopRemoving = false; state.screen = 'shop';
    log('A hermit crab waves a price list.');
  } else if (node.kind === 'rest') {
    state.restUpgrading = false; state.screen = 'rest';
    log('A dry landing. Breathe.');
  } else {
    state.event = state.rng.pick(EVENTS); state.screen = 'event';
  }
  render(state);
}

function combatFinished() {
  const c = state.combat;
  state.kills += c.enemies.length;
  const node = nodeById(state.map, state.currentNodeId);
  const elite = node && node.kind === 'elite';
  const boss = node && node.kind === 'boss';
  let gold = state.rng.int(14, 26) + (elite ? 35 : 0) + (boss ? 100 : 0);
  if (state.relics.includes('shellPurse')) gold = Math.floor(gold * 1.4);
  state.gold += gold;
  const relic = elite ? gainRelic(state) : null;
  state.reward = { cards: rollRewardCards(state.rng, elite || boss), gold, elite, boss, relic };
  state.screen = 'reward';
  log(`Room cleared. +${gold} shells${relic ? ` and the ${RELICS[relic].name}` : ''}. Draft a card.`);
  sfx.win(); sfx.coin();
}

function afterCombatEvents(events) {
  render(state);
  floatEvents(state, events);
  const c = state.combat;
  if (c.over) {
    setTimeout(() => {
      if (c.won) {
        if (nodeById(state.map, state.currentNodeId)?.kind === 'boss' && !state.reward) {
          state.kills += c.enemies.length;
          state.screen = 'victory'; sfx.win();
        } else combatFinished();
      } else { state.screen = 'defeat'; sfx.lose(); }
      render(state);
    }, 850);
  }
}

function tryPlay(index, target = null) {
  const c = state.combat; if (!c || c.over) return;
  const card = c.hand[index]; if (!card) return;
  if (needsTarget(card) && !target) {
    state.selectedCard = state.selectedCard === index ? null : index;
    if (state.selectedCard !== null) toast(`Choose a target for ${cardName(card)}`);
    render(state); return;
  }
  const events = playCard(state, index, target || alive(c)[0]);
  state.selectedCard = null;
  sfx.play();
  if (events.some((e) => e.cls === 'dmg' || e.cls === 'kill')) sfx.strike();
  if (events.some((e) => e.cls === 'ward')) sfx.ward();
  log(`Played ${cardName(card)}.`);
  afterCombatEvents(events);
}

const actions = {
  start() { state.screen = 'map'; log('Choose your first room.'); sfx.bell(); render(state); },
  restart() { const seed = Math.floor(Math.random() * 1e9) + 1; state = newRun(seed); state.screen = 'map'; render(state); },
  node(el) { enterNode(el.dataset.id); },
  card(el) { tryPlay(Number(el.dataset.index)); },
  enemy(el) {
    if (state.selectedCard === null) { toast('Pick a card first — strikes need a target.'); return; }
    tryPlay(state.selectedCard, state.combat.enemies[Number(el.dataset.index)]);
  },
  endturn() {
    if (state.screen !== 'combat' || state.combat.over) return;
    state.selectedCard = null;
    const events = endTurn(state);
    if (events.some((e) => e.cls === 'hurt')) sfx.hurt();
    if (events.some((e) => e.cls === 'singe')) sfx.burn();
    log(`Turn ${state.combat.turn}. Intentions refresh — plan around them.`);
    afterCombatEvents(events);
  },
  reward(el) {
    state.deck.push(makeCard(el.dataset.id));
    log(`${cardName(makeCard(el.dataset.id))} bound into the deck (${state.deck.length} cards).`);
    state.reward = null; state.screen = 'map'; sfx.draw(); render(state);
  },
  'reward-skip'() { log('Deck kept lean.'); state.reward = null; state.screen = 'map'; render(state); },
  'shop-card'(el) {
    const offer = state.shop.cards[Number(el.dataset.index)];
    if (!offer || offer.sold || state.gold < offer.price) return;
    state.gold -= offer.price; offer.sold = true;
    state.deck.push(makeCard(offer.id)); sfx.coin();
    log(`Bought ${cardName(makeCard(offer.id))} for ${offer.price} shells.`);
    render(state);
  },
  'shop-relic'() {
    if (state.gold < state.shop.relicPrice || !state.shop.relic) return;
    state.gold -= state.shop.relicPrice;
    state.relics.push(state.shop.relic);
    if (state.shop.relic === 'brassLung') { state.maxHp += 8; state.hp = Math.min(state.maxHp, state.hp + 8); }
    log(`Relic gained: ${RELICS[state.shop.relic].name}.`);
    state.shop.relic = null; sfx.coin(); render(state);
  },
  'shop-heal'() {
    if (state.gold < 40) return;
    state.gold -= 40; state.hp = Math.min(state.maxHp, state.hp + 18); sfx.ward(); render(state);
  },
  'shop-remove'() { state.shopRemoving = true; render(state); },
  'shop-back'() { state.shopRemoving = false; render(state); },
  'shop-remove-card'(el) {
    if (state.gold < 60) return;
    state.gold -= 60;
    const [gone] = state.deck.splice(Number(el.dataset.index), 1);
    state.shopRemoving = false;
    log(`${cardName(gone)} burned out of the deck.`);
    sfx.burn(); render(state);
  },
  leave() { state.screen = 'map'; log('Back to the chart.'); render(state); },
  'rest-heal'() {
    const heal = Math.floor(state.maxHp * 0.3);
    state.hp = Math.min(state.maxHp, state.hp + heal);
    if (state.relics.includes('keeperBell')) { state.restUpgrading = true; render(state); return; }
    state.screen = 'map'; log(`Rested. +${heal} HP.`); sfx.ward(); render(state);
  },
  'rest-upgrade'() { state.restUpgrading = true; render(state); },
  'rest-upgrade-card'(el) {
    const card = state.deck[Number(el.dataset.index)];
    if (!card || card.upgraded) return;
    card.upgraded = true; state.restUpgrading = false; state.screen = 'map';
    log(`${cardName(card)} polished to a brighter edge.`);
    sfx.bell(); render(state);
  },
  event(el) {
    const choice = state.event.choices[Number(el.dataset.index)];
    const result = choice.run(state);
    state.event = null; state.screen = 'map';
    log(result); toast(result); render(state);
  },
  deck() { state.showDeck = !state.showDeck; render(state); },
  none() {},
};

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.action];
  if (fn) fn(el);
});
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') {
    if (state.showDeck) { state.showDeck = false; render(state); }
    else if (state.selectedCard !== null) { state.selectedCard = null; render(state); }
    return;
  }
  if (state.screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) { actions.start(); return; }
  if (state.screen !== 'combat') return;
  if (ev.key === ' ' || ev.key.toLowerCase() === 'e') { ev.preventDefault(); actions.endturn(); }
  const n = Number(ev.key);
  if (n >= 1 && n <= 9) tryPlay(n - 1);
});

/** Rich, deterministic states for the four screenshots (also handy for testing). */
function setupShot(kind) {
  state.shot = kind;
  state.gold = 137; state.hp = 58;
  state.relics = ['tideKey', 'emberJar', 'gullFeather'];
  state.deck.push(makeCard('twinWicks'), makeCard('foghorn'), makeCard('kindleHeart'),
    makeCard('oilSlick'), makeCard('pyrePage', true), makeCard('glassDome'));
  if (kind === 'map') {
    state.screen = 'map'; state.floorLabel = '4 / 9';
    // walk a plausible route so visited/reachable read clearly
    let node = state.map[0][0];
    for (let f = 0; f < 3; f++) {
      state.visited.push(node.id); state.currentNodeId = node.id;
      node = nodeById(state.map, node.next[0]);
    }
    state.visited.push(node.id); state.currentNodeId = node.id;
    log('Three floors down. The chart branches — elite relic left, dry landing right.');
    render(state); return;
  }
  if (kind === 'reward') {
    state.screen = 'reward'; state.floorLabel = '5 / 9';
    state.reward = { cards: ['lastLight', 'stormLedger', 'whaleSong'], gold: 64, elite: true, boss: false, relic: 'stormGlass' };
    state.relics.push('stormGlass');
    render(state); return;
  }
  // cover + combat: mid-fight, statuses up, intentions showing, a full hand
  state.floorLabel = '4 / 9';
  const enemies = kind === 'cover'
    ? [makeEnemy('tideWraith', state.rng, 3), makeEnemy('bellJelly', state.rng, 3)]
    : [makeEnemy('indexHydra', state.rng, 5)];
  if (kind === 'combat') { state.floorLabel = '6 / 9'; state.hp = 44; }
  startCombat(state, enemies);
  const c = state.combat;
  c.turn = 3; c.energy = 3; c.ward = 9; c.kindled = 2; c.steady = 1;
  enemies[0].hp = Math.floor(enemies[0].maxHp * 0.62);
  enemies[0].singe = 4; enemies[0].cracked = 1;
  if (enemies[1]) { enemies[1].hp = Math.floor(enemies[1].maxHp * 0.8); enemies[1].dim = 1; enemies[1].ward = 6; }
  enemies[0].intent = kind === 'cover' ? { kind: 'attack', dmg: 8 } : { kind: 'attack', dmg: 9, hits: 2 };
  if (enemies[1]) enemies[1].intent = { kind: 'attack', dmg: 7 };
  c.hand = [makeCard('lastLight'), makeCard('twinWicks'), makeCard('glassDome'),
    makeCard('emberToss'), makeCard('foghorn')];
  c.discard = [makeCard('flare'), makeCard('shutters'), makeCard('oilSlick')];
  c.rites = [makeCard('kindleHeart')];
  state.screen = 'combat';
  log(kind === 'cover'
    ? 'Turn 3 — the Wraith is cracked and singeing; its intent says 8. Ward 9 covers it: spend energy on damage.'
    : 'Elite fight — the Hydra telegraphs 9×2. Dim it, ward up, or race it down.');
  render(state);
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot && ['cover', 'combat', 'map', 'reward'].includes(shot)) setupShot(shot);
else render(state);

// drifting bubbles + plankton behind everything, drawn once per frame
const sea = document.getElementById('sea');
const sctx = sea.getContext('2d');
let bubbles = [];
function resizeSea() {
  sea.width = innerWidth; sea.height = innerHeight;
  bubbles = Array.from({ length: 70 }, () => ({
    x: Math.random() * sea.width, y: Math.random() * sea.height,
    r: 1 + Math.random() * 3.2, v: 0.15 + Math.random() * 0.5,
  }));
}
resizeSea(); addEventListener('resize', resizeSea);
(function drift() {
  sctx.clearRect(0, 0, sea.width, sea.height);
  sctx.fillStyle = 'rgba(170,225,255,0.35)';
  for (const b of bubbles) {
    b.y -= b.v; if (b.y < -6) { b.y = sea.height + 6; b.x = Math.random() * sea.width; }
    sctx.beginPath(); sctx.arc(b.x + Math.sin(b.y / 40) * 6, b.y, b.r, 0, 6.283); sctx.fill();
  }
  requestAnimationFrame(drift);
})();
