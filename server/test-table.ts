// Test helpers for a whole table at the WebSocket seam: one big screen and its phones.
// Views are read in lockstep: the server sends every phone one `playerView` and the big
// screen one `hostView` after each change to the game state, so after each change every
// client's next view of that type is the current one. A `gameOver` follows the views of the
// change that ends the game; the helpers read it then, so later steps do not drift.

import type { GameResult, Seat } from "../shared/game";
import type { Lobby, PlayerToken, RoomCode, ServerMessageOf } from "../shared/messages";
import { TestClient } from "./test-client";

export type PlayerViewMessage = ServerMessageOf<"playerView">;
export type HostViewMessage = ServerMessageOf<"hostView">;

export type TestPhone = {
  client: TestClient;
  seat: Seat;
  /** The token this phone joined with, kept so it can rejoin. */
  token: PlayerToken;
  /** The latest view this phone received. Before the game starts: a null view with no legal actions. */
  view: PlayerViewMessage;
  /** The result from the `gameOver` this phone received, or null before one. */
  result: GameResult | null;
};

export type TestTable = {
  host: TestClient;
  port: number;
  roomCode: RoomCode;
  /** The lobby the big screen received after the last phone joined. */
  lobby: Lobby;
  /** In seat order. */
  phones: TestPhone[];
  /** The latest view the big screen received. Before the game starts: a null view. */
  hostView: HostViewMessage;
  /** The result from the `gameOver` the big screen received, or null before one. */
  result: GameResult | null;
  /** Closes every connection of the table. */
  close: () => void;
};

/** Connects a big screen that creates a room for `gameId`, then one phone per name, joined in order. */
export async function openTable(port: number, gameId: string, names: string[]): Promise<TestTable> {
  const host = await TestClient.connect(port);
  host.send({ type: "createRoom", gameId });
  const lobby = (await host.next("lobby")).lobby;
  const table: TestTable = {
    host,
    port,
    roomCode: lobby.roomCode,
    lobby,
    phones: [],
    hostView: { type: "hostView", view: null },
    result: null,
    close: () => {
      for (const phone of table.phones) phone.client.close();
      table.host.close();
    },
  };
  for (const name of names) await joinPhone(table, name);
  return table;
}

/**
 * A new phone joins the room under `name` with a fresh token and takes the next free seat.
 * Resolves with the phone once the big screen has the lobby that includes it.
 */
export async function joinPhone(table: TestTable, name: string): Promise<TestPhone> {
  const client = await TestClient.connect(table.port);
  const token = crypto.randomUUID();
  client.send({ type: "join", roomCode: table.roomCode, token, name });
  const { seat } = await client.next("joined");
  table.lobby = await latestLobby(table.host);
  const phone: TestPhone = { client, seat, token, view: { type: "playerView", view: null, legalActions: [] }, result: null };
  table.phones.push(phone);
  return phone;
}

/**
 * The newest lobby `client` has been sent. Waits for a round trip first, so every lobby sent
 * before it has arrived; queued lobbies are taken off the queue, so `next("lobby")` is not stale.
 */
export async function latestLobby(client: TestClient): Promise<Lobby> {
  await client.roundTrip();
  while (client.queued("lobby") > 0) await client.next("lobby");
  const lobbies = client.received.filter((message) => message.type === "lobby");
  const latest = lobbies[lobbies.length - 1];
  if (latest?.type !== "lobby") throw new Error("Expected a lobby");
  return latest.lobby;
}

/**
 * Waits for the one new view each client gets after a change to the game state. Once no phone
 * has a legal action the game is over (the module contract allows none then), so it also waits
 * for the `gameOver` every client gets straight after its view.
 */
async function readNewViews(table: TestTable): Promise<void> {
  table.hostView = await table.host.next("hostView");
  for (const phone of table.phones) {
    phone.view = await phone.client.next("playerView");
  }
  if (table.phones.some((phone) => phone.view.legalActions.length > 0)) return;
  table.result = (await table.host.next("gameOver")).result;
  for (const phone of table.phones) {
    phone.result = (await phone.client.next("gameOver")).result;
  }
}

/**
 * The big screen presses Start, or Play again once a game is over; resolves once every client has
 * the first view of the new game. The results of a finished game are cleared first.
 */
export async function startGame(table: TestTable): Promise<void> {
  table.result = null;
  for (const phone of table.phones) phone.result = null;
  table.host.send({ type: "start" });
  await readNewViews(table);
}

/** `phone` sends `action`, which must be legal; resolves once every client has its new view. */
export async function act(table: TestTable, phone: TestPhone, action: unknown): Promise<void> {
  phone.client.send({ type: "action", action });
  await readNewViews(table);
}

/** The first of the phone's legal actions whose `type` is `type`, or undefined if none is legal. */
export function actionOfType(view: PlayerViewMessage, type: string): unknown {
  return view.legalActions.find(
    (action) => typeof action === "object" && action !== null && "type" in action && action.type === type,
  );
}

/**
 * `phone` reconnects on a new socket and rejoins with its token, as after a refresh; the server
 * closes its old socket. Resolves once it is seated again; what follows is left for `next`.
 */
export async function rejoinPhone(table: TestTable, phone: TestPhone): Promise<TestClient> {
  const client = await TestClient.connect(table.port);
  client.send({ type: "rejoin", roomCode: table.roomCode, token: phone.token });
  await client.next("joined");
  phone.client = client;
  return client;
}

/** A second big screen resumes the room, as after a refresh. The caller reads its messages and closes it. */
export async function resumeHost(table: TestTable): Promise<TestClient> {
  const client = await TestClient.connect(table.port);
  client.send({ type: "resumeRoom", roomCode: table.roomCode });
  return client;
}
