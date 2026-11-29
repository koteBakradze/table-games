/**
 * Turns the full Cabo state into what one phone, or the shared big screen, may
 * see. These two functions are the only way game state reaches a client, so
 * this is where hidden information is kept hidden. Pure; never returns a
 * reference into the state.
 */

import type { Seat } from "../../shared/game";
import { PEEK_COUNT, faceOf } from "./deck";
import type {
  CaboCardFace,
  CaboHostView,
  CaboPlayerView,
  CaboPublicPlayer,
  CaboSlot,
  CaboState,
} from "./types";

/** Whose turn it is, or null while nobody has a turn. */
function turnOf(state: CaboState): Seat | null {
  return state.phase === "playing" ? state.turn : null;
}

/** The face of the top (last) discard only; the rest of the pile is never exposed. */
function discardTopOf(state: CaboState): CaboCardFace | null {
  const top = state.discardPile[state.discardPile.length - 1];
  return top === undefined ? null : faceOf(top);
}

/** Public facts about every player, built field by field so no card value can leak. */
function publicPlayers(state: CaboState): CaboPublicPlayer[] {
  return state.players.map((player, seat) => ({
    seat,
    cardCount: player.hand.length,
    donePeeking: player.donePeeking,
    score: player.score,
  }));
}

/** What `seat`'s phone may see. Throws if the seat does not exist. */
export function playerView(state: CaboState, seat: Seat): CaboPlayerView {
  const player = state.players[seat];
  if (player === undefined) throw new Error("Unknown seat");
  const looking = state.phase === "peeking" && !player.donePeeking;
  const hand: CaboSlot[] = player.hand.map((card, position) =>
    looking && player.peeked.includes(position) ? faceOf(card) : null,
  );
  return {
    phase: state.phase,
    seat,
    hand,
    peeksLeft: looking ? Math.max(0, PEEK_COUNT - player.peeked.length) : 0,
    donePeeking: player.donePeeking,
    turn: turnOf(state),
    drawCount: state.drawPile.length,
    discardTop: discardTopOf(state),
    players: publicPlayers(state),
  };
}

/** What the shared big screen may see. */
export function hostView(state: CaboState): CaboHostView {
  return {
    phase: state.phase,
    turn: turnOf(state),
    drawCount: state.drawPile.length,
    discardTop: discardTopOf(state),
    players: publicPlayers(state),
  };
}
