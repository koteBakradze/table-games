// Round scores and totals, through the assembled Low Four module only.

import { describe, expect, test } from "bun:test";
import { lowFour } from "./index";
import type { LowFourRoundScore, LowFourState } from "./types";
import { afterPeek, beforeLastFinalTurn, revealOf, seededRng, takeTurn } from "./test-helpers";

/** The round scores the big screen shows. Throws if it shows none. */
function roundScores(state: LowFourState): LowFourRoundScore[] {
  const scores = lowFour.hostView(state).roundScores;
  if (scores === null) throw new Error("The big screen shows no round scores");
  return scores;
}

describe("round scores", () => {
  test("each round score is the sum of that hand, except a lowest knocker who scores 0", () => {
    // Seat 2 knocks with the highest sum, so it is doubled; seats 0 and 1 score their plain sums.
    const state = revealOf([[0, 1, 2, 3], [4, 5, 6, 7], [13, 12, 11, 10]], 2);
    expect(roundScores(state).map((score) => score.points)).toEqual([6, 22, 92]);
  });

  test("a knocker with the strictly lowest sum scores 0, not the sum, and is not flagged as doubled", () => {
    const state = revealOf([[9, 9, 9, 9], [1, 2, 3, 4], [5, 5, 5, 5]], 1);
    expect(roundScores(state)).toEqual([
      { points: 36, doubled: false, dropped: false },
      { points: 0, doubled: false, dropped: false },
      { points: 20, doubled: false, dropped: false },
    ]);
  });

  test("a knocker tied for lowest counts as lowest: 0 for the knocker, the tied player keeps the sum", () => {
    const state = revealOf([[1, 2, 3, 4], [4, 3, 2, 1], [9, 9, 9, 9]], 0);
    expect(roundScores(state)).toEqual([
      { points: 0, doubled: false, dropped: false },
      { points: 10, doubled: false, dropped: false },
      { points: 36, doubled: false, dropped: false },
    ]);
  });

  test("a player who did not knock never gets 0 for having the lowest sum", () => {
    const state = revealOf([[1, 1, 1, 1], [5, 5, 5, 5]], 1);
    expect(roundScores(state)[0]).toEqual({ points: 4, doubled: false, dropped: false });
  });

  test("a knocker beaten by another player scores double and is flagged", () => {
    const state = revealOf([[1, 1, 1, 1], [5, 5, 5, 5]], 1);
    expect(roundScores(state)).toEqual([
      { points: 4, doubled: false, dropped: false },
      { points: 40, doubled: true, dropped: false },
    ]);
  });

  test("a knocker with a sum of 0 who is tied scores 0, not doubled", () => {
    // No deal holds four 0s (the deck has two); the rule is checked on a hand-built table.
    const state = revealOf([[0, 0, 0, 0], [0, 0, 0, 0]], 0);
    expect(roundScores(state)).toEqual([
      { points: 0, doubled: false, dropped: false },
      { points: 0, doubled: false, dropped: false },
    ]);
  });

  test("a swap in the last final turn counts in that player's round score", () => {
    // Seat 1 draws the 6 from the top of the draw pile and swaps out its 13.
    let state = beforeLastFinalTurn([[1, 1, 1, 1], [13, 2, 2, 2]], 0);
    const rng = seededRng(1);
    state = lowFour.apply(state, 1, { type: "draw" }, rng);
    state = lowFour.apply(state, 1, { type: "swap", cardIndex: 0 }, rng);
    expect(roundScores(state)[1]).toEqual({ points: 12, doubled: false, dropped: false });
  });
});

describe("totals", () => {
  test("totals equal the round scores after the first round, in both views", () => {
    const rng = seededRng(4);
    let state = lowFour.apply(afterPeek(3, rng), 0, { type: "knock" }, rng);
    expect(lowFour.hostView(state).players.map((player) => player.score)).toEqual([0, 0, 0]);
    state = takeTurn(takeTurn(state, rng), rng);

    const points = roundScores(state).map((score) => score.points);
    expect(points.some((p) => p > 0)).toBe(true);
    expect(lowFour.hostView(state).players.map((player) => player.score)).toEqual(points);
    for (const seat of [0, 1, 2]) {
      expect(lowFour.playerView(state, seat).players.map((player) => player.score)).toEqual(points);
    }
  });

  test("a doubled round score is what is added to the total", () => {
    const state = revealOf([[1, 1, 1, 1], [5, 5, 5, 5]], 1);
    expect(lowFour.hostView(state).players.map((player) => player.score)).toEqual([4, 40]);
  });
});

describe("round scores in the views", () => {
  test("each phone holds only its own round score", () => {
    const state = revealOf([[0, 1, 2, 3], [4, 5, 6, 7], [13, 12, 11, 10]], 2);
    const scores = roundScores(state);
    for (const seat of [0, 1, 2]) {
      const view = lowFour.playerView(state, seat);
      expect(view.roundScore).toEqual(scores[seat] ?? null);
      expect(view).not.toHaveProperty("roundScores");
    }
  });

  test("round scores appear in no view outside the reveal", () => {
    const rng = seededRng(4);
    const dealt = lowFour.setup(3, rng);
    const playing = afterPeek(3, seededRng(4));
    const knocked = lowFour.apply(playing, 0, { type: "knock" }, rng);
    const finalTurn = lowFour.apply(knocked, 1, { type: "draw" }, rng);
    for (const state of [dealt, playing, knocked, finalTurn]) {
      expect(lowFour.hostView(state).roundScores).toBeNull();
      for (const seat of [0, 1, 2]) expect(lowFour.playerView(state, seat).roundScore).toBeNull();
    }
  });
});
