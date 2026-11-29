// Handles the lobby messages (create or resume a room, join, rejoin) and socket
// closes, and broadcasts the lobby to everyone in the room. Knows nothing about
// game state or game rules. The only room data that leaves this file is the
// public `Lobby` built by `toLobby`; a `Room` or a token is never sent.

import type { ClientMessageOf } from "../shared/messages";
import { createRoom, getRoom, joinRoom, rejoinRoom, toLobby, type Room } from "./rooms";
import {
  attachHost,
  attachPlayer,
  connectedSeats,
  detach,
  send,
  sendToRoom,
  type ClientSocket,
} from "./connections";
import { joinUrl, localAddress } from "./address";
import { getGame } from "./games";
import { FALLBACK_MAX_PLAYERS, FALLBACK_MIN_PLAYERS, PORT } from "./config";
import { sendError } from "./errors";

/** Sends the current lobby to every host and phone attached to the room. */
export function broadcastLobby(room: Room): void {
  sendToRoom(room.code, {
    type: "lobby",
    lobby: toLobby(room, joinUrl(localAddress(), PORT, room.code), connectedSeats(room.code)),
  });
}

/** An unknown game id is not rejected here; starting the game rejects it later. */
export function handleCreateRoom(ws: ClientSocket, message: ClientMessageOf<"createRoom">): void {
  const game = getGame(message.gameId);
  const minPlayers = game?.minPlayers ?? FALLBACK_MIN_PLAYERS;
  const maxPlayers = game?.maxPlayers ?? FALLBACK_MAX_PLAYERS;
  const room = createRoom(message.gameId, minPlayers, maxPlayers, Math.random);
  attachHost(ws, room.code);
  broadcastLobby(room);
}

export function handleResumeRoom(ws: ClientSocket, message: ClientMessageOf<"resumeRoom">): void {
  const room = getRoom(message.roomCode);
  if (room === undefined) {
    sendError(ws, "roomNotFound");
    return;
  }
  attachHost(ws, room.code);
  broadcastLobby(room);
}

export function handleJoin(ws: ClientSocket, message: ClientMessageOf<"join">): void {
  const room = getRoom(message.roomCode);
  if (room === undefined) {
    sendError(ws, "roomNotFound");
    return;
  }
  const result = joinRoom(room, message.token, message.name);
  if (!result.ok) {
    sendError(ws, result.code);
    return;
  }
  attachPlayer(ws, room.code, result.seat);
  send(ws, { type: "joined", seat: result.seat });
  broadcastLobby(room);
}

export function handleRejoin(ws: ClientSocket, message: ClientMessageOf<"rejoin">): void {
  const room = getRoom(message.roomCode);
  if (room === undefined) {
    sendError(ws, "roomNotFound");
    return;
  }
  const result = rejoinRoom(room, message.token);
  if (!result.ok) {
    sendError(ws, result.code);
    return;
  }
  attachPlayer(ws, room.code, result.seat);
  send(ws, { type: "joined", seat: result.seat });
  broadcastLobby(room);
}

/** Call from the WebSocket close event. */
export function handleClose(ws: ClientSocket): void {
  const attachment = detach(ws);
  // Null means never attached, or already replaced by a newer socket for the same seat.
  if (attachment === null) return;
  const room = getRoom(attachment.roomCode);
  if (room !== undefined) broadcastLobby(room);
}
