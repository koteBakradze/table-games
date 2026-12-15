/**
 * The public parts of the Low Four views: what the whole table may know about each player (including
 * the cards lying face up), the held card when it came from the discard pile, and the last move.
 * Each is built field by field, so no card value can leak by accident. Pure; never returns a
 * reference into the state.
 */

import { faceOf } from "./deck";
import type { LowFourCardFace, LowFourMove, LowFourPlayerState, LowFourPublicPlayer, LowFourSlot, LowFourState } from "./types";

/** `player`'s cards as the whole table sees them: a face for a card lying face up, null for a face-down one. */
export function shownCards(player: LowFourPlayerState): LowFourSlot[] {
  return player.hand.map((card, position) => (player.revealed[position] === true ? faceOf(card) : null));
}

/** Public facts about every player, built field by field so only the face up cards can show a value. */
export function publicPlayers(state: LowFourState): LowFourPublicPlayer[] {
  return state.players.map((player, seat) => ({
    seat,
    cardCount: player.hand.length,
    shown: shownCards(player),
    donePeeking: player.donePeeking,
    score: player.score,
  }));
}

/**
 * The held card's face, but only for a card taken from the discard pile, which is face up to everyone.
 * A card drawn from the draw pile is private to its holder and gives null here.
 */
export function heldFaceOf(state: LowFourState): LowFourCardFace | null {
  if (state.phase !== "playing" || state.held === null || state.held.from !== "discard") return null;
  return faceOf(state.held.card);
}

/**
 * The public record of a move, rebuilt field by field. Only the fields named here can
 * reach the big screen, whatever else the state's own object might carry.
 */
export function publicMove(move: LowFourMove): LowFourMove {
  switch (move.type) {
    case "drew":
      return { type: "drew", seat: move.seat };
    case "tookDiscard":
      return { type: "tookDiscard", seat: move.seat };
    case "swapped":
      return { type: "swapped", seat: move.seat, cardIndex: move.cardIndex, from: move.from };
    case "discarded":
      return { type: "discarded", seat: move.seat };
    case "exchanged":
      return { type: "exchanged", seat: move.seat, count: move.count, from: move.from };
    case "mismatched":
      return { type: "mismatched", seat: move.seat, cardIndexes: [...move.cardIndexes], penaltyCard: move.penaltyCard };
    case "knocked":
      return { type: "knocked", seat: move.seat };
    case "usedAbility":
      return { type: "usedAbility", seat: move.seat, ability: move.ability };
    case "peeked":
      return { type: "peeked", seat: move.seat };
    case "spied":
      return { type: "spied", seat: move.seat, target: move.target };
    case "swappedWith":
      return { type: "swappedWith", seat: move.seat, target: move.target };
    default: {
      const unreachable: never = move;
      return unreachable;
    }
  }
}
