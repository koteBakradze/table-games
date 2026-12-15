// Moving on from the reveal to the next round, through the assembled Low Four module only.
// Who starts each round, the round counter and the new deal are in `rounds.test.ts`.

import { describe, expect, test } from "bun:test";
import { lowFour } from "./index";
import type { LowFourState } from "./types";
import { afterPeek, cardsInPlay, countFaces, finishPeek, firstReveal, knockToReveal, seededRng, takeTurn, turnSeat } from "./test-helpers";

const NEXT = { type: "nextRound" } as const;

/** Whether the module offers `seat` the next-round action right now. */
function offersNext(state: LowFourState, seat: number): boolean {
  return lowFour.legalActions(state, seat).some((action) => action.type === "nextRound");
}

/** The totals the big screen shows, by seat. */
function totals(state: LowFourState): number[] {
  return lowFour.hostView(state).players.map((player) => player.score);
}

describe("when next round is legal", () => {
  test("every seat may move on during the reveal, and that is all it may do", () => {
    const state = firstReveal(3, seededRng(3));
    for (const seat of [0, 1, 2]) expect(lowFour.legalActions(state, seat)).toEqual([NEXT]);
  });

  test("no seat may move on in any other phase", () => {
    const rng = seededRng(3);
    const dealt = lowFour.setup(3, rng);
    const peeking = lowFour.apply(dealt, 0, { type: "peek", cardIndex: 0 }, rng);
    const playing = afterPeek(3, seededRng(3));
    const holding = lowFour.apply(playing, 0, { type: "draw" }, rng);
    const knocked = lowFour.apply(playing, 0, { type: "knock" }, rng);
    const finalTurn = takeTurn(knocked, rng);
    for (const state of [dealt, peeking, playing, holding, knocked, finalTurn]) {
      for (const seat of [0, 1, 2]) {
        expect(offersNext(state, seat)).toBe(false);
        expect(() => lowFour.apply(state, seat, NEXT, rng)).toThrow();
      }
    }
  });

  test("a second next-round action after the first is no longer legal", () => {
    const rng = seededRng(3);
    const next = lowFour.apply(firstReveal(3, rng), 2, NEXT, rng);
    for (const seat of [0, 1, 2]) expect(offersNext(next, seat)).toBe(false);
    expect(() => lowFour.apply(next, 0, NEXT, rng)).toThrow();
  });

  test("moving on does not change the state it is given", () => {
    const rng = seededRng(3);
    const reveal = firstReveal(3, rng);
    const before = JSON.stringify(reveal);
    lowFour.apply(reveal, 1, NEXT, rng);
    expect(JSON.stringify(reveal)).toBe(before);
  });
});

describe("the new round", () => {
  test("starts in the first peek with four cards in every hand and all 52 cards in play", () => {
    const rng = seededRng(6);
    const next = lowFour.apply(firstReveal(4, rng), 3, NEXT, rng);
    expect(cardsInPlay(next)).toBe(52);
    const host = lowFour.hostView(next);
    expect(host.phase).toBe("peeking");
    expect(host.players.map((player) => player.cardCount)).toEqual([4, 4, 4, 4]);
    expect(host.players.map((player) => player.donePeeking)).toEqual([false, false, false, false]);
    for (const seat of [0, 1, 2, 3]) {
      const view = lowFour.playerView(next, seat);
      expect(view.phase).toBe("peeking");
      expect(view.peeksLeft).toBe(2);
      expect(lowFour.legalActions(next, seat).map((action) => action.type)).toEqual(["peek", "peek", "peek", "peek"]);
    }
  });

  test("every hand is face down in every view: the only card shown is the discard top", () => {
    const rng = seededRng(6);
    const next = lowFour.apply(firstReveal(3, rng), 0, NEXT, rng);
    const host = lowFour.hostView(next);
    expect(host.revealedHands).toBeNull();
    expect(host.discardTop).not.toBeNull();
    expect(countFaces(host)).toBe(1);
    for (const seat of [0, 1, 2]) {
      const view = lowFour.playerView(next, seat);
      expect(view.hand).toEqual([null, null, null, null]);
      expect(view.revealedHand).toBeNull();
      expect(countFaces(view)).toBe(1);
    }
  });

  test("the last move, the knocker, the held card, the round end and the round scores are cleared", () => {
    const rng = seededRng(8);
    const reveal = firstReveal(2, rng);
    expect(lowFour.hostView(reveal).lastMove).not.toBeNull();
    expect(lowFour.hostView(reveal).knocker).not.toBeNull();

    const next = lowFour.apply(reveal, 1, NEXT, rng);
    const host = lowFour.hostView(next);
    expect(host.lastMove).toBeNull();
    expect(host.knocker).toBeNull();
    expect(host.holding).toBeNull();
    expect(host.roundScores).toBeNull();
    expect(host.roundEnd).toBeNull();
    for (const seat of [0, 1]) {
      const view = lowFour.playerView(next, seat);
      expect(view.knocker).toBeNull();
      expect(view.held).toBeNull();
      expect(view.roundScore).toBeNull();
    }
    // The new round starts with no move and nobody knocked, so its first player may knock again.
    const playing = finishPeek(next, rng);
    expect(lowFour.legalActions(playing, turnSeat(playing))).toContainEqual({ type: "knock" });
  });

  test("the totals are kept, and add up over two rounds", () => {
    const rng = seededRng(4);
    const first = firstReveal(3, rng);
    const afterFirst = totals(first);
    expect(afterFirst.some((total) => total > 0)).toBe(true);

    const next = lowFour.apply(first, 0, NEXT, rng);
    expect(totals(next)).toEqual(afterFirst);
    for (const seat of [0, 1, 2]) {
      expect(lowFour.playerView(next, seat).players.map((player) => player.score)).toEqual(afterFirst);
    }

    const second = knockToReveal(finishPeek(next, rng), rng);
    const points = lowFour.hostView(second).roundScores?.map((score) => score.points) ?? [];
    expect(points).toHaveLength(3);
    expect(totals(second)).toEqual(afterFirst.map((total, seat) => total + (points[seat] ?? 0)));
  });
});
