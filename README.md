# Isles & Bridges

A complete, browser-local Hashi puzzle adventure. Restore a floating kingdom, meet six animated fantasy residents, and build your own puzzle charts. No account, API keys, backend, ads, or paid services are required.

**This repository does not deploy to Cloudflare. There are no deployment workflows or cloud credentials.**

## Play locally

### Simplest: the standalone edition

Download and extract [`play/Bridges-Local-Edition.zip`](play/Bridges-Local-Edition.zip), then open `Isles-and-Bridges.html` in Chrome, Edge, Firefox, or Safari. Double-click the file; no installation or internet connection is needed. It contains every image, all shipped puzzles, the generator, and the game itself.

A prebuilt local ZIP is included in `play/`. To recreate the standalone HTML from source:

```sh
npm ci
npm run offline
```

Open `release/Isles-and-Bridges.html`. Export your save from Settings before moving the file or switching browsers; browsers may give local files different storage areas.

### Development

Node.js **22.18 or newer** (Node 24 also works):

```sh
npm ci
npm run dev
```

Open the localhost address printed by Vite. On Windows, `Start-Bridges.bat` installs missing dependencies, builds the game, and starts a loopback-only local server. For a previously built version:

```sh
npm run build
npm run play
```

Open `http://127.0.0.1:4173/`. Keep the terminal open while playing. `Ctrl+C` stops the server. The standalone HTML does not need a running server.

## What is playable

- **Journey:** 60 chapters across six illustrated regions, with region stories, named crossings, sequential unlocks, and a final ending. The first 20 boards are deliberately gentle and solvable through constraint propagation, without search. The last ten require deeper deduction.
- **Daily:** easy, medium, and hard boards selected deterministically by UTC date. A countdown, local best results, daily streaks, and copyable results. Every hint adds 60 seconds. Switching modes preserves the daily attempt and its clock.
- **Voyages:** deterministic, uniquely solvable boards from a chart name and difficulty. Generation runs off the UI thread.
- **Skyways:** an alternate voyage ruleset. Horizontal bridges pass above vertical bridges. Crossings do not join the routes. Every shipped Skyways board has a crossing used in its unique solution.
- **Workshop:** a 7×7 island editor, number brush, eraser, example board, bounded uniqueness validation, and shareable chart codes. Shared charts can be opened in the editor panel or with `#puzzle=CODE` on the game URL.
- **Kingdom:** six unlockable, individually animated residents; six purchasable bridge finishes; six earned-coin decorations with place/hide controls. Residents walk along the village routes and can greet or celebrate.

There are 252 distinct, solver-verified shipped boards: 60 campaign boards and 48 each in the easy, medium, hard, and Skyways banks. Voyages can generate additional boards on demand.

## How to play

1. Each island’s number is its required total number of bridges.
2. Connect the nearest island in the same row or column. One or two bridges per pair.
3. Tap two islands (or drag between them) to cycle **none → one → two → none**. Tapping an existing bridge also cycles it. Shift reverses the cycle.
4. In classic Hashi, bridges cannot cross or pass through another island.
5. Match every number **and connect every island into one network**.

Undo and redo are free. Hints explain a forced connection or correct an excess bridge. Three stars are available: completion, no hints, and finishing under the generous target time. The timer never causes a failure. Daily star targets use time including hint penalties.

Keyboard: Tab through islands, Enter/Space to choose; Z undo, Y redo, H hint, Escape cancel selection. Use board zoom and scrolling on dense boards. Settings include sound, ambient melody, reduced motion, and stronger clue contrast.

## Progress and rewards

Everything is saved in browser storage under `isles-and-bridges-v1`. Separate unfinished attempts are retained, plus the latest attempt for the home-screen Resume button. Campaign timers pause when the tab is hidden; daily clocks keep running.

Campaign first clears award 30 coins plus 10 per star. Improving a chapter awards only the additional star coins. Each daily difficulty awards 40 coins on its first clear for that date. Replaying a cleared puzzle cannot repeatedly farm its coins. Voyages and shared charts do not mint coins.

Settings provides JSON save export/import, with validation and confirmation before replacement. Saves belong to the browser and origin; this local edition has no cloud sync or online ranking service. Daily results are **personal records**, not simulated online leaderboards.

## Development commands

```sh
npm test          # pure rules, campaign, generator, progression, and backup checks
npm run build     # strict TypeScript + production Vite bundle
npm run offline   # build + one self-contained HTML release
npm run generate  # deterministically regenerate and verify all shipped puzzle data
npm run format    # format source, tests, scripts, and documentation
```

`npm run generate` changes puzzle data. Avoid running a changed generator against an established live campaign without migrating saved board versions.

## Source map

- `src/engine.ts`: pure graph construction, Hashi validation, bounded solver, seeded generation, hints, and share codes.
- `src/board.ts`: SVG board interactions, incremental bridge rendering, animated residents, elevated crossings.
- `src/art.ts`: six articulated SVG resident rigs, procedural bridges, island/environment overlays, icon vocabulary.
- `src/content.ts`: region stories, chapter titles, tutorials, bridge styles, and kingdom decorations.
- `src/main.ts`: navigation, gameplay sessions, editor, daily screens, kingdom, settings, and result presentation.
- `src/progress.ts`: validated local saves, rewards, personal records, and UTC streaks.
- `src/generator.worker.ts`: background puzzle generation.
- `src/audio.ts`: local Web Audio sound and optional melody.
- `public/art/`: six painted landscapes and six separate transparent island assets.
- `scripts/offline.mjs`: embeds the entire game, including the worker and images, into a single HTML file.

See [ART.md](ART.md) for asset and animation details and [QA.md](QA.md) for the validation record.
