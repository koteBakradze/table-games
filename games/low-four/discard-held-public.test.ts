// A card taken from the discard pile is face up to everyone while it is held; a card drawn from the
// draw pile stays private to its holder. Through the assembled Low Four module only.

import { describe, expect, test } from "bun:test";
import type { Rng } from "../../shared/game";
import { lowFour } from "./index";
import type { LowFourAction, LowFourState } from "./types";
import { countFaces, holding, seededRng } from "./test-helpers";

const rng: Rng = seededRng(3);
const HANDS = [
  [5, 8, 3, 2],
  [1, 2, 3, 4],
  [6, 7, 9, 10],
];

function act(state: LowFourState, seat: number, action: LowFourAction): LowFourState {
  return lowFour.apply(state, seat, action, rng);
}

/** Seat 0 at the start of a turn with a 9 on top of the discard pile. */
function atStart(): LowFourState {
  return { ...holding(HANDS, 0), held: null, discardPile: [4, 9] };
}

describe("a card taken from the discard pile", () => {
  test("is face up to the big screen and to every phone while it is held", () => {
    const state = act(atStart(), 0, { type: "takeDiscard" });
    expect(lowFour.hostView(state).heldFace).toEqual({ value: 9, ability: "spy" });
    for (let seat = 0; seat < 3; seat++) {
      expect(lowFour.playerView(state, seat).heldFace).toEqual({ value: 9, ability: "spy" });
    }
    // Only the holder's own `held` carries the pile as well.
    expect(lowFour.playerView(state, 1).held).toBeNull();
    expect(lowFour.hostView(state).discardTop?.value).toBe(4);
    expect(lowFour.hostView(state).holding).toBe("discard");
  });

  test("stops being shown once the turn passes", () => {
    const state = act(act(atStart(), 0, { type: "takeDiscard" }), 0, { type: "swap", cardIndex: 0 });
    expect(lowFour.hostView(state).heldFace).toBeNull();
    expect(lowFour.playerView(state, 1).heldFace).toBeNull();
  });

  test("cannot be discarded: 'discard' is not in the legal actions", () => {
    const state = act(atStart(), 0, { type: "takeDiscard" });
    expect(lowFour.legalActions(state, 0).map((a) => a.type)).not.toContain("discard");
  });
});

describe("a card drawn from the draw pile", () => {
  test("stays private: the big screen and the other phones learn no value", () => {
    const state = act({ ...atStart(), drawPile: [6, 11] }, 0, { type: "draw" });
    expect(lowFour.hostView(state).heldFace).toBeNull();
    expect(lowFour.hostView(state).holding).toBe("draw");
    expect(lowFour.playerView(state, 1).heldFace).toBeNull();
    expect(lowFour.playerView(state, 0).held?.face.value).toBe(11);
    // Only the discard top is a value on the big screen, as before.
    expect(countFaces(lowFour.hostView(state))).toBe(1);
    expect(JSON.stringify(lowFour.playerView(state, 2))).not.toContain('"value":11');
  });

  test("is never shown outside play", () => {
    const state = lowFour.setup(3, rng);
    expect(lowFour.hostView(state).heldFace).toBeNull();
    expect(lowFour.playerView(state, 0).heldFace).toBeNull();
  });
});
