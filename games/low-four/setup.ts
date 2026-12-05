/**
 * Builds the starting Low Four state: shuffles the deck, deals the hands and turns
 * over the first discard.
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
 * The starting state for `playerCount` players, seated 0 to `playerCount - 1`.
 *
 * Each player is dealt `HAND_SIZE` face-down cards, one card at a time, round
 * by round, so a hand's position order is the order its cards were dealt. The
 * next card starts the discard pile and the rest is the draw pile.
 *
 * The game starts in the "peeking" phase. Seat 0 (the first seat) takes the
 * first turn; views show the turn as null until the peek ends. Nobody holds a
 * card yet, no move has been made and nobody has knocked: `held`, `lastMove`
 * and `knocker` start as null.
 *
 * Throws if `playerCount` is not an integer from `MIN_PLAYERS` to `MAX_PLAYERS`.
 */
export function setup(playerCount: number, rng: Rng): LowFourState {
  if (!Number.isInteger(playerCount) || playerCount < MIN_PLAYERS || playerCount > MAX_PLAYERS) {
    throw new Error(BAD_PLAYER_COUNT);
  }

  // `shuffle` returns a new array that this function owns, so taking cards from it is safe.
  const drawPile = shuffle(buildDeck(), rng);

  // Every player gets its own fresh `hand` and `peeked` arrays.
  const players: LowFourPlayerState[] = [];
  for (let seat = 0; seat < playerCount; seat++) {
    players.push({ hand: [], peeked: [], donePeeking: false, score: 0, roundScore: null });
  }

  // Each round appends one card to every hand in seat order, so round N fills position N.
  for (let position = 0; position < HAND_SIZE; position++) {
    for (const player of players) player.hand.push(takeTop(drawPile));
  }

  const discardPile: LowFourCard[] = [takeTop(drawPile)];

  return { phase: "peeking", players, drawPile, discardPile, turn: 0, knocker: null, held: null, lastMove: null };
}
