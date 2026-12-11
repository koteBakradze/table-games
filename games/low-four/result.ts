/**
 * The end of a Low Four game: it is over as soon as a reveal shows any total above `LIMIT`. The
 * result is the totals, with every seat holding the lowest total as a winner. The ranking, lowest
 * total first and highest last, is in `./ranking`. Pure; never mutates the state passed in.
 */

import type { GameResult } from "../../shared/game";
import type { LowFourState } from "./types";
import { LIMIT } from "./scoring";

/** True from the moment a reveal begins in which some total is above `LIMIT`. */
export function isGameOver(state: LowFourState): boolean {
  return state.phase === "reveal" && state.players.some((player) => player.score > LIMIT);
}

/** The totals as scores, one per seat, and every seat with the lowest total as a winner; null while the game is running. */
export function result(state: LowFourState): GameResult | null {
  if (!isGameOver(state)) return null;
  const scores = state.players.map((player) => player.score);
  const lowest = Math.min(...scores);
  const winners = scores.flatMap((total, seat) => (total === lowest ? [seat] : []));
  return { scores, winners };
}
