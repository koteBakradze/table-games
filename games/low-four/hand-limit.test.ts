// The hand limit: a wrong pick that leaves a player with more than 6 cards ends the round at once,
// and only that player scores (the sum of their whole hand); everyone else scores 0 for the round.
// Through the assembled Low Four module only.

import { describe, expect, test } from "bun:test";
import type { Rng } from "../../shared/game";
import { lowFour } from "./index";
import type { LowFourState } from "./types";
import { holding, seededRng } from "./test-helpers";

const rng: Rng = seededRng(9);
const SIX = [1, 2, 3, 4, 5, 6];

function exchange(state: LowFourState, cardIndexes: number[]): LowFourState {
  return lowFour.apply(state, 0, { type: "exchange", cardIndexes, placeIndex: 0 }, rng);
}

describe("more than 6 cards", () => {
  test("a wrong pick with 6 cards ends the round at once, and only that player scores", () => {
    const next = exchange(holding([SIX, [1, 1, 1, 1], [2, 2, 2, 2]], 9), [0, 1]);
    const host = lowFour.hostView(next);
    expect(host.phase).toBe("reveal");
    expect(host.roundEnd).toEqual({ type: "tooManyCards", seat: 0 });
    expect(host.roundScores).toEqual([
      { points: 30, doubled: false, dropped: false },
      { points: 0, doubled: false, dropped: false },
      { points: 0, doubled: false, dropped: false },
    ]);
    expect(host.players.map((player) => player.score)).toEqual([30, 0, 0]);
    for (const seat of [0, 1, 2]) {
      expect(lowFour.playerView(next, seat).roundEnd).toEqual({ type: "tooManyCards", seat: 0 });
      expect(lowFour.legalActions(next, seat)).toEqual([{ type: "nextRound" }]);
    }
  });

  test("ends the round in the final turns too: only that player scores, even with a kamikaze hand elsewhere", () => {
    const next = exchange(holding([SIX, [12, 12, 13, 13], [9, 9, 9, 9]], 9, 0, "draw", 1), [0, 1]);
    expect(lowFour.hostView(next).roundScores?.map((score) => score.points)).toEqual([30, 0, 0]);
  });

  test("a penalty card can be what takes the hand past 6", () => {
    const next = exchange(holding([[1, 2, 3, 4, 5], [1, 1, 1, 1]], 9), [0, 1, 2]);
    expect(next.players[0]?.hand).toHaveLength(7);
    expect(lowFour.hostView(next).roundEnd).toEqual({ type: "tooManyCards", seat: 0 });
  });

  test("a wrong pick that leaves exactly 6 cards does not end the round", () => {
    const next = exchange(holding([[1, 2, 3, 4, 5], [1, 1, 1, 1]], 9), [0, 1]);
    expect(lowFour.hostView(next).phase).toBe("playing");
    expect(lowFour.hostView(next).turn).toBe(1);
  });

  test("a 6-card hand, the biggest one that can act, is offered 213 exchanges", () => {
    const state = holding([SIX, [1, 1, 1, 1]], 9);
    // 15 pairs x 5 places, 20 triples x 4, 15 quadruples x 3, 6 fives x 2 and 1 six of a kind x 1.
    expect(lowFour.legalActions(state, 0).filter((action) => action.type === "exchange")).toHaveLength(213);
  });
});
