import type { LobbyPlayer } from "../shared/messages";
import type { LowFourPlayerView } from "../games/low-four/types";
import { nameOf } from "./names";

/**
 * The phone's line for how the round ended, shown in the reveal; null outside it. "More than 6" is
 * the game's hand limit (`MAX_HAND`), which a client may not import.
 */
export function roundEndLine(view: LowFourPlayerView, players: LobbyPlayer[]): string | null {
  const end = view.roundEnd;
  if (end === null) return null;
  switch (end.type) {
    case "knock": {
      const knocker = view.knocker;
      if (knocker === null) return null;
      return `${knocker === view.seat ? "You" : nameOf(players, knocker)} knocked`;
    }
    case "drawPileEmpty":
      return "The draw pile ran out";
    case "kamikaze":
      return end.seat === view.seat ? "Kamikaze! You score 0, everyone else 50" : `Kamikaze by ${nameOf(players, end.seat)}! You score 50`;
    case "tooManyCards": {
      if (end.seat === view.seat) return "You have more than 6 cards: only you score this round";
      const name = nameOf(players, end.seat);
      return `${name} has more than 6 cards: only ${name} scores this round`;
    }
  }
}
