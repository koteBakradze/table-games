// The real server over its WebSocket: one big screen and two phones, acting as real clients.

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { startTestServer, type TestServer } from "./test-client";
import { actionOfType, finishFirstPeek, openTable, startGame } from "./test-table";

let server: TestServer;

beforeAll(() => {
  server = startTestServer();
});

afterAll(() => {
  server.stop();
});

describe("a game of Low Four over the WebSocket", () => {
  test("the server runs on a spare port, so it can run next to one on 3000", () => {
    expect(server.port).toBeGreaterThan(0);
    expect(server.port).not.toBe(3000);
  });

  test("the lobby's join address uses the port the server was started on", async () => {
    const table = await openTable(server.port, "low-four", ["Ana", "Ben"]);
    const joinUrl = new URL(table.lobby.joinUrl);
    expect(joinUrl.port).toBe(String(server.port));
    expect(joinUrl.pathname).toBe("/play");
    expect(joinUrl.searchParams.get("room")).toBe(table.roomCode);
    table.close();
  });

  test("a game starts with two phones seated and sends each phone its legal actions", async () => {
    const table = await openTable(server.port, "low-four", ["Ana", "Ben"]);
    expect(table.phones.map((phone) => phone.seat)).toEqual([0, 1]);
    await startGame(table);
    for (const phone of table.phones) {
      expect(actionOfType(phone.view, "peek")).toBeDefined();
    }
    table.close();
  });

  test("a second start is refused with gameAlreadyStarted", async () => {
    const table = await openTable(server.port, "low-four", ["Ana", "Ben"]);
    await startGame(table);
    table.host.send({ type: "start" });
    const error = await table.host.next("error");
    expect(error.code).toBe("gameAlreadyStarted");
    table.close();
  });

  test("drawing out of turn is refused with illegalAction", async () => {
    const table = await openTable(server.port, "low-four", ["Ana", "Ben"]);
    await startGame(table);
    await finishFirstPeek(table);

    const withTurn = table.phones.filter((phone) => actionOfType(phone.view, "draw") !== undefined);
    expect(withTurn).toHaveLength(1);
    const turnPhone = withTurn[0];
    const otherPhone = table.phones.find((phone) => phone !== turnPhone);
    if (turnPhone === undefined || otherPhone === undefined) throw new Error("Expected two phones");
    expect(otherPhone.view.legalActions).toEqual([]);

    otherPhone.client.send({ type: "action", action: actionOfType(turnPhone.view, "draw") });
    const error = await otherPhone.client.next("error");
    expect(error.code).toBe("illegalAction");
    table.close();
  });
});
