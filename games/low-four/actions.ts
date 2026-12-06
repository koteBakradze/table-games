/**
 * Applies one player's action to the Low Four state and returns the new state.
 * Pure: never mutates the state passed in; unchanged parts are shared by reference.
 */

import type { Rng, Seat } from "../../shared/game";
import type { LowFourAction, LowFourPlayerState, LowFourState } from "./types";
import { legalActions } from "./rules";
import { discardHeld, drawCard, swapHeld, takeDiscard } from "./turn";
import { knock } from "./round-end";
import { nextRound } from "./next-round";

/** Fixed message on purpose: an error must never carry state or card values. */
const ILLEGAL = "Illegal action";

/** True if both actions have the same type and, for "peek" and "swap", the same card position. */
function sameAction(a: LowFourAction, b: LowFourAction): boolean {
  if (a.type === "peek") return b.type === "peek" && a.cardIndex === b.cardIndex;
  if (a.type === "swap") return b.type === "swap" && a.cardIndex === b.cardIndex;
  return a.type === b.type;
}

/** Returns a new state whose `players` array is a copy with that one seat replaced. */
function withPlayer(state: LowFourState, seat: Seat, player: LowFourPlayerState): LowFourState {
  return { ...state, players: state.players.map((p, i) => (i === seat ? player : p)) };
}

/**
 * Returns the state after `seat` takes `action`. Throws if the action is not legal for that seat right now.
 *
 * `rng` is used only to shuffle the discards under the top one into a new draw pile when the draw pile runs out,
 * and to shuffle the full deck for the next round's deal.
 */
export function apply(state: LowFourState, seat: Seat, action: LowFourAction, rng: Rng): LowFourState {
  if (!legalActions(state, seat).some((legal) => sameAction(legal, action))) {
    throw new Error(ILLEGAL);
  }
  const player = state.players[seat];
  if (player === undefined) throw new Error(ILLEGAL);

  switch (action.type) {
    case "peek":
      return withPlayer(state, seat, { ...player, peeked: [...player.peeked, action.cardIndex] });
    case "donePeeking": {
      // The peeked cards are turned back face down.
      const next = withPlayer(state, seat, { ...player, donePeeking: true, peeked: [] });
      // `turn` stays as setup chose it.
      return next.players.every((p) => p.donePeeking) ? { ...next, phase: "playing" } : next;
    }
    case "draw":
      return drawCard(state, rng);
    case "takeDiscard":
      return takeDiscard(state);
    case "swap":
      return swapHeld(state, action.cardIndex);
    case "discard":
      return discardHeld(state);
    case "knock":
      return knock(state);
    case "nextRound":
      return nextRound(state, rng);
    default: {
      const unreachable: never = action;
      void unreachable;
      throw new Error(ILLEGAL);
    }
  }
}
