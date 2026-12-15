// Kamikaze: a hand of exactly two 12s and two 13s at the reveal scores 0, and every other player
// scores 50 for that round instead of their hand. Through the assembled Low Four module only.

import { describe, expect, test } from "bun:test";
import type { Rng } from "../../shared/game";
import { lowFour } from "./index";
import type { LowFourState } from "./types";
import { holding, revealOf, seededRng } from "./test-helpers";

const rng: Rng = seededRng(8);

function points(state: LowFourState): number[] {
  return lowFour.hostView(state).roundScores?.map((score) => score.points) ?? [];
}

describe("a kamikaze hand", () => {
  test("scores 0 and every other player scores 50, whoever knocked", () => {
    for (const knocker of [0, 1, 2]) {
      const state = revealOf([[12, 13, 12, 13], [1, 1, 1, 1], [9, 9, 9, 9]], knocker);
      expect(points(state)).toEqual([0, 50, 50]);
    }
  });

  test("replaces the knock penalty: a knocker who is not the lowest gets 50, not doubled", () => {
    const state = revealOf([[2, 2, 2, 2], [13, 12, 13, 12]], 0);
    expect(lowFour.hostView(state).roundScores).toEqual([
      { points: 50, doubled: false, dropped: false },
      { points: 0, doubled: false, dropped: false },
    ]);
  });

  test("is announced in the reveal to the big screen and to every phone", () => {
    const state = revealOf([[1, 1, 1, 1], [13, 12, 13, 12], [5, 5, 5, 5]], 0);
    expect(lowFour.hostView(state).roundEnd).toEqual({ type: "kamikaze", seat: 1 });
    for (const seat of [0, 1, 2]) expect(lowFour.playerView(state, seat).roundEnd).toEqual({ type: "kamikaze", seat: 1 });
  });

  test("counts only with exactly those four cards and nothing else", () => {
    const five = revealOf([[12, 12, 13, 13, 0], [1, 1, 1, 1]], 1);
    expect(points(five)).toEqual([50, 4]);
    expect(lowFour.hostView(five).roundEnd).toEqual({ type: "knock" });
    const three = revealOf([[12, 13, 13], [1, 1, 1, 1]], 1);
    expect(points(three)).toEqual([38, 4]);
  });

  test("counts in a round ended by the draw pile running out, and for the knocker", () => {
    const start = { ...holding([[1, 1, 1, 1], [13, 12, 13, 12]], 0, 0, "draw", null, [], [7]), held: null };
    const pileEnd = lowFour.apply(lowFour.apply(start, 0, { type: "draw" }, rng), 0, { type: "discard" }, rng);
    expect(lowFour.hostView(pileEnd).roundEnd).toEqual({ type: "kamikaze", seat: 1 });
    expect(points(pileEnd)).toEqual([50, 0]);
    const knocker = revealOf([[1, 1, 1, 1], [13, 12, 13, 12]], 1);
    expect(points(knocker)).toEqual([50, 0]);
    expect(lowFour.hostView(knocker).roundScores?.[1]?.doubled).toBe(false);
  });

  test("made by a SWAP in the last final turn counts", () => {
    // Seat 1 has the last final turn, draws an 11 and swaps its 1 for seat 0's 13.
    const state = holding([[13, 2, 2, 2], [12, 12, 13, 1]], 11, 1, "draw", 0);
    const used = lowFour.apply(state, 1, { type: "useAbility" }, rng);
    const done = lowFour.apply(used, 1, { type: "abilitySwap", cardIndex: 3, seat: 0, targetIndex: 0 }, rng);
    expect(lowFour.hostView(done).phase).toBe("reveal");
    expect(points(done)).toEqual([50, 0]);
  });

  test("its 50s meet the 100 rules as usual: exactly 100 drops to 50, above 100 ends the game", () => {
    const dropped = revealOf([[1, 1, 1, 1], [13, 12, 13, 12]], 0, 3, [50, 20]);
    expect(lowFour.hostView(dropped).players.map((player) => player.score)).toEqual([50, 20]);
    const over = revealOf([[1, 1, 1, 1], [13, 12, 13, 12]], 0, 3, [60, 20]);
    expect(lowFour.result(over)).toEqual({ scores: [110, 20], winners: [1] });
  });

  test("there is no round end in any view before the reveal", () => {
    const state = holding([[13, 12, 13, 12], [1, 1, 1, 1]], 4);
    expect(lowFour.hostView(state).roundEnd).toBeNull();
    expect(lowFour.playerView(state, 0).roundEnd).toBeNull();
  });
});
