# Embertide — Keeper of the Drowned Lantern

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/h05meigames/embertide-deck-01/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/h05meigames/embertide-deck-01/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)


An original roguelike deckbuilder for the browser. The great archive flooded a
century ago; you are Sella, its last lantern-keeper, descending nine branching
floors of drowned stacks to face **The Final Catalogue** at the bottom.

Built for a [make.fun](https://make.fun/r/0ene8b3q) bounty. Referral:
https://make.fun/r/0ene8b3q

## How it plays

- **Chart of the Drowned Stacks** — a branching map of rooms: battles, elites
  (relic rewards), shell shops, dry landings (rest or upgrade a card), strange
  rooms, and the boss that ends the run.
- **Combat** — a deck, a hand of 5, and 3 energy a turn. Every enemy telegraphs
  its next move with an icon and a number, so each turn is a planning puzzle.
- **Deckbuilding** — after every fight, draft 1 of 3 cards (or skip to stay
  lean); 20+ cards across strikes, guards, tricks and rites, all upgradeable.
- **Statuses, in this game's own words** — *singe* burns over time, *dim*
  weakens attacks, *cracked* takes +50% damage, *ward* blocks, *kindled* and
  *steady* grow your strikes and guards. Relics bend the rules further.
- **Controls** — mouse, plus keys `1`–`9` to play cards, `Space`/`E` to end the
  turn, `Esc` to close the deck viewer. WebAudio synth sound, no audio files.

## Running it

Static files, no build step, no network requests:

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server. `?seed=N` replays a run;
`?shot=cover|combat|map|reward&seed=1` shows the deterministic screenshot states.

## Layout

- `game/` — the game: `index.html`, `style.css`, and `src/` split by job
  (`cards.js`, `enemies.js`, `map.js`, `combat.js`, `render.js`, `audio.js`,
  `rng.js`, `main.js`). All art is inline SVG/CSS; all sound is synthesized.
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via
  `vendor/makefun-game.ts` (the kit's library, unchanged).
- `screenshots/` — four real renders of the game; the first is the cover.

MIT licensed.
