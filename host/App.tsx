import { useHostSocket } from "./socket";
import { Lobby } from "./Lobby";

// The game the host screen opens a room for.
const GAME_ID = "cabo";

/** Root of the big host screen. For now it only shows the lobby. */
export function App() {
  const connection = useHostSocket(GAME_ID);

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
      <Lobby lobby={connection.lobby} error={connection.error} onStart={connection.start} />
    </>
  );
}
