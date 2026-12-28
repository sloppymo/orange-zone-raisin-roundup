**Verdict: `KEEP`** (as the working candidate for exact commit `25c50316236b4b13b57eb910937b18565a49bd6b` vs baseline `d66c0b16`; **not** final player-ship sign-off until human feel and one in-browser combat visual check pass).

*Basis: static review of the supplied diff, full `src/core.js`, `tests/combat-knockback.test.js`, and Dot's supplied logs only. I did not run tools, commands, or tests myself.*

No blocking code regression was found in `src/core.js` for a simple NES side scroller. All non-blocking quirks and evidence gaps are listed below with minimal repros.

---

### 1. Static Source Review (`src/core.js`)

#### Direction, Mass, and Weapon Identity — Pass
- `hit()` computes `dir = Math.sign(knock) || Math.sign(e.x - s.p.x) || s.p.face || 1`, and `isProj` checks `fromFront = -dir * e.face > 0` instead of player position. That properly handles projectiles passing the survivor mid-flight and rear/front guard checks.
- All `hit()` call sites pass valid `COMBAT_PHYSICS.weapon` keys (`slash`, `pipe`, `unarmed`, `punch1`, `punch2`, `pull`, `ult`, `pipe-throw`, `bullet`); all `TYPES` kinds exist in `COMBAT_PHYSICS.mass`; all `e.mode` values (`idle`, `recover`, `wind`, `hunch`, `guard`, `pounce`) exist in `COMBAT_PHYSICS.state`.
- `applyKnockback()` takes `Math.max(Math.abs(e.kbv || 0), v)` for same-direction hits and clamps to `vmax` (`classMax[kind] * (isDeath ? 1.15 : 1.0)`), so simultaneous hits cannot stack unbounded velocity.
- Opposite-direction hits on the same tick overwrite `e.kbv = dir * v` (still bounded by `vmax`).
- `e.kbv` only holds `e.vx` in `idle` when `Math.abs(e.kbv) >= walkHold (0.16)`, preserving natural enemy pursuit once recoil tails off.
- *Minor melee-overlap nuance (same class as baseline):* `frontTargets()` allows `(e.x - p.x) * p.face >= -3`, so a foe 1–3 px behind the survivor's center still receives `dir = p.face` (pushed along facing). Rare and acceptable for an NES brawler.
- *Minor frame-order quirk:* `tick()` runs `playerPhysics → enemies → updateShots`. Melee hits apply `kbv` on the hit frame (suppressing `vx` via `walkHold`), whereas projectile hits set `kbv` after `enemies()`, so an advancing `idle` enemy takes 1 walk step on the hit frame before recoil begins on the next tick. This fully accounts for the `idle` vs `recover` delta in `candidate-knock.log` (e.g., Croc bullet on `rotter`: `2.8` vs `3.2 = 2.8 + 0.4`; Phil pipe throw on `scalie`: `0.7` vs `1.2`, where `-0.4 + 0.574 + 0.344 + 0.207 = 0.725`).

#### Boundary Clamps — Pass (with 1 pre-existing gap)
- `clampEnemyX()` covers:
  - Both stash gates and both Heavy gates (`heavy` margin `18`, others `max(10, ceil(w/2)+4)`), without snapping an enemy backward if already within the margin (`Math.max(prevX, b.x - margin)` / `Math.min(prevX, b.x + margin)`).
  - Boss arena `[screen(21, 22), LEVEL - 26]` = `[5142, 5350]` both when `bossLocked` and pre-lock when `prevX >= screen(21, 0)` (`5120`).
  - Checkpoint left bound `CHECKS[s.checkIndex].x - 6` (when `prevX >= cpLo`) and level bounds `[12, LEVEL - 12]`.
  - All 6 ground `SEGMENTS` (half-open `[a, b)` preserved via `seg[1] - 1 - pad`) and all `PLATS`, with `pad = 2` on knockback/death/evade/pull.
- Heavy death recoil clears its own gate (because `barriers()` checks `e?.alive`), allowing the corpse to slide past `screen(n, 232)` while still clamped to its floor/platform (`screen 11` platform `[2586, 2787]`; `screen 17` segment `[3910, 4490]`).
- `Hunter` evade and `Clyde` pull now route through `clampEnemyX(..., true)`, preventing accidental hops/pulls across pits or off platforms.
- `Clyde` pull still fires `hit(..., p.face * .4, 30, "pull")` right after clamping `target.x`, yielding only a negligible `0.1 px` nudge away (`candidate-knock.log`).
- *Minor visual note:* `pad = 2` clamps enemy center `x`, not half-width `w/2`, so wider sprites can slightly overhang a pit/platform edge (same design as baseline; Scalie uses explicit `22`/`26` arena margins).
- *Pre-existing gap (not introduced by this diff):* the forced tag swap on survivor death in `tick()` (`mode === "pause"`, `if (s.forced)`) still pushes nearby enemies via raw `clamp(..., 12, LEVEL - 12)` instead of `clampEnemyX`, so a forced tag near a pit, platform, barrier, or boss wall can displace enemies past those bounds.
- *Pre-existing quirk:* a Hunter killed mid-pounce (`e.y < e.ground`) hits `if (!e.alive) { ... continue; }` and does not fall back to `e.ground`.

#### Warning / No-Stunlock / Poise — Pass (with 1 real mismatch vs test intent)
- `Heavy` and `Scalie` wind-ups are never interrupted by hits; `e.timer` continues normally with bounded braced flinch (`wCap = 1.05 * 0.46 = 0.483` for `heavy`, `1.05 * 0.42 = 0.441` for `scalie`).
- Non-heavy/non-scalie wind-ups transition to `recover` (`timer = 25`) without clearing `kbLoad`, preventing interrupt loops from resetting poise.
- `kbLoad` clears on completed strike/shriek/pounce or after `poiseTicks = 60` without being hit.
- *Real non-blocking mismatch — natural `Scalie` hunch break:* In `tests/combat-knockback.test.js` Test 3, the test manually sets `hn.e.kbLoad = 0;` before the hunch-breaking 2nd pipe blow, asserting `// Break hunch on next hit -> transitions to recover with stronger stagger recoil`. In actual play without resetting `kbLoad`:
  - Hit 1 (`pipe`, `armor = 0`, `hunch`): `v = 3.20 * 0.28 * 0.45 * 1.0 = 0.4032` → `~0.88 px` push, sets `kbLoad = 3.20`, `kbPoise = 60`.
  - Hit 2 (20 ticks later, `pipe`, breaks hunch so `stMul = 1.0`): `load = 3.20 >= 3.1` → `poiseScale = 0.18` → `v = 3.20 * 0.28 * 1.0 * 0.18 = 0.1613` → `~0.26 px` push (**weaker** than Hit 1, not stronger).
  - Scalie still takes full damage and breaks hunch to `recover` (`timer = 45`), so this is not a softlock or ship blocker, just a masked feel/intent discrepancy.
- *Minor feel note — `kbPoise` refresh on 0-velocity hits:* `applyKnockback()` resets `e.kbPoise = 60` even when `v = 0` (`poiseScale = 0` at `kbLoad >= 3.1` for non-heavy/non-scalie). Continuous attacks spaced `< 60` ticks apart keep `kbLoad` pinned at `4.5` (0 push) until the enemy finishes an attack/pounce/shriek or the player pauses `>= 60` ticks. That shows up in `candidate-knock.log` (`CROC` baseline-route replay had 12 zero-push hits on `idle` non-heavy/non-scalie foes). Good for anti-stunlock, worth checking in human play so rapid hits don't feel sticky.
- *Minor edge:* a non-killing projectile hit on an off-camera enemy (`e.x >= s.camera + W`) zeroes `e.kbv` on the next `enemies()` tick while leaving `kbLoad`/`kbPoise` populated until the foe re-enters camera. Harmless.

#### Reversibility & Determinism — Pass
- No RNG or clock usage; identical inputs produce deterministic traces.
- `knockback` and `deathRecoil` options default to `true` and propagate through `create()`, `newRun()`, `resetInPlace()`, and `gameover`/`victory` restarts.
- `s.knockback === false` disables `applyKnockback()` (including death recoil, via `s.deathRecoil !== false && s.knockback !== false`) and restores `e.vx = knock` when `e.mode !== "wind" && e.kind !== "scalie"`.
- Caveat: `knockback: false` is *not* bit-for-bit identical to `d66c0b16` because `clampEnemyX()`, the `isProj` `fromFront` check, `e.hitDir`/`e.hitKind`/`e.kbStrength`, and the hit-effect `x` change (`e.x - dir * 5` + `{dir, kind, armored}`) remain active. Those are strict safety/accuracy improvements, not unintended knockback.

#### Renderer Compatibility — Static API Pass, Visual Unverified
- Export list is strictly additive (`COMBAT_PHYSICS` added; existing exports and `textState()` schema unchanged; `s.events` strings unchanged).
- Enemy fields (`kbv`, `kbLoad`, `kbPoise`, `kbTick`, `hitDir`, `hitKind`, `kbStrength`) and run flags (`knockback`, `deathRecoil`) are strictly additive.
- Hit effect changed from `{x: e.x + e.face * 5, y: e.y - 14, t: 9, k: "hit"}` to `{x: e.x - dir * 5, y: e.y - 14, t: 9, k: "hit", dir, kind: weapon, armored: wasArmored}` — places the spark on the impact side; additive unless a renderer unexpectedly inspects `effect.kind` instead of `effect.k`.
- **Gap:** no renderer source files are included in this evidence pack, so static compatibility with `render.js`/app code (and whether dead-body sliding via `deathRecoil` is actually drawn) cannot be verified here.

---

### 2. What the Observed Logs Establish (and Do Not)

- **`core-tests.log`**: `21/21` pass (`0` fail, `347.5 ms`) — establishes tests 1–7 and existing core regression tests 8–21 pass at `25c50316`. (Test bodies for 8–21 are not in the pack.)
- **`base-knock.log` vs `candidate-knock.log` (single-hit table)**:
  - Fixes baseline dead spots: `wind` hits went from `0.0` to bounded flinch; `heavy` standing went from `0.0` to `1.1–3.9 px`; `scalie` went from `0.0` to `0.3–1.3 px` (armored `wind` under light Croc bullet stays `0.0` because `0.064 < stop = 0.08`); double-damped `recover` now matches standing recoil.
  - Distinct mass hierarchy under Phil pipe: `rotter 7.9 > hunter 6.1 > zed 5.9 > shriek 5.1 > heavy 2.9 > scalie(armored) 1.0` (`hunter` vs `zed` gap is narrow at `0.2 px` because mass `0.78` vs `0.76`, fine).
  - Distinct weapon ordering on standing `rotter`: `pull 0.1 < bullet 2.8 (3.2 rec) < punch1 3.8 < slash 5.7 < pipe 7.9 < pipe-throw 9.6 (10.1 rec) < punch2 10.6`.
- **`base-knock.log` vs `candidate-knock.log` (20s mash parity)**:
  - Warnings and hits reaching the survivor are `>=` baseline on all 24 survivor×enemy pairs.
  - Major improvement on baseline permastun: `CLYDE` vs `rotter` moved from `0w 0h 69% +5px` to `9w 4h 64% -38px`; `CLYDE` vs `zed` from `4w 2h 69% -9px` to `10w 5h 56% -42px`; `CLYDE` vs `shriek` from `6w 3h 39% -12px` to `12w 6h 31% -39px`.
  - `% stunned` is `<=` baseline everywhere except `CROC` vs `rotter` (`20%` vs `19%`, negligible).
- **`candidate-knock.log` (real-run section)**:
  - **Important correction:** those four replays ran the *old baseline* tapes (exact matching tick counts `4757 / 12362 / 5771 / 7257`), and **none** of the four reached `victory` on the candidate (`DIEGO play`, `CROC play`, `PHIL pause`, `CLYDE pause`). On Diego/Croc they still confirm much healthier live knockback distribution (Diego median `0.0 → 0.6 px`, `>=4 px: 0/47 → 15/47`; Croc zero-push `119/154 → 31/86`), but Phil/Clyde only logged `24` hits each after diverging early.
- **`new-solos.log`**:
  - Establishes all four new producer routes finish in `victory` at `x ≈ 5351–5352`, `RAISINS 3/3`, `cam 5120`, full HP (`4/4/5/4`), and hold steady under 10s hold-right and right+jump post-victory. Does **not** include per-hit knockback stats, deaths/damage taken, or combat-engagement telemetry for those four runs.
- **`smoke.log`**:
  - Establishes offline Chrome boots cleanly into `play` as `CROC` with `14` palette colors, `errors: []`, `failed: []`. Does **not** exercise melee, projectiles, hit sparks, knockback, death recoil, boss lock, or other survivors.

---

### 3. Test Coverage Gaps

1. **Test 1**: melee/projectile facing symmetry tested on `rotter` only (not `zed`/`hunter`/`shriek`/`heavy`/`scalie`); `unarmed` (Phil without pipe) untested; projectile survivor-crossing tested only right-facing (`+1`); `ult` untested vs `heavy`/`scalie` or at `e.x === s.p.x`.
2. **Test 2**: `hunter` and `shriek` omitted from mass hierarchy assertions; `unarmed` and `ult` omitted from weapon ordering; `pull` untested across pits/platforms/barriers or against `Hunter` evade.
3. **Test 3**: `hn.e.kbLoad = 0` masks natural 2-hit `Scalie` hunch-break poise damping; no projectile front/rear guard test (`isProj` branch of `fromFront`); `Hunter` pounce tested only at platform right edge (not left edge, pits, or lethal mid-pounce); simultaneous-hit test stacks `pipe` shots *after* melee already hit `kbLoad = 3.2` (so `poiseScale = 0`, never exercising `Math.max(|kbv|, v)`); `scale-break` event unasserted; `Scalie` wind-up `amount = Math.min(amount, 1)` cap unasserted.
4. **Test 4**: only 1 platform right edge (`screen 4`, `961`) tested (not left edge, `y = 116`/`104` platforms, or `screen 21` platform); only stash gate 1 (`1804`, not gate 2 `3852`); no `x = 12`, `LEVEL - 12`, or `cpLo` wall tests; no leftward push against Heavy/stash gates from the right side.
5. **Test 5**: only `bossLocked = true` tested (not pre-lock `prevX >= screen(21, 0)` clamp, non-fatal corner hits, or armored/`hunch` corner hits).
6. **Test 6**: single-enemy `d = 16`, `attack: t % 2 === 0` only (no multi-enemy/mob-zed, `d = 24–32`, projectile/special mixes, or `% stunned` assertion); baseline floor `'3:rotter': [0, 0]` wouldn't catch a regression back toward permastun.
7. **Test 7**: determinism checks only 240 ticks (no specials/boss/restart); `knockback: false` checks only `heavy`/`scalie` (not regular enemy baseline push values or `deathRecoil: true` suppressed when `knockback: false`); no toggle-persistence test across `resetInPlace()` or `gameover`/`victory` restart.
8. **Cross-pack**: no renderer source, no combat-frame Chrome screenshot/smoke, no knockback telemetry on the four new winning routes, and human feel untested.

---

### 4. Exact Reproduction Suggestions (Non-Blocking Follow-Ups)

No blockers prevent `KEEP`; if you want to verify the 3 concrete items before ship sign-off, keep checks small and focused:

1. **Scalie natural 2-hit pipe hunch-break recoil** (Node against candidate `src/core`):
   - Call `C.newRun(2)`, isolate `scalie` at `x = 316, y = C.GROUND, armor = 0, mode = 'hunch', timer = 60, kbLoad = 0`, survivor `p.x = 300, p.y = C.GROUND, face = 1, inv = 9999`, `camera = 195`.
   - Tick `{ attack: 1 }` once, then `{}` 19 times; record `push1 = e.x - 316` (expect `~0.88 px`, `e.kbLoad === 3.2`).
   - Record `x1 = e.x`, tick `{ attack: 1 }` once, then `{}` 11 times; record `push2 = e.x - x1` (expect `e.mode === 'recover'`, `push2 ≈ 0.26 px < push1`).
   - *Decision:* either leave as-is and drop the misleading comment/reset in Test 3, or exempt `brokeHunch` from the `>= 3.1` poise floor if you want hunch breaks to feel punchier.

2. **Pre-existing forced-tag enemy push across pits/arena** (optional, separate from Carbon if fixed):
   - Stage `C.newRun(0)` with `p.x = 606, y = C.GROUND`, `rotter` at `x = 608`, trigger survivor death (`hurt(s, 608, 4, true)`), step 60 ticks to `pause`, tag to survivor `1` (`{ start: 1 }`).
   - Observed: `rotter.x` jumps to `606 + 48 = 654` (across pit `[610, 630]`). Same repro at `bossLocked = true, p.x = 5320, scalie.x = 5340` can push Scalie to `5368 > 5350`.

3. **Targeted smoke + telemetry + human feel before final release** (minimal, no scope expansion):
   - Run Dot's knock-telemetry script on the **four new winning producer routes** (confirming median/max/zero-push distributions on winning runs, especially Croc/Clyde `kbLoad` stickiness).
   - Extend the existing offline Chrome smoke script by one combat sequence (1 Croc bullet + 1 Diego/Phil melee hit + 1 enemy kill) to verify hit sparks, `deathRecoil` drawing, and zero console errors.
   - Do a short human playtest focusing on Clyde 1–2 combo spacing, Croc burst feel (`kbPoise` refresh), Phil pipe throw/recover, and Scalie hunch break.
   - Optional small unit additions in `tests/combat-knockback.test.js`: projectile front/rear `heavy` guard, stash gate 2 (`3852`) + `x = 12`/`LEVEL - 12`, simultaneous `kbLoad = 0` bullet+pipe `max(|kbv|, v)`, and toggle persistence across `gameover` retry.
