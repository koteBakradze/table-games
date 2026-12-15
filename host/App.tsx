import type { LowFourHostView } from "../games/low-four/types";
import { useHostSocket } from "./socket";
import { Lobby } from "./Lobby";
import { Table } from "./Table";

// The game the host screen opens a room for.
const GAME_ID = "low-four";

/** Root of the big host screen. Shows the lobby until the game starts, then the table. */
export function App() {
  const connection = useHostSocket<LowFourHostView>(GAME_ID);

  if (connection.lobby === null) {
    return (
      <main className="status">
        <p className="status-message">Connecting…</p>
        {connection.error === null ? null : (
          <p className="status-error" role="alert">
            {connection.error}
          </p>
        )}
      </main>
    );
  }

  return (
    <>
      {connection.connected ? null : (
        <p className="status-banner" role="status">
          Connection lost. Reconnecting…
        </p>
      )}
      {connection.view === null ? (
        <Lobby
          lobby={connection.lobby}
          error={connection.error}
          onStart={connection.start}
          onRemoveSeat={connection.removeSeat}
        />
      ) : (
        <Table
          view={connection.view}
          result={connection.result}
          players={connection.lobby.players}
          onPlayAgain={connection.start}
          onChangePlayers={connection.changePlayers}
        />
      )}
    </>
  );
}
