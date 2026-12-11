// The knock and the final turns, through the assembled Low Four module only.

import { describe, expect, test } from "bun:test";
import { lowFour } from "./index";
import type { LowFourAction, LowFourState } from "./types";
import { afterPeek, cardsInPlay, seededRng, takeTurn, turnSeat } from "./test-helpers";

const KNOCK: LowFourAction = { type: "knock" };

function canKnock(state: LowFourState, seat: number): boolean {
  return lowFour.legalActions(state, seat).some((action) => action.type === "knock");
}

describe("knock", () => {
  test("is offered to the turn seat on the first turn, while it holds nothing", () => {
    const state = afterPeek(3, seededRng(1));
    expect(lowFour.legalActions(state, 0)).toContainEqual(KNOCK);
  });

  test("is not offered out of turn", () => {
    const state = afterPeek(3, seededRng(1));
    expect(canKnock(state, 1)).toBe(false);
    expect(canKnock(state, 2)).toBe(false);
  });

  test("is not offered while holding a card", () => {
    const rng = seededRng(1);
    const state = lowFour.apply(afterPeek(3, rng), 0, { type: "draw" }, rng);
    expect(canKnock(state, 0)).toBe(false);
  });

  test("is not offered during the first peek", () => {
    const state = lowFour.setup(3, seededRng(1));
    for (const seat of [0, 1, 2]) expect(canKnock(state, seat)).toBe(false);
  });

  test("is not offered again once someone has knocked this round", () => {
    const rng = seededRng(1);
    const state = lowFour.apply(afterPeek(3, rng), 0, KNOCK, rng);
    for (const seat of [0, 1, 2]) expect(canKnock(state, seat)).toBe(false);
    // The next seat still has its normal turn.
    expect(lowFour.legalActions(state, 1)).toContainEqual({ type: "draw" });
  });

  test("passes the turn and is the last move, with no card value", () => {
    const rng = seededRng(1);
    const state = lowFour.apply(afterPeek(3, rng), 0, KNOCK, rng);
    const view = lowFour.hostView(state);
    expect(view.turn).toBe(1);
    expect(view.lastMove).toEqual({ type: "knocked", seat: 0 });
  });
});

describe("final turns", () => {
  for (const playerCount of [2, 3, 4]) {
    for (let knocker = 0; knocker < playerCount; knocker++) {
      test(`${playerCount} players, seat ${knocker} knocks: every other seat gets one turn, then the reveal`, () => {
        const rng = seededRng(playerCount * 10 + knocker);
        let state = afterPeek(playerCount, rng);
        for (let i = 0; i < knocker; i++) state = takeTurn(state, rng);
        state = lowFour.apply(state, knocker, KNOCK, rng);

        const tookFinalTurn: number[] = [];
        while (lowFour.hostView(state).phase === "playing") {
          tookFinalTurn.push(turnSeat(state));
          state = takeTurn(state, rng);
        }

        const inSeatOrder = Array.from({ length: playerCount - 1 }, (_, i) => (knocker + 1 + i) % playerCount);
        expect(tookFinalTurn).toEqual(inSeatOrder);
        expect(lowFour.hostView(state).phase).toBe("reveal");
      });
    }
  }

  test("no card can be taken in the reveal: moving on to the next round is all any seat may do", () => {
    const rng = seededRng(7);
    let state = lowFour.apply(afterPeek(3, rng), 0, KNOCK, rng);
    state = takeTurn(takeTurn(state, rng), rng);
    expect(lowFour.hostView(state).phase).toBe("reveal");
    for (const seat of [0, 1, 2]) expect(lowFour.legalActions(state, seat)).toEqual([{ type: "nextRound" }]);
  });

  test("52 cards stay in play after every action, through a draw pile refill in a final turn", () => {
    const rng = seededRng(3);
    let state = afterPeek(2, rng);
    const act = (seat: number, action: LowFourAction): void => {
      state = lowFour.apply(state, seat, action, rng);
      expect(cardsInPlay(state)).toBe(52);
    };

    // 52 - 8 dealt - 1 discard = 43 in the draw pile; 42 draw-and-discard turns leave 1.
    for (let i = 0; i < 42; i++) {
      const seat = turnSeat(state);
      act(seat, { type: "draw" });
      act(seat, { type: "discard" });
    }
    expect(lowFour.hostView(state).drawCount).toBe(1);

    act(0, KNOCK);
    // Seat 1's final turn takes the last card, so the discards are shuffled into a new draw pile.
    act(1, { type: "draw" });
    expect(lowFour.hostView(state).drawCount).toBe(42);
    act(1, { type: "discard" });
    expect(lowFour.hostView(state).phase).toBe("reveal");
  });
});
