import type { LobbyPlayer } from "../shared/messages";
import type { LowFourPlayerView } from "../games/low-four/types";
import { nameOf } from "./names";

/**
 * The line a phone shows once someone has knocked: who knocked and, while turns are still
 * being taken, that these are the final turns. Null while nobody has knocked this round.
 */
export function knockLine(view: LowFourPlayerView, players: LobbyPlayer[]): string | null {
  const { knocker, seat } = view;
  if (knocker === null) return null;

  const who = knocker === seat ? "You" : nameOf(players, knocker);

  if (view.phase !== "playing") return `${who} knocked`;
  if (knocker === seat) return "You knocked. The others take a final turn";
  if (view.turn === seat) return `${who} knocked. This is your final turn`;
  return `${who} knocked. These are the final turns`;
}
