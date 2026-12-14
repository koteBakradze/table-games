/**
 * The exchange: the turn player trades two or more cards of their hand for the card they hold. If the
 * picked cards all have the same value they go to the discard pile and the held card takes the place
 * the player chose, so the hand shrinks. If not, it is a penalty: the picked cards stay but turn face
 * up for the whole table until the next deal, and the held card is added at the end face down.
 * The server decides from the real cards. The caller has already checked legality.
 * Pure: never mutates the state passed in.
 */

import type { LowFourState } from "./types";
import { endTurn } from "./round-end";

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

  if (!matching) {
    const hand = [...player.hand, held.card];
    const revealed = [...player.revealed.map((up, i) => up || picked.has(i)), false];
    return endTurn({
      ...state,
      players: state.players.map((p, i) => (i === seat ? { ...player, hand, revealed } : p)),
      held: null,
      lastMove: { type: "mismatched", seat, cardIndexes: [...cardIndexes] },
    });
  }

  // The held card goes in face down at the chosen place of the closed up hand.
  const rest = player.hand.filter((_, i) => !picked.has(i));
  const restUp = player.revealed.filter((_, i) => !picked.has(i));
  const hand = [...rest.slice(0, placeIndex), held.card, ...rest.slice(placeIndex)];
  const revealed = [...restUp.slice(0, placeIndex), false, ...restUp.slice(placeIndex)];
  return endTurn({
    ...state,
    players: state.players.map((p, i) => (i === seat ? { ...player, hand, revealed } : p)),
    discardPile: [...state.discardPile, ...pickedCards],
    held: null,
    lastMove: { type: "exchanged", seat, count: picked.size, from: held.from },
  });
}
