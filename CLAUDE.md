# Table Games: Conventions

An AirConsole-style board game platform. One big host screen shows the table; players scan a QR code and their phone becomes a minimal private controller. Everything runs locally on one laptop over the same Wi-Fi. The first game is Low Four, the builder's own card game in the traditional Golf and Cambio family. Full background is in `docs/SPEC.md`; where the "Grill Session Answers" section disagrees with earlier sections, the grill answers win.

## Stack

- TypeScript everywhere, strict mode.
- Server: Bun, using Bun's built-in WebSocket support (`Bun.serve` with a `websocket` handler). No `ws`, no socket.io, no Express.
- Clients: React, one app for the host screen and one for the phone controller, both served by the same Bun server on the same port.
- The server binds to all network interfaces (`0.0.0.0`), not just localhost, so phones on the Wi-Fi can reach it.

## Repository structure

Each folder has one job. Each file does one thing.

| Folder | Job |
|--------|-----|
| `server/` | The Bun server: rooms, connections and reconnection, the game loop, sending each player only their own view. |
| `host/` | The big screen React app: lobby and QR code, table layout, card display, score display. |
| `controller/` | The phone React app: joining, the small hand of cards, the enlarged card picker, action buttons. |
| `shared/` | The typed messages and the game module interface. Every other folder imports from here. |
| `games/low-four/` | Low Four only: deck, setup, rules and legal actions, turn actions, card abilities, scoring, per-player view. |
| `docs/` | `SPEC.md`, the `TASKS.md` board, and `NOTES.md` (handoff notes between sessions). |

Adding a game means adding one folder under `games/`. `shared/` never names a specific game, and `server/` names one only in the registry file `server/games.ts`.

Build setup: Bun only. The Bun server bundles and serves both React apps itself. No Vite or other bundler. The host page is at `/` and the controller page at `/play?room=ABCD`, both on port 3000.

## Working rules

1. **One task, one file, one owner.** A worker writes exactly the one file named in its brief. Two workers never edit the same file. If a worker thinks another file needs changing, it says so in its report and does not touch it.
2. **Contracts first, then frozen.** `shared/` holds the message types and the game module interface. Once a wave has built against them, they change only through a new task on the board, never as a side effect of another task.
3. **Small files.** If a file is growing past roughly 150 lines, that is a sign the task should have been two tasks. Report it rather than pushing on.
4. **Build behaviour test-first.** Use Bun's built-in runner (`bun test`); add no other test framework. A test file sits next to the file it covers as `<name>.test.ts`. Start with the pure game modules under `games/`, then the server's room and view logic. Screens are still checked by hand in the browser. Acceptance checks are: passing tests, a clean type check, and the server booting.
5. **Waves.** Tasks in the same wave run in parallel. A wave starts only after the previous wave's checks pass.
6. **Failures go back to the orchestrator**, which writes a sharper brief and retries. Workers do not wander outside their brief to fix things.
7. **The orchestrator does not write feature code.** It plans, briefs, delegates, and keeps `docs/TASKS.md` current.

## Code conventions

- **The server is authoritative.** Clients send intended actions only. The server validates, updates state, and sends each client only the view it is allowed to see. Hidden information (face-down card values) must never be sent to a client that may not see it, not even in a field the UI ignores.
- **Game modules are pure.** Files under `games/` export pure functions: no network, no UI, no timers, no I/O, no mutation of the input state. Randomness comes in as an argument so setup stays a pure function.
- **Messages are a discriminated union** on a `type` field, defined once in `shared/` and imported by both sides. No hand-written duplicate message shapes anywhere else.
- **Imports flow one way**: `shared/` imports nothing from the project; `games/` imports only `shared/`; `server/`, `host/`, and `controller/` import `shared/` (and the server imports `games/`). The clients may import types only (`import type`) from a game's `types.ts`. Clients never import from `server/`.
- Named exports only. No default exports except where React or the bundler requires one.
- No `any`. Use `unknown` and narrow it.
- Players are identified by a token stored on their phone, so a refresh or a locked phone rejoins the same seat.
- Look and feel: plain cards with a number and, where relevant, the ability word. Simple colours. No animations yet. No licensed artwork.

## Non-goals for version one

Accounts or login, matchmaking, bots, licensed art, cloud deployment, working around Wi-Fi client isolation.

## Commands

- Install dependencies: `bun install`
- Type check: `bun run typecheck`
- Run the tests: `bun test` (one file: `bun test games/low-four/turn.test.ts`)
- Start the server: `bun run dev`, then open http://localhost:3000 for the host screen. Restart it by hand after changing a server file; the pages reload themselves.

## Frozen contracts

`shared/game.ts` and `shared/messages.ts` are frozen as of wave 1. Read their doc comments before writing anything that sends, receives, or handles a message or implements a game: the comments state behaviour the types cannot enforce (who receives what and when, what each error code means, what a game module must guarantee).

## Task board

`docs/TASKS.md` has one line per task: id, file path, one-sentence acceptance check, wave, status. Nothing is built until the board is approved by the builder.

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues on `koteBakradze/table-games`, through the `gh` CLI. `docs/TASKS.md` stays the wave board for one-file build tasks. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels, unchanged: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` at the repo root and ADRs in `docs/adr/`, both created only when needed. See `docs/agents/domain.md`.
