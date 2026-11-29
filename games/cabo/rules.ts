/**
 * Which actions a player may take right now in Cabo.
 *
 * Pure: no I/O, no randomness, no mutation of the state.
 */

import type { Seat } from "../../shared/game";
import type { CaboAction, CaboState } from "./types";
import { PEEK_COUNT } from "./deck";

/** Every action this seat may take right now. Empty if none. */
export function legalActions(state: CaboState, seat: Seat): CaboAction[] {
  const player = state.players[seat];
  if (player === undefined) return [];

  switch (state.phase) {
    case "peeking": {
      if (player.donePeeking) return [];
      if (player.peeked.length >= PEEK_COUNT) return [{ type: "donePeeking" }];
      // Only positions in this seat's own hand, in ascending order.
      const actions: CaboAction[] = [];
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
