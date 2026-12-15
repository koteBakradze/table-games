import type { LobbyPlayer } from "../shared/messages";
import type { LowFourHostView } from "../games/low-four/types";
import { nameOf } from "./names";

/**
 * The big screen's line for how the round ended, shown in the reveal in place of the last move; null
 * outside the reveal. "More than 6" is the game's hand limit (`MAX_HAND`), which a client may not import.
 */
export function roundEndWords(view: LowFourHostView, players: LobbyPlayer[]): string | null {
  const end = view.roundEnd;
  if (end === null) return null;
  switch (end.type) {
    case "knock":
      return view.knocker === null ? "Round over" : `${nameOf(players, view.knocker)} knocked`;
    case "drawPileEmpty":
      return "The draw pile ran out";
    case "kamikaze":
      return `Kamikaze! ${nameOf(players, end.seat)} scores 0, everyone else 50`;
    case "tooManyCards": {
      const name = nameOf(players, end.seat);
      return `${name} has more than 6 cards: only ${name} scores this round`;
    }
  }
}
