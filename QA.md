# Local edition validation

## Automated

18 test groups cover:

- All 252 shipped boards: exactly one solution, legal bridge multiplicities, matching clues, no illegal crossings, and full network connectivity.
- All 60 campaign boards: can be completed by the hint system without a dead end.
- First 20 chapters: solved by propagation without branching/search; maximum 11 islands.
- 100 additional deterministic generator seeds across classic and Skyways boards.
- Every shipped Skyways board: at least one used crossing, with crossings never treated as junctions.
- No skipping an intervening island, no false win from disconnected groups, and rejection of malformed bridge arrays.
- Repair hints, share-code roundtrips, malformed/oversized shared puzzles.
- Campaign and daily reward anti-farming; incremental star rewards.
- UTC streak boundaries, coherent best daily records, validated save backups, and separate unfinished attempts.

The production bundle is checked with strict TypeScript before Vite builds it. `npm run offline` independently validates that the worker was embedded and produces the self-contained game.

## Browser playthroughs

Checked in the cloud Chrome browser using the actual UI:

- Home, chapter launch, chapter 1 completion and coin award.
- Chapter 2 single/double bridge cycling, undo, redo, keyboard selection, and completion.
- Daily selection, hint explanation, applying a hint, the +60-second scored-time penalty, and leaving/resuming a saved board.
- Workshop example loading, uniqueness validation, generated chart code, and starting the shared chart.
- Kingdom decoration purchase and coin deduction; greeting and celebration controls.
- Named voyage generation in a worker and regional scenery selection.
- Phone (390 px) and tablet (820 px) layouts using responsive preview frames; phone bridge taps and zoom/scroll controls.
- Standalone HTML edition, including embedded images and the embedded worker generator. Generated and completed a full 15-island Skyways board through the UI hint flow; all 15 clues matched, and the rendered board contained an elevated crossing.

The standalone artifact was browser-tested over the local preview server; its dependency closure is also checked by the packaging script. Physical Android/iOS devices and every browser engine have not been tested. The game does not require WebGL.

## Scope of this release

This is a finished local single-player edition. Records, coins, and progression are stored on-device. There is no online PvP, cloud save, live leaderboard, payment integration, ad network, or Cloudflare deployment in this repository. Those services are not simulated in the UI.
