/**
 * Helpers shared by the Low Four test files. They reach the game only through the
 * assembled module (`lowFour`), like the tests themselves, with one exception:
 * `cardsInPlay` counts the cards in the state, because no view shows the size of
 * the discard pile.
 */

import type { Rng } from "../../shared/game";
import { lowFour } from "./index";
import type { LowFourState } from "./types";

/** A fixed random source (mulberry32): the same seed always gives the same game. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A new game in which every seat has looked at its first two cards and pressed Done. */
export function afterPeek(playerCount: number, rng: Rng): LowFourState {
  let state = lowFour.setup(playerCount, rng);
  for (let seat = 0; seat < playerCount; seat++) {
    state = lowFour.apply(state, seat, { type: "peek", cardIndex: 0 }, rng);
    state = lowFour.apply(state, seat, { type: "peek", cardIndex: 1 }, rng);
    state = lowFour.apply(state, seat, { type: "donePeeking" }, rng);
  }
  return state;
}

/** The seat whose turn the big screen shows. Throws if nobody has a turn. */
export function turnSeat(state: LowFourState): number {
  const turn = lowFour.hostView(state).turn;
  if (turn === null) throw new Error("Nobody has a turn");
  return turn;
}

/** One whole normal turn of the turn seat: draw a card, then discard it. */
export function takeTurn(state: LowFourState, rng: Rng): LowFourState {
  const seat = turnSeat(state);
  const holding = lowFour.apply(state, seat, { type: "draw" }, rng);
  return lowFour.apply(holding, seat, { type: "discard" }, rng);
}

/**
 * How many card faces a view holds anywhere inside it, however deeply nested and under
 * whatever field name. A face is the only shape a card value has in a view.
 */
export function countFaces(view: unknown): number {
  if (typeof view !== "object" || view === null) return 0;
  const own = "value" in view && "ability" in view ? 1 : 0;
  return Object.values(view).reduce<number>((sum, inner) => sum + countFaces(inner), own);
}

/** Every card in the state: the hands, both piles and a held card. Always 52 in a sound game. */
export function cardsInPlay(state: LowFourState): number {
  const inHands = state.players.reduce((sum, player) => sum + player.hand.length, 0);
  return inHands + state.drawPile.length + state.discardPile.length + (state.held === null ? 0 : 1);
}
