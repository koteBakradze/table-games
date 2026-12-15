# Code map

Where each piece of logic lives. If you want to know *where do I look to change X*, start here. For how to run the project, see the [README](../README.md).

## The big picture

```
 Phone (controller/)  ──┐                         ┌──  Big screen (host/)
   shows own view        │      WebSocket          │    shows public view
   sends actions         ▼   (typed messages in    ▼
                       server/        shared/)
                    rooms, seats, the game loop
                          │  calls
                          ▼
                    games/low-four/
                 the rules: pure functions
```

Three ideas explain most of the design:

1. **The server is authoritative.** A phone never decides anything. It sends an *intended action* ("swap card 2"); the server checks it against the legal actions, updates the game, and sends every client a fresh **view**.
2. **Views hide secrets.** A client only receives the card values it may see. The functions that build views (`games/low-four/view.ts` and its helpers) are the *only* way game state reaches a client.
3. **Game rules are pure.** Everything under `games/` is plain functions: no network, no screen, no timers, no randomness except what is passed in. That is why the rules are easy to test.

## Folders

| Folder | Job |
|--------|-----|
| [`shared/`](../shared) | The contract between server and clients: the message types and the game-module interface. Imports nothing from the project. |
| [`games/low-four/`](../games/low-four) | Everything specific to Low Four: deck, rules, turns, abilities, scoring, views. Pure. |
| [`server/`](../server) | The Bun server: rooms, connections, the lobby, the generic game loop. Knows no game rules. |
| [`host/`](../host) | The **big screen** React app: lobby with QR code, the table, hands, totals. |
| [`controller/`](../controller) | The **phone** React app: join screen, the player's own cards, buttons for each choice. |
| [`docs/`](.) | This file and the notes the engineering skills read (`docs/agents/`). |

Imports flow one way: `shared/` ← `games/` ← `server/`. The two clients import `shared/` and *types only* from a game. Clients never import from `server/`.

## `shared/`: the contract

| File | What it is |
|------|------------|
| `game.ts` | `GameModule`: the interface every game implements (`setup`, `legalActions`, `apply`, `playerView`, `hostView`, `result`), plus `GameResult`. Its comments state the rules a game must follow. |
| `messages.ts` | Every WebSocket message in both directions, as one typed union, plus the error codes. |

Change these only on purpose: both sides depend on them.

## `games/low-four/`: the rules

Start at **`index.ts`**: it assembles the pieces below into one `GameModule`.

**Setting up and the cards**

| File | Logic |
|------|-------|
| `deck.ts` | Which cards exist (0 to 13), shuffling, which cards carry which ability, and the one place a card face is built. |
| `setup.ts` | Starting a game and dealing a round (four cards each, first discard; the start player is given). |
| `types.ts` | The one entry point for types. It re-exports the three files below and documents the hidden-information rule. |
| `state-types.ts` | The full server-side state (never sent to a client). |
| `action-types.ts` | Every action a player can send, and the public "last move" shapes. |
| `view-types.ts` | What the phone and the big screen are allowed to see. |

**Playing a turn**

| File | Logic |
|------|-------|
| `rules.ts` | `legalActions`: what a seat may do right now. The single source of truth for legality. |
| `actions.ts` | `apply`: checks an action is legal, then runs the matching function below. |
| `turn.ts` | The basic moves: draw, take the discard, swap, discard. A card from the discard pile goes in face up. The draw pile is never refilled. |
| `match.ts` | The **exchange**: two or more cards of the hand for the held card. Right pick: they go to the discard pile and the hand shrinks. Wrong pick: they stay, turned face up for everyone, and the hand grows (plus a penalty card for three or more); past 6 cards the round ends. |
| `exchange-rules.ts` | Which exchanges are legal: every pick of 2 or more cards with every place (a wrong pick is legal too, so the list never gives the answer away). |
| `ability.ts` | Using PEEK, SPY and SWAP. |
| `ability-rules.ts` | Which ability choices are legal at each step. |
| `ability-view.ts` | The one card a PEEK or SPY shows, sent to the player who used it and nobody else. |

**Ending a round and the game**

| File | Logic |
|------|-------|
| `round-end.ts` | Knocking, passing the turn, the final turns, and entering the reveal (adds round scores to totals) after a knock, an empty draw pile or a hand past the limit; records `roundEnd`. |
| `scoring.ts` | Round scores, the knock penalty (a lowest knocker, a tie counts as lowest, scores 0; a beaten knocker is doubled), **Kamikaze**, the **100-point limit** and the one-time **drop from exactly 100 to 50** (`addRound`). |
| `next-round.ts` | Moving from a reveal to the next deal; carries totals over and picks the start player (lowest round score). |
| `result.ts` | Is the game over (a total above 100)? Who won? |
| `ranking.ts` | The final order, lowest total first, highest last. |

**What clients see**

| File | Logic |
|------|-------|
| `view.ts` | `playerView` and `hostView`: turn the full state into what one phone or the big screen may see. |
| `public-view.ts` | The public parts of those views: each player's cards lying face up (`shown`), the held card when it came from the discard pile (`heldFace`), the last move. |
| `reveal-view.ts` | The hands and round scores, shown only during a reveal. |

**Tests** sit next to the code as `*.test.ts` and go through the assembled module. `test-helpers.ts` builds hand-made states (a fixed hand, a table about to reveal). Look at `ability.test.ts`, `limit.test.ts` or `scoring.test.ts` for the style.

## `server/`: rooms and the game loop

| File | Logic |
|------|-------|
| `index.ts` | Entry point (`bun run dev`): starts the server and prints the addresses. |
| `serve.ts` | Serves the two pages and accepts WebSocket connections. |
| `parse.ts` | Validates every incoming message. Clients are untrusted. |
| `route.ts` | Sends each parsed message to its handler. No logic of its own. |
| `lobby.ts` | Create or resume a room, join, rejoin, remove a seat, disconnects. |
| `rooms.ts` | The in-memory store: rooms, seats, tokens, names. |
| `connections.ts` | Which socket belongs to which room and role; sending typed messages. |
| `play.ts` | **The generic game loop**: start a game, apply an action, send each client its own view, announce the end, and take the room back to the lobby (`changePlayers`). Knows no specific game. |
| `games.ts` | **The registry** of games. The only place the server names Low Four. |
| `errors.ts` | Turns an error code into the message a client receives. |
| `address.ts`, `port.ts`, `config.ts`, `equal.ts` | The Wi-Fi address for the QR code, the port (`PORT` variable), seat limits, deep equality. |
| `test-*.ts`, `*.test.ts` | Tests that talk to a real server over a WebSocket. |

## `host/`: the big screen

| File | Logic |
|------|-------|
| `main.tsx`, `index.html` | Browser entry. |
| `App.tsx` | Chooses the lobby or the table. |
| `socket.ts` | The big screen's WebSocket; exposes the lobby, the latest view and the result. |
| `Lobby.tsx`, `QrCode.tsx` | The join QR code, room code, seat list (with Remove) and Start. |
| `Table.tsx` | The table once a game has started: heading, piles, hands, totals. |
| `Hands.tsx`, `Card.tsx` | Every player's cards: face down, except cards turned face up by a wrong exchange, and every card in the reveal. |
| `Scores.tsx` | Totals, round scores, the final ranking with Winner / Lost marks. |
| `MoveLine.tsx`, `roundEndWords.ts` | The "what just happened" line (never shows a hidden card); in the reveal, how the round ended. |
| `winnersLine.ts`, `names.ts` | Small text helpers. |
| `*.css` | Styles, split by screen: `styles.css`, `turn.css`, `knock.css`, `round.css`, `game-over.css`. |

## `controller/`: the phone

| File | Logic |
|------|-------|
| `main.tsx`, `index.html` | Browser entry. |
| `App.tsx` | Chooses which screen to show from the server's view. |
| `socket.ts`, `token.ts` | The WebSocket, and the random token kept on the phone so a refresh rejoins the same seat. |
| `Join.tsx` | Name form and the waiting screen. |
| `Peek.tsx` | The first peek at two of your cards. |
| `Hand.tsx`, `TurnStart.tsx` | Your cards, and the start of your turn (Draw / Take / Knock). |
| `HeldCard.tsx` | You drew a card: Exchange, discard it, or use its ability. |
| `Exchange.tsx`, `ExchangePick.tsx`, `ExchangePlace.tsx`, `exchangeChoice.ts`, `pickGrid.ts` | The one Exchange button: mark one or more cards (one is a plain swap, sent at once), for two or more then tap the place for the held card. `exchangeChoice.ts` decides which of the two Exchange does. `pickGrid.ts` picks the grid class for a hand that has grown or shrunk. |
| `KnockConfirm.tsx` | The second tap that confirms a knock. |
| `Turn.tsx` | Chooses which of the turn screens above is showing. |
| `AbilityTurn.tsx`, `CardPicker.tsx`, `PlayerPicker.tsx`, `AbilitySeen.tsx` | The ability screens: pick a card, pick a player, see what you looked at. |
| `Reveal.tsx` | The end of a round or of the game: your hand, score, total and place. |
| `Settle.tsx` | A wrapper that ignores a tap right after a screen appears, so a double tap cannot do two things. |
| `Card.tsx`, `names.ts`, `knockLine.ts`, `roundEndLine.ts`, `resultLine.ts` | The card, and small text helpers. |
| `*.css` | Styles, split like the host. |

## How one move travels

Example: a player marks one card and taps **Exchange**.

1. `controller/ExchangePick.tsx` sends `{ type: "action", action: { type: "swap", cardIndex: 2 } }` through `controller/socket.ts`.
2. `server/parse.ts` validates the message, `server/route.ts` hands it on, `server/play.ts` receives it.
3. `play.ts` calls the game's `apply` (`games/low-four/actions.ts`). `apply` checks the action against `rules.ts`, then `turn.ts` performs it.
4. `play.ts` asks `view.ts` for each phone's view and for the big screen's view, and sends each one only its own.
5. `controller/App.tsx` and `host/Table.tsx` re-render from the new views.

## Where do I change...?

| I want to... | Look at |
|--------------|---------|
| Change a scoring rule or the 100-point limit | `games/low-four/scoring.ts`, `result.ts`; tests in `scoring.test.ts`, `limit.test.ts` |
| Change what an ability does | `ability.ts`, `ability-rules.ts`; which card has which ability: `deck.ts` (`abilityOf`) |
| Add a new action a player can take | `action-types.ts`, `rules.ts`, `actions.ts`, then a phone screen in `controller/` |
| Change what a player is allowed to see | `view.ts`, `view-types.ts`, and the "five places" rule in `types.ts` |
| Change the look of the big screen or the phone | the `*.css` files and the matching `.tsx` in `host/` or `controller/` |
| Add a new message between phone and server | `shared/messages.ts`, `server/parse.ts`, `server/route.ts` |
| **Add a completely new game** | a new folder `games/<name>/` implementing `GameModule` from `shared/game.ts`; register it in `server/games.ts`; add its screens to `host/` and `controller/` |

## Conventions worth knowing

The full list is in [CLAUDE.md](../CLAUDE.md). The short version: TypeScript strict, no `any`, named exports, one job per file (around 150 lines is the signal to split), tests next to the code, and card values never leave the server except through the view functions.
