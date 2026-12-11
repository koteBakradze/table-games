// Round after round: who starts each round, the round counter, and each round's deal,
// through the assembled Low Four module only.

import { describe, expect, test } from "bun:test";
import type { Rng } from "../../shared/game";
import { lowFour } from "./index";
import type { LowFourState } from "./types";
import { afterPeek, finishPeek, firstReveal, knockToReveal, seededRng, turnSeat } from "./test-helpers";

const NEXT = { type: "nextRound" } as const;

describe("rounds", () => {
  /** The seat with the first turn in each of the first `rounds` rounds. */
  function firstTurns(playerCount: number, rounds: number): number[] {
    const rng = seededRng(12);
    let state = afterPeek(playerCount, rng);
    const seats = [turnSeat(state)];
    for (let round = 2; round <= rounds; round++) {
      state = finishPeek(lowFour.apply(knockToReveal(state, rng), 0, NEXT, rng), rng);
      seats.push(turnSeat(state));
    }
    return seats;
  }

  test("the first turn passes one seat along each round", () => {
    expect(firstTurns(3, 3)).toEqual([0, 1, 2]);
  });

  test("the first turn wraps round the table", () => {
    expect(firstTurns(2, 3)).toEqual([0, 1, 0]);
  });

  test("both views carry the round number", () => {
    const rng = seededRng(2);
    let state = lowFour.setup(2, rng);
    for (let round = 1; round <= 3; round++) {
      const playing = finishPeek(state, rng);
      const reveal = knockToReveal(playing, rng);
      for (const moment of [state, playing, reveal]) {
        expect(lowFour.hostView(moment)).toMatchObject({ round });
        for (const seat of [0, 1]) expect(lowFour.playerView(moment, seat)).toMatchObject({ round });
      }
      // A knock can take a total over 100 and end the game; there is no next round then.
      if (lowFour.result(reveal) !== null) break;
      state = lowFour.apply(reveal, 0, NEXT, rng);
    }
  });
});

describe("the new deal", () => {
  /** What the next round's deal looks like from outside: the big screen, and each seat's first two cards. */
  function dealSeen(reveal: LowFourState, rng: Rng): unknown[] {
    const next = lowFour.apply(reveal, 0, NEXT, rng);
    const host = lowFour.hostView(next);
    const seen: unknown[] = [host];
    for (const { seat } of host.players) {
      let peeked = lowFour.apply(next, seat, { type: "peek", cardIndex: 0 }, rng);
      peeked = lowFour.apply(peeked, seat, { type: "peek", cardIndex: 1 }, rng);
      seen.push(lowFour.playerView(peeked, seat).hand);
    }
    return seen;
  }

  test("the same random source gives the same deal, and another source another deal", () => {
    const reveal = firstReveal(3, seededRng(10));
    expect(dealSeen(reveal, seededRng(77))).toEqual(dealSeen(reveal, seededRng(77)));
    expect(dealSeen(reveal, seededRng(77))).not.toEqual(dealSeen(reveal, seededRng(78)));
  });
});
