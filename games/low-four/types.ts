/**
 * Every type for the card game Low Four: the server-side state, the actions, and
 * the two client views.
 *
 * Types only. This file has no runtime code. It is the contract for the rest of
 * `games/low-four/` and the only file the host and phone screens may import from a
 * game (with `import type`).
 *
 * Hidden information rule: a card value reaches a client in exactly three places:
 * `LowFourPlayerView.hand` (that player's own cards, only while they are peeking at
 * them), `LowFourPlayerView.held` (the card that player has taken this turn, sent to
 * that player alone) and `discardTop` (public). Nothing else in a view holds a card
 * value: `LowFourMove` and `LowFourHostView.holding` hold none. A later milestone that
 * adds another place (a spy ability, a round-end reveal) must add it as an explicit,
 * documented field rather than widening an existing one.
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

/** One of the two piles a turn starts by taking a card from. */
export type LowFourPile = "draw" | "discard";

/** Server side only: the card the turn player has taken and not yet placed, and the pile it came from. */
export type LowFourHeldCard = { card: LowFourCard; from: LowFourPile };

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
  | { type: "discarded"; seat: Seat };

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
  | { type: "discard" };

/**
 * A card a client is allowed to see face up. `ability` is null for cards with no ability.
 * `ability` is derived from `value`; build faces only through the one helper in
 * `games/low-four/` so the two never disagree.
 */
export type LowFourCardFace = { value: LowFourCard; ability: LowFourAbility | null };

/** One card position as a client sees it: a face, or null for face down. */
export type LowFourSlot = LowFourCardFace | null;

/** A held card as its holder's own phone sees it. Never built for any other client. */
export type LowFourHeldFace = { face: LowFourCardFace; from: LowFourPile };

/** What everyone may know about a player. It contains no card values. */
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
  /**
   * Which pile the turn player's held card came from, or null while they hold nothing. Never the
   * card: the big screen shows a held card face down, also when it came from the discard pile.
   */
  holding: LowFourPile | null;
  /** The most recent turn move, or null before the first one. Holds no card value. */
  lastMove: LowFourMove | null;
};

/** What one player's phone shows. It holds no other player's card values. */
export type LowFourPlayerView = {
  phase: LowFourPhase;
  /** The seat this view belongs to. */
  seat: Seat;
  /**
   * This player's OWN cards in position order. A face appears only while the player is looking
   * at that card (during the first peek, before pressing Done); otherwise null.
   * A card swapped in during a turn is null here like any other: its holder saw it as `held`
   * and has to remember it, and never sees the card it replaced except as `discardTop`.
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
  /**
   * The card THIS player has taken this turn and not yet placed, or null. It is non-null only in
   * the view of the seat whose turn it is, so the value of a drawn card reaches its drawer alone.
   * It lives in the view, not in the phone, so a refresh mid-turn brings the card back.
   */
  held: LowFourHeldFace | null;
};
