/**
 * The exchange: the turn player trades two or more cards of their hand for the card they hold. If the
 * picked cards all have the same value they go to the discard pile and the held card takes the place
 * the player chose, so the hand shrinks. If not, it is a penalty: the picked cards stay but turn face
 * up for the whole table until the next deal, the held card is added at the end, and with three or
 * more picked the top of the draw pile is added after it face down (the penalty card). A hand that
 * then has more than `MAX_HAND` cards ends the round at once. The held card lies face up in the hand
 * if it came from the discard pile, face down otherwise. The server decides from the real cards. The
 * caller has already checked legality. Pure: never mutates the state passed in.
 */

import type { LowFourState } from "./types";
import { MAX_HAND } from "./deck";
import { endForTooManyCards, endTurn } from "./round-end";

/** Picking this many or more wrongly also costs the penalty card. */
const PENALTY_FROM = 3;

/** Fixed message on purpose: an error must never carry state or card values. */
const ILLEGAL = "Illegal action";

/** Exchanges the cards at `cardIndexes` of the turn player's hand for the held card, then the turn passes. */
export function exchangeCards(state: LowFourState, cardIndexes: readonly number[], placeIndex: number): LowFourState {
  const held = state.held;
  const seat = state.turn;
  const player = state.players[seat];
  if (held === null || player === undefined) throw new Error(ILLEGAL);
  const size = player.hand.length;
  const picked = new Set(cardIndexes);
  const valid = cardIndexes.every((i) => Number.isInteger(i) && i >= 0 && i < size);
  if (!valid || picked.size !== cardIndexes.length || picked.size < 2) throw new Error(ILLEGAL);
  if (!Number.isInteger(placeIndex) || placeIndex < 0 || placeIndex > size - picked.size) throw new Error(ILLEGAL);

  const pickedCards = player.hand.filter((_, i) => picked.has(i));
  const matching = pickedCards.every((card) => card === pickedCards[0]);
  const heldUp = held.from === "discard";

  if (!matching) {
    // No penalty card if the draw pile is already empty: the round ends with this turn anyway.
    const penalty = picked.size >= PENALTY_FROM ? state.drawPile.slice(-1) : [];
    const hand = [...player.hand, held.card, ...penalty];
    const revealed = [...player.revealed.map((up, i) => up || picked.has(i)), heldUp, ...penalty.map(() => false)];
    const next: LowFourState = {
      ...state,
      players: state.players.map((p, i) => (i === seat ? { ...player, hand, revealed } : p)),
      drawPile: state.drawPile.slice(0, state.drawPile.length - penalty.length),
      held: null,
      lastMove: { type: "mismatched", seat, cardIndexes: [...cardIndexes], penaltyCard: penalty.length > 0 },
    };
    return hand.length > MAX_HAND ? endForTooManyCards(next, seat) : endTurn(next);
  }

  // The held card goes in at the chosen place of the closed up hand.
  const rest = player.hand.filter((_, i) => !picked.has(i));
  const restUp = player.revealed.filter((_, i) => !picked.has(i));
  const hand = [...rest.slice(0, placeIndex), held.card, ...rest.slice(placeIndex)];
  const revealed = [...restUp.slice(0, placeIndex), heldUp, ...restUp.slice(placeIndex)];
  return endTurn({
    ...state,
    players: state.players.map((p, i) => (i === seat ? { ...player, hand, revealed } : p)),
    discardPile: [...state.discardPile, ...pickedCards],
    held: null,
    lastMove: { type: "exchanged", seat, count: picked.size, from: held.from },
  });
}
