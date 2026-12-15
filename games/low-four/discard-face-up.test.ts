// A card taken from the discard pile goes into the hand face up and stays face up for the whole
// table until the round ends (as in Cabo); a card drawn from the draw pile goes in face down.
// Through the assembled Low Four module only.

import { describe, expect, test } from "bun:test";
import type { Rng } from "../../shared/game";
import { lowFour } from "./index";
import type { LowFourAction, LowFourState } from "./types";
import { countFaces, holding, seededRng } from "./test-helpers";

const rng: Rng = seededRng(10);
const HANDS = [
  [5, 5, 8, 2],
  [1, 2, 3, 4],
  [6, 7, 9, 10],
];

function act(state: LowFourState, action: LowFourAction): LowFourState {
  return lowFour.apply(state, 0, action, rng);
}

/** Seat 0's cards as `viewer` sees them (-1 = the big screen): a value, or null for face down. */
function shown(state: LowFourState, viewer = -1): (number | null)[] {
  const view = viewer < 0 ? lowFour.hostView(state) : lowFour.playerView(state, viewer);
  return view.players[0]?.shown.map((slot) => slot?.value ?? null) ?? [];
}

describe("a card from the discard pile in the hand", () => {
  test("swapped in, it lies face up for the big screen and every phone", () => {
    const next = act(holding(HANDS, 0, 0, "discard"), { type: "swap", cardIndex: 2 });
    expect(next.players[0]?.hand).toEqual([5, 5, 0, 2]);
    for (const viewer of [-1, 0, 1, 2]) expect(shown(next, viewer)).toEqual([null, null, 0, null]);
    expect(lowFour.playerView(next, 0).hand.map((slot) => slot?.value ?? null)).toEqual([null, null, 0, null]);
    // The face up 0 and the discard top (the 8 it replaced).
    expect(countFaces(lowFour.hostView(next))).toBe(2);
  });

  test("exchanged in, it lies face up at the place chosen", () => {
    const next = act(holding(HANDS, 0, 0, "discard"), { type: "exchange", cardIndexes: [0, 1], placeIndex: 1 });
    expect(next.players[0]?.hand).toEqual([8, 0, 2]);
    expect(shown(next)).toEqual([null, 0, null]);
  });

  test("added by a wrong pick, it lies face up at the end", () => {
    const next = act(holding(HANDS, 0, 0, "discard"), { type: "exchange", cardIndexes: [2, 3], placeIndex: 0 });
    expect(shown(next)).toEqual([null, null, 8, 2, 0]);
  });

  test("stays face up through the other turns, and the next deal turns it face down", () => {
    // Seat 2 knocked: seat 0 and then seat 1 have their final turns.
    let state = act(holding(HANDS, 0, 0, "discard", 2), { type: "swap", cardIndex: 0 });
    state = lowFour.apply(lowFour.apply(state, 1, { type: "draw" }, rng), 1, { type: "discard" }, rng);
    expect(lowFour.hostView(state).phase).toBe("reveal");
    expect(shown(state)).toEqual([0, null, null, null]);
    const dealt = lowFour.apply(state, 0, { type: "nextRound" }, rng);
    expect(shown(dealt)).toEqual([null, null, null, null]);
  });
});

describe("a card from the draw pile in the hand", () => {
  test("goes in face down, as before", () => {
    const next = act(holding(HANDS, 7), { type: "swap", cardIndex: 0 });
    expect(shown(next)).toEqual([null, null, null, null]);
    expect(JSON.stringify(lowFour.hostView(next))).not.toContain('"value":7');
  });
});
