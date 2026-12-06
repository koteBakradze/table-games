/** Scoring Low Four: each seat's round score from the hands and the knocker, and the tuning constants of a game. Pure. */

import type { Seat } from "../../shared/game";
import type { LowFourCard, LowFourRoundScore } from "./types";

/** How many rounds a game has. The game does not end after the last one yet; a later ticket ends it there. */
export const ROUND_COUNT = 5;

/** What a knocker's sum is multiplied by unless it is strictly lower than every other sum. */
export const KNOCK_PENALTY = 2;

function sum(hand: readonly LowFourCard[]): number {
  return hand.reduce((total, card) => total + card, 0);
}

/**
 * Each seat's round score, indexed by seat: the sum of its hand. The knocker's sum is multiplied
 * by `KNOCK_PENALTY`, and flagged as doubled, unless it is strictly lower than every other sum.
 */
export function scoreRound(hands: readonly (readonly LowFourCard[])[], knocker: Seat | null): LowFourRoundScore[] {
  const sums = hands.map(sum);
  return sums.map((points, seat) => {
    if (seat !== knocker) return { points, doubled: false };
    const strictlyLowest = sums.every((other, otherSeat) => otherSeat === seat || points < other);
    return strictlyLowest ? { points, doubled: false } : { points: points * KNOCK_PENALTY, doubled: true };
  });
}
