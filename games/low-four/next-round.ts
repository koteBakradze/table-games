/**
 * Moving the Low Four table on from the reveal to the next round. The caller has already
 * checked legality. Pure: never mutates the state passed in; all randomness comes from `rng`.
 */

import type { Rng } from "../../shared/game";
import type { LowFourState } from "./types";
import { dealRound } from "./setup";

/** Fixed message on purpose: an error must never carry state or card values. */
const ILLEGAL = "Illegal action";

/**
 * The next round, dealt afresh from all 52 cards and starting with a new first peek. Only the
 * totals, and who has had the drop from exactly 100, carry over; the last move, the knocker, the held card and the round scores do not.
 */
export function nextRound(state: LowFourState, rng: Rng): LowFourState {
  if (state.phase !== "reveal") throw new Error(ILLEGAL);
  return dealRound(
    state.round + 1,
    state.players.map((player) => player.score),
    rng,
    state.players.map((player) => player.droppedFrom100),
  );
}
