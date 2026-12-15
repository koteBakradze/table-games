// Validates one incoming WebSocket frame. Clients are untrusted and nothing downstream
// re-validates message shapes, so every field is checked here and the result is rebuilt
// field by field (extra properties sent by the client are dropped).

import type { ClientMessage } from "../shared/messages";

const MAX_FRAME_LENGTH = 16384;
const MAX_GAME_ID_LENGTH = 32;
const MAX_ROOM_CODE_LENGTH = 8;
const MIN_TOKEN_LENGTH = 8;
const MAX_TOKEN_LENGTH = 64;
const MAX_NAME_LENGTH = 64;
const MAX_SEAT = 63;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown, min: number, max: number): value is string {
  return typeof value === "string" && value.length >= min && value.length <= max;
}

function isRoomCode(value: unknown): value is string {
  return isString(value, 1, MAX_ROOM_CODE_LENGTH);
}

function isToken(value: unknown): value is string {
  // The minimum length matters: two phones sending an empty token would otherwise share a seat.
  return isString(value, MIN_TOKEN_LENGTH, MAX_TOKEN_LENGTH);
}

/** Returns the message if `raw` is valid JSON for one known ClientMessage variant with valid fields, otherwise null. */
export function parseClientMessage(raw: string | Uint8Array): ClientMessage | null {
  if (typeof raw !== "string") return null;
  if (raw.length > MAX_FRAME_LENGTH) return null;

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!isRecord(data)) return null;
  const type = data.type;
  if (typeof type !== "string") return null;

  switch (type) {
    case "createRoom": {
      const gameId = data.gameId;
      if (!isString(gameId, 1, MAX_GAME_ID_LENGTH)) return null;
      return { type: "createRoom", gameId };
    }
    case "resumeRoom": {
      const roomCode = data.roomCode;
      if (!isRoomCode(roomCode)) return null;
      return { type: "resumeRoom", roomCode };
    }
    case "start":
      return { type: "start" };
    case "changePlayers":
      return { type: "changePlayers" };
    case "removeSeat": {
      const seat = data.seat;
      if (typeof seat !== "number" || !Number.isInteger(seat) || seat < 0 || seat > MAX_SEAT) return null;
      return { type: "removeSeat", seat };
    }
    case "join": {
      const roomCode = data.roomCode;
      const token = data.token;
      const name = data.name;
      if (!isRoomCode(roomCode)) return null;
      if (!isToken(token)) return null;
      if (!isString(name, 0, MAX_NAME_LENGTH)) return null;
      return { type: "join", roomCode, token, name };
    }
    case "rejoin": {
      const roomCode = data.roomCode;
      const token = data.token;
      if (!isRoomCode(roomCode)) return null;
      if (!isToken(token)) return null;
      return { type: "rejoin", roomCode, token };
    }
    case "action": {
      if (!("action" in data)) return null;
      const action: unknown = data.action;
      return { type: "action", action };
    }
    default:
      return null;
  }
}
