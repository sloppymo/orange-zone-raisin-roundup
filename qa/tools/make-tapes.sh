#!/bin/sh
# Regenerates the four Combat 2 winning tapes with the route search. Deterministic: the same core gives the same tapes.
# Run from the game root. Croc uses a 10-tick decision step; with 12 the search stalls at the barn mob on one pip.
set -e
node qa/tools/planner.cjs 0 qa/replays/win-DIEGO.json --cap 600
node qa/tools/planner.cjs 1 qa/replays/win-CROC.json --cap 600 --h 10
node qa/tools/planner.cjs 2 qa/replays/win-PHIL.json --cap 600
node qa/tools/planner.cjs 3 qa/replays/win-CLYDE.json --cap 600
node qa/verify-replays.cjs
