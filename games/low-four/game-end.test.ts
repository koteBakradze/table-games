// The end of a game: the result after the last round, through the assembled Low Four module only.
// A whole game of random legal play is in `random-game.test.ts`.

import { describe, expect, test } from "bun:test";
import type { Rng } from "../../shared/game";
import { lowFour } from "./index";
import type { LowFourState } from "./types";
import { finishPeek, knockToReveal, revealOf, seededRng, takeTurn, turnSeat } from "./test-helpers";

const NEXT = { type: "nextRound" } as const;
const KNOCK = { type: "knock" } as const;

/** A new game of `playerCount` played to the first turn of round `round`, every earlier round ended by a knock at once. */
function startOfRound(playerCount: number, round: number, rng: Rng): LowFourState {
  let state = finishPeek(lowFour.setup(playerCount, rng), rng);
  for (let next = 2; next <= round; next++) {
    state = finishPeek(lowFour.apply(knockToReveal(state, rng), 0, NEXT, rng), rng);
  }
  return state;
}

/** A new game of `playerCount` played to the reveal of its last round. */
function lastReveal(playerCount: number, rng: Rng): LowFourState {
  return knockToReveal(startOfRound(playerCount, 5, rng), rng);
}

/** The totals the big screen shows, by seat. */
function totals(state: LowFourState): number[] {
  return lowFour.hostView(state).players.map((player) => player.score);
}

describe("when the game is over", () => {
  test("the result is null through rounds 1 to 4, including their reveals", () => {
    const rng = seededRng(5);
    let state = lowFour.setup(3, rng);
    for (let round = 1; round <= 4; round++) {
      const playing = finishPeek(state, rng);
      const knocked = lowFour.apply(playing, turnSeat(playing), KNOCK, rng);
      const finalTurn = takeTurn(knocked, rng);
      const reveal = knockToReveal(playing, rng);
      expect(lowFour.hostView(reveal)).toMatchObject({ phase: "reveal", round });
      for (const moment of [state, playing, knocked, finalTurn, reveal]) expect(lowFour.result(moment)).toBeNull();
      state = lowFour.apply(reveal, 0, NEXT, rng);
    }
  });

  test("the result is null during round 5 and non-null as its reveal begins", () => {
    const rng = seededRng(5);
    const start = startOfRound(3, 5, rng);
    let state = lowFour.apply(start, turnSeat(start), KNOCK, rng);
    expect(lowFour.hostView(state).round).toBe(5);
    while (lowFour.hostView(state).phase !== "reveal") {
      expect(lowFour.result(state)).toBeNull();
      state = takeTurn(state, rng);
    }
    expect(lowFour.result(state)).not.toBeNull();
  });
});

describe("the result", () => {
  test("its scores are the totals, one per seat", () => {
    for (const playerCount of [2, 3, 4]) {
      const state = lastReveal(playerCount, seededRng(20 + playerCount));
      const result = lowFour.result(state);
      expect(result?.scores).toHaveLength(playerCount);
      expect(result?.scores).toEqual(totals(state));
    }
  });

  test("the one seat with the lowest total is the only winner", () => {
    // Every total starts at 0 on this hand-built table, so the totals are the round scores: 4 and 40.
    const state = revealOf([[1, 1, 1, 1], [5, 5, 5, 5]], 1, 5);
    expect(lowFour.result(state)).toEqual({ scores: [4, 40], winners: [0] });
  });

  test("seats tied for the lowest total are all winners", () => {
    const state = revealOf([[1, 2, 3, 4], [4, 3, 2, 1], [9, 9, 9, 9]], 2, 5);
    expect(lowFour.result(state)).toEqual({ scores: [10, 10, 72], winners: [0, 1] });
  });

  test("the winners of a played game are the seats with the lowest total", () => {
    const state = lastReveal(4, seededRng(31));
    const lowest = Math.min(...totals(state));
    const expected = totals(state).flatMap((total, seat) => (total === lowest ? [seat] : []));
    expect(lowFour.result(state)?.winners).toEqual(expected);
  });

  test("no seat has a legal action once the result is non-null, so there is no next round", () => {
    const rng = seededRng(7);
    for (const state of [lastReveal(3, rng), revealOf([[1, 2, 3, 4], [4, 3, 2, 1]], 0, 5)]) {
      expect(lowFour.result(state)).not.toBeNull();
      for (let seat = 0; seat < state.players.length; seat++) {
        expect(lowFour.legalActions(state, seat)).toEqual([]);
        expect(() => lowFour.apply(state, seat, NEXT, rng)).toThrow();
      }
    }
  });

  test("asking for the result does not change the state it is given", () => {
    const state = lastReveal(2, seededRng(9));
    const before = JSON.stringify(state);
    lowFour.result(state);
    expect(JSON.stringify(state)).toBe(before);
  });
});
