/**
 * Which actions a player may take right now in Low Four.
 *
 * Pure: no I/O, no randomness, no mutation of the state.
 */

import type { Seat } from "../../shared/game";
import type { LowFourAction, LowFourState } from "./types";
import { PEEK_COUNT } from "./deck";
import { isGameOver } from "./result";
import { abilityOf } from "./deck";
import { abilityActions } from "./ability-rules";
import { exchangeActions } from "./exchange-rules";

/** Every action this seat may take right now. Empty if none. */
export function legalActions(state: LowFourState, seat: Seat): LowFourAction[] {
  const player = state.players[seat];
  if (player === undefined) return [];

  switch (state.phase) {
    case "peeking": {
      if (player.donePeeking) return [];
      if (player.peeked.length >= PEEK_COUNT) return [{ type: "donePeeking" }];
      // Only positions in this seat's own hand, in ascending order.
      const actions: LowFourAction[] = [];
      for (let i = 0; i < player.hand.length; i++) {
        if (!player.peeked.includes(i)) actions.push({ type: "peek", cardIndex: i });
      }
      return actions;
    }
    case "playing": {
      // Only the seat whose turn it is may act. Holding nothing: take the top of either pile
      // that is not empty, or knock if nobody has knocked this round. Holding a card: swap it
      // into any position of the own hand, or exchange two or more cards of it for the held card
      // (every pick is legal: a wrong one is a penalty, see `match.ts`). A card from the draw pile
      // may be discarded instead; a card from the discard pile may not.
      if (seat !== state.turn) return [];
      if (state.usingAbility !== null) return abilityActions(state);
      const held = state.held;
      const actions: LowFourAction[] = [];
      if (held === null) {
        if (state.drawPile.length > 0) actions.push({ type: "draw" });
        if (state.discardPile.length > 0) actions.push({ type: "takeDiscard" });
        if (state.knocker === null) actions.push({ type: "knock" });
        return actions;
      }
      for (let i = 0; i < player.hand.length; i++) {
        actions.push({ type: "swap", cardIndex: i });
      }
      // Two or more cards of the hand for the held card, from either pile; a loop, not a spread, for long lists.
      for (const exchange of exchangeActions(player.hand.length)) actions.push(exchange);
      if (held.from === "draw") {
        actions.push({ type: "discard" });
        // Only a card drawn from the pile may use its ability; skipping it is the plain discard.
        if (abilityOf(held.card) !== null) actions.push({ type: "useAbility" });
      }
      return actions;
    }
    case "reveal":
      // The hands shown are final: no card can be taken. Any seat may move the table on, except
      // after the last round: the game is over then, and nobody may do anything.
      return isGameOver(state) ? [] : [{ type: "nextRound" }];
    default: {
      const unreachable: never = state.phase;
      return unreachable;
    }
  }
}
