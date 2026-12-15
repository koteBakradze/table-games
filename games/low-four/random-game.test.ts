// A whole game of random legal play, through the assembled Low Four module only.

import { describe, expect, test } from "bun:test";
import type { Rng } from "../../shared/game";
import { lowFour } from "./index";
import type { LowFourState } from "./types";
import { MAX_HAND } from "./deck";
import { cardsInPlay, seededRng } from "./test-helpers";

/** Far more moves than any game of random play needs; reaching it means the game never ended. */
const MAX_MOVES = 20000;

/** How often random play may take an exchange when it is offered. */
const EXCHANGE_SHARE = 0.05;

/** The seats that may act right now, judged only from the big screen's view of the table. */
function seatsThatMayAct(state: LowFourState): number[] {
  const host = lowFour.hostView(state);
  if (lowFour.result(state) !== null) return [];
  switch (host.phase) {
    case "peeking":
      return host.players.filter((player) => !player.donePeeking).map((player) => player.seat);
    case "playing":
      return host.turn === null ? [] : [host.turn];
    case "reveal":
      return host.players.map((player) => player.seat);
  }
}

/** One item of `items` picked with `rng`. */
function pick<T>(items: readonly T[], rng: Rng): T {
  const item = items[Math.floor(rng() * items.length)];
  if (item === undefined) throw new Error("Nothing to pick from");
  return item;
}

/** Plays random legal moves until the result is non-null. Returns the end state and the round of each reveal seen. */
function playRandomGame(playerCount: number, seed: number): { state: LowFourState; reveals: number[] } {
  const rng = seededRng(seed);
  let state = lowFour.setup(playerCount, rng);
  const reveals: number[] = [];
  for (let move = 0; move < MAX_MOVES && lowFour.result(state) === null; move++) {
    const allowed = seatsThatMayAct(state);
    const seats = lowFour.hostView(state).players.map((player) => player.seat);
    const offered = seats.filter((seat) => lowFour.legalActions(state, seat).length > 0);
    // Never an action for the wrong seat, and always one for every right seat.
    expect(offered).toEqual(allowed);
    const seat = pick(offered, rng);
    const wasReveal = lowFour.hostView(state).phase === "reveal";
    // Exchanges are listed for every pick, mostly wrong ones that grow the hand, so random play takes one only now and then.
    const legal = lowFour.legalActions(state, seat);
    const plain = legal.filter((action) => action.type !== "exchange");
    state = lowFour.apply(state, seat, pick(rng() < EXCHANGE_SHARE ? legal : plain, rng), rng);
    const host = lowFour.hostView(state);
    // All 52 cards stay in play, and while play goes on no hand is past the limit.
    expect(cardsInPlay(state)).toBe(52);
    if (host.phase !== "reveal") expect(Math.max(...host.players.map((player) => player.cardCount))).toBeLessThanOrEqual(MAX_HAND);
    if (!wasReveal && host.phase === "reveal") reveals.push(host.round);
  }
  return { state, reveals };
}

describe("a whole game of random legal play", () => {
  for (const playerCount of [2, 3, 4]) {
    test(`with ${playerCount} players ends with a result once a total passes 100, never offering an action to the wrong seat`, () => {
      const { state, reveals } = playRandomGame(playerCount, 100 + playerCount);
      const result = lowFour.result(state);
      expect(reveals).toEqual(reveals.map((_, i) => i + 1));
      expect(result).not.toBeNull();
      expect(Math.max(...(result?.scores ?? []))).toBeGreaterThan(100);
      expect(lowFour.hostView(state).ranking).toHaveLength(playerCount);
      expect(result?.scores).toEqual(lowFour.hostView(state).players.map((player) => player.score));
      for (let seat = 0; seat < playerCount; seat++) expect(lowFour.legalActions(state, seat)).toEqual([]);
    });
  }
});
