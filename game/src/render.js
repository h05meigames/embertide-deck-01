// render.js — draws every screen from state: the chart of stacks, the fight with
// its telegraphed intentions, the hand of cards, rewards, shop, rest and events.
// Clicks are reported through data-action attributes; main.js owns the rules.
import { cardDef, cardName, cardText, makeCard, RELICS } from './cards.js';
import { intentText } from './enemies.js';
import { NODE_META, reachableIds } from './map.js';

const $ = (sel) => document.querySelector(sel);

export function cardHtml(card, opts = {}) {
  const d = cardDef(card);
  const afford = opts.energy === undefined || d.cost <= opts.energy;
  return `<button class="card rarity-${d.rarity} kind-${d.kind} ${opts.selected ? 'selected' : ''} ${afford ? '' : 'unaffordable'}"
    data-action="${opts.action || 'card'}" data-index="${opts.index ?? ''}" data-id="${card.id}"
    style="--hue:${d.hue}" ${opts.disabled ? 'disabled' : ''} title="${cardName(card)}">
    <span class="cost" title="Energy cost">${d.cost}</span>
    ${opts.hotkey ? `<span class="hotkey">${opts.hotkey}</span>` : ''}
    <span class="card-name">${cardName(card)}</span>
    <span class="card-art">${d.glyph}</span>
    <span class="card-kind">${d.kind} · ${d.rarity}</span>
    <span class="card-text">${cardText(card)}</span>
    ${opts.price !== undefined ? `<span class="price">◍ ${opts.price} shells</span>` : ''}
  </button>`;
}

function statusChips(e) {
  const chips = [];
  if (e.ward > 0) chips.push(`<span class="chip ward">⬣ ward ${e.ward}</span>`);
  if (e.singe > 0) chips.push(`<span class="chip singe">♨ singe ${e.singe}</span>`);
  if (e.dim > 0) chips.push(`<span class="chip dim">☾ dim ${e.dim}</span>`);
  if (e.cracked > 0) chips.push(`<span class="chip cracked">◇ cracked ${e.cracked}</span>`);
  if (e.kindled > 0) chips.push(`<span class="chip kindled">▲ kindled ${e.kindled}</span>`);
  if (e.steady > 0) chips.push(`<span class="chip steady">⬣ steady ${e.steady}</span>`);
  return chips.length ? `<div class="chips">${chips.join('')}</div>` : '';
}

export function keeperArt() {
  return `<svg viewBox="0 0 200 220" class="art" aria-label="Sella, keeper of the drowned lantern">
    <ellipse cx="100" cy="206" rx="62" ry="10" fill="rgba(0,0,0,.35)"/>
    <path d="M62 208 L74 96 Q100 78 126 96 L140 208 Q100 196 62 208Z" fill="#14424f"/>
    <path d="M74 96 Q100 78 126 96 L130 150 Q100 138 70 150Z" fill="#1b5a6b"/>
    <circle cx="100" cy="66" r="27" fill="#e8b98a"/>
    <path d="M66 58 Q100 22 134 58 L140 66 Q100 50 60 66Z" fill="#b3392e"/>
    <rect x="92" y="26" width="16" height="22" rx="3" fill="#8f2a22"/>
    <circle cx="90" cy="66" r="3.4" fill="#20303a"/><circle cx="110" cy="66" r="3.4" fill="#20303a"/>
    <path d="M90 80 Q100 86 110 80" stroke="#8a5a3a" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M126 110 Q158 118 162 142" stroke="#14424f" stroke-width="15" fill="none" stroke-linecap="round"/>
    <g class="lantern"><rect x="146" y="140" width="34" height="44" rx="6" fill="#2b2b33"/>
      <rect x="152" y="147" width="22" height="30" rx="4" fill="#ffd76a"/>
      <path d="M163 152 Q172 164 163 174 Q154 164 163 152Z" fill="#ff8a2a"/>
      <circle cx="163" cy="162" r="34" fill="rgba(255,190,80,.20)"/></g>
    <path d="M74 112 Q50 140 54 168" stroke="#14424f" stroke-width="15" fill="none" stroke-linecap="round"/>
    <rect x="84" y="150" width="32" height="9" rx="4" fill="#c9973f"/>
  </svg>`;
}

export function enemyArt(e) {
  const h = e.hue;
  const body = `hsl(${h} 55% 42%)`, dark = `hsl(${h} 60% 26%)`, lite = `hsl(${h} 80% 68%)`;
  const eye = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x}" cy="${y}" r="${r * 0.5}" fill="#1c2430"/>`;
  const shapes = {
    eel: `<path d="M18 140 Q60 70 105 118 T188 66" stroke="${body}" stroke-width="34" fill="none" stroke-linecap="round"/>
      <path d="M18 140 Q60 70 105 118 T188 66" stroke="${lite}" stroke-width="8" fill="none" stroke-linecap="round" opacity=".7"/>
      ${eye(182, 60, 8)}<path d="M188 78 l14 8 M186 84 l12 12" stroke="#fff" stroke-width="4"/>`,
    gull: `<path d="M100 108 Q30 40 8 96 Q58 92 92 128Z" fill="${lite}"/><path d="M104 108 Q172 34 196 92 Q146 90 112 128Z" fill="${body}"/>
      <ellipse cx="102" cy="128" rx="34" ry="42" fill="#f3ead2"/>${eye(92, 112, 6)}${eye(114, 112, 6)}
      <path d="M96 124 L128 132 L97 140Z" fill="#e08a2e"/><path d="M84 168 l-6 26 M118 168 l8 26" stroke="#e08a2e" stroke-width="5"/>`,
    crab: `<ellipse cx="102" cy="126" rx="58" ry="42" fill="${body}"/>
      <circle cx="34" cy="86" r="27" fill="${dark}"/><circle cx="170" cy="86" r="27" fill="${dark}"/>
      <path d="M22 70 Q34 48 52 66 M158 66 Q174 46 186 70" stroke="${lite}" stroke-width="9" fill="none"/>
      ${eye(84, 108, 7)}${eye(120, 108, 7)}<path d="M78 146 Q102 160 126 146" stroke="#fff" stroke-width="5" fill="none"/>
      <path d="M52 160 l-34 30 M76 168 l-18 34 M128 168 l18 34 M152 160 l34 30" stroke="${dark}" stroke-width="9" stroke-linecap="round"/>`,
    wraith: `<path d="M102 26 Q152 60 146 150 L128 196 L110 158 L96 200 L80 158 L60 194 L56 148 Q50 58 102 26Z" fill="${body}" opacity=".92"/>
      <ellipse cx="102" cy="86" rx="34" ry="40" fill="${dark}"/>${eye(88, 82, 7)}${eye(116, 82, 7)}
      <ellipse cx="102" cy="112" rx="9" ry="15" fill="#0b1420"/>`,
    jelly: `<path d="M42 108 Q46 34 102 32 Q158 34 162 108 Q132 92 102 108 Q72 92 42 108Z" fill="${body}"/>
      <path d="M60 108 q-8 44 6 78 M88 112 q-4 40 4 72 M116 112 q4 40 -4 72 M144 108 q8 44 -6 78" stroke="${lite}" stroke-width="8" fill="none" stroke-linecap="round"/>
      ${eye(84, 78, 6)}${eye(120, 78, 6)}<circle cx="102" cy="56" r="12" fill="${lite}" opacity=".8"/>`,
    moth: `<ellipse cx="56" cy="92" rx="48" ry="30" fill="${lite}" transform="rotate(-28 56 92)"/>
      <ellipse cx="148" cy="92" rx="48" ry="30" fill="${body}" transform="rotate(28 148 92)"/>
      <ellipse cx="64" cy="150" rx="36" ry="22" fill="${body}" transform="rotate(24 64 150)"/>
      <ellipse cx="140" cy="150" rx="36" ry="22" fill="${lite}" transform="rotate(-24 140 150)"/>
      <ellipse cx="102" cy="122" rx="20" ry="52" fill="${dark}"/>${eye(94, 84, 6)}${eye(110, 84, 6)}
      <path d="M94 66 Q72 34 50 30 M110 66 Q132 34 154 30" stroke="${dark}" stroke-width="5" fill="none"/>`,
    hydra: `<path d="M102 200 Q96 130 60 96 M104 200 Q104 118 102 70 M108 200 Q116 128 150 92" stroke="${body}" stroke-width="24" fill="none" stroke-linecap="round"/>
      <circle cx="56" cy="88" r="24" fill="${dark}"/><circle cx="102" cy="58" r="27" fill="${body}"/><circle cx="154" cy="84" r="24" fill="${dark}"/>
      ${eye(50, 82, 6)}${eye(96, 50, 7)}${eye(148, 78, 6)}
      <path d="M40 102 l16 8 M86 74 l18 8 M140 100 l16 6" stroke="#fff" stroke-width="5"/>`,
    choir: [52, 102, 152].map((x, i) => `<path d="M${x} ${44 + (i === 1 ? -14 : 8)} Q${x + 34} 78 ${x + 28} 196 L${x - 28} 196 Q${x - 34} 78 ${x} ${44 + (i === 1 ? -14 : 8)}Z" fill="${i === 1 ? body : dark}"/>
      <ellipse cx="${x}" cy="${86 + (i === 1 ? -14 : 8)}" rx="17" ry="22" fill="#d9e6ee"/>
      <ellipse cx="${x}" cy="${96 + (i === 1 ? -14 : 8)}" rx="6" ry="10" fill="#1c2430"/>`).join(''),
    catalogue: `<rect x="34" y="30" width="136" height="164" rx="10" fill="${dark}"/>
      <rect x="48" y="42" width="110" height="140" rx="6" fill="#e9dcbc"/>
      <path d="M48 42 Q102 66 158 42 L158 182 Q102 158 48 182Z" fill="#f4ead0"/>
      ${eye(102, 92, 17)}<path d="M62 140 l12 20 l12-20 l12 20 l12-20 l12 20 l12-20" stroke="${body}" stroke-width="7" fill="none"/>
      <path d="M34 60 l-22-14 M34 150 l-24 16 M170 60 l22-14 M170 150 l24 16" stroke="${body}" stroke-width="11" stroke-linecap="round"/>`,
  };
  return `<svg viewBox="0 0 204 220" class="art">${shapes[e.shape] || shapes.wraith}</svg>`;
}

function topbar(state) {
  const hpPct = Math.max(0, (state.hp / state.maxHp) * 100);
  const relics = state.relics.map((id) =>
    `<span class="relic" title="${RELICS[id].name}: ${RELICS[id].text}">${RELICS[id].glyph}</span>`).join('');
  return `<div class="brand">✦ EMBERTIDE</div>
    <div class="hpwrap" title="Health"><span class="hp-heart">♥</span>
      <div class="hpbar"><div class="hpfill" style="width:${hpPct}%"></div>
      <span>${state.hp} / ${state.maxHp} HP</span></div></div>
    <div class="stat" title="Brass shells">◍ ${state.gold} shells</div>
    <button class="stat btn" data-action="deck" title="View your deck">▤ Deck ${state.deck.length}</button>
    <div class="stat" title="Floor">≋ Floor ${state.floorLabel}</div>
    <div class="relics" title="Relics">${relics || '<span class="dimtext">no relics yet</span>'}</div>
    <div class="stat seed">seed ${state.seed}</div>`;
}

function combatHtml(state) {
  const c = state.combat;
  const enemies = c.enemies.map((e, i) => `
    <div class="enemy ${e.hp <= 0 ? 'dead' : ''} ${state.selectedCard !== null && e.hp > 0 ? 'targetable' : ''}"
         data-action="enemy" data-index="${i}" data-who="enemy-${i}">
      <div class="intent" title="What it will do at the end of your turn">${e.hp > 0 ? intentText(e) : '—'}</div>
      ${enemyArt(e)}
      <div class="ename">${e.name}${e.elite ? ' · ELITE' : ''}${e.boss ? ' · BOSS' : ''}</div>
      <div class="ehp"><div style="width:${Math.max(0, (e.hp / e.maxHp) * 100)}%"></div><span>${e.hp} / ${e.maxHp} HP</span></div>
      ${statusChips(e)}
    </div>`).join('');
  const banner = state.shot === 'cover'
    ? `<div class="cover-banner"><h1>EMBERTIDE</h1><p>Keeper of the Drowned Lantern — a roguelike deckbuilder</p></div>` : '';
  return `${banner}<section class="battle">
    <div class="keeper" data-who="player">
      <div class="intent player-intent">Turn ${c.turn} · your move</div>
      ${keeperArt()}
      <div class="ename">Sella, Lantern-Keeper</div>
      <div class="ehp player"><div style="width:${Math.max(0, (state.hp / state.maxHp) * 100)}%"></div><span>${state.hp} / ${state.maxHp} HP</span></div>
      ${statusChips({ ward: c.ward, singe: c.singe, dim: c.dim, cracked: c.cracked, kindled: c.kindled, steady: c.steady })}
      ${c.rites.length ? `<div class="rites">${c.rites.map((r) => `<span class="chip rite">✦ ${cardName(r)}</span>`).join('')}</div>` : ''}
    </div>
    <div class="versus">⚔</div>
    <div class="enemies">${enemies}</div>
  </section>
  <div class="logline">${state.log[state.log.length - 1] || ''}</div>`;
}

function handHtml(state) {
  const c = state.combat;
  const orbs = Array.from({ length: Math.max(c.maxEnergy, c.energy) }, (_, i) =>
    `<span class="orb ${i < c.energy ? 'full' : ''}"></span>`).join('');
  const cards = c.hand.map((card, i) => cardHtml(card, {
    index: i, energy: c.energy, hotkey: i + 1, selected: state.selectedCard === i,
  })).join('');
  return `<div class="pile" title="Draw pile — your deck, shuffled"><div class="pile-art">▤</div>
      <b>DECK ${c.drawPile.length}</b><small>draw pile</small></div>
    <div class="energy" title="Energy: spend it on cards, refills each turn">
      <div class="orbs">${orbs}</div><b>${c.energy} / ${c.maxEnergy}</b><small>ENERGY</small></div>
    <div class="hand">${cards || '<div class="empty-hand">Hand empty — end the turn.</div>'}</div>
    <div class="pile discard" title="Discard pile"><div class="pile-art">≋</div>
      <b>${c.discard.length}</b><small>discard${c.exhausted.length ? ` · ${c.exhausted.length} exhausted` : ''}</small></div>
    <button class="endturn" data-action="endturn">END TURN<span>Space</span></button>`;
}

function mapHtml(state) {
  const reach = reachableIds(state);
  const pos = (n) => ({ x: 18 + n.col * 32, y: 5 + n.floor * 11.1 });
  let lines = '';
  for (const row of state.map) for (const n of row) for (const nextId of n.next) {
    const t = state.map.flat().find((m) => m.id === nextId);
    const a = pos(n), b = pos(t);
    const lit = state.visited.includes(n.id) && state.visited.includes(t.id);
    lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="mapline ${lit ? 'lit' : ''}"/>`;
  }
  const nodes = state.map.flat().map((n) => {
    const p = pos(n); const meta = NODE_META[n.kind];
    const cls = [state.visited.includes(n.id) ? 'visited' : '',
      state.currentNodeId === n.id ? 'current' : '',
      reach.includes(n.id) ? 'reachable' : ''].join(' ');
    return `<button class="node kind-${n.kind} ${cls}" style="left:${p.x}%;top:${p.y}%"
      data-action="node" data-id="${n.id}" ${reach.includes(n.id) ? '' : 'disabled'}
      title="${meta.label} — floor ${n.floor + 1}">
      <span class="node-glyph">${meta.glyph}</span><span class="node-label">${meta.label}</span></button>`;
  }).join('');
  return `<section class="mapwrap">
    <div class="mapside">
      <h2>Chart of the<br>Drowned Stacks</h2>
      <p>Descend nine flooded floors. Every route ends at <b>The Final Catalogue</b> —
      kill it and the lantern relights; fall and the tide keeps your deck.</p>
      <ul class="legend">${Object.values(NODE_META).map((m) => `<li><b>${m.glyph}</b> ${m.label}</li>`).join('')}</ul>
      <p class="hint">Click a glowing room to enter it. Battles pay shells and a choice of
      3 cards — that choice <i>is</i> your deckbuilding.</p>
      <div class="logline">${state.log[state.log.length - 1] || ''}</div>
    </div>
    <div class="mapchart"><svg class="maplines" viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${nodes}</div>
  </section>`;
}

function rewardHtml(state) {
  const r = state.reward;
  return `<section class="panel-screen">
    <h2>${r.elite ? 'Elite extinguished!' : r.boss ? 'The Catalogue closes…' : 'Room cleared!'}</h2>
    <p class="bigline">+${r.gold} ◍ brass shells${r.relic ? ` · relic gained: <b>${RELICS[r.relic].glyph} ${RELICS[r.relic].name}</b> — ${RELICS[r.relic].text}` : ''}</p>
    <p>Choose <b>one card</b> to bind into your deck (${state.deck.length} cards now), or skip to keep it lean:</p>
    <div class="offer-row">${r.cards.map((id) => cardHtml(makeCard(id), { action: 'reward' })).join('')}</div>
    <button class="wide-btn" data-action="reward-skip">Skip — keep the deck lean</button>
  </section>`;
}

function shopHtml(state) {
  const s = state.shop;
  if (state.shopRemoving) {
    return `<section class="panel-screen"><h2>Burn one card from your deck</h2>
      <div class="deck-grid">${state.deck.map((card, i) => cardHtml(card, { action: 'shop-remove-card', index: i })).join('')}</div>
      <button class="wide-btn" data-action="shop-back">Back to the shop</button></section>`;
  }
  return `<section class="panel-screen">
    <h2>◍ The Shell Shop</h2>
    <p class="bigline">You carry <b>${state.gold} shells</b>. The shopkeeper is a hermit crab with excellent taste.</p>
    <div class="offer-row">${s.cards.map((o, i) => o.sold
      ? `<div class="card sold"><span class="card-name">SOLD</span></div>`
      : cardHtml(makeCard(o.id), { action: 'shop-card', index: i, price: o.price, disabled: state.gold < o.price })).join('')}</div>
    <div class="shop-row">
      ${s.relic ? `<button class="wide-btn" data-action="shop-relic" ${state.gold < s.relicPrice ? 'disabled' : ''}>
        ${RELICS[s.relic].glyph} ${RELICS[s.relic].name} — ${RELICS[s.relic].text} (◍ ${s.relicPrice})</button>` : ''}
      <button class="wide-btn" data-action="shop-heal" ${state.gold < 40 || state.hp >= state.maxHp ? 'disabled' : ''}>♥ Mend 18 HP (◍ 40)</button>
      <button class="wide-btn" data-action="shop-remove" ${state.gold < 60 ? 'disabled' : ''}>✂ Burn a card from your deck (◍ 60)</button>
      <button class="wide-btn primary" data-action="leave">Leave the shop →</button>
    </div></section>`;
}

function restHtml(state) {
  if (state.restUpgrading) {
    return `<section class="panel-screen"><h2>Polish one card (+)</h2>
      <div class="deck-grid">${state.deck.map((card, i) => cardHtml(card, {
        action: 'rest-upgrade-card', index: i, disabled: card.upgraded })).join('')}</div></section>`;
  }
  const heal = Math.floor(state.maxHp * 0.3);
  return `<section class="panel-screen">
    <h2>☾ A Dry Landing</h2>
    <p class="bigline">For once, the water stops at your ankles. The lantern steadies.</p>
    <div class="choice-row">
      <button class="choice" data-action="rest-heal"><b>♥ Rest</b><span>Heal ${heal} HP (${state.hp} → ${Math.min(state.maxHp, state.hp + heal)})</span></button>
      <button class="choice" data-action="rest-upgrade"><b>✦ Polish</b><span>Upgrade one card in your deck, permanently</span></button>
    </div></section>`;
}

function eventHtml(state) {
  const e = state.event;
  return `<section class="panel-screen">
    <h2>? ${e.title}</h2><p class="bigline">${e.body}</p>
    <div class="choice-row">${e.choices.map((ch, i) =>
      `<button class="choice" data-action="event" data-index="${i}"><b>${ch.label}</b><span>${ch.hint}</span></button>`).join('')}
    </div></section>`;
}

function titleHtml(state) {
  return `<section class="title-screen">
    <div class="title-keeper">${keeperArt()}</div>
    <div class="title-text">
      <h1>EMBERTIDE</h1>
      <p class="subtitle">Keeper of the Drowned Lantern</p>
      <p>The great archive flooded a century ago, and something at the bottom is
      cataloguing the dark. You are <b>Sella</b>, last lantern-keeper: descend nine
      branching floors, fight what the tide left behind, and build a deck of
      flame, ward and storm-song as you go.</p>
      <ul class="howto">
        <li><b>⚔ Intentions are honest</b> — every enemy shows its next move and number.</li>
        <li><b>✦ Energy</b> refills each turn; cards cost 0–3. Keys <b>1–9</b> play cards, <b>Space</b> ends the turn.</li>
        <li><b>♨ Singe</b> burns, <b>☾ dim</b> weakens attacks, <b>◇ cracked</b> takes +50%, <b>⬣ ward</b> blocks.</li>
        <li><b>▤ After each fight</b> draft 1 of 3 cards; elites drop relics; the boss ends the run.</li>
      </ul>
      <button class="start-btn" data-action="start">Begin the descent ↓</button>
      <p class="hint">Mouse + keyboard · seed ${state.seed} · a run takes about ten minutes</p>
    </div></section>`;
}

function endHtml(state, won) {
  return `<section class="panel-screen end-screen">
    <h2>${won ? '☀ The lantern relights' : '☾ The tide keeps the light'}</h2>
    <p class="bigline">${won
      ? 'The Final Catalogue shuts with a sound like a wave deciding to leave. Above you, floor by floor, the archive remembers it was a library.'
      : 'Your lantern gutters on the wet stone. Somewhere below, a page turns by itself and writes your name in the margin.'}</p>
    <div class="run-stats">
      <span>Floors descended <b>${state.visited.length}</b></span>
      <span>Enemies extinguished <b>${state.kills}</b></span>
      <span>Final deck <b>${state.deck.length} cards</b></span>
      <span>Relics <b>${state.relics.length}</b></span>
      <span>Shells <b>${state.gold}</b></span>
    </div>
    <button class="start-btn" data-action="restart">Descend again (new seed)</button>
  </section>`;
}

function deckOverlay(state) {
  if (!state.showDeck) return '';
  const sorted = state.deck.slice().sort((a, b) => cardDef(a).cost - cardDef(b).cost || a.id.localeCompare(b.id));
  return `<div class="overlay"><div class="overlay-box">
    <h2>Your deck — ${state.deck.length} cards</h2>
    <div class="deck-grid">${sorted.map((card) => cardHtml(card, { action: 'none' })).join('')}</div>
    <button class="wide-btn primary" data-action="deck">Close (Esc)</button></div></div>`;
}

export function render(state) {
  $('#topbar').innerHTML = topbar(state);
  const stage = $('#stage'); const hand = $('#handbar');
  const screens = {
    title: () => titleHtml(state), map: () => mapHtml(state), combat: () => combatHtml(state),
    reward: () => rewardHtml(state), shop: () => shopHtml(state), rest: () => restHtml(state),
    event: () => eventHtml(state), victory: () => endHtml(state, true), defeat: () => endHtml(state, false),
  };
  stage.innerHTML = (screens[state.screen] || screens.map)() + deckOverlay(state);
  if (state.screen === 'combat') { hand.innerHTML = handHtml(state); hand.className = 'combat-hand'; }
  else {
    hand.className = 'quiet-hand';
    hand.innerHTML = `<span>▤ Deck ${state.deck.length} cards</span><span>♥ ${state.hp}/${state.maxHp}</span>
      <span>◍ ${state.gold} shells</span><span class="hint">${state.screen === 'map' ? 'Choose a glowing room' : 'Embertide — every run is a new deck'}</span>`;
  }
}

/** Floating damage / ward / status numbers over whoever they happened to. */
export function floatEvents(state, events) {
  const layer = $('#floaters');
  events.forEach((ev, i) => {
    const sel = ev.who === 'player' ? '[data-who="player"]'
      : `[data-who="enemy-${state.combat.enemies.indexOf(ev.who)}"]`;
    const el = document.querySelector(sel);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const span = document.createElement('span');
    span.className = `floater ${ev.cls}`;
    span.textContent = ev.text;
    span.style.left = `${r.left + r.width / 2 + (i % 3 - 1) * 34}px`;
    span.style.top = `${r.top + r.height * 0.32}px`;
    span.style.animationDelay = `${i * 0.13}s`;
    layer.appendChild(span);
    setTimeout(() => span.remove(), 1500 + i * 130);
    el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
  });
}

export function toast(text) {
  const el = $('#toast');
  el.textContent = text; el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2400);
}
