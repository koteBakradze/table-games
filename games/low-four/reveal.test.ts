// What the two views hold about a knock and at the reveal, through the assembled Low Four module only.

import { describe, expect, test } from "bun:test";
import type { Rng } from "../../shared/game";
import { lowFour } from "./index";
import type { LowFourAction, LowFourCardFace, LowFourState } from "./types";
import { afterPeek, countFaces, seededRng, takeTurn } from "./test-helpers";

describe("the first peek", () => {
  for (const count of [2, 3, 4]) {
    test(`${count} players: only peek/donePeeking actions are legal, never draw/knock/takeDiscard`, () => {
      const state = lowFour.setup(count, seededRng(count));
      for (let seat = 0; seat < count; seat++) {
        const legal = lowFour.legalActions(state, seat).map((a) => a.type);
        for (const forbidden of ["draw", "takeDiscard", "knock", "swap", "discard", "useAbility", "exchange", "nextRound"]) {
          expect(legal, `seat ${seat} of ${count}: ${forbidden} should not be legal during peek`).not.toContain(forbidden);
        }
      }
    });
  }
});

/** Every seat peeks at cards 1 and 2 and presses Done. Returns the two faces each seat saw. */
function peekAndRemember(state: LowFourState, rng: Rng): { state: LowFourState; seen: LowFourCardFace[][] } {
  const seen: LowFourCardFace[][] = [];
  let next = state;
  for (let seat = 0; seat < state.players.length; seat++) {
    next = lowFour.apply(next, seat, { type: "peek", cardIndex: 0 }, rng);
    next = lowFour.apply(next, seat, { type: "peek", cardIndex: 1 }, rng);
    const faces = lowFour.playerView(next, seat).hand.slice(0, 2);
    seen.push(faces.filter((face): face is LowFourCardFace => face !== null));
    next = lowFour.apply(next, seat, { type: "donePeeking" }, rng);
  }
  return { state: next, seen };
}

describe("the knocker in the views", () => {
  test("nobody is named before a knock", () => {
    const state = afterPeek(3, seededRng(2));
    expect(lowFour.hostView(state).knocker).toBeNull();
    for (const seat of [0, 1, 2]) expect(lowFour.playerView(state, seat).knocker).toBeNull();
  });

  test("both views name the knocker from the knock until the reveal", () => {
    const rng = seededRng(2);
    let state = takeTurn(afterPeek(3, rng), rng);
    state = lowFour.apply(state, 1, { type: "knock" }, rng);

    // Straight after the knock, during a final turn, between the final turns, and in the reveal.
    const moments = [state];
    state = lowFour.apply(state, 2, { type: "draw" }, rng);
    moments.push(state);
    state = lowFour.apply(state, 2, { type: "discard" }, rng);
    moments.push(state);
    state = takeTurn(state, rng);
    moments.push(state);
    expect(lowFour.hostView(state).phase).toBe("reveal");

    for (const moment of moments) {
      expect(lowFour.hostView(moment).knocker).toBe(1);
      for (const seat of [0, 1, 2]) expect(lowFour.playerView(moment, seat).knocker).toBe(1);
    }
  });
});

describe("the reveal", () => {
  test("the big screen holds every hand and each phone only its own", () => {
    const rng = seededRng(5);
    const peeked = peekAndRemember(lowFour.setup(2, rng), rng);
    let state = lowFour.apply(peeked.state, 0, { type: "knock" }, rng);
    // Seat 1 swaps the drawn card, which only seat 1 has seen, into its last position.
    state = lowFour.apply(state, 1, { type: "draw" }, rng);
    const drawn = lowFour.playerView(state, 1).held?.face;
    state = lowFour.apply(state, 1, { type: "swap", cardIndex: 3 }, rng);

    const host = lowFour.hostView(state);
    expect(host.phase).toBe("reveal");
    const hands = host.revealedHands;
    if (hands === null) throw new Error("The big screen holds no hands in the reveal");

    expect(hands.map((hand) => hand.length)).toEqual([4, 4]);
    // The cards are the ones the players saw go into those positions.
    expect(hands[0]?.slice(0, 2)).toEqual(peeked.seen[0] ?? []);
    expect(hands[1]?.slice(0, 2)).toEqual(peeked.seen[1] ?? []);
    expect(drawn).toBeDefined();
    expect(hands[1]?.[3]).toEqual(drawn);

    for (const seat of [0, 1]) {
      const view = lowFour.playerView(state, seat);
      expect(view.revealedHand).toEqual(hands[seat] ?? null);
      // A phone view has room for one hand only: no field holds every hand.
      expect(view).not.toHaveProperty("revealedHands");
    }
  });

  test("in the reveal a phone holds its own four cards and the discard top, and no other card", () => {
    const rng = seededRng(9);
    let state = lowFour.apply(afterPeek(4, rng), 0, { type: "knock" }, rng);
    for (let i = 0; i < 3; i++) state = takeTurn(state, rng);
    expect(lowFour.hostView(state).phase).toBe("reveal");

    // The big screen: four hands of four, and the discard top.
    expect(countFaces(lowFour.hostView(state))).toBe(17);
    for (const seat of [0, 1, 2, 3]) {
      const view = lowFour.playerView(state, seat);
      expect(view.revealedHand).toHaveLength(4);
      expect(countFaces(view)).toBe(5);
    }
  });

  test("in play a knock adds no card to any view: only the discard top, the holder's own held card, and a held discard for all", () => {
    const rng = seededRng(9);
    let state = afterPeek(3, rng);
    // `public` is true while the holder holds a card taken from the discard pile: its face is then public too.
    const moments: { state: LowFourState; holder: number | null; public: boolean }[] = [{ state, holder: null, public: false }];
    const step = (seat: number, action: LowFourAction, holder: number | null, shown = false): void => {
      state = lowFour.apply(state, seat, action, rng);
      moments.push({ state, holder, public: shown });
    };
    step(0, { type: "knock" }, null);
    step(1, { type: "draw" }, 1);
    step(1, { type: "swap", cardIndex: 0 }, null);
    step(2, { type: "takeDiscard" }, 2, true);

    for (const moment of moments) {
      expect(lowFour.hostView(moment.state).phase).toBe("playing");
      // The discard pile is never empty at these moments except while its only card is held.
      const discardTop = lowFour.hostView(moment.state).discardTop === null ? 0 : 1;
      const everyone = discardTop + (moment.public ? 1 : 0);
      expect(countFaces(lowFour.hostView(moment.state))).toBe(everyone);
      for (const seat of [0, 1, 2]) {
        const held = seat === moment.holder ? 1 : 0;
        expect(countFaces(lowFour.playerView(moment.state, seat))).toBe(everyone + held);
      }
    }
  });

  test("outside the reveal no view holds a revealed hand, and the phone's own hand stays face down in play", () => {
    const rng = seededRng(5);
    const dealt = lowFour.setup(3, rng);
    const playing = afterPeek(3, seededRng(5));
    const knocked = lowFour.apply(playing, 0, { type: "knock" }, rng);
    const finalTurn = lowFour.apply(knocked, 1, { type: "draw" }, rng);

    for (const state of [dealt, playing, knocked, finalTurn]) {
      expect(lowFour.hostView(state).revealedHands).toBeNull();
      for (const seat of [0, 1, 2]) expect(lowFour.playerView(state, seat).revealedHand).toBeNull();
    }
    for (const state of [playing, knocked, finalTurn]) {
      for (const seat of [0, 1, 2]) {
        expect(lowFour.playerView(state, seat).hand).toEqual([null, null, null, null]);
      }
    }
  });
});
