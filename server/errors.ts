// The one place that turns an error code into the `error` message sent to a
// client. The texts are fixed strings: never build them from request data, so
// no token, player name or other private information can leak into them.

import type { ErrorCode } from "../shared/messages";
import { send, type ClientSocket } from "./connections";

const MESSAGES: Record<ErrorCode, string> = {
  badMessage: "That message could not be understood.",
  roomNotFound: "That room no longer exists.",
  roomFull: "This room is full.",
  gameAlreadyStarted: "The game has already started.",
  notSeated: "You do not have a seat in this room yet. Enter your name to join.",
  notEnoughPlayers: "More players are needed to start.",
  playerAway: "A player is away. Wait for them to come back, or remove their seat.",
  unknownGame: "This game is not available yet.",
  notAllowed: "That is not allowed right now.",
  illegalAction: "That move is not allowed right now.",
};

/** Sends an `error` message with this code and its fixed human-readable text to one socket. */
export function sendError(ws: ClientSocket, code: ErrorCode): void {
  send(ws, { type: "error", code, message: MESSAGES[code] });
}
