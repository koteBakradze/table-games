# Session Notes

Handoff notes for the next orchestrator session. Read this after `CLAUDE.md` and `docs/SPEC.md`, then open `docs/TASKS.md`.

Last updated: 2026-11-29, at the end of wave 9.

## Where things stand

- **Milestone 1** (lobby with QR join and Start, then deal Low Four and show it on both screens) is 9 of 10 numbered waves done, plus the rename wave 8b. Only row W10-01 is left.
- **Waves 1 to 5, the lobby**: built, reviewed, type check clean, and checked end to end in the browser on the laptop, again after wave 9. The builder has NOT yet confirmed it on real phones.
- **Waves 6 to 9, the game**: built, reviewed, type check clean. The assembled module `lowFour` was run from the command line for 2, 3 and 4 players (deal, two peeks per seat, Done, playing): all 55 checks passed. NOTHING from these waves has been seen in a browser: no game is registered with the server until wave 10, so the table, peek and hand screens and their styles are checked by review and arithmetic only.
- **Wave 8b, the rename**: the game is **Low Four**. See the next section.
- **Git**: waves 1 to 7 are committed as `93543f1` on the branch `claude/lobby-and-cabo-rules` and pushed to `origin`. `main` is still at the first commit and there is no pull request. Waves 8, 8b and 9 and all doc changes since are NOT committed. The folder move is staged (`git mv`); everything else is unstaged.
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

## Environment

- Windows, PowerShell. Bun 1.4.5 was installed with winget, so a shell may not have it on PATH.
  - PowerShell: `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`
  - Git Bash: add `$LOCALAPPDATA/Microsoft/WinGet/Packages/Oven-sh.Bun_Microsoft.Winget.Source_8wekyb3d8bbwe/bun-windows-x64` to `PATH`.
- Node and `npx` are not installed. `bun x tsc` runs the project's TypeScript.
- A throwaway script runs without being saved from Git Bash in the repo root: `bun run - <<'EOF' ... EOF`. Relative imports such as `./games/low-four/index` resolve. It does not type-check.
- `.claude/launch.json` starts the server in the Claude browser pane (configuration name `table-games`, port 3000). Stop it before an integrator boots the server, or the port is taken.
- The laptop's Wi-Fi address was 192.168.0.107 on the day of the session.
- To act as several players in one browser, use different origins, since each has its own storage and so its own token: `localhost`, `127.0.0.1`, `192.168.0.107`. The join form remembers the last name per origin, so clear the field before typing a new one.
- The dev script is plain `bun server/index.ts`. Restart the server by hand after a server file changes. The pages reload themselves.

## What waves 8 and 9 built

- **`games/low-four/setup.ts`**: `MIN_PLAYERS = 2`, `MAX_PLAYERS = 4`, `setup(playerCount, rng)`. Deals one card at a time from the top (last element) of the shuffled pile, then one card to the discard pile. `phase: "peeking"`, `turn: 0`.
- **`games/low-four/index.ts`**: `export const lowFour: GameModule<LowFourState, LowFourAction, LowFourPlayerView, LowFourHostView>`. `result` always returns null for now.
- **`host/Table.tsx`**: `Table(props: { view: LowFourHostView; players: LobbyPlayer[] })`. **`host/App.tsx`** shows it when `connection.view` is not null, otherwise the lobby.
- **`controller/Peek.tsx`**: `Peek(props: { view; legalActions; act })`. **`controller/Hand.tsx`**: `Hand(props: { view; players: LobbyPlayer[] })`. **`controller/App.tsx`** shows the game only when the phase is `"seated"` and a view exists: `Peek` while `view.phase === "peeking"` and `view.donePeeking` is false, otherwise `Hand`. Everything else is `Join`, through the private `forJoin` helper.
- **Stylesheets**: each has the same four card colours in `:root` (`--card-face`, `--card-ink`, `--card-back`, `--card-back-line`) and one new block at the end: `/* Table: the game in progress */` in `host/styles.css`, `/* Game: cards, the peek screen and the hand screen */` in `controller/styles.css`.

## Wave 10

- **`server/games.ts` (update)**: `import { lowFour } from "../games/low-four/index";` and add it to the `modules` array. This is the only server file that names a game.
- After that a room is created with the module's own seat limits, and the fallback in `server/config.ts` is no longer used for it.
- Then the full manual check from row W10-01, in the browser and on real phones. It is also the first look at everything from waves 8 and 9, so expect styling corrections. Things to look at:
  - **Big screen at 1280x720**: the table fits with four players without scrolling. By arithmetic it needs 59.8rem of 62.5 across and 28.3rem of 35.2 down.
  - **Reading distance**: on a 14-inch laptop the names (about 26px) and scores (about 24px) are at the limit from three metres by estimate; card numbers and the status line are comfortable. There is spare height to enlarge text.
  - **A window narrower than 1100px** switches the table to one column.
  - **Phone**: the peek screen fits without scrolling down on a short phone; the four cards are easy to tap; a face-down card that cannot be tapped is dimmed, not broken-looking; the stripes do not show a hairline at the rounded corners.
  - **Refresh mid-game**: the big screen may flash the lobby for an instant before the table, and a phone may flash "Waiting for the host" before its hand.

## Open items

- **Real phones**: the lobby has only been seen in an emulated phone size. Check the QR scan, the firewall prompt, the faint disabled Join button, and that iOS does not zoom when the name field is focused.
- **Stylesheet size**: `host/styles.css` is 470 lines and `controller/styles.css` about 300, against the 150 guideline. The builder was offered a split in the earlier notes and has not answered, so wave 9 followed the approved board. Each new block is self-contained at the end of its file: a split is a cut and paste into a new file plus one `<link>` in the page's `index.html`, which is two new board rows per page.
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
