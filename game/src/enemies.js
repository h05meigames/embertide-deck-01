// enemies.js — the drowned archive's tenants and the intentions they telegraph.
// Every enemy always shows its next move (icon + number) before it happens.
export const ENEMY_DEFS = {
  inkEel:    { name: 'Ink Eel', hp: [26, 32], glyph: '∿', hue: 265, shape: 'eel',
               moves: [{ kind: 'attack', dmg: 7 }, { kind: 'attack', dmg: 5, hits: 2 }, { kind: 'dim', n: 1 }] },
  paperGull: { name: 'Paper Gull', hp: [20, 25], glyph: '⌒', hue: 45, shape: 'gull',
               moves: [{ kind: 'attack', dmg: 6 }, { kind: 'attack', dmg: 9 }, { kind: 'guard', n: 8 }] },
  shelfCrab: { name: 'Shelf Crab', hp: [34, 42], glyph: '⬣', hue: 18, shape: 'crab',
               moves: [{ kind: 'guard', n: 10 }, { kind: 'attack', dmg: 11 }, { kind: 'attack', dmg: 7 }] },
  tideWraith:{ name: 'Tide Wraith', hp: [28, 35], glyph: '☾', hue: 200, shape: 'wraith',
               moves: [{ kind: 'attack', dmg: 8 }, { kind: 'cracked', n: 1 }, { kind: 'attack', dmg: 6, hits: 2 }] },
  bellJelly: { name: 'Bell Jelly', hp: [24, 30], glyph: '◠', hue: 320, shape: 'jelly',
               moves: [{ kind: 'singe', n: 2 }, { kind: 'attack', dmg: 7 }, { kind: 'buff', n: 2 }] },
  ledgerMoth:{ name: 'Ledger Moth', hp: [22, 28], glyph: '✦', hue: 80, shape: 'moth',
               moves: [{ kind: 'attack', dmg: 5, hits: 3 }, { kind: 'dim', n: 1 }, { kind: 'attack', dmg: 10 }] },
  // elites
  indexHydra:{ name: 'The Index Hydra', hp: [78, 88], glyph: '♱', hue: 150, shape: 'hydra', elite: true,
               moves: [{ kind: 'attack', dmg: 9, hits: 2 }, { kind: 'buff', n: 2 }, { kind: 'attack', dmg: 16 }, { kind: 'guard', n: 14 }] },
  drownedChoir:{ name: 'The Drowned Choir', hp: [70, 80], glyph: '𝄢', hue: 235, shape: 'choir', elite: true,
               moves: [{ kind: 'cracked', n: 1 }, { kind: 'attack', dmg: 8, hits: 2 }, { kind: 'singe', n: 3 }, { kind: 'attack', dmg: 15 }] },
  // the boss at the bottom of the stacks
  finalCatalogue:{ name: 'The Final Catalogue', hp: [150, 150], glyph: '▤', hue: 0, shape: 'catalogue', boss: true,
               moves: [{ kind: 'attack', dmg: 13, hits: 2 }, { kind: 'guard', n: 20 }, { kind: 'cracked', n: 1 },
                       { kind: 'attack', dmg: 24 }, { kind: 'buff', n: 3 }, { kind: 'attack', dmg: 10, hits: 3 }] },
};

export function makeEnemy(id, rng, floor = 0) {
  const def = ENEMY_DEFS[id];
  const hp = rng.int(def.hp[0], def.hp[1]) + Math.floor(floor * 1.2);
  return {
    id, name: def.name, glyph: def.glyph, hue: def.hue, shape: def.shape,
    elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, ward: 0, singe: 0, dim: 0, cracked: 0, kindled: 0,
    moveIndex: rng.int(0, def.moves.length - 1), intent: null,
  };
}
/** The move the enemy will make at the end of this turn — always shown to the player. */
export function chooseIntent(enemy) {
  const moves = ENEMY_DEFS[enemy.id].moves;
  enemy.intent = moves[enemy.moveIndex % moves.length];
  enemy.moveIndex += 1;
  return enemy.intent;
}
export const INTENT_LABEL = {
  attack: (m) => `⚔ ${m.dmg}${m.hits > 1 ? `×${m.hits}` : ''}`,
  guard: (m) => `⬣ +${m.n} ward`,
  buff: (m) => `▲ +${m.n} kindled`,
  dim: (m) => `☾ dim ${m.n}`,
  cracked: (m) => `◇ cracked ${m.n}`,
  singe: (m) => `♨ singe ${m.n}`,
};
export function intentText(enemy) {
  return enemy.intent ? INTENT_LABEL[enemy.intent.kind](enemy.intent) : '…';
}
/** Who guards a room: pairs early, nastier mixes deeper, one named elite, one boss. */
export function encounterFor(rng, floor, kind) {
  if (kind === 'boss') return ['finalCatalogue'];
  if (kind === 'elite') return [rng.pick(['indexHydra', 'drownedChoir'])];
  const early = [['inkEel'], ['paperGull', 'paperGull'], ['shelfCrab'], ['inkEel', 'paperGull']];
  const mid = [['tideWraith', 'inkEel'], ['bellJelly', 'ledgerMoth'], ['shelfCrab', 'paperGull'], ['tideWraith', 'tideWraith']];
  const late = [['bellJelly', 'tideWraith', 'ledgerMoth'], ['shelfCrab', 'bellJelly'], ['ledgerMoth', 'ledgerMoth', 'inkEel']];
  const table = floor <= 2 ? early : floor <= 5 ? mid : late;
  return rng.pick(table).map((id) => id);
}
