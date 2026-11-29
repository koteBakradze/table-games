/**
 * Which actions a player may take right now in Low Four.
 *
 * Pure: no I/O, no randomness, no mutation of the state.
 */

import type { Seat } from "../../shared/game";
import type { LowFourAction, LowFourState } from "./types";
import { PEEK_COUNT } from "./deck";

/** Every action this seat may take right now. Empty if none. */
export function legalActions(state: LowFourState, seat: Seat): LowFourAction[] {
  const player = state.players[seat];
  if (player === undefined) return [];

  switch (state.phase) {
    case "peeking": {
      if (player.donePeeking) return [];
      if (player.peeked.length >= PEEK_COUNT) return [{ type: "donePeeking" }];
      // Only positions in this seat's own hand, in ascending order.
      const actions: LowFourAction[] = [];
      for (let i = 0; i < player.hand.length; i++) {
        if (!player.peeked.includes(i)) actions.push({ type: "peek", cardIndex: i });
      }
      return actions;
    }
    case "playing":
      // Turn actions (draw, swap, discard) are added here in a later milestone.
      return [];
    default: {
      const unreachable: never = state.phase;
      return unreachable;
    }
  }
}
