/**
 * Every type for the card game Low Four: the server-side state, the actions, and
 * the two client views.
 *
 * Types only. This file has no runtime code. It is the contract for the rest of
 * `games/low-four/` and the only file the host and phone screens may import from a
 * game (with `import type`).
 *
 * Hidden information rule: in this milestone a card value reaches a client in
 * exactly two places, `LowFourPlayerView.hand` (that player's own peeked cards)
 * and `discardTop` (public). Nothing else in a view holds a card value. A later
 * milestone that adds another place (a spy ability, a round-end reveal) must
 * add it as an explicit, documented field rather than widening an existing one.
 */

import type { Seat } from "../../shared/game";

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
};

/** Everything a player can ask the server to do. Discriminated on `type`. */
export type LowFourAction =
  /** Look at one of your own cards during the first peek. `cardIndex` is a position in your hand. */
  | { type: "peek"; cardIndex: number }
  /** Turn your peeked cards back face down and finish the first peek. Legal once two cards are peeked. */
  | { type: "donePeeking" };

/**
 * A card a client is allowed to see face up. `ability` is null for cards with no ability.
 * `ability` is derived from `value`; build faces only through the one helper in
 * `games/low-four/` so the two never disagree.
 */
export type LowFourCardFace = { value: LowFourCard; ability: LowFourAbility | null };

/** One card position as a client sees it: a face, or null for face down. */
export type LowFourSlot = LowFourCardFace | null;

/** What everyone may know about a player. In this milestone it contains no card values. */
export type LowFourPublicPlayer = {
  seat: Seat;
  /** How many cards the player has on the table. */
  cardCount: number;
  /** True once the player pressed Done in the first peek. */
  donePeeking: boolean;
  /** Running score across rounds. */
  score: number;
};

/** What the shared big screen shows. Contains no hand values at all. */
export type LowFourHostView = {
  phase: LowFourPhase;
  /** Whose turn it is, or null while nobody has a turn (during the first peek). */
  turn: Seat | null;
  /** Number of cards left in the draw pile. */
  drawCount: number;
  /** Top of the discard pile, or null if it is empty. */
  discardTop: LowFourCardFace | null;
  /** Indexed by seat. */
  players: LowFourPublicPlayer[];
};

/** What one player's phone shows. In this milestone it holds no other player's card values. */
export type LowFourPlayerView = {
  phase: LowFourPhase;
  /** The seat this view belongs to. */
  seat: Seat;
  /**
   * This player's OWN cards in position order. A face appears only while the player is looking
   * at that card (in this milestone: during the first peek, before pressing Done); otherwise null.
   */
  hand: LowFourSlot[];
  /** How many more cards this player may look at in the first peek. */
  peeksLeft: number;
  /** True once this player pressed Done in the first peek. Always equal to `players[seat].donePeeking`. */
  donePeeking: boolean;
  /** Whose turn it is, or null while nobody has a turn (during the first peek). */
  turn: Seat | null;
  /** Number of cards left in the draw pile. */
  drawCount: number;
  /** Top of the discard pile, or null if it is empty. */
  discardTop: LowFourCardFace | null;
  /** Public information about every player, indexed by seat. */
  players: LowFourPublicPlayer[];
};
