// map.js — the branching chart of flooded stacks: pick a room, the run flows down.
// Nine floors; the last is always the boss, and reaching it ends the run one way
// or the other. Rest and shop rooms are sprinkled so routes are real choices.
export const NODE_META = {
  battle: { glyph: '⚔', label: 'Battle' },
  elite:  { glyph: '♱', label: 'Elite — relic' },
  rest:   { glyph: '☾', label: 'Rest / upgrade' },
  shop:   { glyph: '◍', label: 'Shell shop' },
  event:  { glyph: '?', label: 'Strange room' },
  boss:   { glyph: '▤', label: 'THE FINAL CATALOGUE' },
};
export const FLOORS = 9;

export function generateMap(rng) {
  const floors = [];
  for (let f = 0; f < FLOORS; f++) {
    if (f === FLOORS - 1) { floors.push([{ id: `${f}-0`, floor: f, col: 1, kind: 'boss', next: [] }]); continue; }
    const width = f === 0 ? 2 : rng.int(2, 3);
    const cols = width === 2 ? [0, 2] : [0, 1, 2];
    const row = cols.map((col, i) => ({
      id: `${f}-${i}`, floor: f, col, kind: roomKind(rng, f), next: [],
    }));
    floors.push(row);
  }
  // wire each room to the nearest rooms below, guaranteeing every room is reachable
  for (let f = 0; f < FLOORS - 1; f++) {
    const below = floors[f + 1];
    for (const node of floors[f]) {
      const sorted = below.slice().sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.next = [sorted[0].id];
      if (sorted[1] && rng.chance(0.65)) node.next.push(sorted[1].id);
    }
    for (const target of below) {
      if (!floors[f].some((n) => n.next.includes(target.id))) {
        const nearest = floors[f].slice().sort((a, b) => Math.abs(a.col - target.col) - Math.abs(b.col - target.col))[0];
        nearest.next.push(target.id);
      }
    }
  }
  return floors;
}
function roomKind(rng, floor) {
  if (floor === 0) return 'battle';
  if (floor === FLOORS - 2) return rng.pick(['rest', 'shop', 'battle']);
  const roll = rng.next();
  if (roll < 0.48) return 'battle';
  if (roll < 0.62) return floor >= 2 ? 'elite' : 'battle';
  if (roll < 0.76) return 'event';
  if (roll < 0.88) return 'rest';
  return 'shop';
}
export function nodeById(map, id) {
  for (const row of map) for (const n of row) if (n.id === id) return n;
  return null;
}
/** Rooms the keeper may enter next: floor 0 at the start, then the chosen room's exits. */
export function reachableIds(state) {
  if (!state.currentNodeId) return state.map[0].map((n) => n.id);
  const cur = nodeById(state.map, state.currentNodeId);
  return cur ? cur.next : [];
}
