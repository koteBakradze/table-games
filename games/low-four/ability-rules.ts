/**
 * Which actions the turn player may take while using an ability. Pure.
 */

import type { LowFourAction, LowFourState } from "./types";

/** The ability actions open to the turn player; empty unless they are using an ability. */
export function abilityActions(state: LowFourState): LowFourAction[] {
  const using = state.usingAbility;
  if (using === null) return [];
  if (using.seen !== null) return [{ type: "doneAbility" }];

  const actions: LowFourAction[] = [];
  const others = state.players.map((player, seat) => ({ seat, size: player.hand.length })).filter((other) => other.seat !== state.turn);
  const own = state.players[state.turn]?.hand.length ?? 0;
  switch (using.ability) {
    case "peek":
      for (let cardIndex = 0; cardIndex < own; cardIndex++) actions.push({ type: "abilityPeek", cardIndex });
      break;
    case "spy":
      for (const other of others) {
        for (let cardIndex = 0; cardIndex < other.size; cardIndex++) actions.push({ type: "abilitySpy", seat: other.seat, cardIndex });
      }
      break;
    case "swap":
      for (let cardIndex = 0; cardIndex < own; cardIndex++) {
        for (const other of others) {
          for (let targetIndex = 0; targetIndex < other.size; targetIndex++) {
            actions.push({ type: "abilitySwap", cardIndex, seat: other.seat, targetIndex });
          }
        }
      }
      break;
    default: {
      const unreachable: never = using.ability;
      return unreachable;
    }
  }
  return actions;
}
