# Session Notes

Handoff notes for the next orchestrator session. Read this after `CLAUDE.md` and `docs/SPEC.md`, then open `docs/TASKS.md`.

Last updated: 2026-11-29, at the end of wave 7.

## Where things stand

- **Milestone 1** (lobby with QR join and Start, then deal Cabo and show it on both screens) is 7 of 10 waves done. 37 of 44 board rows are `done`.
- **Waves 1 to 5, the lobby**: built, reviewed, type check clean, and checked end to end in the browser on the laptop. The builder has NOT yet confirmed it on real phones.
- **Waves 6 and 7, Cabo types and rules**: built, reviewed, type check clean. The rules were run once from the command line with a hand-dealt two-player game and behaved as specified. Nothing from these waves is on screen yet.
- **Waves 8 to 10**: not started.
- **Git**: nothing is committed. Everything since the first commit is untracked or modified in the working tree. The builder has not asked for a commit.
- **Server**: not running. Start it with `bun run dev`.

## How the builder wants this run

- The orchestrator does not write feature code. Each file is written by one `file-writer` agent from a brief, even for a one-line fix.
- One wave at a time. After each wave: `reviewer` agents check every file, the type check runs, findings go back to a `file-writer`, then the board is updated.
- **Stop after every wave.** The builder reads every file before the next wave starts and says "Run wave N". Do not start a wave without that.
- Reports to the builder: which files to read, what was corrected, what was not verified.
- No automated tests and no test files. A throwaway `bun -e` command that is not saved is fine for checking rules.

## What makes a brief work

- State the exact file path, the allowed imports, and every export with its full signature.
- When a file depends on a sibling being written in the same wave, paste the sibling's exact exports into the brief and say "do not create or edit it".
- Tell the writer which existing files to read. It sees nothing else.
- For anything touching Bun's API, tell the writer to read `node_modules/bun-types` first. The installed Bun is 1.4.5.
- Reviewers get the brief restated plus concrete traces to walk through. Asking numbered yes or no questions with "the line that proves it" produced the best reviews.
- Small files (two config files, two tiny components) can share one reviewer.

## Environment

- Windows, PowerShell. Bun 1.4.5 was installed with winget during the session, so a shell may not have it on PATH.
  - PowerShell: `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`
  - Git Bash: add `$LOCALAPPDATA/Microsoft/WinGet/Packages/Oven-sh.Bun_Microsoft.Winget.Source_8wekyb3d8bbwe/bun-windows-x64` to `PATH`.
- Node and `npx` are not installed.
- `.claude/launch.json` starts the server in the Claude browser pane (configuration name `table-games`, port 3000).
- The laptop's Wi-Fi address was 192.168.0.107 on the day of the session.
- To act as several players in one browser, use different origins, since each has its own storage and so its own token: `localhost`, `127.0.0.1`, `192.168.0.107`. Extra players can also be sent as raw WebSocket `join` messages with made-up tokens of 8 or more characters.
- The dev script is plain `bun server/index.ts`. Restart the server by hand after a server file changes. The pages reload themselves.

## Design already settled for the remaining waves

These were worked out while writing earlier briefs. Use them as the starting point for the wave 8 to 10 briefs.

### Wave 8

- **`games/cabo/setup.ts`**: `setup(playerCount: number, rng: Rng): CaboState`. Throw a fixed error if the count is outside 2 to 4. Shuffle `buildDeck()` with `rng`. Deal `HAND_SIZE` cards to each player from the top of the pile (the LAST element is the top). Flip one card to start the discard pile. `phase: "peeking"`, `turn: 0`, every player `{ hand, peeked: [], donePeeking: false, score: 0 }`. Export `MIN_PLAYERS = 2` and `MAX_PLAYERS = 4` from here or from `deck.ts` for `index.ts` to use.
- **`host/Table.tsx`**: props are the `CaboHostView` plus the lobby players for names. Shows the draw pile with its count, the discard top, each player's hand as face-down `Card`s (`cardCount` of them) with the name, who is still peeking, and `Scores`. Pass `view.turn` straight to `Scores`; it is already `null` during the peek. Build `ScoreRow`s by joining `view.players` with lobby names by seat.
- **`controller/Peek.tsx`**: props are the `CaboPlayerView`, the legal actions, and `act`. Four large `Card`s. A card is tappable when `{ type: "peek", cardIndex: i }` is among the legal actions. A Done button is enabled when `{ type: "donePeeking" }` is legal. Show `peeksLeft`.
- **`controller/Hand.tsx`**: props are the `CaboPlayerView`. Four small face-down `Card`s and a message: "Waiting for the others" while the phase is still peeking, then "Your turn" or "Waiting for NAME" from `view.turn`.
- The phone screens import types only from `games/cabo/types.ts`.

### Wave 9

- **`games/cabo/index.ts`**: assemble `GameModule<CaboState, CaboAction, CaboPlayerView, CaboHostView>` with `id: "cabo"`, `name: "Cabo"`, min 2, max 4, and `result: () => null` for now. `host/App.tsx` already uses the id `"cabo"`.
- **`host/App.tsx` (update)**: call `useHostSocket<CaboHostView>(GAME_ID)`. Show `Table` when `connection.view` is not null and the lobby exists, otherwise the lobby.
- **`controller/App.tsx` (update)**: call `useControllerSocket<CaboPlayerView, CaboAction>()`. Decide from `phase` FIRST: only when the phase is `"seated"` and `view` is not null show the game. Then `Peek` while `view.phase === "peeking"` and the player is not `donePeeking`, otherwise `Hand`. In every other case show `Join`. `Join` takes `ControllerConnection<unknown, unknown>`, so check the typed connection is assignable or pass only what it needs.
- **`host/styles.css` and `controller/styles.css` (updates)**: rows W9-04 and W9-05. The CSS writer must read the new components for class names. Card classes so far: `card`, `card-up`, `card-down`, `card-large`, `card-selected`, `card-value`, `card-ability`. Score classes: `scores`, `scores-title`, `score-list`, `score-row`, `score-row-turn`, `score-name`, `score-turn`, `score-value`. A face-down card has no children, so its back is drawn entirely in CSS. Palette is in `:root` of each stylesheet and must stay the same in both.

### Wave 10

- **`server/games.ts` (update)**: import the Cabo module and add it to the `modules` array. This is the only server file that names a game.
- Then the full manual check from row W10-01, in the browser and on real phones.
- After Cabo is registered, a room is created with the module's own seat limits and the fallback in `server/config.ts` is no longer used for it.

## Open items

- **Real phones**: the lobby has only been seen in an emulated phone size. Check the QR scan, the firewall prompt, the faint disabled Join button, and that iOS does not zoom when the name field is focused.
- **`controller/socket.ts`**: its stale-state fix passed the type check but was never re-reviewed. It is 209 lines, over the 150 guideline.
- **`host/styles.css`**: 219 lines, over the guideline, and about to grow in wave 9. Consider splitting the table styles into their own file linked from `host/index.html`.
- **Read-only state types**: the builder was offered marking the Cabo state types `readonly` so the compiler enforces "never mutate the input" and has not answered. It gets more awkward after wave 8.
- **Skill search**: the builder installed `find-skills` into `.agents/skills/` (see `skills-lock.json`). Step 1 of `docs/FIRST-PROMPT.md`, searching for useful skills and showing the top matches, has not been done. Install nothing without approval.
- **Lobby stays up after Start until wave 9**: with Cabo unregistered, Start answers "This game is not available yet."
- **What the Wi-Fi can see**: in development mode Bun serves source maps, so anyone on the network can read the source of the two pages. Any device can create rooms, and rooms never expire. Accepted at home; revisit before the coworking space.
- **Known and accepted for version one**: the room code is the only credential for the host role. A game module that throws while building views leaves a half-sent update; the server logs it and tells the sender "not allowed".
