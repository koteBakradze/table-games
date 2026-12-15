// Routes each parsed incoming message to its handler. Holds no lobby or game logic.

import type { ClientMessage } from "../shared/messages";
import type { ClientSocket } from "./connections";
import { handleCreateRoom, handleJoin, handleRejoin, handleRemoveSeat, handleResumeRoom } from "./lobby";
import { handleAction, handleChangePlayers, handleStart, sendCurrentView } from "./play";
import { sendError } from "./errors";

/** One socket has one role for its lifetime. Returns true (after sending the error) if it already has one. */
function refuseIfAttached(ws: ClientSocket): boolean {
  if (ws.data.attachment === null) return false;
  sendError(ws, "notAllowed");
  return true;
}

export function route(ws: ClientSocket, message: ClientMessage): void {
  switch (message.type) {
    case "createRoom":
      if (refuseIfAttached(ws)) return;
      handleCreateRoom(ws, message);
      // Does nothing if the handler failed or no game is running.
      sendCurrentView(ws);
      return;
    case "resumeRoom":
      if (refuseIfAttached(ws)) return;
      handleResumeRoom(ws, message);
      sendCurrentView(ws);
      return;
    case "join":
      if (refuseIfAttached(ws)) return;
      handleJoin(ws, message);
      sendCurrentView(ws);
      return;
    case "rejoin":
      if (refuseIfAttached(ws)) return;
      handleRejoin(ws, message);
      sendCurrentView(ws);
      return;
    case "start":
      handleStart(ws);
      return;
    case "changePlayers":
      handleChangePlayers(ws);
      return;
    case "removeSeat":
      handleRemoveSeat(ws, message);
      return;
    case "action":
      handleAction(ws, message);
      return;
    default:
      message satisfies never;
  }
}
