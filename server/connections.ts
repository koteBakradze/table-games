// Tracks which live WebSocket belongs to which room and role, and sends typed
// messages to the right sockets. Knows nothing about room contents, tokens,
// names or game rules. This is the only file that calls `ws.send`.

import type { ServerWebSocket } from "bun";
import { CLOSE_REPLACED, type RoomCode, type ServerMessage } from "../shared/messages";
import type { Seat } from "../shared/game";

/** What a socket is attached to. A socket that has not created/resumed/joined anything has none. */
export type Attachment =
  | { role: "host"; roomCode: RoomCode }
  | { role: "player"; roomCode: RoomCode; seat: Seat };

/** The per-socket data Bun stores on `ws.data`. The server creates it as `{ attachment: null }` on upgrade. */
export type SocketData = { attachment: Attachment | null };

export type ClientSocket = ServerWebSocket<SocketData>;

type RoomSockets = {
  hosts: Set<ClientSocket>;
  players: Map<Seat, ClientSocket>;
};

const rooms = new Map<RoomCode, RoomSockets>();

function roomFor(roomCode: RoomCode): RoomSockets {
  let room = rooms.get(roomCode);
  if (!room) {
    room = { hosts: new Set(), players: new Map() };
    rooms.set(roomCode, room);
  }
  return room;
}

function dropIfEmpty(roomCode: RoomCode, room: RoomSockets): void {
  if (room.hosts.size === 0 && room.players.size === 0) {
    rooms.delete(roomCode);
  }
}

/** Attaches a socket as a host screen of the room. A room may have several host sockets. */
export function attachHost(ws: ClientSocket, roomCode: RoomCode): void {
  detach(ws);
  roomFor(roomCode).hosts.add(ws);
  ws.data.attachment = { role: "host", roomCode };
}

/** Attaches a socket as the given seat. If that seat already has a different live socket, the old one is detached and closed with the `CLOSE_REPLACED` code so the phone knows not to reconnect. */
export function attachPlayer(ws: ClientSocket, roomCode: RoomCode, seat: Seat): void {
  detach(ws);
  const room = roomFor(roomCode);
  const old = room.players.get(seat);
  room.players.set(seat, ws);
  ws.data.attachment = { role: "player", roomCode, seat };
  if (old && old !== ws) {
    // Cleared before closing so the old socket's close event detaches nothing.
    old.data.attachment = null;
    try {
      old.close(CLOSE_REPLACED, "replaced");
    } catch {
      // Already dead; nothing to do.
    }
  }
}

/** Call when a socket closes. Removes it and returns what it was attached to, or null if it was attached to nothing or had already been replaced. */
export function detach(ws: ClientSocket): Attachment | null {
  const attachment = ws.data.attachment;
  if (!attachment) return null;
  ws.data.attachment = null;

  const room = rooms.get(attachment.roomCode);
  if (!room) return null;

  let removed: boolean;
  if (attachment.role === "host") {
    removed = room.hosts.delete(ws);
  } else {
    removed = room.players.get(attachment.seat) === ws;
    if (removed) room.players.delete(attachment.seat);
  }
  dropIfEmpty(attachment.roomCode, room);
  return removed ? attachment : null;
}

/**
 * Takes the phone in `seat` out of the room and moves every later seat's phone up by one, to
 * match `removeSeat` in rooms.ts. Returns the removed phone's socket, still open but attached to
 * nothing, or undefined if that seat had no live socket.
 */
export function removePlayerSeat(roomCode: RoomCode, seat: Seat): ClientSocket | undefined {
  const room = rooms.get(roomCode);
  if (!room) return undefined;
  const removed = room.players.get(seat);
  const moved = new Map<Seat, ClientSocket>();
  for (const [oldSeat, ws] of room.players) {
    if (oldSeat === seat) continue;
    const newSeat = oldSeat > seat ? oldSeat - 1 : oldSeat;
    moved.set(newSeat, ws);
    ws.data.attachment = { role: "player", roomCode, seat: newSeat };
  }
  room.players = moved;
  if (removed) removed.data.attachment = null;
  return removed;
}

/** Seats in the room that currently have a live socket. */
export function connectedSeats(roomCode: RoomCode): Set<Seat> {
  const room = rooms.get(roomCode);
  return new Set(room ? room.players.keys() : []);
}

/** Sends one message to one socket. */
export function send(ws: ClientSocket, message: ServerMessage): void {
  try {
    ws.send(JSON.stringify(message));
  } catch {
    // A dead socket must not break a broadcast.
  }
}

/** Sends to every host socket of the room. */
export function sendToHosts(roomCode: RoomCode, message: ServerMessage): void {
  const room = rooms.get(roomCode);
  if (!room) return;
  for (const ws of room.hosts) send(ws, message);
}

/** Sends to the one socket attached to that seat, if any. */
export function sendToSeat(roomCode: RoomCode, seat: Seat, message: ServerMessage): void {
  const ws = rooms.get(roomCode)?.players.get(seat);
  if (ws) send(ws, message);
}

/** Sends to every host socket and every player socket of the room. */
export function sendToRoom(roomCode: RoomCode, message: ServerMessage): void {
  const room = rooms.get(roomCode);
  if (!room) return;
  for (const ws of room.hosts) send(ws, message);
  for (const ws of room.players.values()) send(ws, message);
}
