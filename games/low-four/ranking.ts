/** The final ranking of a finished Low Four game. Pure. */

import type { Seat } from "../../shared/game";
import type { LowFourState } from "./types";
import { isGameOver } from "./result";

/**
 * Every seat from the lowest total (first place) to the highest (last, the loser). Seats with equal
 * totals keep seat order, and share a place on screen because the screen compares the totals. Null
 * while the game is running.
 */
export function rankingOf(state: LowFourState): Seat[] | null {
  if (!isGameOver(state)) return null;
  return state.players
    .map((player, seat) => ({ seat, score: player.score }))
    .sort((a, b) => a.score - b.score || a.seat - b.seat)
    .map((entry) => entry.seat);
}
