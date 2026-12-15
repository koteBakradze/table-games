// The phone's connection to the server: one WebSocket that rejoins with the stored token,
// lets the player join by name, and exposes the seat, lobby, private view and legal actions.

import { useCallback, useEffect, useRef, useState } from "react";
import { CLOSE_REPLACED, WS_PATH } from "../shared/messages";
import type { ClientMessage, Lobby, RoomCode, ServerMessage } from "../shared/messages";
import type { GameResult, Seat } from "../shared/game";
import { getToken } from "./token";

export type ControllerPhase =
  | "noRoom" // the page URL has no ?room= code
  | "connecting" // socket not open yet, or waiting for the answer to the automatic rejoin
  | "needsName" // the room does not know this phone: show the name form
  | "seated" // joined or rejoined: `seat` is set
  | "replaced"; // this seat was opened in another tab; no reconnect

export type ControllerConnection<PlayerView, Action> = {
  phase: ControllerPhase;
  /** Room code from the page URL, upper-cased, or null. */
  roomCode: RoomCode | null;
  /** This phone's seat, null until seated. */
  seat: Seat | null;
  /** Latest lobby, null until one arrives. */
  lobby: Lobby | null;
  /** This player's private view of the game, null until the game has started. */
  view: PlayerView | null;
  /** What this player may do right now. Empty until a view arrives. */
  legalActions: Action[];
  /** The result of the game shown in `view` once it is over; null while it runs. */
  result: GameResult | null;
  /** Text of the most recent error from the server, null if none. */
  error: string | null;
  /** Asks for a seat under this name. */
  join: (name: string) => void;
  /** Sends a game action. */
  act: (action: Action) => void;
};

const RECONNECT_DELAY_MS = 1000;

function readRoomCode(): RoomCode | null {
  const raw = new URLSearchParams(location.search).get("room");
  const code = raw === null ? "" : raw.trim().toUpperCase();
  return code === "" ? null : code;
}

function socketUrl(): string {
  const scheme = location.protocol === "https:" ? "wss://" : "ws://";
  return scheme + location.host + WS_PATH;
}

/** The only place a message is put on the wire. Does nothing unless the socket is open. */
function send(socket: WebSocket | null, message: ClientMessage): void {
  if (socket === null || socket.readyState !== WebSocket.OPEN) return;
  socket.send(JSON.stringify(message));
}

function hasStringType(value: unknown): value is { type: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    typeof value.type === "string"
  );
}

export function useControllerSocket<PlayerView = unknown, Action = unknown>(): ControllerConnection<
  PlayerView,
  Action
> {
  const [roomCode] = useState<RoomCode | null>(readRoomCode);
  const [phase, setPhase] = useState<ControllerPhase>(roomCode === null ? "noRoom" : "connecting");
  const [seat, setSeat] = useState<Seat | null>(null);
  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [view, setView] = useState<PlayerView | null>(null);
  const [legalActions, setLegalActions] = useState<Action[]>([]);
  const [result, setResult] = useState<GameResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  // Mirrors `phase` so the message handler can branch on the current phase.
  const phaseRef = useRef<ControllerPhase>(phase);

  useEffect(() => {
    if (roomCode === null) return;

    let disposed = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    /** The only place the phase is set, so the ref never drifts from the state. */
    const goToPhase = (next: ControllerPhase): void => {
      phaseRef.current = next;
      setPhase(next);
    };

    /** Forgets everything about a room this phone is not seated in. */
    const clearRoomState = (): void => {
      setSeat(null);
      setView(null);
      setLegalActions([]);
      setResult(null);
      setLobby(null);
    };

    const handleMessage = (data: unknown): void => {
      if (typeof data !== "string") return;
      let parsed: unknown;
      try {
        parsed = JSON.parse(data);
      } catch {
        return;
      }
      if (!hasStringType(parsed)) return;
      // The server is trusted: its messages follow the shared protocol.
      const message = parsed as ServerMessage<unknown, PlayerView, Action>;

      switch (message.type) {
        case "joined":
          setSeat(message.seat);
          goToPhase("seated");
          setError(null);
          break;
        case "lobby":
          setLobby(message.lobby);
          // Back in the lobby after "Change players": the finished game's view goes, and the phone waits in its seat.
          if (!message.lobby.started) {
            setView(null);
            setLegalActions([]);
            setResult(null);
          }
          break;
        case "playerView":
          setView(() => message.view);
          setLegalActions(message.legalActions);
          // A `gameOver` always comes straight after the view it belongs to, so a view alone means no result.
          setResult(null);
          setError(null);
          break;
        case "error":
          if (message.code === "notSeated") {
            // The normal first visit: show the name form, not an error.
            goToPhase("needsName");
            clearRoomState();
            setError(null);
          } else if (
            message.code === "roomNotFound" ||
            message.code === "roomFull" ||
            message.code === "gameAlreadyStarted"
          ) {
            setError(message.message);
            if (phaseRef.current !== "seated") {
              // The room is gone or closed to this phone: drop what was known about it.
              goToPhase("needsName");
              clearRoomState();
            }
          } else {
            setError(message.message);
          }
          break;
        case "hostView":
          // Not for phones.
          break;
        case "gameOver":
          setResult(message.result);
          break;
      }
    };

    const connect = (): void => {
      const socket = new WebSocket(socketUrl());
      socketRef.current = socket;

      socket.onopen = () => {
        if (disposed) return;
        send(socket, { type: "rejoin", roomCode, token: getToken() });
      };

      socket.onmessage = (event: MessageEvent<unknown>) => {
        if (disposed) return;
        handleMessage(event.data);
      };

      socket.onclose = (event: CloseEvent) => {
        if (disposed) return;
        if (socketRef.current === socket) socketRef.current = null;
        if (event.code === CLOSE_REPLACED) {
          goToPhase("replaced");
          return;
        }
        // The seat and lobby stay. The game view and its legal actions go: they are about to be
        // stale, and only the fresh view the server sends after the rejoin may be acted on.
        setView(null);
        setLegalActions([]);
        goToPhase("connecting");
        reconnectTimer = setTimeout(() => {
          reconnectTimer = null;
          if (!disposed) connect();
        }, RECONNECT_DELAY_MS);
      };
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer !== null) clearTimeout(reconnectTimer);
      const socket = socketRef.current;
      socketRef.current = null;
      if (socket !== null) socket.close();
    };
  }, [roomCode]);

  const join = useCallback(
    (name: string): void => {
      const socket = socketRef.current;
      if (roomCode === null || socket === null || socket.readyState !== WebSocket.OPEN) return;
      setError(null);
      send(socket, { type: "join", roomCode, token: getToken(), name });
    },
    [roomCode],
  );

  const act = useCallback((action: Action): void => {
    send(socketRef.current, { type: "action", action });
  }, []);

  return { phase, roomCode, seat, lobby, view, legalActions, result, error, join, act };
}
