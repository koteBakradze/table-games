// A wrong pick of three or more cards also costs a penalty card: the top of the draw pile, added
// face down at the end of the hand, unseen (as in Cabo). Through the assembled Low Four module only.

import { describe, expect, test } from "bun:test";
import type { Rng } from "../../shared/game";
import { lowFour } from "./index";
import type { LowFourState } from "./types";
import { holding, seededRng } from "./test-helpers";

const rng: Rng = seededRng(7);
const HANDS = [
  [5, 8, 3, 2],
  [1, 2, 3, 4],
];

function exchange(state: LowFourState, cardIndexes: number[]): LowFourState {
  return lowFour.apply(state, 0, { type: "exchange", cardIndexes, placeIndex: 0 }, rng);
}

function shown(state: LowFourState): (number | null)[] {
  return lowFour.hostView(state).players[0]?.shown.map((slot) => slot?.value ?? null) ?? [];
}

describe("the penalty card", () => {
  test("three wrong cards: the top of the draw pile joins the hand face down after the held card", () => {
    const next = exchange(holding(HANDS, 0, 0, "draw", null, [], [5, 6, 11]), [0, 1, 2]);
    expect(next.players[0]?.hand).toEqual([5, 8, 3, 2, 0, 11]);
    expect(shown(next)).toEqual([5, 8, 3, null, null, null]);
    expect(lowFour.hostView(next).drawCount).toBe(2);
    expect(lowFour.hostView(next).lastMove).toEqual({ type: "mismatched", seat: 0, cardIndexes: [0, 1, 2], penaltyCard: true });
    expect(lowFour.hostView(next).turn).toBe(1);
  });

  test("nobody sees the penalty card, its taker neither", () => {
    const next = exchange(holding(HANDS, 0, 0, "draw", null, [], [5, 6, 11]), [0, 1, 2]);
    expect(JSON.stringify(lowFour.hostView(next))).not.toContain('"value":11');
    for (const seat of [0, 1]) expect(JSON.stringify(lowFour.playerView(next, seat))).not.toContain('"value":11');
  });

  test("four wrong cards cost one penalty card too", () => {
    const next = exchange(holding(HANDS, 0), [0, 1, 2, 3]);
    expect(next.players[0]?.hand).toEqual([5, 8, 3, 2, 0, 3]);
  });

  test("two wrong cards cost no penalty card", () => {
    const next = exchange(holding(HANDS, 0), [0, 1]);
    expect(next.players[0]?.hand).toEqual([5, 8, 3, 2, 0]);
    expect(lowFour.hostView(next).drawCount).toBe(3);
    expect(lowFour.hostView(next).lastMove).toEqual({ type: "mismatched", seat: 0, cardIndexes: [0, 1], penaltyCard: false });
  });

  test("with the draw pile already empty there is no penalty card, and the round ends", () => {
    const next = exchange(holding(HANDS, 0, 0, "draw", null, [], []), [0, 1, 2]);
    expect(next.players[0]?.hand).toEqual([5, 8, 3, 2, 0]);
    expect(lowFour.hostView(next).roundEnd).toEqual({ type: "drawPileEmpty" });
  });

  test("a penalty card that was the last card ends the round", () => {
    const next = exchange(holding(HANDS, 0, 0, "discard", null, [], [11]), [0, 1, 2]);
    expect(next.players[0]?.hand).toEqual([5, 8, 3, 2, 0, 11]);
    expect(lowFour.hostView(next).roundEnd).toEqual({ type: "drawPileEmpty" });
  });
});
