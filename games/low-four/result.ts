/**
 * The end of a Low Four game: it is over as the reveal of the last round begins, and its result
 * is the totals with every seat holding the lowest total as a winner. Pure; never mutates the
 * state passed in.
 */

import type { GameResult } from "../../shared/game";
import type { LowFourState } from "./types";
import { ROUND_COUNT } from "./scoring";

/** True from the moment the reveal of the last round begins. */
export function isGameOver(state: LowFourState): boolean {
  return state.phase === "reveal" && state.round >= ROUND_COUNT;
}

/** The totals as scores, one per seat, and every seat with the lowest total as a winner; null while the game is running. */
export function result(state: LowFourState): GameResult | null {
  if (!isGameOver(state)) return null;
  const scores = state.players.map((player) => player.score);
  const lowest = Math.min(...scores);
  const winners = scores.flatMap((total, seat) => (total === lowest ? [seat] : []));
  return { scores, winners };
}
