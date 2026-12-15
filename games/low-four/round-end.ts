/**
 * How a Low Four round ends, and the reveal it ends in, where it is scored: after the last final
 * turn of a knock, at the end of the turn that took the last card of the draw pile, or at once when a
 * wrong pick leaves a hand with more than `MAX_HAND` cards. The caller has already checked legality.
 * Pure: never mutates the state passed in.
 */

import type { Seat } from "../../shared/game";
import type { LowFourRoundEnd, LowFourRoundScore, LowFourState } from "./types";
import { addRound, kamikazeSeat, scoreOnly, scoreRound } from "./scoring";

/** Fixed message on purpose: an error must never carry state or card values. */
const ILLEGAL = "Illegal action";

/**
 * Ends the turn player's turn; `state` is the state after their move. The turn goes to the next
 * seat round the table. The round stops in the reveal, where nobody has a turn, if the draw pile is
 * empty, or if that next seat is the knocker (every other player has had a final turn).
 */
export function endTurn(state: LowFourState): LowFourState {
  const turn = (state.turn + 1) % state.players.length;
  const passed: LowFourState = { ...state, turn };
  if (state.drawPile.length === 0) return reveal(passed, { type: "drawPileEmpty" });
  return turn === state.knocker ? reveal(passed, { type: "knock" }) : passed;
}

/** The round stops at once because `seat`'s hand has passed the limit: only that seat scores. */
export function endForTooManyCards(state: LowFourState, seat: Seat): LowFourState {
  return reveal(state, { type: "tooManyCards", seat });
}

/** Every seat's round score for a round that ended as `end` says, and how it is announced. */
function scoresFor(state: LowFourState, end: LowFourRoundEnd): { scores: LowFourRoundScore[]; end: LowFourRoundEnd } {
  const hands = state.players.map((player) => player.hand);
  if (end.type === "tooManyCards") return { scores: scoreOnly(hands, end.seat), end };
  const kamikaze = kamikazeSeat(hands);
  return { scores: scoreRound(hands, state.knocker), end: kamikaze === null ? end : { type: "kamikaze", seat: kamikaze } };
}

/**
 * The round stops in the reveal: every seat gets its round score, added to its total at once. A total
 * of exactly 100 drops to 50 for a player who has not had that drop yet (see `addRound`).
 */
function reveal(state: LowFourState, ended: LowFourRoundEnd): LowFourState {
  const { scores, end } = scoresFor(state, ended);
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
  return { ...state, phase: "reveal", players, roundEnd: end };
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
