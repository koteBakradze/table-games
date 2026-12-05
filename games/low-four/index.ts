/**
 * Low Four assembled into the one object the server's generic game loop consumes.
 *
 * Assembly only: the rules live in the files imported below and are passed
 * through unchanged. No side effects and no registration happen here.
 */

import type { GameModule } from "../../shared/game";
import type { LowFourAction, LowFourHostView, LowFourPlayerView, LowFourState } from "./types";
import { MAX_PLAYERS, MIN_PLAYERS, setup } from "./setup";
import { legalActions } from "./rules";
import { apply } from "./actions";
import { hostView, playerView } from "./view";

/** The Low Four game module. `id` is the game id the host screen opens a room for. */
export const lowFour: GameModule<LowFourState, LowFourAction, LowFourPlayerView, LowFourHostView> = {
  id: "low-four",
  name: "Low Four",
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  setup,
  legalActions,
  apply,
  playerView,
  hostView,
  // A round can end in the reveal and be scored, but a game cannot end yet: the last round comes in a later ticket.
  result() {
    return null;
  },
};
