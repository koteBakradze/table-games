// The end of a game: the result once a total passes 100, through the assembled Low Four module only.
// The limit itself, the drop from exactly 100 and the ranking are in `limit.test.ts`; a whole game of
// random legal play is in `random-game.test.ts`.

import { describe, expect, test } from "bun:test";
import { lowFour } from "./index";
import { knockToReveal, finishPeek, revealOf, seededRng } from "./test-helpers";

const NEXT = { type: "nextRound" } as const;

/** Hands where seat 0 knocks with the strictly lowest sum (1) and seat 1 scores `other`. */
const table = (other: number) => [[0, 0, 0, 1], [other, 0, 0, 0]];

describe("when the game is over", () => {
  test("the result is null at every moment of a round that ends with everyone at 100 or less", () => {
    const rng = seededRng(5);
    const playing = finishPeek(lowFour.setup(3, rng), rng);
    const reveal = knockToReveal(playing, rng);
    expect(Math.max(...lowFour.hostView(reveal).players.map((player) => player.score))).toBeLessThanOrEqual(100);
    for (const moment of [playing, reveal]) expect(lowFour.result(moment)).toBeNull();
  });

  test("the result is null in the middle of the round that takes a total over 100, and non-null as its reveal begins", () => {
    let state = revealOf(table(0), 0, 4, [0, 0]);
    expect(lowFour.result(state)).toBeNull();
    state = revealOf(table(11), 0, 4, [0, 95]);
    expect(lowFour.result(state)).not.toBeNull();
  });
});

describe("the result", () => {
  test("its scores are the totals, one per seat", () => {
    for (const playerCount of [2, 3, 4]) {
      const state = revealOf(Array.from({ length: playerCount }, (_, i) => (i === 1 ? [13, 0, 0, 0] : [0, 0, 0, 1])), 0, 7, [0, 95, 20, 30].slice(0, playerCount));
      const result = lowFour.result(state);
      expect(result?.scores).toHaveLength(playerCount);
      expect(result?.scores).toEqual(lowFour.hostView(state).players.map((player) => player.score));
    }
  });

  test("the one seat with the lowest total is the only winner", () => {
    const state = revealOf([[1, 1, 1, 1], [5, 5, 5, 5]], 1, 5, [10, 80]);
    expect(lowFour.result(state)).toEqual({ scores: [14, 120], winners: [0] });
  });

  test("seats tied for the lowest total are all winners", () => {
    // Seat 2 knocks with the highest sum (36) and is doubled to 72, so it ends on 142 while seats 0 and 1 tie on 10.
    const state = revealOf([[1, 2, 3, 4], [4, 3, 2, 1], [9, 9, 9, 9]], 2, 5, [0, 0, 70]);
    expect(lowFour.result(state)).toEqual({ scores: [10, 10, 142], winners: [0, 1] });
  });

  test("no seat has a legal action once the result is non-null, so there is no next round", () => {
    const rng = seededRng(7);
    const state = revealOf([[1, 2, 3, 4], [4, 3, 2, 1], [9, 9, 9, 9]], 0, 5, [0, 0, 70]);
    expect(lowFour.result(state)).not.toBeNull();
    for (let seat = 0; seat < state.players.length; seat++) {
      expect(lowFour.legalActions(state, seat)).toEqual([]);
      expect(() => lowFour.apply(state, seat, NEXT, rng)).toThrow();
    }
  });

  test("asking for the result does not change the state it is given", () => {
    const state = revealOf(table(11), 0, 3, [0, 95]);
    const before = JSON.stringify(state);
    lowFour.result(state);
    expect(JSON.stringify(state)).toBe(before);
  });
});
