// The generic game loop: starts a game for a room, applies players' actions,
// sends each client only its own view, and tells the room when the game is over.
// Knows no specific game; it only uses the `AnyGameModule` interface. The raw
// game state never leaves this file.

import type { ClientMessageOf, RoomCode, ServerMessage } from "../shared/messages";
import type { AnyGameModule, Seat } from "../shared/game";
import { backToLobby, getRoom, markStarted, type Room } from "./rooms";
import { connectedSeats, send, sendToHosts, sendToRoom, sendToSeat, type ClientSocket } from "./connections";
import { getGame } from "./games";
import { sendError } from "./errors";
import { broadcastLobby } from "./lobby";
import { deepEqual } from "./equal";

type RunningGame = { module: AnyGameModule; state: unknown };

/** Running games, keyed by the room's canonical code (`room.code`). */
const running = new Map<RoomCode, RunningGame>();

function hostViewMessage(game: RunningGame): ServerMessage {
  return { type: "hostView", view: game.module.hostView(game.state) };
}

/** The private message for one seat. Must only ever be sent to that same seat. */
function playerViewMessage(game: RunningGame, seat: Seat): ServerMessage {
  return {
    type: "playerView",
    view: game.module.playerView(game.state, seat),
    legalActions: game.module.legalActions(game.state, seat),
  };
}

/** Sends the host view to the hosts and to each seat its own view, nothing else. */
function sendViews(room: Room, game: RunningGame): void {
  sendToHosts(room.code, hostViewMessage(game));
  for (const player of room.players) {
    sendToSeat(room.code, player.seat, playerViewMessage(game, player.seat));
  }
}

/**
 * Sends the views for a change to the game state (or a start), then the result as `gameOver` to
 * the whole room if it has just become non-null. `wasOver` says whether the result was already
 * non-null before the change; it is false for a start.
 */
function sendChange(room: Room, game: RunningGame, wasOver: boolean): void {
  sendViews(room, game);
  const result = game.module.result(game.state);
  if (result !== null && !wasOver) sendToRoom(room.code, { type: "gameOver", result });
}

/** True while the room has a game whose result is still null. */
function inProgress(room: Room): boolean {
  const game = running.get(room.code);
  return game !== undefined && game.module.result(game.state) === null;
}

/** Takes the room back to the lobby with the same seats, once its game is over. See `changePlayers` in shared/messages.ts. */
export function handleChangePlayers(ws: ClientSocket): void {
  const attachment = ws.data.attachment;
  if (attachment === null || attachment.role !== "host") return sendError(ws, "notAllowed");
  const room = getRoom(attachment.roomCode);
  if (room === undefined) return sendError(ws, "roomNotFound");
  const game = running.get(room.code);
  if (game === undefined || game.module.result(game.state) === null) return sendError(ws, "notAllowed");
  // Dropping the finished game means a phone that reconnects gets no old view or result.
  running.delete(room.code);
  backToLobby(room);
  broadcastLobby(room);
}

/**
 * Host pressed Start, or Play again once the game is over: sets up a new game for the players
 * currently seated, replacing a finished one. Refused while a game is in progress.
 */
export function handleStart(ws: ClientSocket): void {
  const attachment = ws.data.attachment;
  if (attachment === null || attachment.role !== "host") return sendError(ws, "notAllowed");
  const room = getRoom(attachment.roomCode);
  if (room === undefined) return sendError(ws, "roomNotFound");
  if (inProgress(room)) return sendError(ws, "gameAlreadyStarted");
  const module = getGame(room.gameId);
  if (module === undefined) return sendError(ws, "unknownGame");
  const playerCount = room.players.length;
  if (playerCount < module.minPlayers) return sendError(ws, "notEnoughPlayers");
  // Before the first start, or in the lobby again after changePlayers, an away seat would never press Done.
  // Between games it can be left to rejoin.
  if (!room.started && connectedSeats(room.code).size < playerCount) return sendError(ws, "playerAway");
  if (playerCount > module.maxPlayers) return sendError(ws, "notAllowed");

  const game: RunningGame = { module, state: module.setup(playerCount, Math.random) };
  running.set(room.code, game);
  markStarted(room);
  broadcastLobby(room);
  sendChange(room, game, false);
}

/** A phone sent a game action. */
export function handleAction(ws: ClientSocket, message: ClientMessageOf<"action">): void {
  const attachment = ws.data.attachment;
  if (attachment === null || attachment.role !== "player") return sendError(ws, "notAllowed");
  const room = getRoom(attachment.roomCode);
  const game = room === undefined ? undefined : running.get(room.code);
  if (room === undefined || game === undefined) return sendError(ws, "notAllowed");

  const seat = attachment.seat;
  const legal = game.module.legalActions(game.state, seat);
  const index = legal.findIndex((candidate) => deepEqual(candidate, message.action));
  if (index === -1) return sendError(ws, "illegalAction");
  // The server's own copy of the action is applied, never the client's object.
  const matched = legal[index];

  const wasOver = game.module.result(game.state) !== null;
  let next: unknown;
  try {
    next = game.module.apply(game.state, seat, matched, Math.random);
  } catch {
    return sendError(ws, "illegalAction");
  }
  game.state = next;
  sendChange(room, game, wasOver);
}

/**
 * Sends this socket the current view for its role, if its room has a game, followed by the result
 * as `gameOver` if that game is over. Does nothing if the room has no game.
 */
export function sendCurrentView(ws: ClientSocket): void {
  const attachment = ws.data.attachment;
  if (attachment === null) return;
  const room = getRoom(attachment.roomCode);
  const game = room === undefined ? undefined : running.get(room.code);
  if (game === undefined) return;
  if (attachment.role === "host") {
    send(ws, hostViewMessage(game));
  } else {
    send(ws, playerViewMessage(game, attachment.seat));
  }
  const result = game.module.result(game.state);
  if (result !== null) send(ws, { type: "gameOver", result });
}
