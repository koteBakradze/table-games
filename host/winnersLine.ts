import type { GameResult } from "../shared/game";
import type { LobbyPlayer } from "../shared/messages";
import { nameOf } from "./names";

/** Names joined for reading: "Ana", "Ana and Ben", "Ana, Ben and Cy". */
function joinNames(names: string[]): string {
  const last = names[names.length - 1] ?? "";
  return names.length <= 1 ? last : `${names.slice(0, -1).join(", ")} and ${last}`;
}

/**
 * The line the big screen shows once the game is over, naming the winner or winners: "Ana wins",
 * or "Ana and Ben win" on a tie. Who won comes from the result's `winners` only, never from the scores.
 */
export function winnersLine(result: GameResult, players: LobbyPlayer[]): string {
  const names = result.winners.map((seat) => nameOf(players, seat));
  return names.length === 1 ? `${joinNames(names)} wins` : `${joinNames(names)} win`;
}
