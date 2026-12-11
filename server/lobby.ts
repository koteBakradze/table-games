// Handles the lobby messages (create or resume a room, join, rejoin) and socket
// closes, and broadcasts the lobby to everyone in the room. Knows nothing about
// game state or game rules. The only room data that leaves this file is the
// public `Lobby` built by `toLobby`; a `Room` or a token is never sent.

import type { ClientMessageOf } from "../shared/messages";
import { createRoom, getRoom, joinRoom, rejoinRoom, removeSeat, toLobby, type Room } from "./rooms";
import {
  attachHost,
  attachPlayer,
  connectedSeats,
  detach,
  removePlayerSeat,
  send,
  sendToSeat,
  sendToRoom,
  type ClientSocket,
} from "./connections";
import { roomJoinUrl } from "./address";
import { getGame } from "./games";
import { FALLBACK_MAX_PLAYERS, FALLBACK_MIN_PLAYERS } from "./config";
import { sendError } from "./errors";

/** Sends the current lobby to every host and phone attached to the room. */
export function broadcastLobby(room: Room): void {
  sendToRoom(room.code, {
    type: "lobby",
    lobby: toLobby(room, roomJoinUrl(room.code), connectedSeats(room.code)),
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

/** The big screen removed a seat in the lobby; see the `removeSeat` message for what everyone is told. */
export function handleRemoveSeat(ws: ClientSocket, message: ClientMessageOf<"removeSeat">): void {
  const attachment = ws.data.attachment;
  if (attachment === null || attachment.role !== "host") return sendError(ws, "notAllowed");
  const room = getRoom(attachment.roomCode);
  if (room === undefined) return sendError(ws, "roomNotFound");
  if (room.started) return sendError(ws, "gameAlreadyStarted");
  if (!removeSeat(room, message.seat)) return sendError(ws, "notAllowed");

  const removed = removePlayerSeat(room.code, message.seat);
  if (removed !== undefined) sendError(removed, "notSeated");
  for (const player of room.players) {
    if (player.seat >= message.seat) sendToSeat(room.code, player.seat, { type: "joined", seat: player.seat });
  }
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
