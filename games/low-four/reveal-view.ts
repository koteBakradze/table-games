/**
 * What the views hold of the reveal: the hands face up and the round scores. These are the
 * only places a whole hand's values, or a sum of them, leave the state, and only while the
 * phase is the reveal. The callers in `./view` decide whose go to whom; this file decides when.
 * Pure; never returns a reference into the state.
 */

import { faceOf } from "./deck";
import type { LowFourCardFace, LowFourPlayerState, LowFourRoundEnd, LowFourRoundScore, LowFourState } from "./types";

/** How the round ended, rebuilt field by field (a seat at most, never a card), or null outside the reveal. */
export function roundEndOf(state: LowFourState): LowFourRoundEnd | null {
  const end = state.roundEnd;
  if (state.phase !== "reveal" || end === null) return null;
  switch (end.type) {
    case "knock":
    case "drawPileEmpty":
      return { type: end.type };
    case "kamikaze":
    case "tooManyCards":
      return { type: end.type, seat: end.seat };
  }
}

/** The hands of `seats` face up, in that order, or null outside the reveal. */
export function revealedHands(state: LowFourState, seats: readonly LowFourPlayerState[]): LowFourCardFace[][] | null {
  if (state.phase !== "reveal") return null;
  return seats.map((player) => player.hand.map(faceOf));
}

/**
 * Round scores, the given players' in that order, or null outside the reveal. Every player is
 * scored as the reveal begins, so the 0 for an unscored player is only a type-level fallback.
 */
export function roundScores(state: LowFourState, seats: readonly LowFourPlayerState[]): LowFourRoundScore[] | null {
  if (state.phase !== "reveal") return null;
  return seats.map((player) =>
    player.roundScore === null
      ? { points: 0, doubled: false, dropped: false }
      : { points: player.roundScore.points, doubled: player.roundScore.doubled, dropped: player.roundScore.dropped },
  );
}
