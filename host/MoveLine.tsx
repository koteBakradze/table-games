import type { LobbyPlayer } from "../shared/messages";
import type { LowFourMove } from "../games/low-four/types";
import { nameOf } from "./names";

/** The words for one move. Card positions are counted from 1 for people. */
function wordsFor(move: LowFourMove, players: LobbyPlayer[]): string {
  const name = nameOf(players, move.seat);
  switch (move.type) {
    case "drew":
      return `${name} drew a card`;
    case "tookDiscard":
      return `${name} took the discard`;
    case "swapped": {
      const n = move.cardIndex + 1;
      let src: string;
      switch (move.from) {
        case "draw": src = "the drawn card"; break;
        case "discard": src = "the discard"; break;
        default: { const _exhaustive: never = move.from; return _exhaustive; }
      }
      return `${name} swapped card ${n} for ${src}`;
    }
    case "discarded":
      return `${name} discarded the drawn card`;
    case "exchanged":
      return `${name} exchanged ${move.count} cards for ${move.from === "draw" ? "the drawn card" : "the discard"}`;
    case "mismatched":
      return move.penaltyCard
        ? `${name} picked cards that do not match and took a penalty card`
        : `${name} picked cards that do not match`;
    case "knocked":
      return `${name} knocked`;
    case "usedAbility":
      return `${name} used ${move.ability.toUpperCase()}`;
    case "peeked":
      return `${name} looked at one of their own cards`;
    case "spied":
      return `${name} spied on ${nameOf(players, move.target)}`;
    case "swappedWith":
      return `${name} swapped a card with ${nameOf(players, move.target)}`;
    default: {
      // The type check fails here if a move type is added and not given words.
      const unreachable: never = move;
      return unreachable;
    }
  }
}

/**
 * The line on the big screen that says what the last player just did, kept until the next move
 * replaces it. It shows no card value: a move holds none. Before the first move it is an empty
 * line of the same height, so the table does not jump when the first move arrives.
 */
export function MoveLine(props: {
  /** The most recent turn move, or null before the first one. */
  move: LowFourMove | null;
  /** The lobby's players, used only for names. */
  players: LobbyPlayer[];
  /** Words to show instead of the move (how the round ended, in the reveal), or null. */
  instead?: string | null;
}) {
  const text = props.instead ?? (props.move === null ? "\u00a0" : wordsFor(props.move, props.players));
  return (
    <p className="table-move" role="status">
      {text}
    </p>
  );
}
