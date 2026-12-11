import type { Seat } from "../shared/game";
import type { LobbyPlayer } from "../shared/messages";

/** The name shown for a seat: the lobby player's name, or a numbered fallback when there is none. */
export function nameOf(players: LobbyPlayer[], seat: Seat): string {
  const player = players.find((p) => p.seat === seat);
  return player === undefined ? `Player ${seat + 1}` : player.name;
}
