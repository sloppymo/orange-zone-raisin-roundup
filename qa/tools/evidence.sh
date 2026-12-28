#!/bin/sh
# Rebuilds the Combat 2 evidence pack next to the game: measurements, clips and before/after comparisons.
#   sh qa/tools/evidence.sh [OUT_DIR]      (default ../Orange-Zone-Combat-2-Evidence)
# Alpha 1 is exported from the alpha-1 tag into OUT_DIR/alpha-1-build; the Alpha checkout itself is never touched.
set -e
ROOT=$(cd "$(dirname "$0")/../.." && pwd); OUT=${1:-$ROOT/../Orange-Zone-Combat-2-Evidence}; mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd)
A=$OUT/alpha-1-build; rm -rf "$A"; mkdir -p "$A" "$OUT/logs" "$OUT/clips/alpha-1" "$OUT/clips/combat-2" "$OUT/compare"
git -C "$ROOT" archive alpha-1 | tar -x -C "$A"
cd "$ROOT"; T=qa/tools
echo "== measurements"
node $T/measure-kits.cjs "$A" > "$OUT/logs/kits-alpha-1.txt"; node $T/measure-kits.cjs . > "$OUT/logs/kits-combat-2.txt"
node $T/encounters.cjs "$A" qa/replays/alpha-1/win-*.json > "$OUT/logs/encounters-alpha-1.txt"; node $T/encounters.cjs . qa/replays/win-*.json > "$OUT/logs/encounters-combat-2.txt"
node $T/whiffs.cjs "$A" qa/replays/alpha-1/win-*.json > "$OUT/logs/whiffs-alpha-1.txt"; node $T/whiffs.cjs . qa/replays/win-*.json > "$OUT/logs/whiffs-combat-2.txt"
node $T/mash.cjs "$A" > "$OUT/logs/mash-alpha-1.txt"; node $T/mash.cjs . > "$OUT/logs/mash-combat-2.txt"
for lag in 6 12 18; do node $T/boss-script.cjs "$A" $lag > "$OUT/logs/boss-script-alpha-1-lag$lag.txt"; node $T/boss-script.cjs . $lag > "$OUT/logs/boss-script-combat-2-lag$lag.txt"; done
echo "== clips (real offline Chrome)"
SC="croc-planted croc-walking croc-heavy clyde-single clyde-group clyde-heavy phil-throw-boss phil-throw-range"
node $T/film.cjs "$A" "$OUT/clips/alpha-1" $SC > "$OUT/logs/film-alpha-1.txt"
node $T/film.cjs . "$OUT/clips/combat-2" $SC > "$OUT/logs/film-combat-2.txt"
for n in DIEGO CROC PHIL CLYDE; do
  node $T/film.cjs "$A" "$OUT/clips/alpha-1" tape=qa/replays/alpha-1/win-$n.json:boss >> "$OUT/logs/film-alpha-1.txt"
  node $T/film.cjs . "$OUT/clips/combat-2" tape=qa/replays/win-$n.json:boss >> "$OUT/logs/film-combat-2.txt"
done
echo "== comparisons"
C="python3 $T/compare.py"; a=$OUT/clips/alpha-1; b=$OUT/clips/combat-2; o=$OUT/compare
$C $a/croc-planted $b/croc-planted $o/croc-five-round-rhythm --ticks 360 --crop 0 0 256 224 --scale 2
$C $a/croc-planted $b/croc-planted $o/croc-five-round-rhythm-closeup --ticks 240 --crop 20 132 128 60 --scale 4
$C $a/croc-walking $b/croc-walking $o/croc-walking-fire --ticks 300 --scale 2
$C $a/clyde-group $b/clyde-group $o/clyde-vs-three-zeds --ticks 300 --scale 2
$C $a/clyde-heavy $b/clyde-heavy $o/clyde-vs-heavy --ticks 330 --scale 2
$C $a/clyde-single $b/clyde-single $o/clyde-one-two-closeup --ticks 90 --crop 56 122 128 64 --scale 4
$C $a/clyde-single $b/clyde-single $o/clyde-one-two-closeup-slow --ticks 70 --crop 56 122 128 64 --scale 4 --slow 4
$C $a/phil-throw-boss $b/phil-throw-boss $o/philippe-point-blank-throw --ticks 240 --scale 2
$C $a/phil-throw-range $b/phil-throw-range $o/philippe-long-throw --ticks 200 --scale 2
for n in DIEGO CROC PHIL CLYDE; do $C $a/win-$n-boss $b/win-$n-boss $o/scalie-$n --scale 2; done
# Full-screen 4x singles of the two moves Morgan asked for.
$C $b/clyde-heavy - $o/combat-2-clyde-haymaker-4x --ticks 200 --scale 4 --labels "COMBAT 2" ""
$C $b/croc-planted - $o/combat-2-croc-magazine-4x --ticks 300 --scale 4 --labels "COMBAT 2" ""
rm -rf "$OUT"/clips/*/*/ ; ls "$OUT/compare" | wc -l; echo "evidence in $OUT"
