// The root of the phone controller: opens the connection and chooses between the join
// screen and the Low Four screens: the peek, the turn screens, the hand and the reveal.

import type { LowFourAction, LowFourPlayerView } from "../games/low-four/types";
import { useControllerSocket } from "./socket";
import type { ControllerConnection } from "./socket";
import { Join } from "./Join";
import { Peek } from "./Peek";
import { Turn } from "./Turn";
import { Hand } from "./Hand";
import { Reveal } from "./Reveal";
import { knockLine } from "./knockLine";
import { resultLine } from "./resultLine";

/**
 * The connection as `Join` gets it. `Join` is not about any one game: it never sends a game
 * action, so `act` does nothing. While a game view is held the only errors are refused game
 * actions, such as a quick second tap, so `Join` is given no error text then.
 */
function forJoin(
  connection: ControllerConnection<LowFourPlayerView, LowFourAction>,
): ControllerConnection<unknown, unknown> {
  return {
    ...connection,
    act: () => {},
    error: connection.view === null ? connection.error : null,
  };
}

export function App() {
  const connection = useControllerSocket<LowFourPlayerView, LowFourAction>();
  const { phase, view } = connection;

  // The connection's phase decides first: a view can outlive the seat it came with
  // (a dropped socket, a replaced tab), and must not keep the game on screen by itself.
  if (phase !== "seated" || view === null) {
    return <Join connection={forJoin(connection)} />;
  }

  // The game screens show no error text: a quick second tap on a card or a button can reach the server
  // before the next view does and is refused with a harmless error, which must not appear on screen.
  if (view.phase === "peeking" && !view.donePeeking) {
    return <Peek view={view} legalActions={connection.legalActions} act={connection.act} />;
  }

  const players = connection.lobby?.players ?? [];
  const notice = knockLine(view, players);

  if (view.phase === "reveal") {
    return (
      <Reveal
        view={view}
        legalActions={connection.legalActions}
        act={connection.act}
        notice={notice}
        result={connection.result === null ? null : resultLine(connection.result, view.seat, players)}
      />
    );
  }

  // The turn screens go only to the player whose turn it is. `Turn` relies on that: it is
  // unmounted every time the turn passes, so the player's next turn starts fresh.
  if (view.phase === "playing" && view.turn === view.seat) {
    return <Turn view={view} legalActions={connection.legalActions} act={connection.act} notice={notice} players={players} />;
  }
  return <Hand view={view} players={players} notice={notice} />;
}
