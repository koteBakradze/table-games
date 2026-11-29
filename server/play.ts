// The generic game loop: starts a game for a room, applies players' actions and
// sends each client only its own view. Knows no specific game; it only uses the
// `AnyGameModule` interface. The raw game state never leaves this file.

import type { ClientMessageOf, RoomCode, ServerMessage } from "../shared/messages";
import type { AnyGameModule, Seat } from "../shared/game";
import { getRoom, markStarted, type Room } from "./rooms";
import { send, sendToHosts, sendToSeat, type ClientSocket } from "./connections";
import { getGame } from "./games";
import { sendError } from "./errors";
import { broadcastLobby } from "./lobby";

type RunningGame = { module: AnyGameModule; state: unknown };

/** Running games, keyed by the room's canonical code (`room.code`). */
const running = new Map<RoomCode, RunningGame>();

function isArray(value: unknown): value is readonly unknown[] {
  return Array.isArray(value);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Deep equality for plain JSON values. Key order in objects is irrelevant. */
function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (isArray(a) || isArray(b)) {
    if (!isArray(a) || !isArray(b) || a.length !== b.length) return false;
    return a.every((item, index) => deepEqual(item, b[index]));
  }
  if (!isPlainObject(a) || !isPlainObject(b)) return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((key) => Object.hasOwn(b, key) && deepEqual(a[key], b[key]));
}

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

/** Host pressed Start. */
export function handleStart(ws: ClientSocket): void {
  const attachment = ws.data.attachment;
  if (attachment === null || attachment.role !== "host") return sendError(ws, "notAllowed");
  const room = getRoom(attachment.roomCode);
  if (room === undefined) return sendError(ws, "roomNotFound");
  if (room.started) return sendError(ws, "gameAlreadyStarted");
  const module = getGame(room.gameId);
  if (module === undefined) return sendError(ws, "unknownGame");
  const playerCount = room.players.length;
  if (playerCount < module.minPlayers) return sendError(ws, "notEnoughPlayers");
  if (playerCount > module.maxPlayers) return sendError(ws, "notAllowed");

  const game: RunningGame = { module, state: module.setup(playerCount, Math.random) };
  running.set(room.code, game);
  markStarted(room);
  broadcastLobby(room);
  sendViews(room, game);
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

  let next: unknown;
  try {
    next = game.module.apply(game.state, seat, matched, Math.random);
  } catch {
    return sendError(ws, "illegalAction");
  }
  game.state = next;
  sendViews(room, game);
}

/** Sends this socket the current view for its role, if its room has a game in progress. Does nothing otherwise. */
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
}
