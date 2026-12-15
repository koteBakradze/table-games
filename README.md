# Table Games

A local party platform for card and board games. One big screen (a laptop or TV) shows the table, and each player's **phone is their private controller**: scan a QR code, type a name, play. Everything runs on one laptop over the same Wi-Fi. There are no accounts and no cloud.

The first game is **Low Four**, a memory card game for 2 to 4 players.

## Run it locally

### 1. Install Bun

The server runs on [Bun](https://bun.sh) (not Node). Install it once:

- **macOS / Linux:** `curl -fsSL https://bun.sh/install | bash`
- **Windows (PowerShell):** `powershell -c "irm bun.sh/install.ps1 | iex"`, or `winget install Oven-sh.Bun`

Check it worked: `bun --version`. You also need [Git](https://git-scm.com) to download the code.

### 2. Download the code

```bash
git clone https://github.com/koteBakradze/table-games.git
cd table-games
```

No Git? On the GitHub page press **Code → Download ZIP**, unzip it, and open a terminal in the unzipped folder.

### 3. Install and start

```bash
bun install
bun run dev
```

The server prints two addresses:

```
Host screen: http://localhost:3000
Same Wi-Fi address: http://192.168.x.x:3000
```

### 4. Play

1. On the laptop, open **http://localhost:3000**. This is the big screen. It shows a QR code and a room code.
2. Each player scans the QR code with their phone. **The phone must be on the same Wi-Fi as the laptop.**
3. Each player types a name and taps **Join**. The big screen lists them.
4. When at least 2 players have joined, press **Start game** on the big screen.

The pages reload by themselves when you edit a client file. After changing a file in `server/`, `shared/` or `games/`, stop the server (Ctrl+C) and run `bun run dev` again.

### Testing alone, without phones

You can play every seat from one computer: open the big screen at `http://localhost:3000`, then open the phone page in other browser windows using a **different address for each player**, so each gets its own seat:

`http://a.localhost:3000/play?room=ABCD` · `http://b.localhost:3000/play?room=ABCD` · `http://127.0.0.1:3000/play?room=ABCD`

Replace `ABCD` with the room code on the big screen.

### Troubleshooting

- **A phone cannot reach the laptop.** Make sure both are on the same Wi-Fi. Some public or guest Wi-Fi networks block devices from talking to each other (*client isolation*); use your home network or a phone hotspot. A firewall prompt on first start must be allowed.
- **Port 3000 is taken.** Start on another port: `PORT=3001 bun run dev` (macOS / Linux) or `$env:PORT=3001; bun run dev` (Windows PowerShell).
- **The QR code shows the wrong address.** The QR code uses the laptop's Wi-Fi address printed on the second line of the server output. Open the host screen from that address, or type it into the phone.

## Low Four in short

- Each player has **four face-down cards**. At the start of a round everyone looks at two of their own cards. After that the cards stay face down: memory is the game.
- On your turn you **draw** a card or **take the discard**, then press **Exchange** to put it into your hand, or **discard** the drawn card. Mark one card and Exchange is a plain swap. A card taken from the discard pile goes into your hand **face up**. Or you **knock** to end the round: every other player gets one final turn, then all hands are turned over.
- **Exchange with several cards**: mark two or more cards of the same value (5-5, 9-9-9) for the card you hold. A wrong pick turns the picked cards face up and the held card joins your hand; picking three or more wrongly also costs a face-down **penalty card** from the draw pile. A wrong pick that leaves you with **more than 6 cards** ends the round at once, and only you score.
- A round score is the sum of your cards, **lower is better**. A knocker with the lowest sum (a tie counts as lowest) scores **0**; a knocker who does not gets **double**. **Kamikaze**: end a round with exactly two 12s and two 13s and you score 0 while everyone else scores 50.
- The round also ends when the **draw pile runs out**. The player with the lowest round score starts the next round.
- Drawn cards with a word on them have an ability you may use instead of keeping the card: **PEEK** (7, 8) look at one of your own cards, **SPY** (9, 10) look at one card of another player, **SWAP** (11, 12) blind-swap one of your cards with one of another player's.
- The totals add up round after round. When anyone's total goes **above 100** the game ends, and the **lowest total wins**. A total of **exactly 100** drops to 50, once per player per game.

The full vocabulary is in [GLOSSARY.md](GLOSSARY.md).

## Development

```bash
bun run typecheck   # TypeScript, strict mode
bun test            # the whole test suite
bun test games/low-four/scoring.test.ts   # one file
```

**Reading the code?** Start with the **[code map](docs/CODE_MAP.md)**: it says what each folder and file is for, how a message travels from a phone to the game rules and back, and where to add things.

Other documents:

- [CLAUDE.md](CLAUDE.md): the project's conventions and working rules (also read by AI coding agents).
- [GLOSSARY.md](GLOSSARY.md): the game's vocabulary.
- Open work is tracked in [GitHub Issues](https://github.com/koteBakradze/table-games/issues).

## Tech

TypeScript (strict) everywhere. Server: Bun with its built-in WebSocket support. Clients: React, one app for the big screen and one for the phone, both bundled and served by the same Bun server on one port. The server is authoritative: phones send intended actions only, and each client is sent only what it is allowed to see.
