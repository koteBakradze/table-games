/**
 * Low Four action types: what a player asks for (`LowFourAction`) and what the
 * table then saw happen (`LowFourMove`), plus the pile both of them name (`LowFourPile`).
 *
 * Types only. Import these through the entry file `./types`, not from here.
 */

import type { Seat } from "../../shared/game";
import type { LowFourAbility } from "./state-types";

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
   * Put the card you hold at position `cardIndex` of your hand: face down, or face up for everyone if
   * it came from the discard pile. The card that was there
   * goes face up onto the discard pile and your turn ends. Legal while you hold a card, once for
   * each position in your hand. This is the basic turn move, not the "swap" ability printed on 11 and 12.
   */
  | { type: "swap"; cardIndex: number }
  /** Put the card you hold face up on the discard pile and end your turn. Legal only while the card you hold came from the draw pile. */
  | { type: "discard" }
  /**
   * EXCHANGE: pick two or more cards of your own hand (`cardIndexes`, ascending, no repeats) for the
   * card you hold. Legal while you hold a card from either pile and your hand has two or more cards.
   * `placeIndex` is where the held card sits in the resulting hand (0 up to your hand size minus the
   * picked count). If the picked cards all have the same value they go to the discard pile and the
   * hand shrinks by one less than the picked count. If not, they stay in the hand turned face up for
   * everyone, the held card is added at the end, and `placeIndex` is ignored; with three or more picked
   * the top of the draw pile is added too, face down. Every pick is legal, so the legal list never tells
   * a right pick from a wrong one. The turn then ends, or the round if the hand passed `MAX_HAND` cards.
   */
  | { type: "exchange"; cardIndexes: number[]; placeIndex: number }
  /**
   * Discard the drawn card face up AND use the ability printed on it (peek, spy or swap). Legal only
   * while the card you hold came from the draw pile and has an ability. Skipping the ability is the
   * plain `discard`. The turn then waits for the ability's own choice, below.
   */
  | { type: "useAbility" }
  /** PEEK: look at one of your own cards. `cardIndex` is a position in your hand. */
  | { type: "abilityPeek"; cardIndex: number }
  /** SPY: look at one card of another player's hand. `seat` is that player, `cardIndex` a position in their hand. */
  | { type: "abilitySpy"; seat: Seat; cardIndex: number }
  /**
   * SWAP: trade one of your cards with one of another player's, without looking at either.
   * `cardIndex` is a position in your hand, `seat` the other player, `targetIndex` a position in their hand.
   * It is the whole ability: the turn then passes.
   */
  | { type: "abilitySwap"; cardIndex: number; seat: Seat; targetIndex: number }
  /** Finish a PEEK or SPY once you have looked at the card; the turn then passes. */
  | { type: "doneAbility" }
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
 * every card that is public is already shown by `discardTop`, `heldFace` or a player's `shown`.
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
  /** `seat` exchanged `count` matching cards of their hand for the held card, taken from pile `from`; the hand shrank. The cards are now on the discard pile. */
  | { type: "exchanged"; seat: Seat; count: number; from: LowFourPile }
  /**
   * `seat` exchanged a wrong pick: the cards at `cardIndexes` of their hand are now face up (see `shown`)
   * and the held card was added to the hand. `penaltyCard`: three or more were picked, so the top of the
   * draw pile was added too, face down.
   */
  | { type: "mismatched"; seat: Seat; cardIndexes: number[]; penaltyCard: boolean }
  /** `seat` knocked: the round ends once every other player has had one more turn. */
  | { type: "knocked"; seat: Seat }
  /** `seat` discarded the drawn card to use its ability (it is now the top of the discard pile). */
  | { type: "usedAbility"; seat: Seat; ability: LowFourAbility }
  /** `seat` looked at one of their own cards. Which one is not public. */
  | { type: "peeked"; seat: Seat }
  /** `seat` looked at a card of player `target`. Which card is not public. */
  | { type: "spied"; seat: Seat; target: Seat }
  /** `seat` traded one of their cards with one of player `target`'s, unseen. Which cards is not public. */
  | { type: "swappedWith"; seat: Seat; target: Seat };
