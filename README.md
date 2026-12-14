[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/lukman582890-wq/makefun-ashfall-banner/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/lukman582890-wq/makefun-ashfall-banner/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

# Ashfall Banner

An original turn-based tactics game that runs entirely in the browser from
static files — no network, no dependencies, all art and sound procedural.

Raise the banner across a three-mission campaign: rout raiders at the ford,
seize the banner fort, then break Warlord Vex and his guard. Every map ends
in a clear victory or defeat, with score and grade.

## Features

- **Six hero classes**, each with its own stats and cooldown ability:
  Banner Knight (Cleave), Ash Archer (Volley), Ember Mage (Firestorm AoE +
  Burn), Field Medic (Mend), Cinder Scout (Dash), Oath Spearman (Shield Wall).
- **Four enemy types with real AI**: Ash Raiders, Cinder Brutes, Smoke Hexers
  (ranged, set Burn, retreat when hurt) and the Warlord boss. Enemies pathfind
  with BFS around walls and water, respect terrain cover, keep ranged distance,
  and hunt the weakest reachable hero.
- **Terrain tactics**: charwood forest and the banner fort grant cover
  (defence + reduced enemy hit chance), cinder hills extend ranged reach,
  blackwater and ruined walls block movement, forts heal.
- **Full tactics UI**: initiative turn-order bar, player/enemy phase banner,
  blue move-range tiles, red attack targets, dashed path preview, and a
  damage forecast (hit %, damage, counter-attack) before you commit.
- **Status effects**: Burn, Stun and Shield, with icons over units.
- Animated movement, projectiles, particles, floating damage numbers, HP
  bars, combat log, mission briefings, victory/defeat screens with grade.
- Procedural WebAudio sound (swords, bows, fire, healing, fanfares), `M` to mute.

## Controls

| Input | Action |
| --- | --- |
| Mouse click | Select hero, move to blue tile, attack red foe, press buttons |
| WASD / arrow keys | Move the cursor |
| Enter | Confirm tile under cursor |
| Space | Wait (end selected hero's turn) |
| Tab | Cycle to next ready hero |
| 1 / 2 / 3 | Arm the selected hero's ability, then click a target |
| E | End turn |
| Esc | Cancel / deselect / pause |
| M | Mute |

## Layout

```
game/index.html   page shell (canvas 1280x800)
game/style.css    page styling
game/game.js      the whole game: engine, AI, rendering, sound
screenshots/      real renders of the game
main.ts           Node 22 builder: copies game/ + screenshots/, writes dossier.json
vendor/           make.fun kit (unchanged)
```

## Run

Play: open `game/index.html` in any desktop browser (works from `file://`,
fully offline). Optional deterministic states for screenshots:
`game/index.html?shot=menu|battle|ability|victory`.

Build the entry dossier (Node 22, standard library only):

```
MAKEFUN_OUTPUT_DIR=/output node main.ts
```

This copies `game/` and `screenshots/` into the output directory and writes a
deterministic `dossier.json` there.

<sub>Entered on [make.fun](https://make.fun/?ref=mb1qf1ej&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
