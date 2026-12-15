/**
 * Moving the Low Four table on from the reveal to the next round. The caller has already
 * checked legality. Pure: never mutates the state passed in; all randomness comes from `rng`.
 */

import type { Rng, Seat } from "../../shared/game";
import type { LowFourState } from "./types";
import { dealRound } from "./setup";

/** Fixed message on purpose: an error must never carry state or card values. */
const ILLEGAL = "Illegal action";

/**
 * Who starts the next round: the seat with the lowest round score in this one. On a tie, the tied
 * seat closest to this round's starter, going round the table from the starter itself.
 */
export function nextStarter(state: LowFourState): Seat {
  const count = state.players.length;
  const points = state.players.map((player) => player.roundScore?.points ?? 0);
  const lowest = Math.min(...points);
  for (let step = 0; step < count; step++) {
    const seat = (state.starter + step) % count;
    if (points[seat] === lowest) return seat;
  }
  return state.starter;
}

/**
 * The next round, dealt afresh from all 52 cards and starting with a new first peek. Only the
 * totals, and who has had the drop from exactly 100, carry over; the last move, the knocker, the
 * held card, the round end and the round scores do not. `nextStarter` takes the first turn.
 */
export function nextRound(state: LowFourState, rng: Rng): LowFourState {
  if (state.phase !== "reveal") throw new Error(ILLEGAL);
  return dealRound(
    state.round + 1,
    state.players.map((player) => player.score),
    rng,
    state.players.map((player) => player.droppedFrom100),
    nextStarter(state),
  );
}
