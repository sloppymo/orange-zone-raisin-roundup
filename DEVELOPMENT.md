# Development

Orange Zone is an original, dependency-free static 256×224 arcade game.
All runtime game code and original embedded sprites/sound are in this repository.
The original concept, source pixel-art generators, QA inputs and scripts are included.
Historical QA notes are for reference; the current game is the release described below.

## Run locally

Open `index.html` directly, or run `python3 -m http.server 8080` in the repository root and open localhost:8080. No network resources are fetched by the game.

## Source layout

- `src/core.js`: deterministic 60 Hz simulation, level, combat and mode logic.
- `src/render.js`, `src/scenery.js`: original palette, sprite atlases, presentation.
- `src/main.js`: keyboard, standard gamepads, audio, fullscreen and browser loop.
- `assets/`: prebuilt self-contained runtime assets (with paired atlas checks).
- `art-source/`: original palette sprite/scenery/sound generation sources.
- `tests/` and `qa/`: regression tests and deterministic winning-input tapes.

Run the core suite using Node: `node --test tests/*.test.js`. The browser test utilities were written for Linux with Chrome and Playwright; they look for the Playwright module in the installed develop-web-game skill node_modules directory. Set up that dependency or adapt the test-only module path for your local installation. The game itself has no installation requirements. Historical QA scripts may reference earlier development checkpoints. To regenerate character/scenery assets in a review checkout, install Python Pillow/NumPy and run `python3 art-source/rebuild.py`; the scripts compare against existing runtime assets without overwriting them. Use `python3 art-source/victory-jingle.py --wav victory.wav` for the original victory cue. 

## Release

Source candidate `747e87cf3e011bb41eb14724af1097a964d9dd83` passed independent QA: 65 unit tests, eight Normal replay wins, Croc consecutive Endless R1/R2 wins, original art palette checks, cold startup/corrupted atlas recovery, controller and browser audio checks on the preceding verified shell. Current gameplay includes one jump kick per flight for Croc, visible Hunter dodges, Normal/Endless modes and original victory fanfare. Human playtest of the preceding release shell was positive; real controller on the new aerial candidate and other browsers remain untested.

Generate the exact static Pages runtime package with `python3 tools/export-pages.py /path/to/new-output-directory`, then deploy only that output to the Pages branch. The source repository includes all game source and development tools; the playable branch only needs the runtime and player instructions.

### Phone controls update
Source candidate `e23a3a0de55e02eb8cc7b8b2838bbce433173cf5` adds automatic phone touch controls, safe-area layout, multitouch and short-tap handling. No changes to rules, art, sound, or renderer. Desktop eight replays and 65 core tests pass; full Chromium multi-touch win exact to core route. Playwright WebKit iPhone emulation checks short taps, Croc kick/special and pause. Physical iPhone is not yet verified.
