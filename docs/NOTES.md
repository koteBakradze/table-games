# Session Notes

Handoff notes for the next orchestrator session. Read this after `CLAUDE.md` and `docs/SPEC.md`, then open `docs/TASKS.md`.

Last updated: 2026-11-30, after wave 14, with wave 15 planned and not built.

## Where things stand

- **Milestone 1** (lobby with QR join and Start, then deal Low Four and show it on both screens) is built: all 10 numbered waves and the rename wave 8b are done. The builder's check on real phones is still open.
- **Milestone 2** (one full turn: take a card, swap it in or discard it, the turn passes) was approved by the builder on 2026-11-29. It is waves 11 to 14, 17 rows. **All four waves are done: milestone 2 is built** (see the four "What wave N built and showed" sections). The next step is the builder reading the four wave 14 files (`host/Table.tsx`, `host/index.html`, `controller/index.html`, `controller/App.tsx`) and trying a turn, ideally on real phones. **No later milestone is planned.** The next ones in `docs/SPEC.md` are card abilities (step 4) and calling the last round with scoring (step 5). Each needs the `architect`, rows on the board and the builder's approval before anything is built, and step 5 needs a contract task first (see "Open items").
- **Wave 15 is built and reviewed; its browser check is half done and the row is `review`.** The builder said "Continue working on 15" on 2026-11-30. `controller/Turn.tsx` (111 lines) has the `Settle` wrapper; review passed, type check clean, server boots. The session ran out of usage during the manual check: steps 1 and 2 passed, steps 4 to 6 are part done, **step 3 (double tap on "Take the N") was not run**. What was and was not checked is in `docs/TASKS.md` under "From the wave 15 review and checks". Next: finish steps 3 to 6, set the row to `done`, then report to the builder with the known limits listed below. A capture-phase `click` listener on `document` that records `performance.now()` and the button's label shows where each click of a double click landed; two clicks from the browser tool arrive 8 to 18 ms apart. The design is in the section "Wave 15: ignoring stray second taps" below.
  - It answers two things the wave 14 browser check confirmed. On a short phone screen Back lies where Swap was, so a double tap on Swap opens the picker and closes it again (the Back button question from the wave 13 reviews). And a double tap on "Take the N", off-centre, opens the picker with a card already ringed and Swap enabled; one more tap on Swap would replace that card.
  - The builder chose one fix for both: each turn screen ignores a tap in its first moments on screen. Back stays where it is.
- **One decision is waiting for the builder**: `games/low-four/types.ts` is 179 lines, over the 150 guideline (about 100 comment lines, 63 declaration lines). Leave it, or shorten comments. Splitting it would break the rule that screens import a game's types from this one file. The orchestrator recommended leaving it; the builder went on to wave 12 without answering.
- **Turns can be played, and nothing ends the game.** Since wave 14 the phone of the turn player shows the turn screens: draw or take the discard, then swap or discard, and the turn passes. Play goes round until the server is stopped. Abilities and ending a round with scoring are later milestones, and the second needs a contract task (see "Open items").
- **Waves 1 to 5, the lobby**: built, reviewed, type check clean, and checked end to end in the browser on the laptop, again in wave 10. The builder has NOT yet confirmed it on real phones.
- **Waves 6 to 10, the game**: built, reviewed, type check clean, and now checked end to end in the browser on the laptop with two players (see "What wave 10 built and showed"). NOT yet seen on real phones. A four-player table was first seen in a browser in wave 14; three players never. The module itself was run from the command line for 2, 3 and 4 players in wave 9.
- **Wave 8b, the rename**: the game is **Low Four**. See the next section.
- **Git**: branch `claude/lobby-and-cabo-rules`. Waves 1 to 7 are `93543f1`, pushed to `origin`. Waves 8, 8b and 9 with their doc changes are `fe11a61`, committed but NOT pushed. Wave 10 (`server/games.ts`, this file and `docs/TASKS.md`) is NOT committed, and neither are waves 11 to 14 (five changed files and the new `turn.ts` in `games/low-four/`; four new components, `turn.css` and the changed `App.tsx` and `index.html` in `controller/`; `MoveLine.tsx`, `turn.css` and the changed `Table.tsx` and `index.html` in `host/`; plus the milestone 2 plan in the two docs). `main` is still at the first commit and there is no pull request (`gh` is not signed in on this machine, so that was not checked on GitHub).
- **Server**: not running. Start it with `bun run dev`.

## The game is Low Four

- Through wave 8 the game carried the name of a published card game. The orchestrator cannot build a copy of a published game (its name with its exact card list), said so before wave 9, and the builder chose to rename it and keep the rules. The rules come from the traditional Golf and Cambio family.
- Folder `games/low-four/`, game id `"low-four"`, display name "Low Four", type names `LowFourState`, `LowFourAction`, `LowFourPlayerView`, `LowFourHostView`, `LowFourCard`, `LowFourCardFace`, `LowFourSlot`, `LowFourPublicPlayer`, `LowFourPlayerState`, `LowFourPhase`, `LowFourAbility`.
- The old name appears nowhere in the repo outside git history. Do not bring it back in code, screens or docs.
- A later milestone needs a word for ending the round. The docs say "calling the last round" until the builder picks one.
- `docs/SPEC.md` still names two published games as later games. Before planning a second game, tell the builder it has to be their own design or a traditional game.
- Subagents started in the session that did the rename were still shown the old `CLAUDE.md` text. A new session reads the file fresh.

## How the builder wants this run

- The orchestrator does not write feature code. Each file is written by one `file-writer` agent from a brief, even for a one-line fix.
- One wave at a time. After each wave: `reviewer` agents check every file, the type check runs, findings go back to a `file-writer`, then the board is updated.
- **Stop after every wave.** The builder reads every file before the next wave starts and says "Run wave N". Do not start a wave without that.
- Reports to the builder: which files to read, what was corrected, what was not verified.
- No automated tests and no test files. A throwaway command that is not saved is fine for checking rules.
- Commit only when the builder asks. On `main`, branch first.

## What makes a brief work

- State the exact file path, the allowed imports, and every export with its full signature.
- When a file depends on a sibling being written in the same wave, paste the sibling's exact exports into the brief and say "do not create or edit it".
- Tell the writer which existing files to read. It sees nothing else.
- For anything touching Bun's API, tell the writer to read `node_modules/bun-types` first. The installed Bun is 1.4.5.
- For a component, give the element structure and every class name in the brief. The stylesheet task is then written from the brief, not from guesses.
- For a stylesheet nobody can open yet, give a size budget and ask the writer to report the sums. Then ask the reviewer to redo the sums: in wave 9 the reviewers caught three of the brief's own numbers that way.
- Reviewers get the brief restated plus concrete traces to walk through. Asking numbered yes or no questions with "the line that proves it" produced the best reviews.
- Small files (two config files, two tiny components) can share one reviewer.
- A fix with exact old and new strings can go to a `file-writer` on the cheaper `haiku` model, told to use the Edit tool only. Check the result with a grep or a diff.
- A pure rename is checked best mechanically: copy the files first, then compare each result with a find-and-replace of its copy.
- Reviewers cannot run git. To confirm "no existing rule changed", the orchestrator runs `git diff -U0 -- file | grep '^-[^-]'`.
- **The tools decode `\uXXXX`.** A worker asked to write an escape such as backslash-u-00a0 into a source file gets the real character written instead, by Write and by Edit, and the same happens to an escape typed into a shell command. An invisible character already in a file cannot be matched by Edit either. What worked in wave 13: write the escape with TWO backslashes, then use Edit to remove one, with old and new strings that each stop before the `u`. Check with `grep -c -P '[^\x00-\x7F]' file` (expect 0) and `grep -o -E '[\\]u00a0' file | wc -l`. Better still, do not ask for such an escape: for a non-breaking space in JSX, `String.fromCharCode(160)` has no such trap.
- For a file that git does not track yet, "nothing else changed" is checked by copying the file to the scratchpad before the fix and running `diff` afterwards. In wave 14 the same was done for every file of the wave before any writer started, tracked or not, because the working tree already held four waves of uncommitted changes and `git diff` would have shown them all.
- In Git Bash, `$TEMP` is a Windows path with backslashes. `awk -v name="$TEMP/..."` mangles it, and a `getline` from it then reads nothing without failing. Use `$(cygpath -m "$TEMP")`, or pass the file as an argument.
- Stylesheet reviewers who are told to redo every sum and to work out where each button sits (the second tap of a double tap lands on the NEXT screen) found the two real layout problems of wave 13. Ask for button positions at a short size as well, about 375x550: a phone with its browser bars showing.

## Environment

- Windows, PowerShell. Bun 1.4.5 was installed with winget, so a shell may not have it on PATH.
  - PowerShell: `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`
  - Git Bash: add `$LOCALAPPDATA/Microsoft/WinGet/Packages/Oven-sh.Bun_Microsoft.Winget.Source_8wekyb3d8bbwe/bun-windows-x64` to `PATH`.
- Node and `npx` are not installed. `bun x tsc` runs the project's TypeScript.
- A throwaway script runs without being saved from Git Bash in the repo root: `bun run - <<'EOF' ... EOF`. Relative imports such as `./games/low-four/index` resolve. It does not type-check.
- `.claude/launch.json` starts the server in the Claude browser pane (configuration name `table-games`, port 3000). Stop it before an integrator boots the server, or the port is taken.
- The laptop's Wi-Fi address changes with the network: 192.168.0.107 during the build, 192.168.100.5 at the last boot. Read it from the server's first lines of output.
- To act as several players in one browser, use different origins, since each has its own storage and so its own token: `localhost`, `127.0.0.1`, and the Wi-Fi address. Names ending in `.localhost` work too (`a.localhost`, `b.localhost`), which gave four phones in wave 14. The big screen keeps its room code per origin as well, so a second big screen on `127.0.0.1` starts a new room. The join form remembers the last name per origin, so clear the field before typing a new one.
- The dev script is plain `bun server/index.ts`. Restart the server by hand after a server file changes. The pages reload themselves.
- To see exactly what each client is sent, a throwaway Bun script can be the clients. With the server running, open `new WebSocket("ws://localhost:3000/ws")` three times: the host sends `{ type: "createRoom", gameId: "low-four" }` and reads the room code from the `lobby` message; each phone sends `{ type: "join", roomCode, token, name }` with any 32-character token; the host sends `{ type: "start" }`; phones send `{ type: "action", action }`. Wait about 100ms after each send, then read the last `hostView`, `playerView` or `error` each socket received.

## What waves 8 and 9 built

- **`games/low-four/setup.ts`**: `MIN_PLAYERS = 2`, `MAX_PLAYERS = 4`, `setup(playerCount, rng)`. Deals one card at a time from the top (last element) of the shuffled pile, then one card to the discard pile. `phase: "peeking"`, `turn: 0`.
- **`games/low-four/index.ts`**: `export const lowFour: GameModule<LowFourState, LowFourAction, LowFourPlayerView, LowFourHostView>`. `result` always returns null for now.
- **`host/Table.tsx`**: `Table(props: { view: LowFourHostView; players: LobbyPlayer[] })`. **`host/App.tsx`** shows it when `connection.view` is not null, otherwise the lobby.
- **`controller/Peek.tsx`**: `Peek(props: { view; legalActions; act })`. **`controller/Hand.tsx`**: `Hand(props: { view; players: LobbyPlayer[] })`. **`controller/App.tsx`** shows the game only when the phase is `"seated"` and a view exists: `Peek` while `view.phase === "peeking"` and `view.donePeeking` is false, otherwise `Hand`. Everything else is `Join`, through the private `forJoin` helper.
- **Stylesheets**: each has the same four card colours in `:root` (`--card-face`, `--card-ink`, `--card-back`, `--card-back-line`) and one new block at the end: `/* Table: the game in progress */` in `host/styles.css`, `/* Game: cards, the peek screen and the hand screen */` in `controller/styles.css`.

## What wave 10 built and showed

- **`server/games.ts`**: imports `lowFour` from `../games/low-four/index` and has it in the `modules` array. It is the only server file that names a game. A room is now created with the module's own seat limits (2 to 4, the same numbers as the fallback in `server/config.ts`, which now only serves unknown game ids).
- **Checks run**: review passed with nothing to fix; type check clean; the server boots and serves both pages; `getGame("low-four")` returns the module.
- **Manual check in the browser pane, two players** (host on `localhost`, phones on `localhost` and `127.0.0.1`), every step as expected:
  - Start deals: 43 cards in the draw pile, one face-up discard, both hands face down, "Peeking…" under each name, scores 0, no turn marker.
  - Each phone turns up exactly two cards. After the second, the other two are dimmed and disabled and Done becomes active. Done is disabled before that.
  - After Done on one phone: that phone shows four small face-down cards and "Waiting for the others"; the big screen shows "Ready" under that name.
  - After Done on both: the big screen says "Ana's turn", outlines that hand and puts a TURN badge in the scores; seat 1's phone says "Your turn", seat 2's says "Waiting for Ana".
  - Refreshing a phone during the peek keeps its two face-up cards. Refreshing either phone or the big screen after the peek returns to the same screen.
  - A double tap on a face-down card peeks one card; no error text and no jump to the join screen.
  - No console errors on any page and nothing logged by the server.
- **Sizes measured**: at 1280x720 the two-player table does not scroll in either direction. At 1000px wide it is one column, no sideways scroll, 46px of downward scroll. The peek screen does not scroll at 375x812; the hand screen does not scroll even at 220x477.
- **Not checked** (needs the builder's eyes or real devices):
  - Real phones: QR scan, tap comfort, the firewall prompt.
  - Three and four players in a browser, including whether a four-player table fits 1280x720 (by arithmetic it needs 59.8rem of 62.5 across and 28.3rem of 35.2 down).
  - Reading distance: names (about 26px) and scores (about 24px) are at the limit from three metres by estimate. There is spare height to enlarge text.
  - The flash on a mid-game refresh (lobby on the big screen, "Waiting for the host" on a phone): too quick to catch with the browser tools.
  - Whether the card-back stripes show a hairline at the rounded corners on a real screen.

## Milestone 2: the design behind waves 11 to 14

The rows, the builder's decisions and the orchestrator's defaults are in `docs/TASKS.md`. This section holds what a brief needs beyond them. It came from the `architect` agent. The orchestrator then checked the wave order against the type check, redid the phone sums, and compared every reused class name with the two old stylesheets. The builder approved the board on 2026-11-29.

Say in every brief: write only the named file; `verbatimModuleSyntax` is on, so types need `import type`; `noUncheckedIndexedAccess` is on, so an indexed read is `T | undefined`; named exports only, no `any`, no test code.

### What wave 11 built and showed

- **`games/low-four/types.ts`** (179 lines): new types `LowFourPile` (`"draw" | "discard"`), `LowFourHeldCard` (server side only), `LowFourMove` (`drew`, `tookDiscard`, `swapped` with `cardIndex` and `from`, `discarded`; no card value) and `LowFourHeldFace`. `LowFourState` gained `held` and `lastMove`. `LowFourAction` gained `draw`, `takeDiscard`, `swap` (with `cardIndex`) and `discard`. The host view gained `holding` and `lastMove`; the player view gained only `held`. The header's hidden-information rule now names three places a card value can reach a client. Writers of later waves read the file itself; it is the contract.
- **`games/low-four/setup.ts`**: the starting state has `held: null, lastMove: null`.
- **`games/low-four/turn.ts`** (new, 99 lines): `drawCard(state, rng)`, `takeDiscard(state)`, `swapHeld(state, cardIndex)`, `discardHeld(state)`. They act for `state.turn`, check their own preconditions and throw the fixed "Illegal action", but check NEITHER the phase NOR which seat is asking.
- **`games/low-four/actions.ts`**: four one-line cases call those functions; `sameAction` compares `cardIndex` for a swap.
- **`games/low-four/view.ts`** (111 lines): private `heldFor` gives the held card's face to the turn seat alone, in the playing phase alone. `hostView` sends the pile name (`holding`) and the move, rebuilt field by field by the private `publicMove`.
- **Reviews**: four reviewers (types and setup shared one), all "pass with nits", no bug and no contract mismatch. Fixes went back to one writer per file: the `publicMove` rebuild and the phase check on `holding` in `view.ts`; three stale "in this milestone" comments in `types.ts`; one reshuffle comment each in `turn.ts` and `actions.ts`.
- **Checks run**: the integrator's type check is clean and the server boots and serves both pages. A throwaway script (not saved) ran 28 checks on frozen states: the nine traces of the four moves, the reshuffle, card counts, every throw, the holder seeing the held card, the other phone and the big screen holding no trace of its value, an extra field on a move not reaching the big screen, and setup, peek and Done for 2, 3 and 4 players with no turn action legal afterwards. A two-player game in the browser pane (host on `localhost`, phones on `localhost` and `127.0.0.1`) dealt 43 cards to the draw pile, let each phone peek at two cards, and reached "Ana's turn", "Your turn" and "Waiting for Ana" with no console or server errors.
- **What worked in the briefs**: pasting the new declarations into each sibling's brief with "do not create or edit it" gave five files that type checked together at the first attempt. Exact old and new strings on the cheaper model were enough for the two-line `setup.ts` change and for all comment fixes; each took one or two tool calls.
- **Seen in the browser check**: a click on Done sent in the same batch as the second peek did nothing, because the button is still disabled until the next view arrives. Wait for the view, then press Done.

### What wave 12 built and showed

- **`games/low-four/rules.ts`** (50 lines): the `"playing"` case now offers turn actions, to the seat whose turn it is and to nobody else. Holding nothing: `draw` if the draw pile is not empty, then `takeDiscard` if the discard pile is not empty. Holding a card: one `swap` per hand position, ascending, then `discard` only if the card came from the draw pile. This file is the only guard for seat and phase.
- **`controller/TurnStart.tsx`** (48 lines): `TurnStart(props: { view; legalActions; act })`. Four small cards, "Your turn", "Draw a card" and "Take the N" ("Take the discard" when the pile is empty).
- **`controller/HeldCard.tsx`** (51 lines): `HeldCard(props: { view; held: LowFourHeldFace; legalActions; act; onSwap: () => void })`. Title "You drew", the held card large, the four own cards small, Swap (calls `onSwap`, sends nothing) and Discard.
- **`controller/Replace.tsx`** (75 lines): `Replace(props: { view; held; legalActions; act; onBack?: () => void })`. The held card small, the four own cards large and tappable. A tap only marks a card (`chosen` state); the Swap button sends `{ type: "swap", cardIndex: chosen }`. Back is shown only when `onBack` is given.
- Nothing imports the three components yet. Every class name starting `turn-` has no style until wave 13.
- **Reviews**: three reviewers (the two simple screens shared one), all pass. Three comments were reworded by one writer each; no code changed after review.
- **Checks run**: the integrator's type check is clean and the server boots.
  - Throwaway script 1 played 12,000 random legal moves through `lowFour` for 2, 3 and 4 players on frozen states: 52 cards after every move, only the turn seat ever has a legal action, out-of-turn moves throw, no other seat's view holds the held card, every hand stays face down, the draw pile refilled 23 to 28 times per game, and no turn action is offered or accepted during the first peek.
  - Throwaway script 2 drove the RUNNING server over its WebSocket as one host and two phones (see "Environment" for how): draw then discard, take the discard then swap. All 20 checks passed, among them: every message the other phone got had `held: null`; the big screen got only `holding` and the move; the host view has exactly seven fields and a player view ten; discarding a card taken from the discard pile and drawing out of turn are refused with `illegalAction`.
- **Not seen**: any of the three screens in a browser. That is wave 14.
- **To watch in wave 14**: the second tap of a double tap on "Take the N", or on Swap after drawing, lands on a card of the picker's lower row and marks it. Nothing is sent, but Swap is then enabled and the ring on the card is the only sign. If it reads badly, the fix is in `Replace.tsx` or its layout and needs a task.

### What wave 13 built and showed

- **`controller/Turn.tsx`** (52 lines): `Turn(props: { view; legalActions; act })`. One state, `choosing`. `view.held === null` returns `TurnStart`; held from the discard pile returns `Replace` with no `onBack`; held from the draw pile returns `Replace` with `onBack` when `choosing`, else `HeldCard` with `onSwap`. Plain early returns, no effect, no key. It relies on its parent showing it ONLY to the turn player, so it unmounts when the turn passes.
- **`host/MoveLine.tsx`** (52 lines): `MoveLine(props: { move: LowFourMove | null; players: LobbyPlayer[] })` renders `<p className="table-move" role="status">`. Words: "Ana drew a card", "Ana took the discard", "Ana swapped card N for the drawn card", "Ana swapped card N for the discard", "Ana discarded the drawn card". No move: one non-breaking space, written as an escape.
- **`host/turn.css`** (33 lines): `.table-top` (the grid item for "status"), `.table-move` (1.3rem, `--text`, never less than one line high), `.table-piles.table-piles-three` (gap 1.3rem; compound on purpose), `.held-none` (a card-sized box, `2px dotted var(--muted)`).
- **`controller/turn.css`** (78 lines): `.turn-title`, `.turn-buttons`, `.turn-buttons-row`, `.turn-button` with `:disabled` and `:focus-visible`, `.turn-button-quiet`, `.turn-held-card` and `.turn-pick` (widths capped by the screen height, `vh` line then `dvh` line), `.turn-held-small`.
- **Reviews**: three reviewers (the two components shared one). `MoveLine.tsx` failed once: the empty text was a literal invisible U+00A0 instead of the escape. The first fix attempt could not be made with Edit; the second rewrote the file (see "What makes a brief work" for the trap). The orchestrator compared the result with a kept copy: only line 46 differs. The other three files passed with small remarks; the fixes were comments, plus the Held outline colour (`--line` to `--muted`, because `--line` is about 1.5 to 1 against the background).
- **Sums redone by the reviewers**: big screen, four players, 1280x720: 30.11rem of 35.16 down, 59.8rem of 62.5 across; the right column (piles then scores) decides the height. Phone: TurnStart 20.26, HeldCard 28.64, Replace 39.67 of 45.11rem at 375x812; 19.24, 24.74, 25.23 of 26.67rem at 320x480; all fit at 375x550 and 390x664 too. Whenever the picker is being shrunk to fit, Replace is exactly the screen height minus 1.44rem.
- **Checks run**: the integrator's type check is clean and the server boots; `MoveLine.tsx` has no non-ASCII byte.
- **Not seen**: anything from this wave in a browser. All of it is first seen in wave 14.

### What wave 14 built and showed

- **`host/Table.tsx`** (109 lines): the heading now sits in `<header className="table-top">` with `<MoveLine move={view.lastMove} players={players} />` under it. The piles section has the class `"table-piles table-piles-three"` and a third block, `pile pile-held`, titled "Held": `<Card face={null} />` when `view.holding !== null`, otherwise `<div className="held-none" role="img" aria-label="No card held" />`. Both additions are shown in every phase, so during the first peek the table has an empty move line and the dotted Held box.
- **`host/index.html`, `controller/index.html`** (16 lines each): `<link rel="stylesheet" href="./turn.css">` directly after the `styles.css` link.
- **`controller/App.tsx`** (49 lines): after the `Peek` branch, a seated player with `view.phase === "playing" && view.turn === view.seat` gets `Turn`. Everyone else still gets `Hand`, whose "Your turn" line can no longer be reached.
- **Reviews**: three reviewers (the two pages shared one). `Table.tsx` and the pages passed with nothing to change. `App.tsx` passed with two remarks, fixed by one writer on the cheaper model: the comment about a refused second tap now says "on a card or a button", and a blank line was added before the new branch. The orchestrator kept a copy of each of the four files before the wave and ran `diff` after every writer: only the briefed lines differ.
- **Integrator**: type check clean; the server boots; both pages return 200; each page's two stylesheets and its script are served; the controller script contains the turn screens and the host script the move line; no bundler warning. Bun keeps both lines of the `vh` then `dvh` pairs in `controller/turn.css`.
- **Bun's development server links `turn.css` BEFORE `styles.css`** on both pages, the reverse of the order in the page. Nothing depends on the order today: the one overlapping pair is settled by the compound selector `.table-piles.table-piles-three`, and the browser reports the 1.3rem gap. A later `turn.css` rule that must beat `styles.css` has to win by its selector.
- **Manual check, two players** (big screen 1280x720 on `localhost`, phones 375x812 on `localhost` and `127.0.0.1`): all seven steps of the W14-04 check passed. Draw then discard; draw, Swap, Back, Swap, mark card 3, Swap; take the discard, refresh, mark card 2, Swap. The five sentences of the move line all appeared with the right name and card number. A refresh returned to the held card both times (to "You drew" after a draw, to the picker with nothing marked after taking the discard). No screen scrolled, no console error, nothing logged by the server. The step-by-step record is in `docs/TASKS.md` under "From the wave 14 reviews and checks".
- **Measured in the browser**:
  - Phones: TurnStart, HeldCard and Replace fit without scrolling at 375x812 and 320x480; HeldCard and Replace also at 375x550. "Replace which card?" is one line at 320px.
  - Button rows, top edge in px: at 375x812 Swap and Discard at 578, Back and Swap at 678 (clear of each other). At 375x550 they are at 447 and 452, at 320x480 at 377 and 382 (overlapping, the Back button problem).
  - At 320x480 the picker's cards are 61 by 81px and the held card above them 63 by 84px: the four own cards do not grow on the smallest screens.
  - Big screen: the three slots share one top edge; the piles are 286.7px wide, the same as the scores box; "Discard" is 71.5px and "40 cards" 67.9px against a card of 77.8px. The move line is 31.9px high with and without words.
  - Four players at 1280x720: no scroll in the peek or in play. At 1366px wide the table in play needs 657px (48.1%); a 1366x625 window scrolls by 32px.
- **Double taps, tried with a mouse double click**:
  - "Draw a card": one card drawn; the second tap lands between the small cards of the next screen. Discard, and Swap in the picker: one action each.
  - "Take the 12", left of centre: the picker opens with card 3 marked and Swap enabled. Nothing sent. See "Where things stand".
  - Swap after drawing, at 375x550: the picker opens and closes at once. At 375x812 it stays open.
- **Not checked**: real phones; three players in a browser; a double tap with a finger. The wire check that other phones never get the held card was not rerun, because no file under `games/` or `server/` has changed since wave 12; in the browser no waiting phone ever showed a face-up card.
- **What helped in the browser check**:
  - Four origins for four phones: `localhost`, `127.0.0.1`, `a.localhost` and `b.localhost`. A second big screen on `127.0.0.1` creates its own room, because the room code is kept per origin.
  - A double click on a button by its reference hits the centre. On "Take the N" the centre lies over the gap between the picker's two columns, so the second tap marks nothing. To see what an off-centre finger does, take a screenshot and double click by coordinate.
  - A mouse double click also selects the nearest word (the word "Swap" was highlighted afterwards). The buttons have `user-select: auto`. A finger is not expected to do this; look on a real phone.
  - The console of a tab that was open while the server was down is full of old "WebSocket connection failed" lines. They are not from the check. Read only the last few lines after each step.

### Wave 15: ignoring stray second taps

Planned by the orchestrator on 2026-11-30 without the `architect`: it is one row. NOT built. What a brief needs beyond the board:

- **File**: `controller/Turn.tsx` only (52 lines today; expect about 80). `TurnStart.tsx`, `HeldCard.tsx`, `Replace.tsx`, `Card.tsx` and both stylesheets are not edited.
- **Why one place is enough**: every tap on the three screens is an `onClick` on a `<button>` (two in `TurnStart`, two in `HeldCard`; in `Replace` the four cards through `Card`'s `onTap`, plus Back and Swap). Marking a card is state inside `Replace`, so guarding the callbacks `Turn` passes down would not cover it. A wrapper element that swallows the click does.
- **A private constant** `SETTLE_MS = 400`, with a comment saying what it is for.
- **A private component** `Settle(props: { children: ReactNode })` in the same file, not exported:
  - It takes the time once, when it mounts, as lazy initial state (`useState(() => performance.now())`). No effect, no timer, no ref.
  - It renders one `<div>` with no class and no style around its children, with an `onClickCapture` handler that calls `event.stopPropagation()` when the click comes less than `SETTLE_MS` after the mount.
  - `ReactNode` is a type: `import type { ReactNode } from "react"`.
- **`Turn` wraps each of its four returns** in `Settle` with a key per screen: `key="start"` for `TurnStart`, `key="held"` for `HeldCard`, `key="pick"` for both `Replace` returns. The key matters: without it React would keep one `Settle` across a change of screen and the time would not start again. `Replace` after a draw and `Replace` after taking the discard can share a key, because one never follows the other without `TurnStart` or `HeldCard` in between.
- **Comments to update**: the header says `Turn` "has no markup of its own" (it now has the one wrapper), and the comment about the screens being unmounted and mounted should say that the keyed wrapper does the same job.
- **For the reviewer to confirm**, with the line that proves it: that a click stopped in the capture phase on an ancestor never reaches a descendant's `onClick` in the installed React (the writer should read React's own types or docs under `node_modules`, not rely on memory); that `Replace` still always starts with no card marked; that `choosing` and its comment still hold; that a plain block `<div>` between `#root` and `<main className="hand ...">` changes no layout (`.hand` has `width: 100%`, `max-width: 28rem`, `margin: 0 auto`, `min-height: 100dvh`, and `controller/styles.css` has no rule for `#root`).
- **The manual check** is the six steps in `docs/TASKS.md`. A double click by reference in the browser pane hits the centre of a button; for step 3 take a screenshot and double click by coordinate, left and right of centre. For step 4, wait half a second after the screen appears before the single tap.
- **Known limits, to tell the builder with the result**: a button looks enabled during the 400 milliseconds and does not react; a slow double tap is not caught; whether a finger's double tap behaves like the mouse's is still unknown until tried on a real phone.

### Where the orchestrator changed the architect's briefs

- **`Turn.tsx` has no effect that resets `choosing`.** The architect asked for one. It is not needed: `controller/App.tsx` shows `Hand` to everyone but the turn player, so `Turn` is unmounted every time the turn passes and starts again with `choosing` false. If a later milestone lets a player keep the turn, revisit this.
- **`HeldCard` always says "You drew".** The architect also gave it "You took" for a card from the discard pile, but `Turn` never shows `HeldCard` for such a card.
- **W11-05's check is a type check, a boot and a reading**, not a two-player run in the browser: `rules.ts` lists no new action until wave 12, so nothing can change on screen. (The orchestrator ran a short two-player game in the browser anyway, as a check that nothing broke.)
- **`view.ts` rebuilds the public move field by field.** The architect's brief copied it with a spread, which would pass on any extra field a later milestone might put on a move. Keep `publicMove` in step with `LowFourMove`: its `never` default makes the type check fail if a variant is added and not handled.

## Open items

- **`games/low-four/types.ts` is 179 lines** (see "Where things stand"). Waiting for the builder.
- **The picker's Back button lies where Swap was on short screens** (from the wave 13 review of `controller/turn.css`). Decided by the builder on 2026-11-30: Back stays, and wave 15 makes the turn screens ignore a tap in their first moments. Until wave 15 is built the behaviour below stands.
  - `HeldCard` shows Swap (left) and Discard (right). `Replace` after a draw shows Back (left) and Swap (right). Both screens are nearly full height on a short screen, so the two button rows land in the same place: at 375x550 Swap spans 24.85 to 28.10rem from the top and Back 25.09 to 28.34rem, in the same column. At 375 wide this holds for any visible height under about 658px; at 375x812 the rows are clear.
  - Effect: a double tap on Swap opens the picker and closes it at once, and a double tap on Back reopens it. Nothing is sent.
  - NOT a fix: swapping the order of Back and Swap. Back would then lie where Discard was, and a double tap on Back could discard the drawn card.
  - Possible fixes, each a new row: move Back to the top of the picker, where `HeldCard` and `TurnStart` have nothing tappable (the picker's height cap in `controller/turn.css` then has to allow for it); or have the turn screens ignore a tap in their first moments on screen, by comparing a timestamp taken at mount (no timer needed), which would also stop a stray second tap from marking a card.
  - Seen in the browser in wave 14: at 375x550 a double click on Swap opens and closes the picker, and a double click on "Take the 12" left of centre leaves card 3 marked with Swap enabled. Both were done with a mouse; a finger has not been tried.
- **The picker's cards do not grow on the smallest screens** (measured in wave 14). At 320x480 they are 61 by 81px, and the held card above them is 63 by 84px. They are still well above the 44px tap size. If the builder wants them clearly larger than the held card there, `.turn-held-small` in `controller/turn.css` is where to look, and that is a task.
- **Bun's development server links `turn.css` before `styles.css`** (found by the wave 14 integrator), the reverse of the order in each `index.html`. Harmless today; see "What wave 14 built and showed". Not known: whether a production build keeps the same order.
- **The Held slot and the empty move line are also on screen during the first peek** (wave 14). That is what the brief asked for, and it keeps the table from jumping when play starts. Whether a "Held" box reads oddly under "Look at two of your cards" is the builder's call; hiding it until play starts is a change to `host/Table.tsx`.
- **Small things in the host files, from the wave 14 reviews**, none of them a bug:
  - The section labelled "Piles" in `host/Table.tsx` now also holds the Held slot, which is not a pile.
  - `nameOf` is the same four lines in `host/Table.tsx` and `host/MoveLine.tsx`.
  - `.held-none` in `host/turn.css` repeats the card's box numbers from `host/styles.css` instead of sharing a rule, so a change of card size has to be made in both.
  - `games/low-four/view.ts` sends `lastMove` in any phase, unlike `holding` and `turn`. Today it is null during the peek anyway. A later milestone that goes back to peeking for a new round must clear it, or the old move would stand under "Look at two of your cards".
- **Small things in the phone files, from the wave 14 reviews**, none of them a bug:
  - `controller/Hand.tsx` still has its "Your turn" branch, which can no longer be reached.
  - `Turn` is unmounted between two turns of the same player only if React renders a view with another seat's turn in between. A page that is frozen in the background through a whole round and then handles the queued views back to back could skip that, and the next drawn card would open on the picker instead of "You drew". Nothing would be sent by mistake and Back still works. Not observed; it is a reading of how React batches renders.
  - For a moment after a reconnect the phone shows its old view before the fresh one arrives, so `Turn` can flash for a player whose turn has passed. A tap then is refused by the server and shows nothing.
- **Phone sums leave out safe-area insets** (from the same review). `.hand` adds them to its padding; the two height caps in `controller/turn.css` do not subtract them. It can only matter when the cap is active (a short screen), where `Replace` has 1.44rem to spare. Full-screen cases checked by sum (375x812 with 44px and 34px insets) fit. Whether a real browser reports insets while its bars are showing is unknown: look on a real phone.
- **The big screen needs more height since wave 13** (from the review of `host/turn.css`). A four-player table is about 48% as tall as the window is wide, up from 45%. A full screen at 16:9 fits with 5rem to spare. A maximised, not full-screen, browser on a 1366x768 laptop is about 46%, so it scrolls with four players: measured in wave 14, the table in play needs 657px at 1366px wide (48.1%), and a 1366x625 window scrolls by 32px. F11 avoids it. If the builder wants the height back, the scores box and the paddings are where to look, and that is a task.
- **`MoveLine` trusts that a pile is "draw" or "discard"**: any other value would read "for the discard". Only `move.type` has a `never` guard. Harmless while `LowFourPile` has two values.
- **A dead declaration since wave 14**: the heading now sits inside `.table-top`, so `grid-area: status` in the old `.table-status` rule of `host/styles.css` does nothing. Harmless; removing it means editing the old stylesheet.
- **A phone turned to landscape** is outside every budget: below about 435px of height the picker's cards become narrower than 44px.
- **The draw pile is refilled only at the moment it empties** (from the wave 11 review of `turn.ts`). Today that always works: hands stay at four cards, so the discard pile holds 35 to 43 cards when the last card is drawn. If a later milestone lets hands grow or cards leave play, the pile could empty with nothing to shuffle and then stay empty, leaving only "take the discard".

- **A seat nobody holds can stall a game** (from the wave 10 review). The builder decided on 2026-11-29 that milestone 2 does not deal with it, and that a fix is its own later milestone; with turns, a player who walks away also blocks the table until they rejoin. Start counts seated tokens, not connected phones, and there is no way to remove a seat. The peek ends only when every seat presses Done. Example: a phone whose browser blocks storage refreshes in the lobby, cannot rejoin, and joins again as a new seat; its old seat is dealt in and never presses Done. After Start the same phone is refused (`gameAlreadyStarted`). A fix needs a decision from the builder (let the host remove a seat in the lobby, or skip seats that are away) and its own tasks.
- **Nothing can end a game yet**: the server never calls a module's `result`, and `shared/messages.ts` has no game-over message. Harmless while `lowFour.result` returns null. When a result exists, `games/low-four/rules.ts` must return no action for any seat (the contract in `shared/game.ts` requires it); today nothing in that file checks for it. The milestone that adds scoring needs a contract task for this first, since `shared/` is frozen.
- **Started games are kept for the server's lifetime** (`running` in `server/play.ts`), like rooms. Fine at home.
- **Stale comment in `server/config.ts`** (lines 4 to 7): it says the fallback seat limits exist for the time before any game module exists. They now only serve unknown game ids.
- **Real phones**: the lobby and the game have only been seen in an emulated phone size. Check the QR scan, the firewall prompt, the faint disabled Join button, and that iOS does not zoom when the name field is focused.
- **Stylesheet size**: `host/styles.css` is 471 lines and `controller/styles.css` 297, against the 150 guideline. On 2026-11-29 the builder chose new files for new styles (`turn.css` per page) over splitting the old files in milestone 2, so the old files stay as they are and must not grow. Each new block is self-contained at the end of its file: a split is a cut and paste into a new file plus one `<link>` in the page's `index.html`, which is two new board rows per page.
- **`controller/socket.ts`**: 209 lines, over the guideline; its stale-state fix was never re-reviewed; and its comment near line 174 ("so the screen does not flash") no longer matches what the phone shows while reconnecting, which is now "Connecting…".
- **Lobby flash on a mid-game refresh of the big screen**: `host/App.tsx` shows the lobby whenever no view has arrived. Using `lobby.started` to show a neutral screen instead would need a task.
- **"(away)" is cut first**: on the table a very long name with " (away)" loses the away mark to the ellipsis. Fixing it means a change to `host/Table.tsx`.
- **Focus on the peek screen**: a tapped card changes from a `button` to a `div` when it turns face up, so keyboard and screen-reader focus on it is lost. Fixing it means a change to `controller/Card.tsx`. Not a problem for touch.
- **"Look at two of your cards"** is written out in `Peek.tsx` and `Table.tsx`. The real count is `PEEK_COUNT` in `games/low-four/deck.ts`, which the screens may not import.
- **Old Safari**: the phone cards rely on `aspect-ratio`, which Safari before version 15 does not have.
- **Read-only state types**: the builder was offered marking the game's state types `readonly` and has not answered. `setup.ts` builds its state by pushing onto arrays it owns, so it would need a small rewrite.
- **Skill search**: the builder installed `find-skills` into `.agents/skills/` (see `skills-lock.json`). Step 1 of `docs/FIRST-PROMPT.md`, searching for useful skills and showing the top matches, has not been done. Install nothing without approval.
- **What the Wi-Fi can see**: in development mode Bun serves source maps, so anyone on the network can read the source of the two pages. Any device can create rooms, and rooms never expire. Accepted at home; revisit before the coworking space.
- **Known and accepted for version one**: the room code is the only credential for the host role. A game module that throws while building views leaves a half-sent update; the server logs it and tells the sender "not allowed".
