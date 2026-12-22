/**
 * Low Four view types: what each client is sent. The big screen gets a
 * `LowFourHostView`, each phone its own `LowFourPlayerView`.
 *
 * The hidden-information rule (the only places a card value may appear in a view) is
 * stated once, at the top of the entry file `./types`. Read it before adding a field here.
 *
 * Types only. Import these through the entry file `./types`, not from here.
 */

import type { Seat } from "../../shared/game";
import type { LowFourMove, LowFourPile } from "./action-types";
import type { LowFourAbility, LowFourCard, LowFourPhase, LowFourRoundEnd, LowFourRoundScore } from "./state-types";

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

/** A card the turn player has looked at with PEEK or SPY, as their own phone sees it. */
export type LowFourSeenFace = { seat: Seat; cardIndex: number; face: LowFourCardFace };

/** An ability in use, as its user's own phone sees it. `seen` is null until a PEEK or SPY has chosen its card. */
export type LowFourAbilityFace = { ability: LowFourAbility; seen: LowFourSeenFace | null };

/** What everyone may know about a player. Card values appear only in `shown`, for cards lying face up. */
export type LowFourPublicPlayer = {
  seat: Seat;
  /** How many cards the player has on the table. */
  cardCount: number;
  /**
   * The player's cards as the whole table sees them, in position order, `cardCount` long: a face for
   * a card lying face up (wrongly picked in an exchange, or taken from the discard pile, until the next
   * deal), null for a face-down card.
   */
  shown: LowFourSlot[];
  /** True once the player pressed Done in the first peek. */
  donePeeking: boolean;
  /** The player's total: the sum of their round scores over the game so far. */
  score: number;
};

/** What the shared big screen shows. It holds hand values only in the reveal, in `revealedHands`. */
export type LowFourHostView = {
  phase: LowFourPhase;
  /** The round being played, counted from 1. */
  round: number;
  /** Seats from first place (lowest total) to last (highest total), once the game is over; null while it runs. */
  ranking: Seat[] | null;
  /** Whose turn it is, or null while nobody has a turn (during the first peek and the reveal). */
  turn: Seat | null;
  /** The player who knocked this round, from the knock through the reveal; null before a knock. */
  knocker: Seat | null;
  /** How many cards each player must look at in the first peek (always `PEEK_COUNT`; exposed so the big screen does not import game constants). */
  peekCount: number;
  /** Number of cards left in the draw pile. */
  drawCount: number;
  /** Top of the discard pile, or null if it is empty. */
  discardTop: LowFourCardFace | null;
  /** Indexed by seat. */
  players: LowFourPublicPlayer[];
  /**
   * Every player's hand face up, indexed by seat and then by position. Present in the reveal
   * only; null in every other phase. The one place a hand's values reach the big screen.
   */
  revealedHands: LowFourCardFace[][] | null;
  /** Every player's round score, indexed by seat. Present in the reveal only; null in every other phase. */
  roundScores: LowFourRoundScore[] | null;
  /** How the round ended (knock, empty draw pile, kamikaze, too many cards). Present in the reveal only. Holds no card value. */
  roundEnd: LowFourRoundEnd | null;
  /**
   * Which pile the turn player's held card came from, or null while they hold nothing. A card taken
   * from the draw pile is never shown here; one from the discard pile is, in `heldFace`.
   */
  holding: LowFourPile | null;
  /**
   * The held card's face while the turn player holds a card taken from the DISCARD pile: it is public
   * then. Null while they hold nothing or hold a card drawn from the draw pile (that stays private).
   */
  heldFace: LowFourCardFace | null;
  /** The most recent turn move, or null before the first one. Holds no card value. */
  lastMove: LowFourMove | null;
};

/** What one player's phone shows. It never holds another player's card values, also not in the reveal. */
export type LowFourPlayerView = {
  phase: LowFourPhase;
  /** The round being played, counted from 1. */
  round: number;
  /** Seats from first place (lowest total) to last (highest total), once the game is over; null while it runs. */
  ranking: Seat[] | null;
  /** The seat this view belongs to. */
  seat: Seat;
  /**
   * This player's OWN cards in position order. A face appears while the player is looking at that
   * card (during the first peek, before pressing Done) and for a card lying face up for the whole
   * table (see `LowFourPublicPlayer.shown`); otherwise null, in the reveal too: the revealed cards
   * are in `revealedHand`.
   * A card swapped in during a turn is null here like any other: its holder saw it as `held`
   * and has to remember it, and never sees the card it replaced except as `discardTop`.
   */
  hand: LowFourSlot[];
  /** How many cards this player must look at in total in the first peek (always `PEEK_COUNT`; exposed so the phone does not import game constants). */
  peekCount: number;
  /** How many more cards this player may look at in the first peek. */
  peeksLeft: number;
  /** True once this player pressed Done in the first peek. Always equal to `players[seat].donePeeking`. */
  donePeeking: boolean;
  /** Whose turn it is, or null while nobody has a turn (during the first peek and the reveal). */
  turn: Seat | null;
  /** The player who knocked this round, from the knock through the reveal; null before a knock. */
  knocker: Seat | null;
  /** Number of cards left in the draw pile. */
  drawCount: number;
  /** Top of the discard pile, or null if it is empty. */
  discardTop: LowFourCardFace | null;
  /**
   * This player's OWN hand face up, in position order. Present in the reveal only; null in every
   * other phase. Hands are compared on the big screen: no phone is sent another player's hand.
   */
  revealedHand: LowFourCardFace[] | null;
  /** This player's OWN round score. Present in the reveal only; null in every other phase. Other round scores are on the big screen. */
  roundScore: LowFourRoundScore | null;
  /** How the round ended, the same for everyone. Present in the reveal only. Holds no card value. */
  roundEnd: LowFourRoundEnd | null;
  /** Public information about every player, indexed by seat. */
  players: LowFourPublicPlayer[];
  /**
   * The card THIS player has taken this turn and not yet placed, or null. It is non-null only in
   * the view of the seat whose turn it is, so the value of a drawn card reaches its drawer alone.
   * It lives in the view, not in the phone, so a refresh mid-turn brings the card back.
   */
  held: LowFourHeldFace | null;
  /**
   * The face of the card the turn player holds when it was taken from the DISCARD pile: public, so
   * every seat gets it, the holder too. Null otherwise. The holder's own `held` is still the way
   * their phone learns of a card drawn from the draw pile.
   */
  heldFace: LowFourCardFace | null;
  /**
   * The ability THIS player is using, or null. Non-null only in the view of the seat whose turn it
   * is. `seen` holds the one card that player has just looked at with PEEK or SPY (the fifth place a card
   * value reaches a client, again to that player alone) until they press Done and the turn passes.
   */
  usingAbility: LowFourAbilityFace | null;
};
