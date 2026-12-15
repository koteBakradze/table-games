// The wire protocol: every WebSocket message between the server and the two
// browser clients (the host big screen and the phone controller).
// Messages are JSON objects forming discriminated unions on `type`.

import type { GameResult, Seat } from "./game";

/** Path the server accepts WebSocket upgrades on. */
export const WS_PATH = "/ws";

/**
 * WebSocket close code the server uses when it closes a phone's socket because the same seat
 * was taken over by a newer socket (the same token joined or rejoined from another tab or
 * after a reconnect). A phone that sees this code must NOT reconnect automatically, otherwise
 * two tabs holding the same token would keep evicting each other. It shows a message instead.
 */
export const CLOSE_REPLACED = 4001;

/** Four uppercase letters, e.g. "KTRB". */
export type RoomCode = string;

/**
 * Random id a phone keeps in its storage so it can reclaim its seat after a refresh or lock.
 * Never sent to other clients.
 */
export type PlayerToken = string;

export type LobbyPlayer = {
  seat: Seat;
  name: string;
  connected: boolean;
};

/** Public state of a room, safe to show to everyone in it. */
export type Lobby = {
  roomCode: RoomCode;
  gameId: string;
  /** Full URL the QR code encodes, e.g. "http://192.168.1.20:3000/play?room=KTRB". */
  joinUrl: string;
  /** Sorted by seat. */
  players: LobbyPlayer[];
  minPlayers: number;
  maxPlayers: number;
  /**
   * False while the room is in the lobby: before the first start, and again after `changePlayers`.
   * True from a start until the next `changePlayers`, including between games.
   */
  started: boolean;
};

export type ErrorCode =
  | "badMessage" // not valid JSON or not a known message
  | "roomNotFound"
  | "roomFull"
  /**
   * A token the room does not know tried to `join` while a game is in progress (the room is not
   * in the lobby), or `start` was sent while a game was in progress (its result is still null).
   * `start` after game over is accepted.
   */
  | "gameAlreadyStarted"
  /** Only for `rejoin` with a token the room does not know. */
  | "notSeated"
  | "notEnoughPlayers"
  /** `start` in the lobby (before the first game, or after `changePlayers`) while a seated phone is not connected. Remove its seat or wait for it. */
  | "playerAway"
  | "unknownGame"
  /**
   * A message from a client in the wrong role or state, e.g. a phone sending a host-only
   * message, a host sending `action`, or `start`/`action` from a socket that has not created,
   * resumed, joined or rejoined a room.
   */
  | "notAllowed"
  | "illegalAction";

export type ClientMessage =
  /**
   * host -> server: sent by the host page when it opens with no room to resume, naming the
   * game id to play.
   */
  | { type: "createRoom"; gameId: string }
  /**
   * host -> server: the host page refreshed and re-attaches to its existing room. The room code
   * is the only credential for the host role in version one, which is accepted because
   * everything runs on a trusted home network.
   */
  | { type: "resumeRoom"; roomCode: RoomCode }
  /**
   * host -> server: the host pressed start once enough players are seated. Also accepted again
   * once the running game's result is non-null: it sets up a new game with the players currently
   * seated. Refused with `gameAlreadyStarted` while a game is in progress. The lobby's `started`
   * stays true from the first start onwards, including between games, until `changePlayers`.
   */
  | { type: "start" }
  /**
   * host -> server: remove the player in this seat from the lobby, for a phone that cannot
   * rejoin or a player who left. Accepted only while the room is in the lobby (before the first
   * start, or after `changePlayers`; during a game: `gameAlreadyStarted`). An empty seat is
   * `notAllowed`. The seats after it move up by one so seats stay 0, 1, 2...; each moved phone
   * gets a new `joined` with its new seat, and the removed phone gets a `notSeated` error. Every
   * host and phone then gets the new lobby.
   */
  | { type: "removeSeat"; seat: Seat }
  /**
   * host -> server: the big screen's "Change players", offered on the game-over screen only
   * (phones have no such button). Takes the room back to the lobby, with the same room code, the
   * same join URL and QR code, and every seated player keeps its seat. The finished game is
   * dropped: the server sends a `lobby` with `started: false` to the host and every phone, and no
   * `hostView`, `playerView` or `gameOver` for it. Until `start` the room is a lobby again: a new
   * phone can join (it takes the next free seat, at the end), a seat can be removed, and `start`
   * begins a new game with every total at 0.
   * Refused with `notAllowed` unless the room's game is over (its result is non-null), so also
   * when no game has been started yet, and when a phone sends it.
   * A phone that reconnects afterwards is seated again in its seat and gets only the lobby.
   * This message is part of the protocol from issue #13 ("Change players between games").
   */
  | { type: "changePlayers" }
  /**
   * phone -> server: a player asks for a seat.
   * A token the room does not know takes the next free seat, and is only accepted while the room
   * is in the lobby (otherwise `gameAlreadyStarted`, or `roomFull` when no seat is free).
   * A token the room already knows is treated exactly like `rejoin` at any time, before or
   * after the start; before the start the given name replaces the old one, after the start the
   * name is ignored.
   */
  | { type: "join"; roomCode: RoomCode; token: PlayerToken; name: string }
  /**
   * phone -> server: a seated player reclaims its seat. Sent by the phone automatically on page
   * load or reconnect when it has a stored token for that room. An unknown token gives
   * `notSeated` and the phone then shows the join form.
   */
  | { type: "rejoin"; roomCode: RoomCode; token: PlayerToken }
  // phone -> server: a seated player attempts a game action during play; the server validates it
  | { type: "action"; action: unknown };

export type ServerMessage<HostView = unknown, PlayerView = unknown, Action = unknown> =
  /**
   * server -> the host and every phone attached to the room: sent whenever the lobby changes: a
   * room is created or resumed, a player joins, rejoins, renames, connects or disconnects, the
   * game starts, or `changePlayers` takes the room back to the lobby.
   */
  | { type: "lobby"; lobby: Lobby }
  // server -> one phone: after its join or rejoin succeeds
  | { type: "joined"; seat: Seat }
  /**
   * server -> host only: the public table view. Sent right after the game starts, after every
   * change to the game state, and immediately when the host attaches to a game already in
   * progress (via `resumeRoom`).
   */
  | { type: "hostView"; view: HostView }
  /**
   * server -> one phone only: that seat's own private view and its legal actions; it holds only
   * that seat's view. Sent right after the game starts, after every change to the game state,
   * and immediately when that phone attaches to a game already in progress (via `rejoin`, or
   * `join` with a known token).
   */
  | { type: "playerView"; view: PlayerView; legalActions: Action[] }
  /**
   * server -> the host and every phone attached to the room: the game module's result. Sent when
   * the result first becomes non-null, straight after the `hostView` and `playerView` messages
   * for that same change, and again to any host or phone that attaches (via `resumeRoom`,
   * `rejoin`, or `join` with a known token) while the game is over, straight after its view.
   */
  | { type: "gameOver"; result: GameResult }
  /**
   * server -> only the client whose message was rejected. `message` is human-readable text for
   * display and must never contain a token or any player's private information.
   */
  | { type: "error"; code: ErrorCode; message: string };

/** One variant of `ClientMessage`, picked by its `type`. */
export type ClientMessageOf<T extends ClientMessage["type"]> = Extract<ClientMessage, { type: T }>;

/** One variant of `ServerMessage`, picked by its `type`. */
export type ServerMessageOf<T extends ServerMessage["type"]> = Extract<ServerMessage, { type: T }>;
