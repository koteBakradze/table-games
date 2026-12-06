import type { GameResult, Seat } from "../shared/game";
import type { LobbyPlayer } from "../shared/messages";
import { nameOf } from "./names";

/** Names joined for reading: "Ana", "Ana and Ben", "Ana, Ben and Cy". */
function joinNames(names: string[]): string {
  const last = names[names.length - 1] ?? "";
  return names.length <= 1 ? last : `${names.slice(0, -1).join(", ")} and ${last}`;
}

/**
 * The line a phone shows once the game is over: "You won", "You won, tied with Ben", or the
 * winners' names, as in "Ana won" or "Ana and Ben won". Who won comes from the result's
 * `winners` only, never from the scores.
 */
export function resultLine(result: GameResult, seat: Seat, players: LobbyPlayer[]): string {
  const others = result.winners.filter((winner) => winner !== seat).map((winner) => nameOf(players, winner));
  if (!result.winners.includes(seat)) return `${joinNames(others)} won`;
  return others.length === 0 ? "You won" : `You won, tied with ${joinNames(others)}`;
}
