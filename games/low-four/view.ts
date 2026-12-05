/**
 * Turns the full Low Four state into what one phone, or the shared big screen, may
 * see. These two functions are the only way game state reaches a client, so
 * this is where hidden information is kept hidden. Pure; never returns a
 * reference into the state. A card value can leave the state in exactly four
 * places: a player's own peeked cards during the first peek (`hand`), the card
 * the turn player holds (`held`, sent to that player alone), the top of the
 * discard pile, and the hands in the reveal (`revealedHands` on the big screen,
 * `revealedHand` on a player's own phone).
 */

import type { Seat } from "../../shared/game";
import { PEEK_COUNT, faceOf } from "./deck";
import type {
  LowFourCardFace,
  LowFourHeldFace,
  LowFourHostView,
  LowFourMove,
  LowFourPlayerState,
  LowFourPlayerView,
  LowFourPublicPlayer,
  LowFourRoundScore,
  LowFourSlot,
  LowFourState,
} from "./types";

/** Whose turn it is, or null while nobody has a turn. */
function turnOf(state: LowFourState): Seat | null {
  return state.phase === "playing" ? state.turn : null;
}

/** The face of the top (last) discard only; the rest of the pile is never exposed. */
function discardTopOf(state: LowFourState): LowFourCardFace | null {
  const top = state.discardPile[state.discardPile.length - 1];
  return top === undefined ? null : faceOf(top);
}

/** Public facts about every player, built field by field so no card value can leak. */
function publicPlayers(state: LowFourState): LowFourPublicPlayer[] {
  return state.players.map((player, seat) => ({
    seat,
    cardCount: player.hand.length,
    donePeeking: player.donePeeking,
    score: player.score,
  }));
}

/**
 * The held card as `seat` may see it. This is the only place a held card's value
 * leaves the state, and it goes to the holder alone: the seat whose turn it is,
 * while play is under way. Every other seat, and every other phase, gets null.
 */
function heldFor(state: LowFourState, seat: Seat): LowFourHeldFace | null {
  if (state.phase !== "playing") return null;
  if (seat !== state.turn) return null;
  if (state.held === null) return null;
  return { face: faceOf(state.held.card), from: state.held.from };
}

/**
 * The public record of a move, rebuilt field by field. Only the fields named here can
 * reach the big screen, whatever else the state's own object might carry.
 */
function publicMove(move: LowFourMove): LowFourMove {
  switch (move.type) {
    case "drew":
      return { type: "drew", seat: move.seat };
    case "tookDiscard":
      return { type: "tookDiscard", seat: move.seat };
    case "swapped":
      return { type: "swapped", seat: move.seat, cardIndex: move.cardIndex, from: move.from };
    case "discarded":
      return { type: "discarded", seat: move.seat };
    case "knocked":
      return { type: "knocked", seat: move.seat };
    default: {
      const unreachable: never = move;
      return unreachable;
    }
  }
}

/**
 * The hands of `seats` face up, in that order, or null outside the reveal. This is the only
 * place a whole hand's values leave the state: the callers decide whose hands go to whom, this
 * decides when.
 */
function revealedHands(state: LowFourState, seats: readonly LowFourPlayerState[]): LowFourCardFace[][] | null {
  if (state.phase !== "reveal") return null;
  return seats.map((player) => player.hand.map(faceOf));
}

/**
 * Round scores, the given players' in that order, or null outside the reveal. Every player is
 * scored as the reveal begins, so the 0 for an unscored player is only a type-level fallback.
 */
function roundScores(state: LowFourState, seats: readonly LowFourPlayerState[]): LowFourRoundScore[] | null {
  if (state.phase !== "reveal") return null;
  return seats.map((player) =>
    player.roundScore === null ? { points: 0, doubled: false } : { points: player.roundScore.points, doubled: player.roundScore.doubled },
  );
}

/** What `seat`'s phone may see. Throws if the seat does not exist. */
export function playerView(state: LowFourState, seat: Seat): LowFourPlayerView {
  const player = state.players[seat];
  if (player === undefined) throw new Error("Unknown seat");
  const looking = state.phase === "peeking" && !player.donePeeking;
  const hand: LowFourSlot[] = player.hand.map((card, position) =>
    looking && player.peeked.includes(position) ? faceOf(card) : null,
  );
  return {
    phase: state.phase,
    seat,
    hand,
    peeksLeft: looking ? Math.max(0, PEEK_COUNT - player.peeked.length) : 0,
    donePeeking: player.donePeeking,
    turn: turnOf(state),
    knocker: state.knocker,
    drawCount: state.drawPile.length,
    discardTop: discardTopOf(state),
    revealedHand: revealedHands(state, [player])?.[0] ?? null,
    roundScore: roundScores(state, [player])?.[0] ?? null,
    players: publicPlayers(state),
    held: heldFor(state, seat),
  };
}

/** What the shared big screen may see. It learns which pile a held card came from, never the card, and the hands only in the reveal. */
export function hostView(state: LowFourState): LowFourHostView {
  return {
    phase: state.phase,
    turn: turnOf(state),
    knocker: state.knocker,
    drawCount: state.drawPile.length,
    discardTop: discardTopOf(state),
    players: publicPlayers(state),
    revealedHands: revealedHands(state, state.players),
    roundScores: roundScores(state, state.players),
    holding: state.phase === "playing" && state.held !== null ? state.held.from : null,
    lastMove: state.lastMove === null ? null : publicMove(state.lastMove),
  };
}
