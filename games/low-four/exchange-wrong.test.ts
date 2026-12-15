// A wrong exchange (the picked cards are not all the same value): never refused, a penalty. The
// picked cards stay in the hand but turn face up for the whole table until the round ends, the held
// card joins the hand at the end (face down, or face up if it came from the discard pile), and the
// turn passes. The penalty card for three or more is in `penalty-card.test.ts`. Through the
// assembled Low Four module only.

import { describe, expect, test } from "bun:test";
import type { Rng } from "../../shared/game";
import { lowFour } from "./index";
import type { LowFourAction, LowFourState } from "./types";
import { countFaces, holding, seededRng } from "./test-helpers";

const rng: Rng = seededRng(5);
const HANDS = [
  [5, 8, 3, 2],
  [1, 2, 3, 4],
  [6, 7, 9, 10],
];

function act(state: LowFourState, seat: number, action: LowFourAction): LowFourState {
  return lowFour.apply(state, seat, action, rng);
}

function exchange(state: LowFourState, cardIndexes: number[], placeIndex = 0, seat = 0): LowFourState {
  return act(state, seat, { type: "exchange", cardIndexes, placeIndex });
}

/** What the big screen shows of one seat's cards: a value, or null for face down. */
function shown(state: LowFourState, seat: number): (number | null)[] {
  return lowFour.hostView(state).players[seat]?.shown.map((slot) => slot?.value ?? null) ?? [];
}

describe("a wrong exchange", () => {
  test("5-8 picked turns both face up, the held card joins face down: everyone sees 5-8-*-*-*", () => {
    const next = exchange(holding(HANDS, 0), [0, 1]);
    expect(next.players[0]?.hand).toEqual([5, 8, 3, 2, 0]);
    expect(shown(next, 0)).toEqual([5, 8, null, null, null]);
    expect(lowFour.hostView(next).players[0]?.cardCount).toBe(5);
    expect(next.discardPile).toEqual([4]);
    expect(next.held).toBeNull();
  });

  test("it is not refused and the turn passes, for a card from either pile", () => {
    for (const from of ["draw", "discard"] as const) {
      const next = exchange(holding(HANDS, 0, 0, from), [1, 3]);
      expect(lowFour.hostView(next).turn).toBe(1);
      expect(lowFour.hostView(next).lastMove).toEqual({ type: "mismatched", seat: 0, cardIndexes: [1, 3], penaltyCard: false });
      // A card from the discard pile joins face up.
      expect(shown(next, 0)).toEqual([null, 8, null, 2, from === "discard" ? 0 : null]);
    }
  });

  test("three picked with only two alike is still wrong, and all three turn face up", () => {
    const next = exchange(holding([[5, 5, 8, 2], [1, 2, 3, 4]], 0), [0, 1, 2]);
    // The 3 at the end is the penalty card from the top of the draw pile.
    expect(shown(next, 0)).toEqual([5, 5, 8, null, null, null]);
    expect(next.players[0]?.hand).toEqual([5, 5, 8, 2, 0, 3]);
  });

  test("the place the player chose does not matter on a wrong pick, so a phone cannot tell it was wrong", () => {
    const state = holding(HANDS, 0);
    expect(exchange(state, [0, 1], 0)).toEqual(exchange(state, [0, 1], 2));
  });

  test("a held card matching one of the picks does not make a wrong pick right", () => {
    const next = exchange(holding(HANDS, 5), [0, 1]);
    expect(next.players[0]?.hand).toEqual([5, 8, 3, 2, 5]);
  });

  test("a hand that has grown is offered every pick again: 81 for five cards", () => {
    const grown = exchange(holding(HANDS, 0), [0, 1]);
    const again = { ...grown, turn: 0, held: { card: 4, from: "draw" as const } };
    // 10 pairs x 4 places, 10 triples x 3, 5 quadruples x 2 and 1 five of a kind x 1.
    expect(lowFour.legalActions(again, 0).filter((action) => action.type === "exchange")).toHaveLength(10 * 4 + 10 * 3 + 5 * 2 + 1);
  });
});

describe("cards turned face up stay face up", () => {
  const wrong = () => exchange(holding(HANDS, 0), [0, 1]);

  test("through the other players' turns until the round ends", () => {
    let state = wrong();
    state = act(act(state, 1, { type: "draw" }), 1, { type: "discard" });
    expect(shown(state, 0)).toEqual([5, 8, null, null, null]);
  });

  test("a card swapped over a face up card is face down, the face up one leaves", () => {
    const state = { ...wrong(), turn: 0, held: { card: 9, from: "draw" as const } };
    const next = act(state, 0, { type: "swap", cardIndex: 0 });
    expect(shown(next, 0)).toEqual([null, 8, null, null, null]);
    expect(next.players[0]?.hand).toEqual([9, 8, 3, 2, 0]);
    expect(next.discardPile.at(-1)).toBe(5);
  });

  test("a right exchange closes the hand up and keeps the face up cards where they moved", () => {
    // 5-5-8-2 with the 8 already face up; the 5s are picked and the 0 placed first.
    const state = holding([[5, 5, 8, 2], [1, 2, 3, 4]], 0, 0, "draw", null, [[2]]);
    const next = exchange(state, [0, 1], 0);
    expect(shown(next, 0)).toEqual([null, 8, null]);
    // A face up card that is picked leaves with its pair.
    const picked = exchange(holding([[5, 5, 8, 2], [1, 2, 3, 4]], 0, 0, "draw", null, [[0, 2]]), [0, 1], 2);
    expect(shown(picked, 0)).toEqual([8, null, null]);
  });

  test("the SWAP ability moves a face up card with its face: it stays face up in the new hand", () => {
    const state = holding([[5, 8, 3, 2], [1, 2, 3, 4]], 11, 0, "draw", null, [[0]]);
    const next = act(act(state, 0, { type: "useAbility" }), 0, { type: "abilitySwap", cardIndex: 0, seat: 1, targetIndex: 2 });
    expect(shown(next, 0)).toEqual([null, null, null, null]);
    expect(shown(next, 1)).toEqual([null, null, 5, null]);
  });

  test("a new deal turns every card face down", () => {
    const last = holding([[1, 1, 1, 1], [5, 8, 3, 2], [3, 3, 3, 3]], 0, 2, "draw", 0, [[], [0, 1], []]);
    const reveal = exchange(last, [0, 1], 0, 2);
    expect(lowFour.hostView(reveal).phase).toBe("reveal");
    const dealt = act(reveal, 0, { type: "nextRound" });
    for (let seat = 0; seat < 3; seat++) expect(shown(dealt, seat)).toEqual([null, null, null, null]);
  });
});

describe("what the views hold", () => {
  test("the only new values are the picked cards, to the big screen and to every phone", () => {
    const state = exchange(holding(HANDS, 0), [0, 1]);
    const host = lowFour.hostView(state);
    // The two picked cards and the top of the discard pile.
    expect(countFaces(host)).toBe(3);
    for (let seat = 0; seat < 3; seat++) {
      const view = lowFour.playerView(state, seat);
      expect(view.players[0]?.shown.map((slot) => slot?.value ?? null)).toEqual([5, 8, null, null, null]);
      expect(view.players[1]?.shown).toEqual([null, null, null, null]);
      // Seat 0's own phone shows its face up cards in its hand; no other phone gets a hand.
      expect(view.hand.map((slot) => slot?.value ?? null)).toEqual(seat === 0 ? [5, 8, null, null, null] : [null, null, null, null]);
      expect(countFaces(view)).toBe(seat === 0 ? 5 : 3);
    }
  });

  test("a card held from the draw pile and put in face down is not in any view", () => {
    const state = exchange(holding(HANDS, 7), [0, 1]);
    expect(JSON.stringify(lowFour.hostView(state))).not.toContain('"value":7');
    expect(JSON.stringify(lowFour.playerView(state, 1))).not.toContain('"value":7');
  });
});
