# Task Board

One line per task: one file, one owner, one acceptance check. Wave one defines the shared contracts (message types and the game module interface) before any other work starts.

**Status: milestone 1 is approved and built. Waves 1 to 10 are done and checked in the browser on the laptop; the builder's check on real phones is still open. Milestone 2 (waves 11 to 14) was approved by the builder on 2026-11-29. Waves 11 to 14 are done: milestone 2 is built, and a full turn was played in the browser on the laptop with two players and looked at with four. The builder has not yet read the four wave 14 files or tried it on real phones, and no later milestone is planned. On 2026-11-30 the builder asked for one fix task from the wave 14 check: wave 15, one row, is `todo` and waits for the builder to read its section below and say "Run wave 15". See `docs/NOTES.md` for the handoff notes and the design behind the rows.**

## Milestone 1: lobby with QR join and Start, then deal Low Four and show it on both screens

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
- Three files are deliberately touched twice (`server/games.ts`, `host/App.tsx`, `controller/App.tsx`) so the lobby can be played and checked before any Low Four code exists. The second visit is its own task in a later wave, so no two workers ever share a file within a wave.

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

### Decisions made while freezing the Low Four types in wave 6

- Cards have no ids, only a value from 0 to 13. An id would let a client follow a face-down card after seeing it once.
- A view shows a face only where that client may see the card. Face down is the absence of a face (`null`).
- Views give `turn` as a seat or `null`. It is `null` during the first peek, so no screen marks a turn before turns exist.
- Done is legal only after exactly two cards have been peeked.
- One helper in `games/low-four/deck.ts` builds every card face, so a value and its ability word can never disagree.
- The two stylesheets need a second visit for the table, cards and peek screen. Those are rows W9-04 and W9-05.

### Carried into wave 9 from the wave 8 reviews

- `Table` and `Hand` each take the lobby's players as a second prop (`players: LobbyPlayer[]`), because names live in the lobby and not in a game view. The two `App.tsx` updates pass `connection.lobby.players`.
- The phone shows `Peek` only while `view.phase === "peeking"` and `view.donePeeking` is false, and `Hand` in every other case with a view. Shown to a player who is already done, `Peek` is a dead end; shown to a player who is still peeking, `Hand` has the wrong message.
- A quick second tap on a card can send a `peek` the server refuses with `illegalAction` before the next view arrives. The phone must not treat that error as fatal.
- `Peek` and `Hand` decide nothing about the rules. A card or Done is enabled only when the server lists that action, and a face is shown only where the view holds one.

### Renamed to Low Four before wave 9

- Through wave 8 the game carried the name of a published card game. The orchestrator cannot build a copy of one, so the builder renamed it to **Low Four** and kept the rules, which come from the traditional Golf and Cambio family.
- Folder `games/low-four/`, game id `"low-four"`, display name "Low Four", type names starting `LowFour`.
- Wave 8b is the rename: names only, no logic. The folder was moved with `git mv`; each file's names were changed by its own writer. Every file was then compared with a mechanical find-and-replace of its pre-rename copy and matched exactly.
- This board and the other docs now use the new name throughout, including in rows that were done under the old one.
- A later milestone needs a word for ending the round. The docs say "calling the last round" until the builder picks one.

### Carried into wave 10 from the wave 9 reviews

- The module is exported as `lowFour` from `games/low-four/index.ts`. `server/games.ts` imports it and adds it to its `modules` array; the compiler has already confirmed it is assignable to `AnyGameModule`.
- The phone's game screens show no error text. A refused game action (a quick second tap) is also kept off the join screen while a game view is held; `controller/App.tsx` does this in its private `forJoin` helper.
- A phone whose socket drops mid-game shows "Connecting…" until it has rejoined, then returns to its screen.
- Wave 9 could not be seen in a browser, because no game is registered until wave 10. Rows W9-02 to W9-05 passed by review, arithmetic and the type check; their on-screen checks are part of the W10-01 manual check.
- Corrected after review: the peek cards are sized from 40% of the screen height (42% overflowed the shortest phones by 6px); a double tap on a card that has just turned face up no longer zooms the page; the table has more room under the "Connection lost" banner, switches to one column below 1100px wide instead of scrolling sideways, and has larger ability words, a larger turn badge and a visible empty-pile outline.

### From the wave 10 review and manual check

- W10-01 was checked in the browser on the laptop with two players on two origins, at 1280x720 for the big screen and 375x812 for the phones. Every part of its acceptance check passed. It has not been run on real phones or with three or four players in a browser.
- Also seen working: a refresh in the middle of the peek keeps the two face-up cards; a double tap on a card peeks one card and shows no error; a refresh of the big screen mid-game returns to the table; a 1000px wide window shows the table in one column with no sideways scroll.
- The review found nothing to fix in `server/games.ts`. What it noticed in other files is listed under "Open items" in `docs/NOTES.md`; the one that matters for play is that a seat nobody is holding any more is still dealt in and can stall the peek.

### Checkpoints for the builder

- **After wave 5**: the lobby works end to end on real phones. Read every file, then try it before wave 6 starts.
- **After wave 10**: the full milestone works. Deal, peek, and the table are visible on the big screen and the phones.

## Milestone 2: one full turn in Low Four

**Proposed and approved by the builder on 2026-11-29.**

The player whose turn it is takes a card, then swaps it into their hand or discards it, and the turn passes to the next seat. This is step 3 of "Build Order for Low Four" in `docs/SPEC.md`. Card abilities (step 4) and calling the last round with scoring (step 5) are not part of it.

### Decisions from the builder

- **Taking a card**: a turn starts by taking either the face-down top of the draw pile or the face-up top of the discard pile.
- **A card taken from the discard pile must be swapped into the hand.** It cannot go straight back.
- **Away players**: not handled in this milestone. The table waits for the missing player, who can rejoin the same seat. A fix for seats nobody holds is its own later milestone.
- **Styles**: new rules go in two new files, `host/turn.css` and `controller/turn.css`, each linked from its page. The two old stylesheets are not edited.

### Defaults chosen by the orchestrator (say so if any is wrong)

- A card drawn from the draw pile may be swapped with one of the player's four cards, or discarded. A swap puts the replaced card face up on the discard pile and the taken card face down in its place.
- The player never looks at the card they are about to replace. They see it only once it lands on the discard pile, as everyone does.
- After a swap or a discard the turn passes to the next seat, and from the last seat back to the first. Nothing ends the game yet: play goes round until the server is stopped.
- Abilities still do nothing. Discarding a 7 to 12 has no effect.
- When the last card of the draw pile is taken, the discard pile except its top card is shuffled into a new draw pile at once.
- Only the drawer sees a card drawn from the draw pile. The big screen and the other phones learn only that the turn player holds a card and which pile it came from.
- The big screen gets a third slot beside the piles, "Held". It shows a face-down card while the turn player holds one, also when the card came from the discard pile.
- The big screen says in words what just happened, under the turn heading, and keeps the line until the next move: "Ana drew a card", "Ana took the discard", "Ana swapped card 2 for the drawn card", "Ana swapped card 2 for the discard", "Ana discarded the drawn card". Phones do not show this line.
- Phone, on your turn: the four small cards, "Your turn", and two buttons, "Draw a card" and "Take the 5" (the value on the discard pile).
- Phone, after drawing: the drawn card large and face up, the four own cards small, and Swap and Discard buttons.
- Phone, choosing the card to replace: the four own cards grow, a tap marks one, and a Swap button confirms it. After drawing there is a Back button. After taking the discard there is no Back and no Discard.
- **The confirm step is the architect's addition.** Without it, a stray second tap on "Take the 5" could land on a card of the picker and swap it, with no undo. The alternative is "a tap swaps at once"; only row W12-04 would change.
- Refreshing a phone mid-turn returns it to the held card.

### How the waves fit together

- No change to `shared/` or `server/`. The `action` message and the game loop already carry any game action, and `apply` already receives the randomness the reshuffle needs.
- Wave 11 has five files because they must change together for a clean type check: a new state field breaks `setup.ts`, new view fields break `view.ts`, and new action types break `actions.ts`. The new file `turn.ts` keeps `actions.ts` small. Each writer gets the new types pasted into its brief. After wave 11 the game still behaves exactly as in milestone 1.
- Wave 12 turns the rules on. Phones cannot take a turn until wave 14, so the rules are checked by reading and by a throwaway script that plays turns through the module, including the reshuffle.
- Wave 13 adds the parent of the phone's turn screens, the big screen's move line and both stylesheets, none of them linked yet. Wave 14 is wiring only, and its last row is the manual check of the whole milestone.
- `controller/Hand.tsx` is not edited. Its "Your turn" line can no longer be reached once the turn player is sent to the turn screens.

### Planned by arithmetic, first seen in wave 14

- Two stylesheet links in one page. The repo has never had that, so Bun's bundling of both is unproven until rows W14-02 and W14-03.
- The big screen at 1280x720 with four players: 30.2rem of 35.2 down and 59.8rem of 62.5 across. No four-player table has been seen in a browser yet.
- The phone's turn screens at 375x812 and at 320x480: the tallest needs 39.7rem of 45.1 and 25.2rem of 26.7.
- Text widths: "Discard" and "43 cards" must stay narrower than a card for the piles to fit their column, and "Replace which card?" must stay on one line at 320px.

### From the wave 11 reviews and checks

- All five files passed review with small remarks only: no bug and no mismatch with the contract.
- Corrected after review:
  - `view.ts` now rebuilds the public move field by field (`publicMove`) instead of copying the state's object, so nothing but the named fields can ever reach the big screen. `holding` is also null outside the playing phase, like the turn itself.
  - Three comments in `types.ts` that still said "in this milestone" were brought up to date.
  - Two comments about the reshuffle, in `turn.ts` and `actions.ts`, now say that the top discard stays where it is.
- **For the builder to decide**: `games/low-four/types.ts` is 179 lines, over the 150 guideline. About 100 of them are comments and 63 are declarations. Splitting it would run against the rule that the screens import types from this one file, so the choice is to leave it or to shorten comments.
- Checked: the type check is clean; the server boots and serves both pages; a throwaway script ran the four moves and the two views (28 checks on frozen states, including the reshuffle and "the other phone gets no held card"); and a two-player game in the browser still deals, peeks and reaches "Ana's turn" exactly as in milestone 1, with no console errors.
- Carried into wave 12: `rules.ts` is the ONLY guard that a turn move comes from the seat whose turn it is, and only in the playing phase. `turn.ts` checks neither, by design. It must also list one swap per hand position, because `actions.ts` matches a swap by its position.
- Not reachable today, noted for later milestones: the draw pile is refilled only at the moment it empties. If hands could ever grow or cards leave play, it could empty with nothing under the top discard and stay empty.

### From the wave 12 reviews and checks

- All four files passed review: no bug and no mismatch with the briefs. Three comments were reworded afterwards, one each in `rules.ts`, `HeldCard.tsx` and `Replace.tsx`. No code changed after review.
- The rules of a turn are now on. The server accepts draw, take the discard, swap and discard, from the seat whose turn it is and from nobody else. The phones still show only "Your turn": their turn screens exist but are not wired in until wave 14.
- Checked:
  - The type check is clean; the server boots and serves both pages.
  - A throwaway script played 12,000 random legal moves through the game module for 2, 3 and 4 players. After every move there were 52 cards, only the turn seat had any legal action, an out-of-turn move was refused, no other seat's view held the held card, and every hand stayed face down. The draw pile refilled 23 to 28 times per game. During the first peek no turn action was ever offered or accepted.
  - A second throwaway script drove the running server over its WebSocket as a host and two phones: draw then discard, take the discard then swap. All 20 checks passed, among them that every message the other phone received had `held: null`, that the big screen got only the pile name and the move, and that discarding a card taken from the discard pile is refused.
- Carried into wave 13: the picker's "one stray tap can never swap" rests on `Replace` starting fresh each time. `Turn.tsx` must render the three screens as different components in one place, so a mark can never carry over from one held card to the next. The reviewer of `Turn.tsx` is asked to confirm it.
- To watch in the wave 14 manual check: the second tap of a double tap on "Take the 5", or on Swap after drawing, lands on a card of the picker and marks it. Nothing is sent, but Swap is then enabled, and the ring on the card is the only sign that one is already marked.
- For the milestone that ends a game: `rules.ts` must then return no action for anyone once the game has a result. Today `result` is always null, so the rule holds.

### From the wave 13 reviews and checks

- Three files passed review. The fourth, `host/MoveLine.tsx`, failed on one point: its empty line was written as an invisible character where the brief asked for a visible escape sequence. It was rewritten, and a comparison with a kept copy shows only that one line changed.
- Corrected after review:
  - The outline of the empty Held slot in `host/turn.css` uses `--muted` instead of `--line`. Both the writer and the reviewer worked out that `--line` would be close to invisible from across a room (contrast about 1.5 to 1). It is still dotted, so it reads quieter than the dashes of an empty pile.
  - Comments were made exact in `controller/Turn.tsx`, `host/turn.css` and `controller/turn.css`. No rule or line of code changed apart from the two points above.
- The reviewers redid every sum. Big screen at 1280x720 with four players: 30.11rem of 35.16 down and 59.8rem of 62.5 across. Phone: all three turn screens fit at 375x812 and 320x480, and also at 375x550 and 390x664, which is roughly a phone with its browser bars showing.
- Checked: the type check is clean and the server boots. Nothing from this wave can be seen in a browser yet: the components are not imported and the stylesheets are not linked until wave 14.
- **For the builder to decide: the Back button of the card picker.** After drawing, the phone shows Swap and Discard side by side; the picker then shows Back and Swap side by side. On a short screen (at 375 wide, anything under about 658px of visible height, which includes an ordinary phone with its browser bars showing) Back lies exactly where Swap was. A quick double tap on Swap would open the picker and close it again at once, so Swap would seem to do nothing. Nothing is ever sent by mistake. Two possible fixes, each its own row: move Back to the top of the picker, where no earlier screen has a button; or let the turn screens ignore a tap in their first moments on screen. Swapping the order of Back and Swap is NOT a fix: Back would then lie where Discard was. The orchestrator's advice is to look at it in the wave 14 browser check at 375x550 first.
- For the builder to know: with the new line of words, a four-player table needs a window about 48% as tall as it is wide (it was 45%). A full screen at 16:9 is 56%, so that fits. A maximised browser window that is not full screen, on a small laptop, may now scroll by a few pixels with four players; F11 removes that.
- Not in the phone sums: the safe areas of phones with a notch. They can only matter when the screen is short enough that the cards are already being shrunk to fit, and it could not be worked out by reading whether a real browser reports them then.
- No double tap sends an action the player did not mean. The second tap of a double tap on "Draw a card" always lands on a card that cannot be tapped, never on Discard; on "Take the 5" it marks a card of the picker at most.

### From the wave 14 reviews and checks

- All four files passed review. `host/Table.tsx` and the two `index.html` files needed no change. `controller/App.tsx` got two changes after review, neither of them to code: the comment about a refused second tap now says "on a card or a button", and one blank line was added. Each file was compared with a copy kept from before the wave, and only the briefed lines differ.
- Checked by the integrator: the type check is clean, the server boots, each page is served with both of its stylesheets, and the turn screens and the move line are in the bundles. Bun keeps both lines of the `vh` then `dvh` pairs in `controller/turn.css`.
- **Bun's development server links the two stylesheets in the opposite order to the page**: `turn.css` first, `styles.css` second, on both pages. Nothing depends on the order today. The one overlapping pair of rules is settled by the compound selector `.table-piles.table-piles-three`, and the browser reports the intended gap of 1.3rem. A later rule in a `turn.css` that has to beat `styles.css` must win by its selector, not by coming later.
- The W14-04 manual check, in the browser on the laptop with two players (big screen at 1280x720 on `localhost`, phones at 375x812 on `localhost` and `127.0.0.1`). Every step passed:
  - After the peek, phone 1 shows four small cards, "Your turn", "Draw a card" and "Take the 4", the 4 being the card on the discard pile. Phone 2 shows "Waiting for Ana". The Held slot is an empty dotted box and the move line is empty.
  - Ana draws: her phone shows "You drew" with the card, Swap and Discard. The big screen says "Ana drew a card", shows a face-down card under Held, and the count drops from 43 to 42. A refresh of the phone returns to the same card.
  - Ana discards: the card is on the discard pile, the line says "Ana discarded the drawn card", and the turn passes to Ben.
  - Ben draws and presses Swap: the picker opens. Back returns to the drawn card. Swap again, a tap on card 3 puts a ring on it and enables Swap, and nothing is sent yet. Swap: "Ben swapped card 3 for the drawn card", the replaced card is on the discard pile, and the turn passes.
  - Ana presses "Take the 12": the picker opens at once with no Back and no Discard. The big screen says "Ana took the discard", shows a face-down card under Held, and the discard pile shows the card that lay under the 12. A refresh returns to the picker with nothing marked. Card 2 and Swap: "Ana swapped card 2 for the discard".
  - No screen scrolled, no page logged a console error, and the server logged nothing.
- Sizes measured in the browser:
  - Phones: all three turn screens fit without scrolling at 375x812 and at 320x480, and the drawn-card screen and the picker also at 375x550. "Replace which card?" stays on one line at 320px.
  - Big screen: "Discard" (71.5px) and "40 cards" (67.9px) are narrower than a card (77.8px). The three slots share one top edge and are together exactly as wide as the scores box.
  - Four players, seen in a browser for the first time (phones on `localhost`, `127.0.0.1`, `a.localhost` and `b.localhost`): the table fits 1280x720 without scrolling, in the peek and in play. At 1366px wide it needs 657px of height (48.1%), so a 1366x625 window scrolls by 32px.
- Double taps, tried with a mouse double click:
  - "Draw a card" draws one card; the second tap lands between the small cards. Discard, and Swap in the picker, each send one action.
  - **"Take the 12", tapped left of centre: the picker opens with card 3 already marked and Swap enabled.** Nothing is sent, but one more tap on Swap would replace card 3. The ring is the only sign.
  - **Swap after drawing, at 375x550: the picker opens and closes again at once**, as the wave 13 review worked out. The Back button decision is still the builder's.
- At 320x480 the picker's four cards (61 by 81px) are slightly smaller than the held card above them (63 by 84px), so they do not grow on the smallest screens. They are still well above the 44px tap size.
- Not checked: real phones; three players in a browser; a double tap with a finger instead of a mouse. The check that the other phones are never sent the held card was not rerun on the wire, because no file under `games/` or `server/` has changed since it passed in wave 12. In the browser, no waiting phone ever showed a face-up card.

### Checkpoints for the builder

- **After wave 12**: every rule of a turn is in `games/low-four/`. Read the folder as a whole before the screens are built.
- **After wave 14**: a full turn can be played on the big screen and two phones.

## Wave 15: stray second taps on the turn screens

**Asked for by the builder on 2026-11-30, after the wave 14 check. Not built: it waits for "Run wave 15".**

The wave 14 check showed two things a double tap does on the phone's turn screens. Neither sends anything by mistake, but both leave the phone in a state the player did not choose:

- On a short screen, a double tap on Swap after drawing opens the card picker and closes it again, because Back lies where Swap was.
- A double tap on "Take the 5", off-centre, opens the picker with a card already marked and Swap enabled.

### Decision from the builder

- One fix for both: each turn screen ignores a tap in its first moments on screen.

### Defaults chosen by the orchestrator (say so if any is wrong)

- **How long**: 400 milliseconds, as one named constant. The second tap of a double tap comes within about 300; a player who means a tap has to see the new screen first and takes longer.
- **Where**: one file, `controller/Turn.tsx`, the parent of the three turn screens. It wraps whichever screen it shows in one plain `<div>` that swallows a click arriving too early, before the click reaches a button or a card. The three screens and `controller/Card.tsx` are not edited.
- **How**: the wrapper notes the time once, when it appears, and compares it with the time of each click. No timer and no effect. Each screen gets a wrapper of its own, so the 400 milliseconds start again every time the screen changes.
- **What it covers**: every button and every card of the three turn screens, by touch, mouse or keyboard, including any control added to them later.
- **What it does not do**: Back stays where it is. A slow double tap, with more than 400 milliseconds between the taps, is two taps as before. The peek screen and the join screen are not changed. During the 400 milliseconds a button looks as usual and simply does not react.
- **The alternative** was a guard written into each handler of the three screens: four files (a small shared helper and the three screens) instead of one, and a control added later could forget it.

### The manual check for W15-01

Two players, phones at 375x550 and at 375x812, with a mouse double click standing in for a double tap:

1. After drawing, a double tap on Swap at 375x550: the picker opens and stays open.
2. In the picker, a double tap on Back: the drawn card's screen comes back and stays.
3. A double tap on "Take the N", left of centre and right of centre: the picker opens with no card marked and Swap disabled.
4. Half a second after each screen appears, a single tap works on every control: "Draw a card", "Take the N", Swap, Discard, each of the four cards, Back, and the picker's Swap.
5. The whole W14-04 turn sequence still plays: draw and discard, draw and swap, take the discard and swap, with a refresh while holding a card.
6. Nothing has moved: the button rows are where wave 14 measured them (at 375x812 Swap and Discard at 578px from the top, Back and Swap at 678px), and no screen scrolls at 375x812, 375x550 or 320x480.

### From the wave 15 review and checks (2026-11-30, the browser check is NOT finished)

- Built: `controller/Turn.tsx` is 111 lines. A private `Settle` wrapper with `SETTLE_MS = 400` is around each of the four returns, with keys "start", "pick" (both pickers) and "held". Compared with a copy kept from before the wave, only the briefed lines differ.
- Review: pass. Two comments were made exact afterwards (the wrapper covers controls that act in an `onClick`, not a link or a form's submit button; a refresh or a lost connection also unmounts every screen). No code changed after review.
- Integrator: type check clean, the server boots, both pages return 200, and the new code is in the controller bundle.
- Browser check, two players (Ana at 375x550, Ben at 375x812), as far as it got:
  - Step 1 passed: a double click on Swap at 375x550 leaves the picker open with no card marked. The two clicks were 16 ms apart, the second on Back.
  - Step 2 passed: a double click on Back leaves the drawn card's screen showing.
  - Timed clicks from a script: 156, 252, 357 and 393 ms after a screen appeared are ignored; 451 ms works.
  - Step 4 in part: a single tap works on "Draw a card", Swap, each of the four cards, Back and Discard. NOT tried: "Take the N" and the picker's Swap.
  - Step 5 in part: draw and discard played; a double click on "Draw a card" drew one card; a refresh while holding returned to the same card. NOT played: draw and swap, take the discard and swap.
  - Step 6 in part: Swap and Discard are at 578px at 375x812, and at 375x550 the rows are at 447 and 452 as in wave 14; no scroll at either size on the screens seen. NOT measured: Back and Swap at 375x812 (678px), and 320x480.
  - **Step 3 NOT run**: the double tap on "Take the N", left and right of centre.
- The row stays `review` until steps 3 to 6 are finished.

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
| W6-01 | `games/low-four/types.ts` | Type check is clean and the player view type has no field that could carry another player's card values. | 6 | done |
| W6-02 | `host/Card.tsx` | Type check is clean and it draws a card face down, or face up with its number and ability word. | 6 | done |
| W6-03 | `controller/Card.tsx` | Type check is clean and it draws a small or enlarged card, face down or face up, and reports taps. | 6 | done |
| W6-04 | `host/Scores.tsx` | Type check is clean and it lists each player's name and score and marks whose turn it is. | 6 | done |
| W7-01 | `games/low-four/deck.ts` | Type check is clean; by reading, the deck has 52 cards with the counts above and the shuffle takes its randomness as an argument. | 7 | done |
| W7-02 | `games/low-four/rules.ts` | Type check is clean; by reading, a player may peek only while peeking, only at their own cards, and at most two. | 7 | done |
| W7-03 | `games/low-four/actions.ts` | Type check is clean; by reading, it returns a new state without changing the old one and the phase moves to playing once everyone is done peeking. | 7 | done |
| W7-04 | `games/low-four/view.ts` | Type check is clean; by reading, a player view holds values only for that player's currently peeked cards and the host view holds no hand values at all. | 7 | done |
| W8-01 | `games/low-four/setup.ts` | Type check is clean; by reading, each player gets four cards, one card starts the discard pile, and the first seat (seat index 0) has the first turn. | 8 | done |
| W8-02 | `host/Table.tsx` | Type check is clean and it lays out the draw pile with its count, the discard card, every hand face down, the scores, and who is still peeking. | 8 | done |
| W8-03 | `controller/Peek.tsx` | Type check is clean and it shows four enlarged cards, lets two be tapped face up, and has a Done button. | 8 | done |
| W8-04 | `controller/Hand.tsx` | Type check is clean and it shows four small face-down cards with a waiting or "your turn" message. | 8 | done |
| W8b-01 | `games/low-four/types.ts` (rename) | Type check is clean and the file equals its old copy with only the game's name changed. | 8b | done |
| W8b-02 | `games/low-four/deck.ts` (rename) | Same check. | 8b | done |
| W8b-03 | `games/low-four/rules.ts` (rename) | Same check. | 8b | done |
| W8b-04 | `games/low-four/actions.ts` (rename) | Same check. | 8b | done |
| W8b-05 | `games/low-four/view.ts` (rename) | Same check. | 8b | done |
| W8b-06 | `games/low-four/setup.ts` (rename) | Same check. | 8b | done |
| W8b-07 | `host/Card.tsx` (rename) | Same check. | 8b | done |
| W8b-08 | `host/Table.tsx` (rename) | Same check, and the fallback heading reads "Low Four". | 8b | done |
| W8b-09 | `host/App.tsx` (rename) | Same check: the game id is `"low-four"`. | 8b | done |
| W8b-10 | `controller/Card.tsx` (rename) | Same check. | 8b | done |
| W8b-11 | `controller/Peek.tsx` (rename) | Same check. | 8b | done |
| W8b-12 | `controller/Hand.tsx` (rename) | Same check. | 8b | done |
| W9-01 | `games/low-four/index.ts` | Type check is clean and the exported module satisfies the game module interface from `shared/game.ts`. | 9 | done |
| W9-02 | `host/App.tsx` (update) | Type check is clean and it shows the table instead of the lobby once a host view arrives. | 9 | done |
| W9-03 | `controller/App.tsx` (update) | Type check is clean and it shows the peek screen while peeking and the hand afterwards. | 9 | done |
| W9-04 | `host/styles.css` (update) | Opened on the laptop, the table, cards and scores are readable from across a room and fit a 1280x720 screen. | 9 | done |
| W9-05 | `controller/styles.css` (update) | Opened on a phone, the four cards are easy to tap in the peek screen and nothing scrolls sideways. | 9 | done |
| W10-01 | `server/games.ts` (update) | With two phones: Start deals, each phone can peek at exactly two of its own cards, and after both press Done the big screen shows the piles, face-down hands, zero scores, and the turn marker; refreshing a phone mid-game returns it to its hand. | 10 | done |
| W11-01 | `games/low-four/types.ts` (update) | Type check is clean once the whole wave is in; by reading, the only new place a card value can reach a client is `LowFourPlayerView.held`. | 11 | done |
| W11-02 | `games/low-four/setup.ts` (update) | Type check is clean and the starting state has `held: null` and `lastMove: null` with nothing else changed. | 11 | done |
| W11-03 | `games/low-four/view.ts` (update) | Type check is clean; by reading, `held` is non-null only in the view of the seat whose turn it is, and the host view gets the pile name and the last move but never the held card. | 11 | done |
| W11-04 | `games/low-four/turn.ts` | Type check is clean; by reading, each of the four moves returns a new state without changing the old one, a swap or a discard passes the turn, and drawing the last card reshuffles the discard pile under its top card. | 11 | done |
| W11-05 | `games/low-four/actions.ts` (update) | Type check is clean and the server boots; by reading, each new action type calls its one function in `turn.ts` and two swaps at different positions count as different actions. | 11 | done |
| W12-01 | `games/low-four/rules.ts` (update) | Type check is clean; by reading, only the seat whose turn it is gets actions: draw and take the discard while holding nothing, then one swap per own card, plus discard only if the held card came from the draw pile. | 12 | done |
| W12-02 | `controller/TurnStart.tsx` | Type check is clean and it shows the four small cards, "Your turn", and a Draw and a Take button, each enabled only when the server lists that action. | 12 | done |
| W12-03 | `controller/HeldCard.tsx` | Type check is clean and it shows the held card face up above the four small cards, with Swap and Discard buttons, each enabled only when the server lists that action. | 12 | done |
| W12-04 | `controller/Replace.tsx` | Type check is clean and it shows the held card small and the four own cards enlarged, and sends a swap only after a card has been marked and Swap pressed. | 12 | done |
| W13-01 | `controller/Turn.tsx` | Type check is clean; by reading, holding nothing shows the start screen, a card from the draw pile shows the held card first, and a card from the discard pile goes straight to the picker with no way back. | 13 | done |
| W13-02 | `host/MoveLine.tsx` | Type check is clean and it renders one line of words for each kind of move, and an empty line of the same height when there is none. | 13 | done |
| W13-03 | `host/turn.css` | By the reviewer's sums a four-player table with the move line and the Held slot needs at most 30.2rem of 35.2 down and 59.8rem of 62.5 across at 1280x720; seen in the browser with wave 14. | 13 | done |
| W13-04 | `controller/turn.css` | By the reviewer's sums none of the three turn screens scrolls at 375x812 or at 320x480; seen in the browser with wave 14. | 13 | done |
| W14-01 | `host/Table.tsx` (update) | Type check is clean and after the peek the big screen shows a line for the last move under the turn heading and a third slot, Held, beside the piles. | 14 | done |
| W14-02 | `host/index.html` (update) | The server boots and `/` loads with both stylesheets applied. | 14 | done |
| W14-03 | `controller/index.html` (update) | The server boots and `/play?room=ABCD` loads with both stylesheets applied. | 14 | done |
| W14-04 | `controller/App.tsx` (update) | With two phones and the big screen: one player draws and discards, the next draws and swaps, the first takes the discard and swaps; the turn passes each time and the big screen says what happened; a phone refreshed while holding a card comes back to it; nothing scrolls; and the other phone is never sent the held card. | 14 | done |
| W15-01 | `controller/Turn.tsx` (update) | Type check is clean; in the browser a double tap on Swap after drawing leaves the picker open at 375x550, a double tap on "Take the N" leaves no card marked, and half a second after a screen appears a single tap still works on every button and card. | 15 | review |

## After each wave

1. The reviewer checks every file from the wave against its brief.
2. The integrator runs the type check, and from wave 5 onward boots the server.
3. The builder reads every file before the next wave starts.
