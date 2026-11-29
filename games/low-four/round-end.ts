/**
 * How a Low Four round ends: the knock, and the passing of the turn that stops the round in
 * the reveal once every other player has had a final turn. The caller has already checked
 * legality. Pure: never mutates the state passed in.
 */

import type { LowFourState } from "./types";

/** Fixed message on purpose: an error must never carry state or card values. */
const ILLEGAL = "Illegal action";

/**
 * The turn and phase after the current turn player's turn ends. The turn goes to the next
 * seat round the table. If that seat is the knocker, every other player has had a final turn:
 * the round stops in the reveal, where nobody has a turn.
 */
export function passTurn(state: LowFourState): Pick<LowFourState, "turn" | "phase"> {
  const turn = (state.turn + 1) % state.players.length;
  return { turn, phase: turn === state.knocker ? "reveal" : state.phase };
}

/** The turn player knocks: they become the knocker, and that is their whole turn. */
export function knock(state: LowFourState): LowFourState {
  if (state.phase !== "playing" || state.held !== null || state.knocker !== null) throw new Error(ILLEGAL);
  const knocked: LowFourState = {
    ...state,
    knocker: state.turn,
    lastMove: { type: "knocked", seat: state.turn },
  };
  return { ...knocked, ...passTurn(knocked) };
}
