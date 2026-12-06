// Starts the server on a given port: serves the two pages and accepts WebSocket
// connections, handing each incoming message to the router.

import hostPage from "../host/index.html";
import controllerPage from "../controller/index.html";
import { WS_PATH } from "../shared/messages";
import type { ClientSocket, SocketData } from "./connections";
import { handleClose } from "./lobby";
import { parseClientMessage } from "./parse";
import { sendError } from "./errors";
import { route } from "./route";
import { setListeningPort } from "./address";

export type RunningServer = Bun.Server<SocketData>;

/**
 * Starts listening on all network interfaces on `port` (0 lets the system pick a spare one;
 * read the real one from the returned server's `port`). The lobby's join address follows it.
 * Call `stop(true)` on the returned server to close it and every open socket.
 */
export function startServer(port: number): RunningServer {
  const server = Bun.serve<SocketData, "/" | "/play">({
    hostname: "0.0.0.0",
    port,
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
  setListeningPort(server.port ?? port);
  return server;
}
