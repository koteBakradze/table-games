/** The Low Four deck: which cards exist, shuffling, and the one place a card face is built. Pure. */

import type { Rng } from "../../shared/game";
import type { LowFourAbility, LowFourCard, LowFourCardFace } from "./types";

/** Cards dealt to each player. */
export const HAND_SIZE = 4;

/** How many of their own cards each player looks at before play starts. */
export const PEEK_COUNT = 2;

/** A wrong pick that leaves a hand with more cards than this ends the round at once; only that hand scores. */
export const MAX_HAND = 6;

/**
 * A fresh, unshuffled 52-card deck in ascending order.
 * Counts: two 0s, four each of 1 to 12 (48 cards), two 13s. 2 + 48 + 2 = 52.
 */
export function buildDeck(): LowFourCard[] {
  const deck: LowFourCard[] = [];
  for (let value = 0; value <= 13; value++) {
    const copies = value === 0 || value === 13 ? 2 : 4;
    for (let n = 0; n < copies; n++) deck.push(value);
  }
  return deck;
}

/** Returns a new shuffled array; `cards` is not modified. All randomness comes from `rng`. */
export function shuffle(cards: readonly LowFourCard[], rng: Rng): LowFourCard[] {
  const result = [...cards];
  // Fisher-Yates, from the last index down to 1.
  for (let i = result.length - 1; i >= 1; i--) {
    const j = Math.floor(rng() * (i + 1));
    const a = result[i];
    const b = result[j];
    // Cannot happen for in-range indexes; satisfies noUncheckedIndexedAccess.
    if (a === undefined || b === undefined) continue;
    result[i] = b;
    result[j] = a;
  }
  return result;
}

/** The ability printed on a card of this value, or null. */
export function abilityOf(value: LowFourCard): LowFourAbility | null {
  if (value === 7 || value === 8) return "peek";
  if (value === 9 || value === 10) return "spy";
  if (value === 11 || value === 12) return "swap";
  return null;
}

/** The face a client sees for a card of this value. The only place a LowFourCardFace is built. */
export function faceOf(value: LowFourCard): LowFourCardFace {
  return { value, ability: abilityOf(value) };
}
