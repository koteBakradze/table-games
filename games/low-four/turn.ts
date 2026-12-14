/**
 * The four moves of a Low Four turn: take a card from the draw pile or the discard pile,
 * then swap it into the hand or discard it. The caller has already checked legality.
 * Pure: never mutates the state passed in; unchanged parts are shared by reference.
 */

import type { Rng } from "../../shared/game";
import type { LowFourState } from "./types";
import { shuffle } from "./deck";
import { endTurn } from "./round-end";

/** Fixed message on purpose: an error must never carry state or card values. */
const ILLEGAL = "Illegal action";

/** The turn player takes the top of the draw pile into `held`. If that emptied it, the discards under the top one are shuffled into a new draw pile. */
export function drawCard(state: LowFourState, rng: Rng): LowFourState {
  if (state.held !== null) throw new Error(ILLEGAL);
  const card = state.drawPile[state.drawPile.length - 1];
  if (card === undefined) throw new Error(ILLEGAL);

  const drawPile = state.drawPile.slice(0, -1);
  const next: LowFourState = {
    ...state,
    drawPile,
    held: { card, from: "draw" },
    lastMove: { type: "drew", seat: state.turn },
  };

  // No refill unless the draw pile just ran out and there is something under the discard top.
  if (drawPile.length > 0 || state.discardPile.length <= 1) return next;

  const discardTop = state.discardPile[state.discardPile.length - 1];
  // Cannot happen for a pile of two or more; satisfies noUncheckedIndexedAccess.
  if (discardTop === undefined) throw new Error(ILLEGAL);

  // The discard top stays where it is; everything under it becomes the new draw pile.
  return {
    ...next,
    drawPile: shuffle(state.discardPile.slice(0, -1), rng),
    discardPile: [discardTop],
  };
}

/** The turn player takes the top of the discard pile into `held`. */
export function takeDiscard(state: LowFourState): LowFourState {
  if (state.held !== null) throw new Error(ILLEGAL);
  const card = state.discardPile[state.discardPile.length - 1];
  if (card === undefined) throw new Error(ILLEGAL);

  return {
    ...state,
    discardPile: state.discardPile.slice(0, -1),
    held: { card, from: "discard" },
    lastMove: { type: "tookDiscard", seat: state.turn },
  };
}

/** The held card goes to `cardIndex` of the turn player's hand, the card that was there onto the discard pile, and the turn passes (into the reveal if that was the last final turn). */
export function swapHeld(state: LowFourState, cardIndex: number): LowFourState {
  const held = state.held;
  const player = state.players[state.turn];
  if (held === null || player === undefined) throw new Error(ILLEGAL);
  if (!Number.isInteger(cardIndex) || cardIndex < 0 || cardIndex >= player.hand.length) {
    throw new Error(ILLEGAL);
  }
  const replaced = player.hand[cardIndex];
  if (replaced === undefined) throw new Error(ILLEGAL);

  const heldCard = held.card;
  const hand = player.hand.map((c, i) => (i === cardIndex ? heldCard : c));
  // The card put in lies face down, so a face up card that was there leaves with the replaced card.
  const revealed = player.revealed.map((up, i) => (i === cardIndex ? false : up));
  const seat = state.turn;

  return endTurn({
    ...state,
    players: state.players.map((p, i) => (i === seat ? { ...player, hand, revealed } : p)),
    discardPile: [...state.discardPile, replaced],
    held: null,
    lastMove: { type: "swapped", seat, cardIndex, from: held.from },
  });
}

/** The held card goes onto the discard pile and the turn passes (into the reveal if that was the last final turn). */
export function discardHeld(state: LowFourState): LowFourState {
  const held = state.held;
  if (held === null || held.from !== "draw") throw new Error(ILLEGAL);

  return endTurn({
    ...state,
    discardPile: [...state.discardPile, held.card],
    held: null,
    lastMove: { type: "discarded", seat: state.turn },
  });
}
