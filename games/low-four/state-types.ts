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

/**
 * "peeking": everyone looks at two of their own cards. "playing": turns are taken, the final
 * turns after a knock included. "reveal": the round is over and every hand lies face up.
 */
export type LowFourPhase = "peeking" | "playing" | "reveal";

/** Full server-side state of one player. Never sent to any client. */
export type LowFourPlayerState = {
  /** The player's face-down cards, in position order. */
  readonly hand: readonly LowFourCard[];
  /**
   * Parallel to `hand`, same length: true where that card lies face up for the whole table. A card
   * turns face up when it is wrongly picked in an exchange or put into the hand after being taken from
   * the discard pile, and stays so until the next deal. The
   * flag belongs to the card: it moves with it (the SWAP ability) and leaves with it.
   */
  readonly revealed: readonly boolean[];
  /** Positions in `hand` this player has chosen to look at during the first peek. At most 2, no repeats. */
  readonly peeked: readonly number[];
  /** True once the player pressed Done in the first peek. */
  readonly donePeeking: boolean;
  /** The player's total: the sum of their round scores over the game so far. */
  readonly score: number;
  /** The player's latest round score, set when the reveal begins; null from the deal until then. */
  readonly roundScore: LowFourRoundScore | null;
  /** True once this player's total has dropped from exactly 100 to 50, which happens once per player per game. */
  readonly droppedFrom100: boolean;
};

/**
 * How a round ended, shown in the reveal. "knock": the last final turn after a knock. "drawPileEmpty":
 * the turn that took the last card of the draw pile ended. "kamikaze": `seat` held exactly two 12s and
 * two 13s at the reveal, which set every round score (it is announced instead of "knock" or
 * "drawPileEmpty"). "tooManyCards": a wrong pick left `seat` with more than `MAX_HAND` cards, so the round
 * ended at once and only that seat scored; a kamikaze elsewhere does not count then (the owner's words:
 * "only that player scores").
 */
export type LowFourRoundEnd =
  | { type: "knock" }
  | { type: "drawPileEmpty" }
  | { type: "kamikaze"; seat: Seat }
  | { type: "tooManyCards"; seat: Seat };

/**
 * One player's round score: the points, whether the knock penalty doubled them, and whether the
 * total reached exactly 100 this round and was cut to 50 (the points stay what the hand scored).
 */
export type LowFourRoundScore = { points: number; doubled: boolean; dropped: boolean };

/** A card the turn player looked at with PEEK or SPY: whose hand, which position, which card. */
export type LowFourSeen = { seat: Seat; cardIndex: number; card: LowFourCard };

/**
 * Server side only: the turn player has discarded a card to use its ability and has not finished.
 * `seen` is null until a PEEK or SPY has picked its card; a SWAP never sets it.
 */
export type LowFourAbilityUse = { ability: LowFourAbility; seen: LowFourSeen | null };

/** Server side only: the card the turn player has taken and not yet placed, and the pile it came from. */
export type LowFourHeldCard = { card: LowFourCard; from: LowFourPile };

/** Full server-side state. Never sent to any client. */
export type LowFourState = {
  readonly phase: LowFourPhase;
  /** Indexed by seat. */
  readonly players: readonly LowFourPlayerState[];
  /** Face-down draw pile. The LAST element is the top. */
  readonly drawPile: readonly LowFourCard[];
  /** Face-up discard pile. The LAST element is the top. */
  readonly discardPile: readonly LowFourCard[];
  /** Who takes the first turn once the peek ends, then whose turn it is. Views show it as null unless the phase is "playing". */
  readonly turn: Seat;
  /**
   * Who took the first turn of this round: seat 0 in round 1, then the seat with the lowest round
   * score of the round before (on a tie, the tied seat closest after the previous starter, round the table).
   */
  readonly starter: Seat;
  /** The round being played, counted from 1. */
  readonly round: number;
  /** The player who knocked this round, or null while nobody has. Kept through the reveal. */
  readonly knocker: Seat | null;
  /** How the round ended; null until the reveal. */
  readonly roundEnd: LowFourRoundEnd | null;
  /**
   * The card the turn player (`turn`) has taken this turn and not yet swapped in or discarded;
   * null while they hold nothing. Always null during the first peek and the reveal. While held, the card is in
   * neither pile and in no hand.
   */
  readonly held: LowFourHeldCard | null;
  /**
   * The ability the turn player is using, from the discard that used it until the turn passes; null
   * otherwise. While it is set `held` is null and the card that carried the ability is the discard top.
   */
  readonly usingAbility: LowFourAbilityUse | null;
  /** The most recent turn move, kept until the next one replaces it. Null until the first move. */
  readonly lastMove: LowFourMove | null;
};
