// cards.js — every card the lantern-keeper can draft, and what its numbers mean.
// Kinds: strike (needs a target), guard, rite (power that stays), trick (one-shot).
// Statuses, in this game's own words:
//   singe   — burns for that much at the start of its owner's turn, then fades by 1
//   dim     — attacks deal 25% less while it lasts
//   cracked — takes 50% more attack damage while it lasts
//   kindled — +1 attack damage per stack, for the fight
//   steady  — +1 ward from guard cards per stack, for the fight
export const CARD_DEFS = {
  // --- the starting deck -------------------------------------------------
  flare:      { name: 'Lantern Flare', cost: 1, kind: 'strike', rarity: 'starter', glyph: '✦', hue: 38,
                text: 'Deal {dmg} damage.', dmg: 6, up: { dmg: 9 } },
  shutters:   { name: 'Close the Shutters', cost: 1, kind: 'guard', rarity: 'starter', glyph: '▦', hue: 205,
                text: 'Gain {ward} ward.', ward: 5, up: { ward: 8 } },
  // --- common ------------------------------------------------------------
  emberToss:  { name: 'Ember Toss', cost: 0, kind: 'strike', rarity: 'common', glyph: '✧', hue: 24,
                text: 'Deal {dmg} damage. Apply {singe} singe.', dmg: 3, singe: 2, up: { dmg: 5, singe: 3 } },
  twinWicks:  { name: 'Twin Wicks', cost: 1, kind: 'strike', rarity: 'common', glyph: '♨', hue: 30,
                text: 'Deal {dmg} damage twice.', dmg: 4, hits: 2, up: { dmg: 6 } },
  oilSlick:   { name: 'Oil Slick', cost: 1, kind: 'trick', rarity: 'common', glyph: '◍', hue: 160,
                text: 'Apply {cracked} cracked to ALL enemies.', cracked: 1, all: true, up: { cracked: 2 } },
  foghorn:    { name: 'Foghorn Blast', cost: 1, kind: 'strike', rarity: 'common', glyph: '◎', hue: 190,
                text: 'Deal {dmg} damage to ALL enemies.', dmg: 5, all: true, up: { dmg: 8 } },
  brassBrace: { name: 'Brass Brace', cost: 1, kind: 'guard', rarity: 'common', glyph: '⬣', hue: 45,
                text: 'Gain {ward} ward and {steady} steady.', ward: 4, steady: 1, up: { ward: 7 } },
  trimWick:   { name: 'Trim the Wick', cost: 0, kind: 'trick', rarity: 'common', glyph: '✂', hue: 280,
                text: 'Draw {draw} cards.', draw: 2, up: { draw: 3 } },
  dimming:    { name: 'Dimming Veil', cost: 1, kind: 'trick', rarity: 'common', glyph: '☾', hue: 250,
                text: 'Apply {dim} dim to an enemy.', dim: 2, target: true, up: { dim: 3 } },
  tideStep:   { name: 'Tide-Step', cost: 1, kind: 'guard', rarity: 'common', glyph: '≋', hue: 200,
                text: 'Gain {ward} ward. Draw {draw} card.', ward: 6, draw: 1, up: { ward: 9 } },
  hookChain:  { name: 'Hook & Chain', cost: 2, kind: 'strike', rarity: 'common', glyph: '⚓', hue: 15,
                text: 'Deal {dmg} damage. Apply {dim} dim.', dmg: 10, dim: 1, up: { dmg: 14 } },
  // --- uncommon ----------------------------------------------------------
  pyrePage:   { name: 'Pyre Page', cost: 1, kind: 'strike', rarity: 'uncommon', glyph: '♱', hue: 8,
                text: 'Deal {dmg} damage. Apply {singe} singe. Exhaust.', dmg: 8, singe: 4, exhaust: true, up: { dmg: 12, singe: 6 } },
  stormLedger:{ name: 'Storm Ledger', cost: 1, kind: 'rite', rarity: 'uncommon', glyph: '▤', hue: 265,
                text: 'Rite: at the start of your turn, draw {draw} extra card.', draw: 1, up: { cost: 0 } },
  kindleHeart:{ name: 'Kindle the Heart', cost: 1, kind: 'rite', rarity: 'uncommon', glyph: '♥', hue: 350,
                text: 'Rite: gain {kindled} kindled.', kindled: 2, up: { kindled: 3 } },
  glassDome:  { name: 'Glass Dome', cost: 2, kind: 'guard', rarity: 'uncommon', glyph: '◠', hue: 185,
                text: 'Gain {ward} ward, kept next turn.', ward: 12, keepWard: true, up: { ward: 16 } },
  secondBell: { name: 'Second Bell', cost: 0, kind: 'trick', rarity: 'uncommon', glyph: '♪', hue: 55,
                text: 'Gain {energy} energy. Exhaust.', energy: 1, exhaust: true, up: { energy: 2 } },
  riptide:    { name: 'Riptide Sweep', cost: 2, kind: 'strike', rarity: 'uncommon', glyph: '∿', hue: 175,
                text: 'Deal {dmg} damage to ALL enemies. Apply {dim} dim to all.', dmg: 7, dim: 1, all: true, up: { dmg: 10 } },
  saltCircle: { name: 'Salt Circle', cost: 1, kind: 'guard', rarity: 'uncommon', glyph: '○', hue: 140,
                text: 'Gain {ward} ward for each enemy alive.', wardPerEnemy: 4, up: { wardPerEnemy: 6 } },
  // --- rare --------------------------------------------------------------
  dawnEngine: { name: 'Dawn Engine', cost: 3, kind: 'rite', rarity: 'rare', glyph: '☀', hue: 48,
                text: 'Rite: at the start of your turn, gain {energy} energy and apply {singe} singe to ALL enemies.',
                energy: 1, singe: 2, up: { cost: 2 } },
  lastLight:  { name: 'The Last Light', cost: 2, kind: 'strike', rarity: 'rare', glyph: '✺', hue: 42,
                text: 'Deal {dmg} damage, plus {perSinge} for each singe on the target.', dmg: 9, perSinge: 3, up: { dmg: 13, perSinge: 4 } },
  mirrorSea:  { name: 'Mirror Sea', cost: 1, kind: 'trick', rarity: 'rare', glyph: '◇', hue: 215,
                text: 'Double your ward. Draw {draw} cards. Exhaust.', doubleWard: true, draw: 2, exhaust: true, up: { cost: 0 } },
  whaleSong:  { name: 'Whale-Song Dirge', cost: 2, kind: 'trick', rarity: 'rare', glyph: '𝄢', hue: 230,
                text: 'Apply {dim} dim and {cracked} cracked to ALL enemies.', dim: 2, cracked: 2, all: true, up: { dim: 3, cracked: 3 } },
};

let uid = 1;
export function makeCard(id, upgraded = false) {
  return { uid: uid++, id, upgraded };
}
export function cardDef(card) {
  const base = CARD_DEFS[card.id];
  return card.upgraded && base.up ? { ...base, ...base.up } : base;
}
export function cardName(card) {
  return CARD_DEFS[card.id].name + (card.upgraded ? ' +' : '');
}
export function cardText(card) {
  const d = cardDef(card);
  return d.text.replace(/\{(\w+)\}/g, (_, k) => d[k] ?? '');
}
export function starterDeck() {
  return [
    ...Array.from({ length: 5 }, () => makeCard('flare')),
    ...Array.from({ length: 4 }, () => makeCard('shutters')),
    makeCard('emberToss'),
  ];
}
export function draftPool() {
  return Object.keys(CARD_DEFS).filter((id) => CARD_DEFS[id].rarity !== 'starter');
}
/** Three reward choices: rarity-weighted, never the same card twice in one offer. */
export function rollRewardCards(rng, elite = false) {
  const pool = draftPool();
  const weight = (id) => {
    const r = CARD_DEFS[id].rarity;
    if (elite) return r === 'rare' ? 5 : r === 'uncommon' ? 4 : 2;
    return r === 'rare' ? 1 : r === 'uncommon' ? 3 : 6;
  };
  const picks = [];
  while (picks.length < 3) {
    const bag = pool.filter((id) => !picks.includes(id));
    let total = bag.reduce((s, id) => s + weight(id), 0);
    let roll = rng.next() * total;
    for (const id of bag) { roll -= weight(id); if (roll <= 0) { picks.push(id); break; } }
  }
  return picks;
}
export const RELICS = {
  tideKey:    { name: 'Tide-Key', glyph: '⚿', text: 'Start each fight with 6 ward.' },
  emberJar:   { name: 'Ember Jar', glyph: '♨', text: 'Your first strike each fight applies 3 singe.' },
  brassLung:  { name: 'Brass Lung', glyph: '◎', text: '+8 max HP, and heal 8 now.' },
  gullFeather:{ name: 'Gull Feather', glyph: '≋', text: 'Draw 1 extra card on turn 1.' },
  shellPurse: { name: 'Shell Purse', glyph: '◍', text: 'Enemies drop 40% more brass shells.' },
  stormGlass: { name: 'Storm Glass', glyph: '◇', text: 'Start each fight with 1 kindled.' },
  keeperBell: { name: "Keeper's Bell", glyph: '♪', text: 'Rest rooms also upgrade a card.' },
  deepAnchor: { name: 'Deep Anchor', glyph: '⚓', text: 'Ward no longer fades between turns.' },
};
