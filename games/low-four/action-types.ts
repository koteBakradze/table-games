/**
 * Low Four action types: what a player asks for (`LowFourAction`) and what the
 * table then saw happen (`LowFourMove`), plus the pile both of them name (`LowFourPile`).
 *
 * Types only. Import these through the entry file `./types`, not from here.
 */

import type { Seat } from "../../shared/game";

/** One of the two piles a turn starts by taking a card from. */
export type LowFourPile = "draw" | "discard";

/** Everything a player can ask the server to do. Discriminated on `type`. */
export type LowFourAction =
  /** Look at one of your own cards during the first peek. `cardIndex` is a position in your hand. */
  | { type: "peek"; cardIndex: number }
  /** Turn your peeked cards back face down and finish the first peek. Legal once two cards are peeked. */
  | { type: "donePeeking" }
  /** Start your turn by taking the face-down top card of the draw pile. Legal on your turn while you hold nothing and the draw pile is not empty. */
  | { type: "draw" }
  /** Start your turn by taking the face-up top card of the discard pile. Legal on your turn while you hold nothing and the discard pile is not empty. */
  | { type: "takeDiscard" }
  /**
   * Put the card you hold face down at position `cardIndex` of your hand. The card that was there
   * goes face up onto the discard pile and your turn ends. Legal while you hold a card, once for
   * each position in your hand. This is the basic turn move, not the "swap" ability printed on 11 and 12.
   */
  | { type: "swap"; cardIndex: number }
  /** Put the card you hold face up on the discard pile and end your turn. Legal only while the card you hold came from the draw pile. */
  | { type: "discard" }
  /**
   * End the round instead of taking a card; it is your whole turn. Every other player then gets one
   * final turn. Legal on your turn while you hold nothing and nobody has knocked this round.
   */
  | { type: "knock" }
  /**
   * Move the table on from the reveal: all 52 cards are reshuffled and dealt again and the next
   * round starts with a new first peek, the totals kept. Legal for every seat during the reveal;
   * one press by any player is enough, and a second one is then no longer legal.
   */
  | { type: "nextRound" };

/**
 * One turn move as everyone at the table saw it happen. Public: it is sent to the big screen.
 * It holds NO card value, on purpose: a drawn card is private to the player who drew it, and
 * every card that is public is already shown by `discardTop`.
 */
export type LowFourMove =
  /** `seat` took the face-down top card of the draw pile and is holding it. */
  | { type: "drew"; seat: Seat }
  /** `seat` took the face-up top card of the discard pile and is holding it. */
  | { type: "tookDiscard"; seat: Seat }
  /**
   * `seat` put the held card face down at position `cardIndex` of their own hand. The card that
   * was there is now the top of the discard pile. `from` is the pile the held card had come from.
   */
  | { type: "swapped"; seat: Seat; cardIndex: number; from: LowFourPile }
  /** `seat` put the card they had drawn face up on the discard pile; it is now its top. */
  | { type: "discarded"; seat: Seat }
  /** `seat` knocked: the round ends once every other player has had one more turn. */
  | { type: "knocked"; seat: Seat };
