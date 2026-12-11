import type { Lobby as LobbyState } from "../shared/messages";
import { QrCode } from "./QrCode";

/**
 * The lobby on the big shared screen before the game starts: how to join,
 * who is seated, and the Start button.
 */
export function Lobby(props: {
  lobby: LobbyState;
  /** Latest error text from the server, or null. */
  error: string | null;
  onStart: () => void;
  /** Removes a seat, for a phone that cannot rejoin. Only offered before the first start. */
  onRemoveSeat: (seat: number) => void;
}) {
  const { lobby, error, onStart, onRemoveSeat } = props;
  const missing = lobby.minPlayers - lobby.players.length;
  const canStart = missing <= 0;
  const seats = Array.from({ length: lobby.maxPlayers }, (_, seat) => seat);

  return (
    <main className="lobby">
      <section className="lobby-join">
        <h1>Scan to join</h1>
        <QrCode url={lobby.joinUrl} size={360} />
        <p className="lobby-code">{lobby.roomCode}</p>
        <p className="lobby-url">{lobby.joinUrl}</p>
      </section>

      <section className="lobby-seats">
        <h2>Players</h2>
        <ol className="seat-list">
          {seats.map((seat) => {
            const player = lobby.players.find((p) => p.seat === seat);
            if (player === undefined) {
              return (
                <li key={seat} className="seat-empty">
                  Waiting…
                </li>
              );
            }
            return (
              <li key={seat} className={player.connected ? "seat-taken" : "seat-taken seat-away"}>
                {player.name}
                {player.connected ? null : " (away)"}
                {lobby.started ? null : (
                  <button
                    className="seat-remove"
                    type="button"
                    onClick={() => onRemoveSeat(player.seat)}
                    aria-label={`Remove ${player.name}`}
                  >
                    Remove
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <footer className="lobby-footer">
        <button className="start-button" type="button" onClick={onStart} disabled={!canStart}>
          Start game
        </button>
        {canStart ? null : (
          <p className="lobby-hint">
            {missing === 1 ? "Waiting for 1 more player" : `Waiting for ${missing} more players`}
          </p>
        )}
        {error === null ? null : (
          <p className="lobby-error" role="alert">
            {error}
          </p>
        )}
      </footer>
    </main>
  );
}
