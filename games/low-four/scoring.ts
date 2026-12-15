/** Scoring Low Four: each seat's round score from the hands and the knocker, and the tuning constants of a game. Pure. */

import type { Seat } from "../../shared/game";
import type { LowFourCard, LowFourRoundScore } from "./types";

/** A total above this ends the game, as the reveal of that round begins. The highest total loses. */
export const LIMIT = 100;

/** A total of exactly `LIMIT` after a round drops to this, once per player per game. */
export const DROP_TO = 50;

/** What a knocker's sum is multiplied by unless it is the lowest sum (a tie counts as lowest, and scores 0). */
export const KNOCK_PENALTY = 2;

/** What every other player scores in a round someone ends with a kamikaze hand. */
export const KAMIKAZE_POINTS = 50;

function sum(hand: readonly LowFourCard[]): number {
  return hand.reduce((total, card) => total + card, 0);
}

function plain(points: number): LowFourRoundScore {
  return { points, doubled: false, dropped: false };
}

/** True for a kamikaze hand: exactly two 12s and two 13s, and no other card. */
function isKamikaze(hand: readonly LowFourCard[]): boolean {
  return hand.length === 4 && [...hand].sort((a, b) => a - b).join(",") === "12,12,13,13";
}

/** The seat holding a kamikaze hand, or null. At most one can: the deck has only two 13s. */
export function kamikazeSeat(hands: readonly (readonly LowFourCard[])[]): Seat | null {
  const seat = hands.findIndex(isKamikaze);
  return seat < 0 ? null : seat;
}

/**
 * Each seat's round score, indexed by seat. With a kamikaze hand on the table, that seat scores 0 and
 * every other seat `KAMIKAZE_POINTS`, nothing else counting. Otherwise each seat scores the sum of its
 * hand, except the knocker: a knocker with the lowest sum (a tie counts as lowest) scores 0, and a
 * knocker beaten by someone has the sum multiplied by `KNOCK_PENALTY` and flagged as doubled.
 */
export function scoreRound(hands: readonly (readonly LowFourCard[])[], knocker: Seat | null): LowFourRoundScore[] {
  const kamikaze = kamikazeSeat(hands);
  if (kamikaze !== null) return hands.map((_, seat) => plain(seat === kamikaze ? 0 : KAMIKAZE_POINTS));
  const sums = hands.map(sum);
  return sums.map((points, seat) => {
    if (seat !== knocker) return plain(points);
    const lowest = sums.every((other) => points <= other);
    return lowest ? plain(0) : { points: points * KNOCK_PENALTY, doubled: true, dropped: false };
  });
}

/** Round scores when only `seat` scores (its hand passed the limit): its sum, and 0 for every other seat. */
export function scoreOnly(hands: readonly (readonly LowFourCard[])[], seat: Seat): LowFourRoundScore[] {
  return hands.map((hand, other) => plain(other === seat ? sum(hand) : 0));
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
