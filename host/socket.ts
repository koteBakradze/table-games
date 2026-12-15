// The host screen's WebSocket: creates or resumes the room and exposes the latest
// lobby and the latest host view of the game.

import { useCallback, useEffect, useRef, useState } from "react";
import { WS_PATH } from "../shared/messages";
import type { ClientMessage, Lobby, ServerMessage } from "../shared/messages";
import type { GameResult } from "../shared/game";

export type HostConnection<HostView> = {
  /** True while the socket is open. */
  connected: boolean;
  /** Latest lobby from the server, null until the first one arrives. */
  lobby: Lobby | null;
  /** Latest host view of the game, null until the game has started. */
  view: HostView | null;
  /** The result of the game shown in `view` once it is over; null while it runs. */
  result: GameResult | null;
  /** Text of the most recent error from the server, null if none. Cleared when a lobby or view arrives. */
  error: string | null;
  /** Asks the server to start the game. */
  start: () => void;
  /** Asks the server to remove the player in this seat from the lobby (in the lobby only). */
  removeSeat: (seat: number) => void;
  /** Asks the server to take the finished game back to the lobby, with the same seats. Offered on the game-over screen. */
  changePlayers: () => void;
};

/** Session storage on purpose: a refresh resumes the room, a new tab makes a new room. */
const ROOM_KEY = "table-games.hostRoom";
const RECONNECT_MS = 1000;

function readStoredRoom(): string | null {
  try {
    return sessionStorage.getItem(ROOM_KEY);
  } catch {
    return null;
  }
}

function storeRoom(roomCode: string): void {
  try {
    sessionStorage.setItem(ROOM_KEY, roomCode);
  } catch {
    // Storage unavailable: the room simply will not survive a refresh.
  }
}

function forgetRoom(): void {
  try {
    sessionStorage.removeItem(ROOM_KEY);
  } catch {
    // Nothing to forget.
  }
}

/** The one place a message is sent. Does nothing unless the socket is open. */
function send(socket: WebSocket | null, message: ClientMessage): void {
  if (socket !== null && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(message));
  }
}

/** Basic shape check: an object with a string `type`. */
function hasStringType(value: unknown): boolean {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    typeof value.type === "string"
  );
}

export function useHostSocket<HostView = unknown>(gameId: string): HostConnection<HostView> {
  const [connected, setConnected] = useState(false);
  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [view, setView] = useState<HostView | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let disposed = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const handleMessage = (socket: WebSocket, data: unknown): void => {
      if (typeof data !== "string") return;
      let parsed: unknown;
      try {
        parsed = JSON.parse(data);
      } catch {
        return;
      }
      if (!hasStringType(parsed)) return;
      // The server is trusted, so past the basic check the value is taken as a server message.
      const message = parsed as ServerMessage<HostView>;

      switch (message.type) {
        case "lobby":
          setLobby(message.lobby);
          setError(null);
          storeRoom(message.lobby.roomCode);
          // Back in the lobby after "Change players": the finished game's view and result go.
          if (!message.lobby.started) {
            setView(null);
            setResult(null);
          }
          break;
        case "hostView":
          // A `gameOver` always comes straight after the view it belongs to, so a view alone means no result.
          setView(message.view);
          setResult(null);
          setError(null);
          break;
        case "error":
          if (message.code === "roomNotFound") {
            // The stored room is gone (the server restarted): start a fresh one quietly.
            forgetRoom();
            setLobby(null);
            setView(null);
            setResult(null);
            send(socket, { type: "createRoom", gameId });
          } else {
            setError(message.message);
          }
          break;
        case "gameOver":
          setResult(message.result);
          break;
        default:
          // `joined` and `playerView` are for phones, not the host.
          break;
      }
    };

    const connect = (): void => {
      const scheme = location.protocol === "https:" ? "wss://" : "ws://";
      const socket = new WebSocket(scheme + location.host + WS_PATH);
      socketRef.current = socket;

      socket.onopen = () => {
        if (disposed) return;
        setConnected(true);
        const roomCode = readStoredRoom();
        if (roomCode !== null && roomCode !== "") {
          send(socket, { type: "resumeRoom", roomCode });
        } else {
          send(socket, { type: "createRoom", gameId });
        }
      };

      socket.onmessage = (event: MessageEvent<unknown>) => {
        if (disposed) return;
        handleMessage(socket, event.data);
      };

      socket.onclose = () => {
        if (disposed) return;
        if (socketRef.current === socket) socketRef.current = null;
        setConnected(false);
        reconnectTimer = setTimeout(() => {
          reconnectTimer = null;
          if (!disposed) connect();
        }, RECONNECT_MS);
      };
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer !== null) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      const socket = socketRef.current;
      socketRef.current = null;
      if (socket !== null) socket.close();
    };
  }, [gameId]);

  const start = useCallback((): void => {
    send(socketRef.current, { type: "start" });
  }, []);

  const removeSeat = useCallback((seat: number): void => {
    send(socketRef.current, { type: "removeSeat", seat });
  }, []);

  const changePlayers = useCallback((): void => {
    send(socketRef.current, { type: "changePlayers" });
  }, []);

  return { connected, lobby, view, result, error, start, removeSeat, changePlayers };
}
