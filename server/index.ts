// The server entry point: serves the two pages, accepts WebSocket connections and
// routes each incoming message to its handler. Holds no lobby or game logic.

import hostPage from "../host/index.html";
import controllerPage from "../controller/index.html";
import { WS_PATH, type ClientMessage } from "../shared/messages";
import type { ClientSocket, SocketData } from "./connections";
import { handleClose, handleCreateRoom, handleJoin, handleRejoin, handleResumeRoom } from "./lobby";
import { handleAction, handleStart, sendCurrentView } from "./play";
import { parseClientMessage } from "./parse";
import { sendError } from "./errors";
import { PORT } from "./config";
import { localAddress } from "./address";

/** One socket has one role for its lifetime. Returns true (after sending the error) if it already has one. */
function refuseIfAttached(ws: ClientSocket): boolean {
  if (ws.data.attachment === null) return false;
  sendError(ws, "notAllowed");
  return true;
}

function route(ws: ClientSocket, message: ClientMessage): void {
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
    case "action":
      handleAction(ws, message);
      return;
    default:
      message satisfies never;
  }
}

Bun.serve<SocketData, "/" | "/play">({
  hostname: "0.0.0.0",
  port: PORT,
  development: true,
  routes: {
    "/": hostPage,
    "/play": controllerPage,
  },
  fetch(request: Request, server: Bun.Server<SocketData>): Response | undefined {
    if (new URL(request.url).pathname !== WS_PATH) {
      return new Response("Not found", { status: 404 });
    }
    const data: SocketData = { attachment: null };
    if (server.upgrade(request, { data })) return undefined;
    return new Response("WebSocket upgrade failed", { status: 400 });
  },
  websocket: {
    message(ws: ClientSocket, raw: string | Buffer): void {
      const message = parseClientMessage(raw);
      if (message === null) {
        sendError(ws, "badMessage");
        return;
      }
      try {
        route(ws, message);
      } catch (error) {
        // Server console only: the error may contain hidden game state, so the client gets a fixed code.
        console.error("Message handler failed:", error);
        sendError(ws, "notAllowed");
      }
    },
    close(ws: ClientSocket): void {
      try {
        handleClose(ws);
      } catch (error) {
        console.error("Close handler failed:", error);
      }
    },
  },
});

console.log(`Host screen: http://localhost:${PORT}`);
console.log(
  `Same Wi-Fi address: http://${localAddress()}:${PORT} (phones join by scanning the QR code on the host screen)`,
);
