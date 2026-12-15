// The in-memory room store: rooms, seats, tokens and names.
// Knows nothing about sockets, outgoing messages or game state.

import type { ErrorCode, Lobby, PlayerToken, RoomCode } from "../shared/messages";
import type { Rng, Seat } from "../shared/game";

export type RoomPlayer = { seat: Seat; token: PlayerToken; name: string };

export type Room = {
  code: RoomCode;
  gameId: string;
  minPlayers: number;
  maxPlayers: number;
  /** Kept sorted by seat; seats are 0, 1, 2... in join order. */
  players: RoomPlayer[];
  started: boolean;
};

export type JoinResult =
  | { ok: true; seat: Seat; rejoined: boolean }
  | { ok: false; code: ErrorCode };

/** Letters a room code is drawn from: no I or O, which are easy to misread. */
const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const CODE_LENGTH = 4;
const MAX_NAME_LENGTH = 16;

const rooms = new Map<RoomCode, Room>();

function randomCode(rng: Rng): RoomCode {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    const index = Math.min(Math.floor(rng() * CODE_LETTERS.length), CODE_LETTERS.length - 1);
    code += CODE_LETTERS.charAt(index);
  }
  return code;
}

/** Trims, collapses whitespace and cuts the name to length; falls back to "Player N". */
function cleanName(name: string, seat: Seat): string {
  const cleaned = name.trim().replace(/\s+/g, " ").slice(0, MAX_NAME_LENGTH).trimEnd();
  return cleaned === "" ? `Player ${seat + 1}` : cleaned;
}

function findByToken(room: Room, token: PlayerToken): RoomPlayer | undefined {
  return room.players.find((player) => player.token === token);
}

/** Creates and stores a room with a fresh unique code. */
export function createRoom(gameId: string, minPlayers: number, maxPlayers: number, rng: Rng): Room {
  let code = randomCode(rng);
  while (rooms.has(code)) {
    code = randomCode(rng);
  }
  const room: Room = { code, gameId, minPlayers, maxPlayers, players: [], started: false };
  rooms.set(code, room);
  return room;
}

/** Looks a room up. Trims and upper-cases the input first, so "ktrb " finds "KTRB". */
export function getRoom(code: string): Room | undefined {
  return rooms.get(code.trim().toUpperCase());
}

/**
 * Seats a player. A token the room already knows is a rejoin at any time; before the start its
 * name is replaced, after the start the name is ignored.
 */
export function joinRoom(room: Room, token: PlayerToken, name: string): JoinResult {
  const existing = findByToken(room, token);
  if (existing !== undefined) {
    if (!room.started) {
      existing.name = cleanName(name, existing.seat);
    }
    return { ok: true, seat: existing.seat, rejoined: true };
  }
  if (room.started) {
    return { ok: false, code: "gameAlreadyStarted" };
  }
  if (room.players.length >= room.maxPlayers) {
    return { ok: false, code: "roomFull" };
  }
  const seat: Seat = room.players.length;
  room.players.push({ seat, token, name: cleanName(name, seat) });
  return { ok: true, seat, rejoined: false };
}

/** Reclaims a seat by token. An unknown token gives `notSeated`. */
export function rejoinRoom(room: Room, token: PlayerToken): JoinResult {
  const existing = findByToken(room, token);
  if (existing === undefined) {
    return { ok: false, code: "notSeated" };
  }
  return { ok: true, seat: existing.seat, rejoined: true };
}

/**
 * Removes the player in `seat` and moves the later seats up by one, so seats stay 0, 1, 2...
 * Returns false, changing nothing, if the game has started or the seat is empty.
 */
export function removeSeat(room: Room, seat: Seat): boolean {
  if (room.started) return false;
  const index = room.players.findIndex((player) => player.seat === seat);
  if (index === -1) return false;
  room.players.splice(index, 1);
  room.players.forEach((player, i) => {
    player.seat = i;
  });
  return true;
}

export function markStarted(room: Room): void {
  room.started = true;
}

/** Takes a room back to the lobby after its game: the seats stay, and seats can be joined and removed again. */
export function backToLobby(room: Room): void {
  room.started = false;
}

/** Builds the public lobby. `connectedSeats` says which seats currently have a live socket. */
export function toLobby(room: Room, joinUrl: string, connectedSeats: ReadonlySet<Seat>): Lobby {
  // Built field by field so a player's token can never leak into the lobby.
  const players = room.players
    .map((player) => ({
      seat: player.seat,
      name: player.name,
      connected: connectedSeats.has(player.seat),
    }))
    .sort((a, b) => a.seat - b.seat);
  return {
    roomCode: room.code,
    gameId: room.gameId,
    joinUrl,
    players,
    minPlayers: room.minPlayers,
    maxPlayers: room.maxPlayers,
    started: room.started,
  };
}
