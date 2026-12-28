# Orange Zone combat animation review

**Hold for independent QA.** Dot owns integration. Morgan decides visual quality and feel. This is an isolated producer candidate by GPT-6.3 Astra High, approved for this session. The base is `13ed91a1ec94f49cfb74d21818d84bcfcb57dc18`. Record the exact revision from `git rev-parse HEAD` in the independent verdict.

Open `../Orange-Zone-Animation-Blood/index.html` in Chrome. The branch is `review/astra-animation-blood`. The sibling folder `../Orange-Zone-Animation-Blood-Evidence` holds the revision record, logs, contact sheets, native PNG frames and silent reels. No installation or network access is needed to play.

## What to review

- Diego drives the blade down from the shoulder, folds his back leg and lets the coat settle behind the wrist. A landing during a slash finishes low.
- Croc pulls the stock back into his shoulder. Watch both muzzle tips, the five-round crouched burst and the jump during reload.
- Philippe folds around a downward pipe stroke. His throwing hand opens as the real pipe leaves. Check bare hands in flight and on the ground until recovery.
- Clyde keeps the other hand loaded on the jab and throws his shoulder into the haymaker. The airborne finish adds no movement. Down continues to brace and suppress attacks. Look for both fists raised together and a small recoil on a catch.
- The two red inks are NES 05 and 15. Inspect the leading edge of a cut, the compact rifle spray, the radial pipe hit and the difference between the jab and the heavy. A fatal hit adds a second fan. Scalie's armor-only break shows shards. Overflow damage also bleeds. Droplets draw behind actors and projectiles. Warnings draw last in the playfield.

The renderer uses existing simulation state, enemy HP loss and hit direction. A per-actor tick guard prevents duplicate emissions. Up to 16 bursts of up to 64 droplets live for less than 22 play ticks. The positions use integer-rounded world coordinates and elapsed play time. Pausing freezes them. Death and exit clear them. The character generator keeps the original two layers and three inks per layer. No changes to core, input, audio loop, scenery, HUD copy, controls or replay inputs.

## Evidence guide

The `sheets/all-1x.png` and `sheets/all-4x.png` comparisons show the complete pose set. Smaller sheets split out air, low and equipment poses. Each row compares the original art on the left with the candidate on the right. The low stance rows show entry, hold and release. Clyde's brace row ends with the block reaction. Separate release and landing rows appear in the equipment sheet. Atlas poses omit live shots, muzzle flashes and other world effects.

Both `before/` and `after/` contain `gameplay-60fps.mp4` and `gameplay-15fps.mp4`. Each reel shows the same 1,054 frames at 4×, once in real time and once at quarter speed. These are scripted encounters in offline Chrome. The harness stages positions and enemy conditions at the start of each scene, then uses the page's own tick, observe and draw functions with inputs. The PNG frames are the reference for exact colors. The MP4s use lossy video compression. Frame numbers are zero-based.

| Frames | Action |
|---|---|
| 0–131 | Diego, rising slash 36 and falling kill 84 |
| 132–263 | Croc, jumping shots 168 and 207, crouched kill 236 |
| 264–395 | Philippe, mirrored pipe hits 300 and 344 |
| 396–527 | Clyde, jab 432 and aerial haymaker 473 |
| 528–662 | Pipe leaves hand 541, impact 542, unarmed strikes 584 and 616 |
| 663–787 | Five planted shots, successive hits and jumping reload |
| 788–867 | Heavy blocks including the airborne haymaker |
| 868–953 | Scalie chip, shatter at 890 and frontal blocks |
| 954–1053 | Clyde catches the blow at 989, then lands a grounded one-two |

## Reproduction

Run from the review worktree, using the existing local Chrome, Playwright, Node, Pillow and NumPy setup.

```sh
git rev-parse HEAD
git status --short
git diff --exit-code 13ed91a -- src/core.js src/main.js src/scenery.js assets/oz-scenery.js assets/palette.json qa/replays
node --test tests/core.test.js tests/combat-knockback.test.js tests/combat2.test.js
node qa/verify-replays.cjs
node tests/browser-smoke.cjs
node tests/atlas-startup.cjs
node tests/combat2-browser.cjs
node qa/browser-replays.cjs
node tests/animation-browser.cjs
python3 art-source/rebuild.py
cmp assets/oz-art.js art-source/characters/dist/oz-art-with-sounds.js
cmp assets/oz-scenery.js art-source/scenery/dist/oz-scenery.js
sha256sum src/core.js assets/oz-art.js assets/oz-scenery.js
```

Both control modes should give three raisins, victory and the following exact outcomes. HP is in Diego, Croc, Philippe, Clyde order.

| Solo | Ticks | HP |
|---|---:|---|
| Diego | 4754 | 4/4/5/4 |
| Croc | 8677 | 4/4/5/4 |
| Philippe | 6074 | 4/4/5/4 |
| Clyde | 7100 | 4/4/5/2 |

The focused test checks actual Chrome blits, paired layers, timing, boots, both directions, Down near ladders, pause switches, reload and throw states, damage, guards, armor, a pouncing Hunter, warning pixels, palette, death and retry. The 30/60/120 Hz comparison varies paint frequency over identical stepped inputs. Real-time pacing is measured separately by the inherited Combat 2 browser suite. Hardware displays at every refresh rate, physical USB controllers, subjective sound and human play feel remain untested.

To rebuild the local evidence into a fresh directory, use the sibling scripts. The sheets script reads the untouched raisin worktree for comparison.

```sh
E=../Orange-Zone-Animation-Blood-Evidence
OUT=$(mktemp -d)
python3 "$E/verify.py" assets/oz-art.js
node "$E/film.cjs" ../Orange-Zone-Standalone-Raisins "$OUT/before"
node "$E/film.cjs" . "$OUT/after"
bash "$E/encode.sh" "$OUT/before"
bash "$E/encode.sh" "$OUT/after"
cp "$E/sheets.cjs" "$OUT/"
node "$OUT/sheets.cjs"
```
