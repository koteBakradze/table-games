/**
 * What the turn player's phone is told about the ability they are using. The one card a PEEK or SPY
 * showed goes to that player alone: every other seat, and the big screen, gets nothing.
 */

import type { Seat } from "../../shared/game";
import { faceOf } from "./deck";
import type { LowFourAbilityFace, LowFourState } from "./types";

/** The ability `seat` is using, or null: also null for every seat but the turn player's, and outside play. */
export function abilityFor(state: LowFourState, seat: Seat): LowFourAbilityFace | null {
  if (state.phase !== "playing" || seat !== state.turn || state.usingAbility === null) return null;
  const { ability, seen } = state.usingAbility;
  return {
    ability,
    seen: seen === null ? null : { seat: seen.seat, cardIndex: seen.cardIndex, face: faceOf(seen.card) },
  };
}
