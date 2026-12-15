// Changing players between games over the real server's WebSocket: once a game is over, the big
// screen's "Change players" takes the room back to the lobby with the same code and seats. New
// phones join, a seat is removed, and Start begins a new game with every total at 0.

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { ServerMessage } from "../shared/messages";
import { startTestServer, type TestClient, type TestServer } from "./test-client";
import { joinPhone, latestLobby, openTable, rejoinPhone, startGame, type TestTable } from "./test-table";
import { fieldOf, playGameToEnd, totalsOf } from "./test-low-four";

let server: TestServer;
let table: TestTable;
/** How many messages each client had been sent just before Change players was pressed. */
let marks: { host: number; phones: number[] } = { host: 0, phones: [] };

beforeAll(async () => {
  server = startTestServer();
  table = await openTable(server.port, "low-four", ["Ana", "Ben", "Cy"]);
  await startGame(table);
  await playGameToEnd(table);
});

afterAll(() => {
  table.close();
  server.stop();
});

/** The message types `client` received since `mark`, leaving out the error of its round trip. */
async function typesSince(client: TestClient, mark: number): Promise<ServerMessage["type"][]> {
  await client.roundTrip();
  return client.received
    .slice(mark)
    .map((message) => message.type)
    .filter((type) => type !== "error");
}

describe("changing players after a game is over", () => {
  test("Change players takes the room back to the lobby with the same code and the same seats", async () => {
    expect(table.result).not.toBeNull();
    marks = { host: table.host.received.length, phones: table.phones.map((phone) => phone.client.received.length) };
    table.host.send({ type: "changePlayers" });
    const lobby = await latestLobby(table.host);
    expect(lobby.roomCode).toBe(table.roomCode);
    expect(lobby.started).toBe(false);
    expect(lobby.players.map((player) => [player.seat, player.name])).toEqual([
      [0, "Ana"],
      [1, "Ben"],
      [2, "Cy"],
    ]);
  });

  test("the big screen and every phone get only the lobby: no game view and no result", async () => {
    expect(await typesSince(table.host, marks.host)).toEqual(["lobby"]);
    for (const [i, phone] of table.phones.entries()) {
      expect(await typesSince(phone.client, marks.phones[i] ?? 0)).toEqual(["lobby"]);
    }
  });

  test("a new phone joins with the same room code and takes the next seat, at the end", async () => {
    const dee = await joinPhone(table, "Dee");
    expect(dee.seat).toBe(3);
    expect(table.lobby.roomCode).toBe(table.roomCode);
    expect(table.lobby.players.map((player) => [player.seat, player.name])).toEqual([
      [0, "Ana"],
      [1, "Ben"],
      [2, "Cy"],
      [3, "Dee"],
    ]);
  });

  test("a phone that reconnects after the change lands in the lobby in its seat, with no game view", async () => {
    const ben = table.phones[1];
    if (ben === undefined) throw new Error("Expected Ben");
    ben.client.close();
    const client = await rejoinPhone(table, ben);
    expect(client.received[0]).toEqual({ type: "joined", seat: 1 });
    expect(await typesSince(client, 0)).toEqual(["joined", "lobby"]);
    expect((await latestLobby(client)).started).toBe(false);
  });

  test("Remove takes out a seat: the seats after it move up, and the phone removed is told it has no seat", async () => {
    table.host.send({ type: "removeSeat", seat: 1 });
    const lobby = await latestLobby(table.host);
    expect(lobby.players.map((player) => [player.seat, player.name])).toEqual([
      [0, "Ana"],
      [1, "Cy"],
      [2, "Dee"],
    ]);
    const [, ben, cy, dee] = table.phones;
    if (ben === undefined || cy === undefined || dee === undefined) throw new Error("Expected four phones");
    expect((await ben.client.next("error")).code).toBe("notSeated");
    cy.seat = (await cy.client.next("joined")).seat;
    dee.seat = (await dee.client.next("joined")).seat;
    expect([cy.seat, dee.seat]).toEqual([1, 2]);
    table.phones.splice(1, 1);
  });

  test("Start begins a new game for the three seated players, with round 1 and every total at 0", async () => {
    await startGame(table);
    expect(fieldOf(table.hostView.view, "round")).toBe(1);
    expect(fieldOf(table.hostView.view, "phase")).toBe("peeking");
    expect(totalsOf(table.hostView.view)).toEqual([0, 0, 0]);
    expect(table.phones.map((phone) => fieldOf(phone.view.view, "seat"))).toEqual([0, 1, 2]);
    for (const phone of table.phones) {
      expect(totalsOf(phone.view.view)).toEqual([0, 0, 0]);
      expect(fieldOf(phone.view.view, "round")).toBe(1);
    }
  });

  test("the new game can be played to its end, and Change players can be pressed again", async () => {
    await playGameToEnd(table);
    expect(Math.max(...(table.result?.scores ?? []))).toBeGreaterThan(100);
    table.host.send({ type: "changePlayers" });
    expect((await latestLobby(table.host)).started).toBe(false);
  });
});
