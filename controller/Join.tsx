// What a player's phone shows before the game starts: connecting, the name form,
// or "you are in seat N, waiting for the host".

import { useState } from "react";
import type { FormEvent } from "react";
import type { ControllerConnection } from "./socket";

const NAME_KEY = "table-games.name";

function readStoredName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
}

export function Join(props: { connection: ControllerConnection<unknown, unknown> }) {
  const { connection } = props;
  const [name, setName] = useState(readStoredName);
  const trimmed = name.trim();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (trimmed === "") return;
    try {
      localStorage.setItem(NAME_KEY, trimmed);
    } catch {
      // Storage is unavailable (private mode); the name is just not remembered.
    }
    connection.join(trimmed);
  }

  function body() {
    switch (connection.phase) {
      case "noRoom":
        return <p className="join-message">Scan the QR code on the big screen to join.</p>;
      case "connecting":
        return <p className="join-message">Connecting…</p>;
      case "replaced":
        return (
          <p className="join-message">This game is open in another tab on this phone. Close this one.</p>
        );
      case "needsName":
        return (
          <>
            <h1 className="join-title">Join room {connection.roomCode}</h1>
            <form className="join-form" onSubmit={submit}>
              <label className="join-label" htmlFor="join-name">
                Your name
              </label>
              <input
                id="join-name"
                className="join-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={16}
                autoComplete="off"
                autoCapitalize="words"
                enterKeyHint="go"
              />
              <button className="join-button" type="submit" disabled={trimmed === ""}>
                Join
              </button>
            </form>
          </>
        );
      case "seated": {
        const seat = connection.seat;
        const player = connection.lobby?.players.find((p) => p.seat === seat);
        return (
          <>
            {seat !== null && <p className="join-seat">You are in seat {seat + 1}</p>}
            {player && <p className="join-player">{player.name}</p>}
            <p className="join-message">Waiting for the host to start the game.</p>
          </>
        );
      }
    }
  }

  return (
    <main className="join">
      {body()}
      {connection.error !== null && (
        <p className="join-error" role="alert">
          {connection.error}
        </p>
      )}
    </main>
  );
}
