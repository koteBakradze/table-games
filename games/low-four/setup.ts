/**
 * Deals a Low Four round: shuffles the full deck, deals the hands and turns over the
 * first discard. Used for the starting state and for every later round.
 *
 * Pure: no I/O, no timers; all randomness comes from the `rng` argument.
 */

import type { Rng } from "../../shared/game";
import type { LowFourCard, LowFourPlayerState, LowFourState } from "./types";
import { HAND_SIZE, buildDeck, shuffle } from "./deck";

/** Fewest players Low Four can be started with. */
export const MIN_PLAYERS = 2;

/** Most players Low Four can be started with. */
export const MAX_PLAYERS = 4;

/** Fixed messages on purpose: an error must never carry an argument, state or card values. */
const BAD_PLAYER_COUNT = "Invalid player count";
const EMPTY_PILE = "Pile is empty";

/** Removes and returns the top (last) card of `pile`. Throws if the pile is empty. */
function takeTop(pile: LowFourCard[]): LowFourCard {
  const card = pile.pop();
  if (card === undefined) throw new Error(EMPTY_PILE);
  return card;
}

/**
 * The starting state for `playerCount` players, seated 0 to `playerCount - 1`:
 * round 1 dealt as `dealRound` describes, every total 0, and seat 0 (the first
 * seat) takes the first turn.
 *
 * Throws if `playerCount` is not an integer from `MIN_PLAYERS` to `MAX_PLAYERS`.
 */
export function setup(playerCount: number, rng: Rng): LowFourState {
  if (!Number.isInteger(playerCount) || playerCount < MIN_PLAYERS || playerCount > MAX_PLAYERS) {
    throw new Error(BAD_PLAYER_COUNT);
  }
  return dealRound(1, new Array<number>(playerCount).fill(0), rng, [], 0);
}

/**
 * A freshly dealt `round` (counted from 1) for one player per entry of `totals`, each keeping
 * the total given for its seat.
 *
 * The full 52-card deck is shuffled and each player is dealt `HAND_SIZE` face-down cards, one
 * card at a time, round the table, so a hand's position order is the order its cards were
 * dealt. The next card starts the discard pile and the rest is the draw pile.
 *
 * The round starts in the "peeking" phase. `starter` takes the first turn; views show the turn as
 * null until the peek ends. Nobody holds a card, no move has been made, nobody has knocked and
 * nobody has a round score: `held`, `lastMove`, `knocker`, `roundEnd` and every `roundScore` start
 * as null. Every card starts face down (`revealed` all false).
 */
export function dealRound(
  round: number,
  totals: readonly number[],
  rng: Rng,
  /** Seats that have already had their one drop from exactly 100 to 50; none unless given. */
  dropped: readonly boolean[],
  /** The seat that takes the first turn. */
  starter: number,
): LowFourState {
  // `shuffle` returns a new array that this function owns, so taking cards from it is safe.
  const drawPile = shuffle(buildDeck(), rng);

  // Build each player's hand and revealed arrays as local mutable arrays first, then assign.
  // `LowFourPlayerState` has readonly arrays; building in a loop with push() is cleaner this way.
  const handsArr: LowFourCard[][] = totals.map(() => []);
  const revealedsArr: boolean[][] = totals.map(() => []);
  for (let position = 0; position < HAND_SIZE; position++) {
    for (let seat = 0; seat < totals.length; seat++) {
      handsArr[seat]!.push(takeTop(drawPile));
      revealedsArr[seat]!.push(false);
    }
  }

  // Every player gets its own fresh `hand` and `peeked` arrays.
  const players: LowFourPlayerState[] = totals.map((score, seat) => ({
    hand: handsArr[seat]!,
    revealed: revealedsArr[seat]!,
    peeked: [],
    donePeeking: false,
    score,
    roundScore: null,
    droppedFrom100: dropped[seat] ?? false,
  }));

  const discardPile: LowFourCard[] = [takeTop(drawPile)];
  return {
    phase: "peeking",
    players,
    drawPile,
    discardPile,
    turn: starter,
    starter,
    round,
    knocker: null,
    roundEnd: null,
    held: null,
    usingAbility: null,
    lastMove: null,
  };
}
