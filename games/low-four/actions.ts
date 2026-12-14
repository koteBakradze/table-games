/**
 * Applies one player's action to the Low Four state and returns the new state.
 * Pure: never mutates the state passed in; unchanged parts are shared by reference.
 */

import type { Rng, Seat } from "../../shared/game";
import type { LowFourAction, LowFourPlayerState, LowFourState } from "./types";
import { legalActions } from "./rules";
import { discardHeld, drawCard, swapHeld, takeDiscard } from "./turn";
import { exchangeCards } from "./match";
import { doneAbility, lookAt, swapCards, useAbility } from "./ability";
import { knock } from "./round-end";
import { nextRound } from "./next-round";

/** Fixed message on purpose: an error must never carry state or card values. */
const ILLEGAL = "Illegal action";

/** True if both values are equal, looking inside arrays (an exchange names several positions). */
function sameValue(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, i) => sameValue(item, b[i]));
  return a === b;
}

/** True if both actions have the same type and the same value in every other field (positions, seats). */
function sameAction(a: LowFourAction, b: LowFourAction): boolean {
  const left: Record<string, unknown> = { ...a };
  const right: Record<string, unknown> = { ...b };
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every((key) => sameValue(left[key], right[key]));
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
    case "exchange":
      return exchangeCards(state, action.cardIndexes, action.placeIndex);
    case "useAbility":
      return useAbility(state);
    case "abilityPeek":
      return lookAt(state, seat, action.cardIndex);
    case "abilitySpy":
      return lookAt(state, action.seat, action.cardIndex);
    case "abilitySwap":
      return swapCards(state, action.cardIndex, action.seat, action.targetIndex);
    case "doneAbility":
      return doneAbility(state);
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
