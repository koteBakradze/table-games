# Table Games: Conventions

An AirConsole-style board game platform. One big host screen shows the table; players scan a QR code and their phone becomes a minimal private controller. Everything runs locally on one laptop over the same Wi-Fi. The first game is Low Four, the builder's own card game in the traditional Golf and Cambio family. Later games must also be the builder's own designs or traditional games, never a copy of a published one.

Low Four in short: four face-down cards each, two peeked at the start, then on each turn draw or take the discard and swap it in or discard it, or knock to end the round. Memory is the game: cards stay face down. Built so far: the lobby, the deal, the first peek, turns, the knock and final turns, the reveal, round scores and totals, the game that ends when a total passes 100 (with the one-time drop from exactly 100 to 50) and play again, card abilities (PEEK 7 and 8, SPY 9 and 10, SWAP 11 and 12; decisions in the comment on issue #2), the Exchange (#33), and the rules the owner took over from Cabo (#38: a card from the discard pile goes in face up, a tied knocker is not doubled, a penalty card, the round ends when the draw pile runs out, the lowest round score starts the next round; a knocker with the lowest sum now scores 0), Kamikaze (#30) and the hand limit of 6 (#34); the phone has one Exchange button (one card is a plain swap) instead of Swap and Exchange. Open work is tracked as GitHub issues.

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
| `docs/agents/` | Configuration the engineering skills read: issue tracker, triage labels, domain docs. |
| `docs/adr/` | Architecture decision records, added when a hard-to-reverse decision is made. |

The domain vocabulary lives in `GLOSSARY.md` at the repo root, once a grilling session has created it.

Adding a game means adding one folder under `games/`. `shared/` never names a specific game, and `server/` names one only in the registry file `server/games.ts`.

Build setup: Bun only. The Bun server bundles and serves both React apps itself. No Vite or other bundler. The host page is at `/` and the controller page at `/play?room=ABCD`, both on port 3000.

## Working rules

Work follows the Matt Pocock skills flow. Specs and tickets live in GitHub Issues, not in files in this repo.

1. **Idea to tickets.** A new feature starts with `/grill-with-docs`, which settles the open decisions and records terms in `GLOSSARY.md` and hard-to-reverse decisions in `docs/adr/`. Then `/to-spec` and `/to-tickets` in the same session.
2. **Build one ticket at a time** with `/implement`, in a fresh session per ticket. Small work that needs no spec can be implemented directly.
3. **Build behaviour test-first.** Use Bun's built-in runner (`bun test`); add no other test framework. A test file is named for the behaviour it checks (`knock.test.ts`, `next-round.test.ts`) and sits beside the code it goes through: a game test goes through the assembled game module only, and a server test goes through the real WebSocket. The pure game modules under `games/` and the server's room and view logic are tested; screens are checked by hand in the browser. Acceptance checks are: passing tests, a clean type check, and the server booting.
4. **Review before done.** Finished work gets `/code-review` against these conventions and the ticket.
5. **Contracts change on purpose.** `shared/` holds the message types and the game module interface. They change only through a ticket written for that change, never as a side effect of another ticket.
6. **Small files.** Each file does one thing. A file growing past roughly 150 lines is a sign it should be split; say so rather than pushing on.
7. **Leftovers become issues.** Anything found and not fixed (a bug, an unchecked case, an open decision) is filed as a GitHub issue, not kept in a notes file.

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
- Run the tests: `bun test` (one file: `bun test games/low-four/knock.test.ts`)
- Start the server: `bun run dev`, then open http://localhost:3000 for the host screen. Another port: set `PORT` (`$env:PORT=3001; bun run dev` in PowerShell). Restart it by hand after changing a server file; the pages reload themselves.

## Contracts

`shared/game.ts` and `shared/messages.ts` are the contracts. Read their doc comments before writing anything that sends, receives, or handles a message or implements a game: the comments state behaviour the types cannot enforce (who receives what and when, what each error code means, what a game module must guarantee).

## Checking by hand

- To act as several players in one browser, open the controller on different origins, since each has its own stored token: `localhost`, `127.0.0.1`, `a.localhost`, `b.localhost`, and the laptop's Wi-Fi address (printed in the server's first lines of output).
- `.claude/launch.json` starts the server in the Claude browser pane on port 3000. Stop it before starting the server another way, or the port is taken.
- Phone sizes worth checking: 375x812, 375x550 (browser bars showing) and 320x480. Big screen: 1280x720.

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues on `koteBakradze/table-games`, through the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels, unchanged: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` at the repo root and ADRs in `docs/adr/`, both created only when needed. See `docs/agents/domain.md`.
