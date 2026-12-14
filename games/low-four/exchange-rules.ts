/**
 * Which exchanges the turn player may make: every pick of two or more cards of their hand, each with
 * every place the held card may take in the resulting hand. A wrong pick is legal too, so the list
 * depends on the hand's size alone and never tells a right pick from a wrong one. Pure.
 */

import type { LowFourAction } from "./types";

/** Every exchange for a hand of `size` cards: ascending positions, at least two, and each place 0 up to `size` minus the picked count. */
export function exchangeActions(size: number): LowFourAction[] {
  const actions: LowFourAction[] = [];
  for (let mask = 1; mask < 2 ** size; mask++) {
    const cardIndexes: number[] = [];
    for (let position = 0; position < size; position++) {
      if (Math.floor(mask / 2 ** position) % 2 === 1) cardIndexes.push(position);
    }
    if (cardIndexes.length < 2) continue;
    for (let placeIndex = 0; placeIndex <= size - cardIndexes.length; placeIndex++) {
      actions.push({ type: "exchange", cardIndexes: [...cardIndexes], placeIndex });
    }
  }
  return actions;
}
