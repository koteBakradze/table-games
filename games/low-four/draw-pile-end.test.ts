// When the draw pile runs out, the round ends (as in Cabo): at the end of the turn that took the
// last card, and it is scored. The discards are never shuffled into a new draw pile. Through the
// assembled Low Four module only.

import { describe, expect, test } from "bun:test";
import type { Rng } from "../../shared/game";
import { lowFour } from "./index";
import type { LowFourAction, LowFourState } from "./types";
import { afterPeek, cardsInPlay, holding, seededRng, turnSeat } from "./test-helpers";

const rng: Rng = seededRng(6);
const HANDS = [
  [9, 9, 9, 9],
  [1, 2, 3, 4],
  [5, 5, 5, 5],
];

function act(state: LowFourState, seat: number, action: LowFourAction): LowFourState {
  return lowFour.apply(state, seat, action, rng);
}

/** Seat `turn` at the start of a turn with only `drawPile` left to draw. */
function lastCards(drawPile: number[], turn = 0, knocker: number | null = null): LowFourState {
  return { ...holding(HANDS, 0, turn, "draw", knocker, [], drawPile), held: null };
}

describe("the draw pile running out", () => {
  test("ends the round when the turn that took the last card ends, scored with nobody doubled", () => {
    const drawn = act(lastCards([7]), 0, { type: "draw" });
    expect(lowFour.hostView(drawn).phase).toBe("playing");
    expect(lowFour.hostView(drawn).drawCount).toBe(0);
    const done = act(drawn, 0, { type: "discard" });
    const host = lowFour.hostView(done);
    expect(host.phase).toBe("reveal");
    expect(host.roundEnd).toEqual({ type: "drawPileEmpty" });
    expect(host.roundScores?.map((score) => score.points)).toEqual([36, 10, 20]);
    expect(host.roundScores?.some((score) => score.doubled)).toBe(false);
  });

  test("waits for an ability used with the last card to finish", () => {
    let state = act(act(lastCards([9]), 0, { type: "draw" }), 0, { type: "useAbility" });
    expect(lowFour.hostView(state).phase).toBe("playing");
    state = act(state, 0, { type: "abilitySpy", seat: 1, cardIndex: 0 });
    expect(lowFour.hostView(state).phase).toBe("playing");
    state = act(state, 0, { type: "doneAbility" });
    expect(lowFour.hostView(state).roundEnd).toEqual({ type: "drawPileEmpty" });
  });

  test("during the final turns ends the round before the others' turns, and the knocker is still doubled", () => {
    // Seat 0 knocked with 36, not the lowest; seat 1 takes the last card in its final turn.
    const state = act(act(lastCards([7], 1, 0), 1, { type: "draw" }), 1, { type: "discard" });
    const host = lowFour.hostView(state);
    expect(host.phase).toBe("reveal");
    expect(host.roundEnd).toEqual({ type: "drawPileEmpty" });
    expect(host.roundScores?.[0]).toEqual({ points: 72, doubled: true, dropped: false });
  });

  test("a round ended by the last final turn says it ended by the knock", () => {
    const state = act(act(lastCards([7, 6], 2, 0), 2, { type: "draw" }), 2, { type: "discard" });
    expect(lowFour.hostView(state).roundEnd).toEqual({ type: "knock" });
  });

  test("52 cards stay in play after every action until the last card ends the round, and the next deal has all 52", () => {
    let state = afterPeek(2, rng);
    const step = (seat: number, action: LowFourAction): void => {
      state = act(state, seat, action);
      expect(cardsInPlay(state)).toBe(52);
    };
    // 52 - 8 dealt - 1 discard = 43 in the draw pile.
    for (let i = 0; i < 43; i++) {
      expect(lowFour.hostView(state).phase).toBe("playing");
      const seat = turnSeat(state);
      step(seat, { type: "draw" });
      step(seat, { type: "discard" });
    }
    expect(lowFour.hostView(state).phase).toBe("reveal");
    expect(lowFour.hostView(state).drawCount).toBe(0);
    if (lowFour.result(state) === null) step(0, { type: "nextRound" });
  });
});
