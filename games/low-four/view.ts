/**
 * Turns the full Low Four state into what one phone, or the shared big screen, may
 * see. These two functions are the only way game state reaches a client, so
 * this is where hidden information is kept hidden. Pure; never returns a
 * reference into the state.
 */

import type { Seat } from "../../shared/game";
import { PEEK_COUNT, faceOf } from "./deck";
import type {
  LowFourCardFace,
  LowFourHostView,
  LowFourPlayerView,
  LowFourPublicPlayer,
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
    drawCount: state.drawPile.length,
    discardTop: discardTopOf(state),
    players: publicPlayers(state),
  };
}

/** What the shared big screen may see. */
export function hostView(state: LowFourState): LowFourHostView {
  return {
    phase: state.phase,
    turn: turnOf(state),
    drawCount: state.drawPile.length,
    discardTop: discardTopOf(state),
    players: publicPlayers(state),
  };
}
