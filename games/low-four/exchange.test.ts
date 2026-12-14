// The exchange (2 or more matching cards of the hand for the held card), through the assembled
// Low Four module only: when it is offered, what a right exchange does, and that the turn passes.

import { describe, expect, test } from "bun:test";
import type { Rng } from "../../shared/game";
import { lowFour } from "./index";
import type { LowFourAction, LowFourState } from "./types";
import { cardsInPlay, holding, seededRng } from "./test-helpers";

const rng: Rng = seededRng(11);
const HANDS = [
  [5, 5, 8, 2],
  [1, 2, 3, 4],
  [6, 7, 9, 10],
];

function act(state: LowFourState, seat: number, action: LowFourAction): LowFourState {
  return lowFour.apply(state, seat, action, rng);
}

function exchange(state: LowFourState, cardIndexes: number[], placeIndex: number, seat = 0): LowFourState {
  return act(state, seat, { type: "exchange", cardIndexes, placeIndex });
}

function exchanges(state: LowFourState, seat: number): LowFourAction[] {
  return lowFour.legalActions(state, seat).filter((action) => action.type === "exchange");
}

describe("when an exchange is offered", () => {
  test("a four card hand is offered every pick of 2 or more cards with every place for the held card", () => {
    // 6 pairs x 3 places, 4 triples x 2 places, 1 quadruple x 1 place.
    expect(exchanges(holding(HANDS, 0), 0)).toHaveLength(6 * 3 + 4 * 2 + 1);
    for (const action of exchanges(holding(HANDS, 0), 0)) {
      if (action.type !== "exchange") continue;
      expect(action.cardIndexes.length).toBeGreaterThanOrEqual(2);
      expect(action.cardIndexes).toEqual([...action.cardIndexes].sort((a, b) => a - b));
      expect(action.placeIndex).toBeLessThanOrEqual(4 - action.cardIndexes.length);
    }
  });

  test("it is offered for a card from either pile, and the same list whatever the cards are", () => {
    expect(exchanges(holding(HANDS, 0, 0, "discard"), 0)).toHaveLength(27);
    // The list must not tell a right pick from a wrong one.
    expect(exchanges(holding(HANDS, 0), 0)).toEqual(exchanges(holding([[1, 2, 3, 4], [5, 5, 5, 5], [0, 0, 1, 1]], 9), 0));
  });

  test("not without a held card, not to another seat, not with a hand of one card", () => {
    const start: LowFourState = { ...holding(HANDS, 0), held: null };
    expect(exchanges(start, 0)).toEqual([]);
    expect(exchanges(holding(HANDS, 0), 1)).toEqual([]);
    expect(exchanges(holding([[5], [1, 2], [3]], 0), 0)).toEqual([]);
  });

  test("a pick of one card, a repeated or unsorted position, or a place out of range is refused", () => {
    const state = holding(HANDS, 0);
    for (const [cardIndexes, placeIndex] of [[[0], 0], [[1, 1], 0], [[1, 0], 0], [[0, 1], 3], [[0, 1], -1], [[0, 4], 0], [[0.5, 1], 0], [[0, 1, 2, 3], 1]] as const) {
      expect(() => exchange(state, [...cardIndexes], placeIndex)).toThrow();
    }
  });
});

describe("a right exchange", () => {
  test("5-5-8-2 with a held 0, the two 5s picked, is 0-8-2 and the 5s go to the discard pile", () => {
    const state = holding(HANDS, 0);
    const next = exchange(state, [0, 1], 0);
    expect(next.players[0]?.hand).toEqual([0, 8, 2]);
    expect(next.discardPile).toEqual([4, 5, 5]);
    expect(next.held).toBeNull();
    expect(lowFour.hostView(next).discardTop?.value).toBe(5);
    expect(cardsInPlay(next)).toBe(cardsInPlay(state));
    expect(state.players[0]?.hand).toEqual([5, 5, 8, 2]);
  });

  test("the held card goes where the player chose, and it need not differ from the picked cards", () => {
    expect(exchange(holding(HANDS, 0), [0, 1], 1).players[0]?.hand).toEqual([8, 0, 2]);
    expect(exchange(holding(HANDS, 0), [0, 1], 2).players[0]?.hand).toEqual([8, 2, 0]);
    expect(exchange(holding(HANDS, 5), [0, 1], 0).players[0]?.hand).toEqual([5, 8, 2]);
  });

  test("picks do not have to sit next to each other: 5-8-5-2 gives 8-0-2", () => {
    expect(exchange(holding([[5, 8, 5, 2], [1, 2, 3, 4]], 0), [0, 2], 1).players[0]?.hand).toEqual([8, 0, 2]);
  });

  test("three 5s go for one card, and four 9s leave a hand of just the held card", () => {
    expect(exchange(holding([[5, 5, 5, 2], [1, 2, 3, 4]], 7), [0, 1, 2], 1).players[0]?.hand).toEqual([2, 7]);
    const four = exchange(holding([[9, 9, 9, 9], [1, 2, 3, 4]], 0), [0, 1, 2, 3], 0);
    expect(four.players[0]?.hand).toEqual([0]);
    expect(four.discardPile).toEqual([4, 9, 9, 9, 9]);
    expect(lowFour.hostView(four).players[0]?.cardCount).toBe(1);
    // A hand is never empty: with one card nothing more can be exchanged.
    expect(exchanges(holding([[0], [1, 2, 3, 4]], 3), 0)).toEqual([]);
  });

  test("it works for a card taken from the discard pile, and the held card never uses an ability", () => {
    const fromDiscard = exchange(holding(HANDS, 0, 0, "discard"), [0, 1], 0);
    expect(fromDiscard.players[0]?.hand).toEqual([0, 8, 2]);
    const ability = exchange(holding(HANDS, 11), [0, 1], 0);
    expect(ability.usingAbility).toBeNull();
    expect(ability.players[0]?.hand).toEqual([11, 8, 2]);
  });

  test("the turn passes, and the public move holds the count and the pile but no card", () => {
    const next = exchange(holding(HANDS, 0, 0, "discard"), [0, 1], 0);
    expect(lowFour.hostView(next).turn).toBe(1);
    expect(lowFour.hostView(next).lastMove).toEqual({ type: "exchanged", seat: 0, count: 2, from: "discard" });
    expect(lowFour.hostView(next).players.map((player) => player.cardCount)).toEqual([3, 4, 4]);
  });
});

describe("an exchange at the end of a round", () => {
  test("as the last final turn it ends the round, scored on the smaller hand", () => {
    // Seat 0 knocked; seat 2 has the last final turn and holds a 0 over 3-3-3-3.
    const state = holding([[1, 1, 1, 1], [5, 5, 8, 2], [3, 3, 3, 3]], 0, 2, "draw", 0);
    const reveal = exchange(state, [0, 1, 2, 3], 0, 2);
    expect(lowFour.hostView(reveal).phase).toBe("reveal");
    expect(lowFour.hostView(reveal).revealedHands?.[2]?.map((face) => face.value)).toEqual([0]);
    // The knocker's 4 is not the lowest sum any more, so it is doubled.
    expect(lowFour.hostView(reveal).roundScores?.map((score) => score.points)).toEqual([8, 20, 0]);
  });

  test("a final turn before the last one passes to the next seat", () => {
    const state = holding(HANDS, 0, 0, "draw", 2);
    const next = exchange(state, [0, 1], 0);
    expect(lowFour.hostView(next).phase).toBe("playing");
    expect(lowFour.hostView(next).turn).toBe(1);
    expect(lowFour.hostView(next).knocker).toBe(2);
  });
});
