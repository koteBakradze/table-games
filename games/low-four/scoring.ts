/** Scoring Low Four: each seat's round score from the hands and the knocker, and the tuning constants of a game. Pure. */

import type { Seat } from "../../shared/game";
import type { LowFourCard, LowFourRoundScore } from "./types";

/** A total above this ends the game, as the reveal of that round begins. The highest total loses. */
export const LIMIT = 100;

/** A total of exactly `LIMIT` after a round drops to this, once per player per game. */
export const DROP_TO = 50;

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
    if (seat !== knocker) return { points, doubled: false, dropped: false };
    const strictlyLowest = sums.every((other, otherSeat) => otherSeat === seat || points < other);
    return strictlyLowest ? { points, doubled: false, dropped: false } : { points: points * KNOCK_PENALTY, doubled: true, dropped: false };
  });
}

/**
 * A player's new total after a round: the old total plus the round's points, except that a total of
 * exactly `LIMIT` drops to `DROP_TO` if this player has not had that drop yet. Passing 100 on the way
 * (101, 105) is never dropped. `dropped` says whether the drop happened.
 */
export function addRound(total: number, points: number, alreadyDropped: boolean): { total: number; dropped: boolean } {
  const sum = total + points;
  if (sum === LIMIT && !alreadyDropped) return { total: DROP_TO, dropped: true };
  return { total: sum, dropped: false };
}
