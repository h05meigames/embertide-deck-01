// combat.js — the turn engine: energy, hand, ward, statuses, enemy intentions.
// It mutates the run state and reports what happened as floating-number events,
// so render.js can animate damage without the engine knowing about the DOM.
import { cardDef } from './cards.js';
import { chooseIntent } from './enemies.js';

export function startCombat(state, enemies) {
  const c = {
    enemies, turn: 0, energy: 3, maxEnergy: 3,
    drawPile: state.rng.shuffle(state.deck.slice()),
    hand: [], discard: [], exhausted: [], rites: [],
    ward: state.relics.includes('tideKey') ? 6 : 0,
    kindled: state.relics.includes('stormGlass') ? 1 : 0,
    steady: 0, keepWard: false, firstStrikeDone: false,
    singe: 0, dim: 0, cracked: 0, over: false, won: false,
  };
  state.combat = c;
  for (const e of enemies) chooseIntent(e);
  beginPlayerTurn(state, true);
  return c;
}

export function drawCards(state, n, events) {
  const c = state.combat;
  for (let i = 0; i < n; i++) {
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) break;
      c.drawPile = state.rng.shuffle(c.discard); c.discard = [];
      events.push({ who: 'player', text: 'reshuffle', cls: 'info' });
    }
    c.hand.push(c.drawPile.pop());
  }
}

export function beginPlayerTurn(state, first = false) {
  const c = state.combat; const events = [];
  c.turn += 1;
  if (!first) {
    if (c.singe > 0) { hurtPlayer(state, c.singe, events, 'singe'); c.singe -= 1; }
    if (c.dim > 0) c.dim -= 1;
    if (c.cracked > 0) c.cracked -= 1;
    if (!c.keepWard && !state.relics.includes('deepAnchor')) c.ward = 0;
    c.keepWard = false;
  }
  c.energy = c.maxEnergy;
  let draw = 5;
  if (first && state.relics.includes('gullFeather')) draw += 1;
  for (const rite of c.rites) {
    const d = cardDef(rite);
    if (d.draw) draw += d.draw;
    if (d.energy) c.energy += d.energy;
    if (d.singe) for (const e of alive(c)) e.singe += d.singe;
  }
  drawCards(state, draw, events);
  return events;
}

export const alive = (c) => c.enemies.filter((e) => e.hp > 0);

export function hurtPlayer(state, amount, events, cls = 'hurt') {
  const c = state.combat;
  const blocked = Math.min(c.ward, amount);
  c.ward -= blocked;
  const through = amount - blocked;
  state.hp = Math.max(0, state.hp - through);
  events.push({ who: 'player', text: through > 0 ? `-${through}` : 'warded', cls: through > 0 ? cls : 'ward' });
  if (state.hp <= 0) { c.over = true; c.won = false; }
  return through;
}

export function hurtEnemy(state, enemy, amount, events, cls = 'dmg') {
  const blocked = Math.min(enemy.ward, amount);
  enemy.ward -= blocked;
  const through = amount - blocked;
  enemy.hp = Math.max(0, enemy.hp - through);
  events.push({ who: enemy, text: through > 0 ? `-${through}` : 'warded', cls: through > 0 ? cls : 'ward' });
  if (enemy.hp <= 0) events.push({ who: enemy, text: 'extinguished', cls: 'kill' });
  return through;
}

function strikeDamage(state, def, target) {
  const c = state.combat;
  let dmg = (def.dmg || 0) + c.kindled;
  if (def.perSinge) dmg += def.perSinge * target.singe;
  if (c.dim > 0) dmg = Math.floor(dmg * 0.75);
  if (target.cracked > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

/** Play hand[index] at target (an enemy object) or null for untargeted cards. */
export function playCard(state, index, target) {
  const c = state.combat; const events = [];
  const card = c.hand[index]; if (!card) return events;
  const def = cardDef(card);
  if (def.cost > c.energy) return events;
  c.energy -= def.cost;
  c.hand.splice(index, 1);
  const targets = def.all ? alive(c) : target ? [target] : [];
  if (def.dmg) {
    for (const t of targets) {
      for (let h = 0; h < (def.hits || 1); h++) {
        if (t.hp > 0) hurtEnemy(state, t, strikeDamage(state, def, t), events);
      }
      if (!c.firstStrikeDone && state.relics.includes('emberJar')) t.singe += 3;
    }
    c.firstStrikeDone = true;
  }
  for (const t of targets) {
    if (def.singe && !def.all) t.singe += def.singe;
    if (def.dim) t.dim += def.dim;
    if (def.cracked) t.cracked += def.cracked;
  }
  if (def.singe && def.all) for (const t of targets) t.singe += def.singe;
  if (def.ward) { c.ward += def.ward + c.steady; events.push({ who: 'player', text: `+${def.ward + c.steady} ward`, cls: 'ward' }); }
  if (def.wardPerEnemy) {
    const gain = def.wardPerEnemy * alive(c).length + c.steady;
    c.ward += gain; events.push({ who: 'player', text: `+${gain} ward`, cls: 'ward' });
  }
  if (def.doubleWard) { c.ward *= 2; events.push({ who: 'player', text: `ward ${c.ward}`, cls: 'ward' }); }
  if (def.keepWard) c.keepWard = true;
  if (def.steady) c.steady += def.steady;
  if (def.kindled) { c.kindled += def.kindled; events.push({ who: 'player', text: `+${def.kindled} kindled`, cls: 'buff' }); }
  if (def.energy && def.kind !== 'rite') { c.energy += def.energy; events.push({ who: 'player', text: `+${def.energy} energy`, cls: 'buff' }); }
  if (def.draw && def.kind !== 'rite') drawCards(state, def.draw, events);
  if (def.kind === 'rite') c.rites.push(card);
  else if (def.exhaust) c.exhausted.push(card);
  else c.discard.push(card);
  if (alive(c).length === 0) { c.over = true; c.won = true; }
  return events;
}

export function needsTarget(card) {
  const def = cardDef(card);
  return !def.all && (def.kind === 'strike' || def.target);
}

/** Enemies act on the intentions they showed, then a fresh hand is dealt. */
export function endTurn(state) {
  const c = state.combat; const events = [];
  c.discard.push(...c.hand); c.hand = [];
  for (const e of alive(c)) {
    if (e.singe > 0) { hurtEnemy(state, e, e.singe, events, 'singe'); e.singe -= 1; }
    if (e.dim > 0) e.dim -= 1;
    if (e.cracked > 0) e.cracked -= 1;
    if (e.hp <= 0) continue;
    const m = e.intent;
    if (m.kind === 'attack') {
      for (let h = 0; h < (m.hits || 1); h++) {
        let dmg = m.dmg + e.kindled;
        if (e.dim > 0) dmg = Math.floor(dmg * 0.75);
        if (c.cracked > 0) dmg = Math.floor(dmg * 1.5);
        hurtPlayer(state, Math.max(0, dmg), events);
        if (state.hp <= 0) break;
      }
    } else if (m.kind === 'guard') { e.ward += m.n; events.push({ who: e, text: `+${m.n} ward`, cls: 'ward' }); }
    else if (m.kind === 'buff') { e.kindled += m.n; events.push({ who: e, text: `+${m.n} kindled`, cls: 'buff' }); }
    else if (m.kind === 'dim') { c.dim += m.n; events.push({ who: 'player', text: `dim ${m.n}`, cls: 'debuff' }); }
    else if (m.kind === 'cracked') { c.cracked += m.n; events.push({ who: 'player', text: `cracked ${m.n}`, cls: 'debuff' }); }
    else if (m.kind === 'singe') { c.singe += m.n; events.push({ who: 'player', text: `singe ${m.n}`, cls: 'singe' }); }
    if (state.hp <= 0) break;
  }
  if (alive(c).length === 0) { c.over = true; c.won = true; return events; }
  if (state.hp <= 0) { c.over = true; c.won = false; return events; }
  for (const e of alive(c)) chooseIntent(e);
  events.push(...beginPlayerTurn(state));
  return events;
}
