import type { Seat } from "../shared/game";
import type { LobbyPlayer } from "../shared/messages";
import type { LowFourMove } from "../games/low-four/types";

/** The name shown for a seat: the lobby player's name, or a numbered fallback when there is none. */
function nameOf(players: LobbyPlayer[], seat: Seat): string {
  const player = players.find((p) => p.seat === seat);
  return player === undefined ? `Player ${seat + 1}` : player.name;
}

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
      return move.from === "draw"
        ? `${name} swapped card ${n} for the drawn card`
        : `${name} swapped card ${n} for the discard`;
    }
    case "discarded":
      return `${name} discarded the drawn card`;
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
}) {
  const text = props.move === null ? "\u00a0" : wordsFor(props.move, props.players);
  return (
    <p className="table-move" role="status">
      {text}
    </p>
  );
}
