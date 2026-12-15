# Table Games

A local party platform where one big screen shows the table and each player's phone is a private controller. The first game is Low Four, a memory card game in the traditional Golf family.

## Language

### Low Four: the game and its rounds

**Game**:
A series of rounds of Low Four played by the same players. It ends as the reveal of the first round in which any total is above 100, with one or more winners. There is no fixed number of rounds.
_Avoid_: Match, session

**Round**:
One deal of Low Four, from the first peek to the reveal. Seat 0 starts the first round; the **start player** of each later round is the one with the lowest round score in the round before (on a tie, the tied player closest after the previous start player, round the table).
_Avoid_: Hand (that word means a player's cards), hole, deal

**Hand**:
The cards in front of one player: four at the deal, fewer after an Exchange, more after a wrong one. Never empty. A card lying face up is a Revealed card. A wrong pick that leaves more than 6 cards (the **hand limit**) ends the round at once.

**Exchange**:
The basic turn move, and the one button on the phone for putting the held card into the hand: holding a card (from either pile), the player picks one or more cards of their own hand. One card is the plain swap (the held card takes its place, the picked card goes to the discard pile). With two or more the player puts the held card in their hand at a place of their choice. If the picked cards all have the same value (2-2, 5-5-5, 9-9-9-9) they go to the discard pile and the hand shrinks; the held card does not have to match them. If they are not all the same it is a **wrong pick**, never refused: the picked cards stay and turn face up for everyone, the held card joins the hand at the end (face down, or face up if it came from the discard pile), three or more wrong cards also cost a Penalty card, and the turn ends. On the phone there is no button called Swap; picking one card is sent as the `swap` action. An exchanged-in card never uses its ability.

**Revealed card**:
A card of a hand lying face up for the whole table: picked wrongly in an Exchange, or put into the hand after being taken from the discard pile (that card is face up to everyone while it is held, too). It stays face up until the next deal and is not the same as the Reveal at the end of a round.

**Penalty card**:
The top card of the draw pile, added face down and unseen at the end of the hand when three or more cards are picked wrongly in an Exchange. None if the draw pile is empty.

**First peek**:
The start of a round, when each player looks at two cards of their own hand.

### Low Four: ending a round

**Knock**:
A player's whole turn spent declaring that the round is ending, instead of taking a card. At most one knock happens per round. A round also ends when the turn that took the last card of the draw pile ends, and at once when a hand passes the hand limit.
_Avoid_: Call, last round, the name of any published game's call

**Knocker**:
The player who knocked in the current round.
_Avoid_: Caller

**Final turns**:
The one turn each other player takes after a knock, in seat order, before the round ends.
_Avoid_: Last round, last lap

**Reveal**:
The state a round ends in, when every hand lies face up and the round scores and totals are shown. A player moves the table on from it to the next round; the reveal of the last round is the end of the game.
_Avoid_: Showdown, round end screen

### Low Four: scoring

**Round score**:
The points one player gets for one round: the sum of the card values in their hand (four cards, or fewer or more after exchanges), 0 for a knocker who has the lowest sum (a tie counts as lowest), doubled for a knocker who does not. A Kamikaze replaces all of it; in a round ended by the hand limit only that player scores and everyone else scores 0. Lower is better.

**Kamikaze**:
A hand of exactly two 12s and two 13s and no other card at the reveal, whoever knocked. Its holder scores 0 for the round and every other player 50, with no knock doubling.

**Total**:
The sum of a player's round scores over the game so far.
_Avoid_: Running score, points

**Winner**:
A player with the lowest total when the game ends. Players tied for lowest are all winners.

**Limit**:
100. A total above the limit ends the game; a total of exactly 100 does not.

**Ranking**:
The players from first place (lowest total) to last (highest total) once the game is over. The last place loses.

**Drop**:
A total of exactly 100 after a round becomes 50, automatically, once per player per game. Passing 100 on the way (101, 105) is never dropped. The round score still shows what the hand scored.

### Low Four: card abilities

**Ability**:
A power printed on a card: PEEK on 7 and 8, SPY on 9 and 10, SWAP on 11 and 12. It happens only when the card was drawn from the draw pile and is then discarded: a card taken from the discard pile, or swapped into the hand, never uses its ability.
_Avoid_: Power, action card, effect

**Use** (an ability):
Discarding a drawn ability card to make its ability happen. The player chooses the card (and player) it applies to, then the turn passes. To **skip** an ability is to discard the card with the plain Discard instead.

**Peek** (ability):
Look at one of your own face-down cards. It goes back face down afterwards.

**Spy** (ability):
Look at one face-down card of another player, which stays where it is.
_Avoid_: Look, scout

**Swap** (ability):
Trade one of your cards with one of another player's, unseen by anyone. It is not the Exchange (the basic turn move, which also covers putting the held card in place of one card) and no button of the basic turn is called Swap. A Revealed card that is swapped away stays face up in its new hand.

The table sees who used which ability and on whom, never which card positions.
