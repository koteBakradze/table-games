/**
 * Low Four state types: the cards and the full server-side state.
 *
 * `LowFourState` and `LowFourPlayerState` are never sent to any client; clients get
 * the views in `./view-types`.
 *
 * Types only. Import these through the entry file `./types`, not from here.
 */

import type { Seat } from "../../shared/game";
import type { LowFourMove, LowFourPile } from "./action-types";

/** A card is just its value, 0 to 13. Cards have NO identity beyond the value: no ids. */
export type LowFourCard = number;

/** The special ability printed on some cards: 7 and 8 peek, 9 and 10 spy, 11 and 12 swap. */
export type LowFourAbility = "peek" | "spy" | "swap";

/** "peeking": everyone looks at two of their own cards. "playing": turns are taken. */
export type LowFourPhase = "peeking" | "playing";

/** Full server-side state of one player. Never sent to any client. */
export type LowFourPlayerState = {
  /** The player's face-down cards, in position order. */
  hand: LowFourCard[];
  /** Positions in `hand` this player has chosen to look at during the first peek. At most 2, no repeats. */
  peeked: number[];
  /** True once the player pressed Done in the first peek. */
  donePeeking: boolean;
  /** Running score across rounds. */
  score: number;
};

/** Server side only: the card the turn player has taken and not yet placed, and the pile it came from. */
export type LowFourHeldCard = { card: LowFourCard; from: LowFourPile };

/** Full server-side state. Never sent to any client. */
export type LowFourState = {
  phase: LowFourPhase;
  /** Indexed by seat. */
  players: LowFourPlayerState[];
  /** Face-down draw pile. The LAST element is the top. */
  drawPile: LowFourCard[];
  /** Face-up discard pile. The LAST element is the top. */
  discardPile: LowFourCard[];
  /** Who takes the first turn once the peek ends, then whose turn it is. Views show it as null until the phase is "playing". */
  turn: Seat;
  /**
   * The card the turn player (`turn`) has taken this turn and not yet swapped in or discarded;
   * null while they hold nothing. Always null during the first peek. While held, the card is in
   * neither pile and in no hand.
   */
  held: LowFourHeldCard | null;
  /** The most recent turn move, kept until the next one replaces it. Null until the first move. */
  lastMove: LowFourMove | null;
};
