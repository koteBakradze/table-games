# Task Board

One line per task: one file, one owner, one acceptance check. Wave one defines the shared contracts (message types and the game module interface) before any other work starts.

**Status: approved. Waves 1 to 7 are done; wave 8 is next. Each wave starts only when the builder says so. See `docs/NOTES.md` for the handoff notes.**

## Milestone 1: lobby with QR join and Start, then deal Cabo and show it on both screens

### Decisions from the interview

- **Players**: 2 to 4. Start is disabled below 2. A fifth phone is told the room is full.
- **Seats**: assigned in join order. Turn order follows seat order.
- **First peek**: the phone shows four face-down cards, the player taps any two, they turn face up, and Done turns them back down. The big screen shows who is still peeking.
- **Reconnection**: in this milestone. The phone keeps a token in its storage and the server maps it back to the same seat, in the lobby and after the deal.
- **Build**: Bun only. The Bun server bundles and serves both React apps from one port. No Vite.
- **End point**: once everyone has pressed Done, the big screen shows the draw pile with its count, one face-up discard card, every hand face down, scores at zero, and whose turn it is. Phones show four small face-down cards and a waiting or "your turn" message. No turn can be taken yet.

### Defaults chosen by the orchestrator (say so if any is wrong)

- Host page at `/`, controller page at `/play?room=ABCD`, both on port 3000.
- Deck: 52 cards valued 0 to 13. Two 0s, two 13s, four of each value 1 to 12. Ability words printed on the card: 7 and 8 peek, 9 and 10 spy, 11 and 12 swap. Abilities do nothing yet.
- Game actions in this milestone: `peek` (card index) and `donePeeking`. Nothing else is legal.
- QR codes come from the `qrcode` npm package. It is the only dependency besides React and TypeScript.
- Three files are deliberately touched twice (`server/games.ts`, `host/App.tsx`, `controller/App.tsx`) so the lobby can be played and checked before any Cabo code exists. The second visit is its own task in a later wave, so no two workers ever share a file within a wave.

### Decisions made while freezing the contracts in wave 1

These came out of the wave 1 reviews and are written into the doc comments of `shared/messages.ts` and `shared/game.ts`. Later briefs must carry them.

- A `join` with a token the room already knows is treated as a rejoin at any time. Before the start the new name replaces the old one; after the start the name is ignored.
- A phone sends `rejoin` by itself on page load when it has a stored token. `notSeated` means the token is unknown and the phone shows the join form.
- Views are sent right after the start, after every state change, and at once when a host or phone attaches to a game already in progress.
- The room code is the only credential for the host role. Anyone on the network who knows it could attach as host. Accepted for version one on a home network.
- The server checks the player count against the module's limits before calling `setup`, accepts an action only if it deeply equals a legal one, sends views unmodified, and never puts a token or private information in an error message.
- A game's `legalActions` returns an empty list for everyone once the game has a result.

### Carried into wave 5 from the wave 3 reviews

- `server/index.ts` refuses create, resume, join and rejoin from a socket that is already attached to a room (`notAllowed`). Clients open a fresh socket to reconnect, so this only blocks hand-crafted clients hopping between rooms.
- `server/index.ts` calls `sendCurrentView` after a resume, join or rejoin, so a client attaching mid-game gets its view at once.
- `server/index.ts` wraps message handling in try/catch and logs the error on the server only. A game module that throws must never have its error text sent to a client.
- Screens decide what to show from the phone hook's `phase` first, not from whether a view exists.

### Decisions made while freezing the Cabo types in wave 6

- Cards have no ids, only a value from 0 to 13. An id would let a client follow a face-down card after seeing it once.
- A view shows a face only where that client may see the card. Face down is the absence of a face (`null`).
- Views give `turn` as a seat or `null`. It is `null` during the first peek, so no screen marks a turn before turns exist.
- Done is legal only after exactly two cards have been peeked.
- One helper in `games/cabo/deck.ts` builds every card face, so a value and its ability word can never disagree.
- The two stylesheets need a second visit for the table, cards and peek screen. Those are rows W9-04 and W9-05.

### Checkpoints for the builder

- **After wave 5**: the lobby works end to end on real phones. Read every file, then try it before wave 6 starts.
- **After wave 10**: the full milestone works. Deal, peek, and the table are visible on the big screen and the phones.

## Board

Status values: `todo`, `doing`, `review`, `done`, `blocked`.

| ID | File path | Acceptance check | Wave | Status |
|----|-----------|------------------|------|--------|
| W1-01 | `package.json` | `bun install` succeeds and the `dev` and `typecheck` scripts exist. | 1 | done |
| W1-02 | `tsconfig.json` | `bun run typecheck` runs in strict mode and reports no errors. | 1 | done |
| W1-03 | `shared/messages.ts` | Type check is clean and every message the lobby and the game need (create room, join with token, start, action, lobby update, view update, error) is in one of the two unions. | 1 | done |
| W1-04 | `shared/game.ts` | Type check is clean and the interface has setup, legal actions, apply, player view, host view, and result, with no network or UI types in it. | 1 | done |
| W2-01 | `server/rooms.ts` | Type check is clean; by reading, a known token gets its old seat back and a fifth player is refused. | 2 | done |
| W2-02 | `server/address.ts` | Type check is clean and it returns the laptop's local IPv4 address, not 127.0.0.1. | 2 | done |
| W2-03 | `server/connections.ts` | Type check is clean; by reading, a message for one player can only reach that player's socket. | 2 | done |
| W2-04 | `server/games.ts` | Type check is clean and it exports an empty registry of game modules keyed by game id. | 2 | done |
| W2-05 | `controller/token.ts` | Type check is clean; calling it twice in the same browser returns the same token. | 2 | done |
| W2-06 | `host/QrCode.tsx` | Type check is clean and the component takes a URL and renders a QR code image for it. | 2 | done |
| W2-07 | `shared/messages.ts` (update) | Type check is clean and `CLOSE_REPLACED` (4001) is exported, with every earlier export unchanged; `server/connections.ts` closes a replaced socket with it. | 2 | done |
| W3-01 | `server/lobby.ts` | Type check is clean; by reading, create, join and rejoin each send a lobby update to the host and to every phone in the room. | 3 | done |
| W3-02 | `server/play.ts` | Type check is clean; by reading, start is refused with fewer than 2 players or an unknown game id, and each player is sent only their own view. | 3 | done |
| W3-03 | `host/socket.ts` | Type check is clean and the hook exposes the latest lobby, the latest host view, and a function to send Start. | 3 | done |
| W3-04 | `controller/socket.ts` | Type check is clean and the hook joins with the stored token and exposes the seat, the latest player view, and a send function. | 3 | done |
| W3-05 | `host/Lobby.tsx` | Type check is clean and it shows the room code, the QR code, the seated names, and a Start button that is disabled below 2 players. | 3 | done |
| W3-06 | `controller/Join.tsx` | Type check is clean and it shows a name field and a Join button, then the seat number once joined. | 3 | done |
| W3-07 | `server/config.ts` | Type check is clean and it exports the port and the fallback seat limits. | 3 | done |
| W3-08 | `server/errors.ts` | Type check is clean and every error code has fixed text that contains nothing from a request. | 3 | done |
| W3-09 | `server/parse.ts` | Type check is clean; by reading, a join with an empty token, a non-JSON string, and an unknown type each return null. | 3 | done |
| W4-01 | `host/App.tsx` | Type check is clean and it renders the lobby from the host socket hook. | 4 | done |
| W4-02 | `controller/App.tsx` | Type check is clean and it renders the join screen from the controller socket hook. | 4 | done |
| W4-03 | `host/styles.css` | Opened on the laptop, the lobby text is readable from across a room. | 4 | done |
| W4-04 | `controller/styles.css` | Opened on a phone, the name field and Join button are thumb sized and nothing scrolls sideways. | 4 | done |
| W5-01 | `host/main.tsx` | Type check is clean and it mounts the host App into the page. | 5 | done |
| W5-02 | `host/index.html` | Opening `/` on the laptop shows the host lobby. | 5 | done |
| W5-03 | `controller/main.tsx` | Type check is clean and it mounts the controller App into the page. | 5 | done |
| W5-04 | `controller/index.html` | Opening `/play?room=ABCD` on a phone shows the join screen. | 5 | done |
| W5-05 | `server/index.ts` | `bun run dev` boots, prints the local network address, and: scanning the QR code seats a phone by name on the big screen, refreshing the phone keeps its seat, and a fifth phone is refused. | 5 | done |
| W6-01 | `games/cabo/types.ts` | Type check is clean and the player view type has no field that could carry another player's card values. | 6 | done |
| W6-02 | `host/Card.tsx` | Type check is clean and it draws a card face down, or face up with its number and ability word. | 6 | done |
| W6-03 | `controller/Card.tsx` | Type check is clean and it draws a small or enlarged card, face down or face up, and reports taps. | 6 | done |
| W6-04 | `host/Scores.tsx` | Type check is clean and it lists each player's name and score and marks whose turn it is. | 6 | done |
| W7-01 | `games/cabo/deck.ts` | Type check is clean; by reading, the deck has 52 cards with the counts above and the shuffle takes its randomness as an argument. | 7 | done |
| W7-02 | `games/cabo/rules.ts` | Type check is clean; by reading, a player may peek only while peeking, only at their own cards, and at most two. | 7 | done |
| W7-03 | `games/cabo/actions.ts` | Type check is clean; by reading, it returns a new state without changing the old one and the phase moves to playing once everyone is done peeking. | 7 | done |
| W7-04 | `games/cabo/view.ts` | Type check is clean; by reading, a player view holds values only for that player's currently peeked cards and the host view holds no hand values at all. | 7 | done |
| W8-01 | `games/cabo/setup.ts` | Type check is clean; by reading, each player gets four cards, one card starts the discard pile, and seat one has the first turn. | 8 | todo |
| W8-02 | `host/Table.tsx` | Type check is clean and it lays out the draw pile with its count, the discard card, every hand face down, the scores, and who is still peeking. | 8 | todo |
| W8-03 | `controller/Peek.tsx` | Type check is clean and it shows four enlarged cards, lets two be tapped face up, and has a Done button. | 8 | todo |
| W8-04 | `controller/Hand.tsx` | Type check is clean and it shows four small face-down cards with a waiting or "your turn" message. | 8 | todo |
| W9-01 | `games/cabo/index.ts` | Type check is clean and the exported module satisfies the game module interface from `shared/game.ts`. | 9 | todo |
| W9-02 | `host/App.tsx` (update) | Type check is clean and it shows the table instead of the lobby once a host view arrives. | 9 | todo |
| W9-03 | `controller/App.tsx` (update) | Type check is clean and it shows the peek screen while peeking and the hand afterwards. | 9 | todo |
| W9-04 | `host/styles.css` (update) | Opened on the laptop, the table, cards and scores are readable from across a room and fit a 1280x720 screen. | 9 | todo |
| W9-05 | `controller/styles.css` (update) | Opened on a phone, the four cards are easy to tap in the peek screen and nothing scrolls sideways. | 9 | todo |
| W10-01 | `server/games.ts` (update) | With two phones: Start deals, each phone can peek at exactly two of its own cards, and after both press Done the big screen shows the piles, face-down hands, zero scores, and the turn marker; refreshing a phone mid-game returns it to its hand. | 10 | todo |

## After each wave

1. The reviewer checks every file from the wave against its brief.
2. The integrator runs the type check, and from wave 5 onward boots the server.
3. The builder reads every file before the next wave starts.
