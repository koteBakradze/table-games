// Test helpers for a whole table at the WebSocket seam: one big screen and its phones.
// Views are read in lockstep: the server sends every phone one `playerView` and the big
// screen one `hostView` after each change to the game state, so after each change every
// client's next view of that type is the current one.

import type { Lobby, RoomCode, ServerMessageOf } from "../shared/messages";
import type { Seat } from "../shared/game";
import { TestClient } from "./test-client";

export type PlayerViewMessage = ServerMessageOf<"playerView">;
export type HostViewMessage = ServerMessageOf<"hostView">;

export type TestPhone = {
  client: TestClient;
  seat: Seat;
  /** The latest view this phone received. Before the game starts: a null view with no legal actions. */
  view: PlayerViewMessage;
};

export type TestTable = {
  host: TestClient;
  roomCode: RoomCode;
  /** The lobby the big screen received after the last phone joined. */
  lobby: Lobby;
  /** In seat order. */
  phones: TestPhone[];
  /** The latest view the big screen received. Before the game starts: a null view. */
  hostView: HostViewMessage;
  /** Closes every connection of the table. */
  close: () => void;
};

/** Connects a big screen that creates a room for `gameId`, then one phone per name, joined in order. */
export async function openTable(port: number, gameId: string, names: string[]): Promise<TestTable> {
  const host = await TestClient.connect(port);
  host.send({ type: "createRoom", gameId });
  let lobby = (await host.next("lobby")).lobby;
  const phones: TestPhone[] = [];
  for (const name of names) {
    const client = await TestClient.connect(port);
    client.send({ type: "join", roomCode: lobby.roomCode, token: crypto.randomUUID(), name });
    const { seat } = await client.next("joined");
    lobby = (await host.next("lobby")).lobby;
    phones.push({ client, seat, view: { type: "playerView", view: null, legalActions: [] } });
  }
  return {
    host,
    roomCode: lobby.roomCode,
    lobby,
    phones,
    hostView: { type: "hostView", view: null },
    close: () => {
      for (const phone of phones) phone.client.close();
      host.close();
    },
  };
}

/** Waits for the one new view each client gets after a change to the game state. */
async function readNewViews(table: TestTable): Promise<void> {
  table.hostView = await table.host.next("hostView");
  for (const phone of table.phones) {
    phone.view = await phone.client.next("playerView");
  }
}

/** The big screen presses Start; resolves once every client has its first view. */
export async function startGame(table: TestTable): Promise<void> {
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

/** Low Four: every phone peeks at the cards it is offered and presses Done, one phone at a time. */
export async function finishFirstPeek(table: TestTable): Promise<void> {
  for (const phone of table.phones) {
    let action = actionOfType(phone.view, "peek") ?? actionOfType(phone.view, "donePeeking");
    while (action !== undefined) {
      await act(table, phone, action);
      action = actionOfType(phone.view, "peek") ?? actionOfType(phone.view, "donePeeking");
    }
  }
}
