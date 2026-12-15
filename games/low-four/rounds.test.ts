// Round after round: who starts each round, the round counter, and each round's deal,
// through the assembled Low Four module only. The player with the lowest round score starts the
// next round; on a tie, the tied player closest to the previous start player, going round the table
// (as in Cabo).

import { describe, expect, test } from "bun:test";
import type { Rng } from "../../shared/game";
import { lowFour } from "./index";
import type { LowFourState } from "./types";
import { afterPeek, finishPeek, firstReveal, holding, knockToReveal, revealOf, seededRng, turnSeat } from "./test-helpers";

const NEXT = { type: "nextRound" } as const;

describe("rounds", () => {
  /** The seat with the first turn of the round after `reveal`, once the first peek is over. */
  function nextStarter(reveal: LowFourState): number {
    const rng = seededRng(12);
    return turnSeat(finishPeek(lowFour.apply(reveal, 0, NEXT, rng), rng));
  }

  test("the first seat starts the first round", () => {
    expect(turnSeat(afterPeek(3, seededRng(12)))).toBe(0);
  });

  test("the lowest round score starts the next round", () => {
    expect(nextStarter(revealOf([[9, 9, 9, 9], [5, 5, 5, 5], [1, 1, 1, 1]], 0))).toBe(2);
    expect(nextStarter(revealOf([[9, 9, 9, 9], [1, 1, 1, 1], [5, 5, 5, 5]], 0))).toBe(1);
  });

  test("on a tie, the tied player closest after the previous start player starts", () => {
    // Seat 2 started; seats 0 and 3 tie on 4, and seat 3 comes first after seat 2.
    const hands = [[1, 1, 1, 1], [5, 5, 5, 5], [6, 6, 6, 6], [1, 1, 1, 1]];
    expect(nextStarter(revealOf(hands, 1, 1, [], [], 2))).toBe(3);
    // Seat 0 started and is tied itself, so it starts again.
    expect(nextStarter(revealOf([[1, 1, 1, 1], [5, 5, 5, 5], [1, 1, 1, 1]], 1, 1, [], [], 0))).toBe(0);
  });

  test("a kamikaze player starts the next round", () => {
    expect(nextStarter(revealOf([[1, 1, 1, 1], [12, 13, 12, 13]], 0))).toBe(1);
  });

  test("after a round ended by more than 6 cards, the others tie on 0 and the closest after the start player starts", () => {
    const over = lowFour.apply(holding([[1, 2, 3, 4, 5, 6], [9, 9, 9, 9], [8, 8, 8, 8]], 9), 0, { type: "exchange", cardIndexes: [0, 1], placeIndex: 0 }, seededRng(1));
    expect(nextStarter(over)).toBe(1);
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
