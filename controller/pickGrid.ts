// Class names for the grids of cards on the phone, which have to cope with a hand that has grown or
// shrunk after exchanges: more cards need more columns to fit a short phone.

/** The class of the grid of large cards a player picks from, for a hand of `size` cards. */
export function pickGridClass(size: number): string {
  if (size <= 4) return "turn-pick";
  return size <= 6 ? "turn-pick turn-pick-many" : "turn-pick turn-pick-lots";
}

/** The class of the row of small cards that shows a hand, for a hand of `size` cards. */
export function handCardsClass(size: number): string {
  return size <= 4 ? "hand-cards" : "hand-cards hand-cards-many";
}
