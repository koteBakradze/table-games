// What the one Exchange button does with the cards a player marked, against the real legal actions
// of the assembled Low Four module: one card is a plain swap, two or more go on to choosing the place.

import { describe, expect, test } from "bun:test";
import { lowFour } from "../games/low-four/index";
import { holding } from "../games/low-four/test-helpers";
import { pickOutcome } from "./exchangeChoice";

const HANDS = [
  [5, 5, 8, 2],
  [1, 2, 3, 4],
];

function legal(from: "draw" | "discard") {
  return lowFour.legalActions(holding(HANDS, 0, 0, from), 0);
}

describe("the Exchange button on a pick", () => {
  test("one marked card is a plain swap of that position", () => {
    for (const from of ["draw", "discard"] as const) {
      expect(pickOutcome(legal(from), [2])).toEqual({ kind: "swap", cardIndex: 2 });
    }
  });

  test("two or more marked cards go on to choosing the place, whether or not they match", () => {
    expect(pickOutcome(legal("draw"), [0, 1])).toEqual({ kind: "place" });
    expect(pickOutcome(legal("discard"), [0, 2, 3])).toEqual({ kind: "place" });
    expect(pickOutcome(legal("draw"), [0, 1, 2, 3])).toEqual({ kind: "place" });
  });

  test("nothing marked does nothing", () => {
    expect(pickOutcome(legal("draw"), [])).toEqual({ kind: "none" });
  });

  test("nothing is offered when the server lists no such action", () => {
    expect(pickOutcome([], [1])).toEqual({ kind: "none" });
    expect(pickOutcome([], [0, 1])).toEqual({ kind: "none" });
  });

  test("a hand of one card can only swap", () => {
    const only = lowFour.legalActions(holding([[7], [1, 2, 3, 4]], 3), 0);
    expect(pickOutcome(only, [0])).toEqual({ kind: "swap", cardIndex: 0 });
  });
});
