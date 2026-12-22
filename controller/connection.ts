// The connection phases and the connection object exposed by the socket hook.
// Imported by the hook (`socket.ts`) and by components that need the phase or connection type.

import type { Lobby, RoomCode } from "../shared/messages";
import type { GameResult, Seat } from "../shared/game";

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
