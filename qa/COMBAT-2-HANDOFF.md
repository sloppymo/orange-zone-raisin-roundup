# Combat 2 — independent QA handoff (Fable)

Candidate for review, **not** an accepted release. The verified baseline remains `alpha-1` (`d27df677b148f805b5eaa883a0634bed0bed2c22`), and the Alpha 1 checkout/tag were never modified.

- Path: `../Orange-Zone-Combat-2`
- Branch: `review/fable-combat-2` — record the exact commit under test with `git rev-parse HEAD` and quote it in the verdict.
- Evidence pack: `../Orange-Zone-Combat-2-Evidence` (rebuildable, see below)
- Integration: Dot only, after independent QA. No push/upload/merge has happened or should happen before that.

## What changed from Alpha 1 (and only this)

1. **Croc Johnny — five-round magazine.** Exactly five rounds per magazine; the fifth round starts the reload automatically. Planted fire (grounded, no direction held): 2 damage/round, 11-tick gap. Moving fire: 1 damage/round, 20-tick gap. Reload 72 ticks (1.2 s), 44 (0.73 s) with the cigarette; no firing during reload or the 1-tick ready tick. Five brass ticks under Croc's health show the magazine and refill through the reload. The cigarette is no longer cleared at checkpoints, so its faster reload survives into the barn/Scalie stretch (bounded: it is still per-survivor, lost on death, gone on a new run).
2. **Clyde — jab into committed haymaker.** Alternating punches are now jab (1 dmg, 18 reach, 10-tick recovery) and haymaker (4 dmg, 22 reach, 30-tick recovery). The haymaker plants his feet, cannot be walked/turned/braced out of for 14 ticks, and steps him forward 6 real pixels over 4 ticks — collision-checked, stopped by walls, gates, ledges, pits and the body hit. A lone press is always the jab; the chain window is 55 ticks and resets on his pull. New `clyde/cocked` pose between punches; haymaker contact cell retimed/redrawn.
3. **Philippe — the pipe throw is a decision.** A pipe that hits an enemy glances off and tumbles up to 26 px past them along unbroken footing at the same height, and cannot be caught until it lands (36 ticks). It can never rest outside open gates/walls or off valid footing; the 180-tick unreachable-recovery rule is unchanged and a 24-tick re-arm delay follows recovery. Point-blank loop on a held-open Scalie: 20 throws/10 s (Alpha 1) → 1 (same harness). Ranged throw damage/behavior unchanged.
4. **Scalie — decisive breaks.** Breaking a regeneration hunch or shattering his last plate staggers him a fixed visible distance (at least the heavy-class shove) however many prior blows landed, and a hunch break bursts the plates that were growing back (shard impact mark). No manufactured poise reset; warnings, telegraphs and armor rules otherwise unchanged.

Diego is byte-for-byte untouched in behavior. Level, scenery, HUD identity, palette discipline, enemy set, stashes, checkpoints, dialogue, controls and the sound block (46 clips, byte-identical) are unchanged. Scenery bundle byte-identical; character bundle rebuilt from source with primary/recovery sheets and checks paired.

## Measurements (same harness on both builds; logs in evidence `logs/`)

| measurement | Alpha 1 | Combat 2 |
|---|---|---|
| Croc planted dps / rhythm | 1.80, 15-tick gaps, six-shot cadence, 120-tick reload | 5.20, 11-tick gaps, five rounds then 73 ticks magazine-to-magazine |
| Croc walking dps | 0.90 | 2.00 |
| Clyde dps (zed and heavy) | 4.50, `[1,2]` every 20 ticks, 0 px movement | 7.50, `[1,4]` at [10,30] ticks, haymaker steps 6 px |
| Phil point-blank throw loop | 20 throws / 10 s, 10.00 dps | 1 throw / 10 s |
| Tape Scalie encounter | Diego 8.7 s · Croc 51.3 s (0/7 hunches broken) · Phil 5.2 s · Clyde 13.8 s | Diego 8.7 s · Croc 12.9 s (2/3 broken) · Phil 13.3 s · Clyde 9.4 s |
| Synthetic boss harness (12-tick reaction) | Croc 53.3 s · Clyde 17.9 s · Phil 17.6 s · Diego 14.1 s | Croc 22.6 s · Clyde 10.8 s · Phil 24.6 s · Diego 14.1 s (all wins, 0 pips lost) |
| Full-run tapes | Croc 11360 ticks | Croc 8677 · Phil 6074 · Clyde 7100 ticks (Diego unchanged 4754) |

Single-blow knockback is unchanged for every weapon except where intended: the haymaker keeps its 10.6/8.0/3.9/2.9 px push and adds Clyde's own 6 px step; bullets push slightly less per round (1.7 px on zed) because rounds are heavier but the stun per round is shorter (5 ticks) — the stunned share of time is unchanged.

## Verification results on this candidate

- `node --test tests/core.test.js tests/combat-knockback.test.js tests/combat2.test.js` — 47/47 pass. Includes targeted Combat 2 tests: exactly five rounds then reload, no firing during reload, no lost/extra shots, planted vs moving cadence; haymaker step direction/control and safety at pits, platforms, gates, walls, checkpoint bounds, locked arena, both facings; pipe cannot be instantly re-retrieved point-blank and is recoverable at every boundary case; hunch-break stagger; no indefinite warning suppression.
- `node qa/verify-replays.cjs` — all four regenerated solo tapes are victories with 3/3 stashes in **both** default controls and opt-in `?early-jump`. Alpha 1 tapes preserved in `qa/replays/alpha-1/` and re-verified against alpha-1 rules.
- `node qa/browser-replays.cjs` — 8/8 victories in real offline Chrome with real key events, 0 console errors, 0 network requests.
- `node tests/browser-smoke.cjs` / `node tests/atlas-startup.cjs` — pass (cold start, palette, truncated/corrupt atlas recovery, double-failure notice).
- `node tests/combat2-browser.cjs` — presentation audit in Chrome: Croc planted pose rotation (shoulder/braced/hip), moving-fire and reload poses, Clyde jab/cocked/haymaker sequence, pipe tumble, Scalie break shards — no mismatched frames; 60.0 ticks/s, frame ms p50 16.7 / p95 16.8, 0 frames over 25 ms; 22 colors, all inside the NES table; 0 errors, 0 network.
- Strict 20 s mash audit (`qa/tools/mash.cjs`): all 24 survivor/enemy cells at or above the d66c0b16 floor **except** Croc's legacy per-cell warning counts, which are intentionally lower because he fires fewer, heavier rounds. Croc is instead held to his Alpha 1 row minimum (9 warnings / 6 hits in the worst cell), the same floor the unit test enforces. Clyde and Phil are at or above baseline in every cell. No indefinite stunlock anywhere: bullet stun is 5 ticks against an 11-tick planted gap, and the haymaker's guaranteed shove never adds stun.

## Honest limitations (please test these as a human)

- Automated tapes prove win feasibility and rules correctness, **not** that the game is fun. Nobody has played Combat 2 with human hands.
- No physical USB gamepad test; no subjective audio judgement. The sound block is unchanged and each new event cues an existing clip correctly, but the feel of the new cadence is unreviewed.
- In the synthetic reaction harness at 18-tick reaction the Croc and Phil bots **die** (they win at 12 ticks). Read this as a bot limitation plus a spacing lesson — both survivors must now respect a reload/commit window — not as proven unfairness. It is the first thing a human should check.
- Clyde's planner tape finishes at 2/4 health (Alpha 1's finished 4/4): his commit window punishes mindless mashing, which is deliberate, but whether the cost feels fair is a human judgement.
- The pipe tumble can look unusual when it glances along a platform edge; it is collision-correct in all tested boundary cases, but edge visuals are worth one human look.

## Reproduction — exact steps

```sh
cd ../Orange-Zone-Combat-2
git rev-parse HEAD            # quote this commit in the verdict
node --test tests/core.test.js tests/combat-knockback.test.js tests/combat2.test.js
node qa/verify-replays.cjs
node tests/browser-smoke.cjs
node tests/atlas-startup.cjs
node tests/combat2-browser.cjs
node qa/browser-replays.cjs   # slow: plays all 8 tapes through in real Chrome
```

To play: open `index.html` in Chrome (add `?early-jump` only to test the opt-in buffer). To re-measure or rebuild the evidence pack:

```sh
sh qa/tools/evidence.sh       # rebuilds ../Orange-Zone-Combat-2-Evidence from the alpha-1 tag and this tree
node qa/tools/measure-kits.cjs . && node qa/tools/mash.cjs .
```

Evidence pack contents: `logs/` (every measurement above, both builds), `clips/` (per-scenario frame films), `compare/` (side-by-side GIF+MP4 at integer scale: Croc's five-round rhythm, walking fire, Clyde vs three zeds / Heavy / single target incl. slow close-ups, Philippe point-blank and ranged throws, all four Scalie fights).

## Decisions for Morgan (not for QA to resolve)

1. Croc's reload leaves him unable to fire for 1.2 s — long enough to feel vulnerable, short enough that planted five-round bursts out-damage every other survivor. If it feels too punishing in human hands, `GUN.reload` in `src/core.js` is the single knob.
2. Clyde's 14-tick commit is the deliberate cost of his 7.5 dps. If it feels cheap rather than weighty, `PUNCH.hay.commit` is the knob; below ~10 ticks the haymaker stops being a commitment.
3. The cigarette now lasts the whole run for Croc. It is the one reward persistence change in the pass; if that feels too generous, clearing it at the barn checkpoint again is a one-line revert (`hero.cig=false` in the checkpoint loop).
