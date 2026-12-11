/**
 * How a Low Four round ends: the knock, and the end of a turn that stops the round in the
 * reveal, and scores it, once every other player has had a final turn. The caller has already
 * checked legality. Pure: never mutates the state passed in.
 */

import type { LowFourState } from "./types";
import { addRound, scoreRound } from "./scoring";

/** Fixed message on purpose: an error must never carry state or card values. */
const ILLEGAL = "Illegal action";

/**
 * Ends the turn player's turn; `state` is the state after their move. The turn goes to the next
 * seat round the table. If that seat is the knocker, every other player has had a final turn:
 * the round stops in the reveal, where nobody has a turn, and is scored.
 */
export function endTurn(state: LowFourState): LowFourState {
  const turn = (state.turn + 1) % state.players.length;
  const passed: LowFourState = { ...state, turn };
  return turn === state.knocker ? reveal(passed) : passed;
}

/**
 * The round stops in the reveal: every seat gets its round score, added to its total at once. A total
 * of exactly 100 drops to 50 for a player who has not had that drop yet (see `addRound`).
 */
function reveal(state: LowFourState): LowFourState {
  const scores = scoreRound(
    state.players.map((player) => player.hand),
    state.knocker,
  );
  const players = state.players.map((player, seat) => {
    const roundScore = scores[seat];
    // Cannot happen: one score per seat; satisfies noUncheckedIndexedAccess.
    if (roundScore === undefined) throw new Error(ILLEGAL);
    const added = addRound(player.score, roundScore.points, player.droppedFrom100);
    return {
      ...player,
      roundScore: { ...roundScore, dropped: added.dropped },
      score: added.total,
      droppedFrom100: player.droppedFrom100 || added.dropped,
    };
  });
  return { ...state, phase: "reveal", players };
}

/** The turn player knocks: they become the knocker, and that is their whole turn. */
export function knock(state: LowFourState): LowFourState {
  if (state.phase !== "playing" || state.held !== null || state.knocker !== null) throw new Error(ILLEGAL);
  return endTurn({
    ...state,
    knocker: state.turn,
    lastMove: { type: "knocked", seat: state.turn },
  });
}
