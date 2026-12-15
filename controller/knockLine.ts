import type { LobbyPlayer } from "../shared/messages";
import type { LowFourPlayerView } from "../games/low-four/types";
import { nameOf } from "./names";
import { roundEndLine } from "./roundEndLine";

/**
 * The line a phone shows once someone has knocked: who knocked and, while turns are still
 * being taken, that these are the final turns. Null while nobody has knocked this round. In the
 * reveal it says how the round ended instead (a knock, the draw pile, a kamikaze, too many cards).
 */
export function knockLine(view: LowFourPlayerView, players: LobbyPlayer[]): string | null {
  if (view.phase === "reveal" && view.roundEnd !== null) return roundEndLine(view, players);
  const { knocker, seat } = view;
  if (knocker === null) return null;

  const who = knocker === seat ? "You" : nameOf(players, knocker);

  if (view.phase !== "playing") return `${who} knocked`;
  if (knocker === seat) return "You knocked. The others take a final turn";
  if (view.turn === seat) return `${who} knocked. This is your final turn`;
  return `${who} knocked. These are the final turns`;
}
