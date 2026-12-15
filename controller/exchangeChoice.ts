// What the one Exchange button does with the cards a player has marked. Pure: it only reads the
// legal actions the server listed, and decides nothing about the rules.

import type { LowFourAction } from "../games/low-four/types";

/** What pressing Exchange does: swap at once, go on to choosing the place, or nothing. */
export type PickOutcome = { kind: "swap"; cardIndex: number } | { kind: "place" } | { kind: "none" };

/**
 * One marked card is a plain swap of that position. Two or more go on to choosing where the held
 * card goes; the server, not the phone, decides afterwards whether they were the same value. Never
 * anything unless the server lists exactly that action. `marked` is ascending.
 */
export function pickOutcome(legalActions: LowFourAction[], marked: readonly number[]): PickOutcome {
  if (marked.length === 1) {
    const cardIndex = marked[0];
    const swap = legalActions.some((action) => action.type === "swap" && action.cardIndex === cardIndex);
    return swap && cardIndex !== undefined ? { kind: "swap", cardIndex } : { kind: "none" };
  }
  const exchange = legalActions.some(
    (action) =>
      action.type === "exchange" &&
      action.cardIndexes.length === marked.length &&
      action.cardIndexes.every((position, i) => position === marked[i]),
  );
  return marked.length >= 2 && exchange ? { kind: "place" } : { kind: "none" };
}
