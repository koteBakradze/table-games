// The end of the game when a total passes 100, the one-time drop from exactly 100 to 50, and the
// ranking, through the assembled Low Four module only.

import { describe, expect, test } from "bun:test";
import { lowFour } from "./index";
import { revealOf, seededRng } from "./test-helpers";

// Seat 0 knocks and has the strictly lowest sum in every table below, so it scores 0 and nothing is doubled.
const LOW = [0, 0, 0, 1]; // sum 1, scores 0 as the lowest knocker
const mid = (points: number) => [points, 0, 0, 0];

function totals(state: ReturnType<typeof revealOf>): number[] {
  return lowFour.hostView(state).players.map((player) => player.score);
}

describe("the game ends when a total passes 100", () => {
  test("a total of 100 or less does not end it, and a round after the reveal can be dealt", () => {
    const state = revealOf([LOW, mid(10)], 0, 1, [89, 90]); // 89 and 100
    expect(totals(state)).toEqual([89, 50]); // see the drop below: exactly 100 becomes 50
    expect(lowFour.result(state)).toBeNull();
    expect(lowFour.legalActions(state, 0)).toEqual([{ type: "nextRound" }]);
  });

  test("a total of 101 ends the game as that reveal begins, in any round", () => {
    const state = revealOf([LOW, mid(11)], 0, 2, [50, 90]); // 50 and 101
    expect(totals(state)).toEqual([50, 101]);
    expect(lowFour.result(state)).toEqual({ scores: [50, 101], winners: [0] });
    expect(lowFour.legalActions(state, 0)).toEqual([]);
  });

  test("there is no round limit: round 12 with everyone under 100 goes on", () => {
    const state = revealOf([LOW, mid(5)], 0, 12, [20, 30]);
    expect(lowFour.result(state)).toBeNull();
    expect(lowFour.legalActions(state, 0)).toEqual([{ type: "nextRound" }]);
  });

  test("the winner is the lowest total and a tie for lowest shares it", () => {
    // Seat 0 knocks with the strictly lowest sum and scores 0, so it stays on 42; seat 1 adds 2 to 40.
    const state = revealOf([LOW, mid(2), mid(30)], 0, 1, [42, 40, 80]);
    expect(lowFour.result(state)).toEqual({ scores: [42, 42, 110], winners: [0, 1] });
  });

  test("when several players pass 100 the ranking runs from lowest total to highest, and the highest is last", () => {
    const state = revealOf([mid(2), mid(12), mid(20)], 0, 1, [60, 95, 90]);
    expect(totals(state)).toEqual([60, 107, 110]);
    expect(lowFour.hostView(state).ranking).toEqual([0, 1, 2]);
    expect(lowFour.playerView(state, 1).ranking).toEqual([0, 1, 2]);
  });

  test("the ranking is not shown while the game is running", () => {
    const state = revealOf([LOW, mid(5)], 0, 1, [20, 30]);
    expect(lowFour.hostView(state).ranking).toBeNull();
  });
});

describe("exactly 100 drops to 50, once per player", () => {
  test("a player whose total is exactly 100 after a round goes down to 50 and the round shows it", () => {
    const state = revealOf([LOW, mid(10)], 0, 1, [30, 90]); // seat 1 reaches exactly 100
    expect(totals(state)).toEqual([30, 50]);
    expect(lowFour.hostView(state).roundScores?.[1]).toEqual({ points: 10, doubled: false, dropped: true });
    expect(lowFour.hostView(state).roundScores?.[0]).toEqual({ points: 0, doubled: false, dropped: false });
    expect(lowFour.result(state)).toBeNull();
  });

  test("the drop happens once per player: the second time on exactly 100 it stays 100, and 100 does not end the game", () => {
    const state = revealOf([LOW, mid(10)], 0, 5, [30, 90], [1]);
    expect(totals(state)).toEqual([30, 100]);
    expect(lowFour.hostView(state).roundScores?.[1]).toMatchObject({ dropped: false });
    expect(lowFour.result(state)).toBeNull();
  });

  test("another player's drop does not use up mine", () => {
    // Seat 0 already had its drop and stays at 100; seat 1 has not and drops to 50. Seat 1 knocks with the strictly lowest sum.
    const state = revealOf([mid(10), [0, 0, 0, 0]], 1, 1, [90, 100], [0]);
    expect(totals(state)).toEqual([100, 50]);
    // Without seat 0's earlier drop, both reach exactly 100 and both drop.
    const both = revealOf([mid(10), [0, 0, 0, 0]], 1, 1, [90, 100]);
    expect(totals(both)).toEqual([50, 50]);
  });

  test("a total that passes 100 on the way (say 105) is not dropped, and ends the game", () => {
    const state = revealOf([LOW, mid(15)], 0, 1, [30, 90]);
    expect(totals(state)).toEqual([30, 105]);
    expect(lowFour.result(state)).not.toBeNull();
  });

  test("the drop is remembered into the next round", () => {
    let state = revealOf([LOW, mid(10)], 0, 1, [30, 90]);
    state = lowFour.apply(state, 0, { type: "nextRound" }, seededRng(2));
    expect(state.players[1]?.droppedFrom100).toBe(true);
    expect(state.players[1]?.score).toBe(50);
  });

  test("a new game starts with no drop used", () => {
    expect(lowFour.setup(3, seededRng(2)).players.every((player) => player.droppedFrom100 === false)).toBe(true);
  });
});
