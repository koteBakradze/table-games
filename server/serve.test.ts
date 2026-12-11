// The real server over its WebSocket: one big screen and two phones, acting as real clients.

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { GameResult } from "../shared/game";
import { startTestServer, type TestServer } from "./test-client";
import { actionOfType, openTable, rejoinPhone, resumeHost, startGame, type TestTable } from "./test-table";
import { fieldOf, finishFirstPeek, foreignFaces, moveOn, playRoundToReveal } from "./test-low-four";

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

describe("a whole game where each phone knocks on the first turn of each round", () => {
  let table: TestTable;
  /** The round the big screen showed at each reveal. */
  const reveals: unknown[] = [];
  /** How many `gameOver` messages each client had been sent at each reveal before the game ended. */
  const earlyGameOvers: number[] = [];

  beforeAll(async () => {
    table = await openTable(server.port, "low-four", ["Ana", "Ben"]);
    await startGame(table);
    // No fixed round count: the game ends when a total is above 100, so play until the result arrives.
    for (let round = 1; round <= 200; round++) {
      await playRoundToReveal(table);
      reveals.push(fieldOf(table.hostView.view, "round"));
      if (table.result !== null) break;
      for (const client of [table.host, ...table.phones.map((phone) => phone.client)]) {
        await client.roundTrip();
        earlyGameOvers.push(client.queued("gameOver"));
      }
      await moveOn(table);
    }
  });

  afterAll(() => {
    table.close();
  });

  test("gameOver reaches the big screen and both phones only once a total is above 100, with one score per seat", async () => {
    expect(reveals).toEqual(reveals.map((_, i) => i + 1));
    expect(reveals.length).toBeGreaterThan(1);
    expect(earlyGameOvers.every((count) => count === 0)).toBe(true);
    expect(earlyGameOvers).toHaveLength((reveals.length - 1) * 3);
    expect(Math.max(...(table.result?.scores ?? []))).toBeGreaterThan(100);
    const totals = fieldOf(table.hostView.view, "players");
    expect(Array.isArray(totals) ? totals.map((player) => fieldOf(player, "score")) : null).toEqual([...(table.result?.scores ?? [])]);
    expect(table.result?.scores).toHaveLength(2);
    for (const phone of table.phones) expect(phone.result).toEqual(table.result);
    // Exactly once: nothing more is on its way to any client.
    for (const client of [table.host, ...table.phones.map((phone) => phone.client)]) {
      await client.roundTrip();
      expect(client.queued("gameOver")).toBe(0);
    }
  });

  test("no message sent to a phone before a reveal contains another seat's card values", () => {
    for (const phone of table.phones) {
      const beforeReveal = phone.client.received.filter((message) => fieldOf(fieldOf(message, "view"), "phase") !== "reveal");
      expect(beforeReveal.length).toBeGreaterThan(20);
      for (const message of beforeReveal) expect(foreignFaces(message)).toBe(0);
    }
  });

  test("a phone that rejoins after game over receives gameOver again, straight after its view", async () => {
    const phone = table.phones[1];
    if (phone === undefined) throw new Error("Expected two phones");
    const client = await rejoinPhone(table, phone);
    await client.next("playerView");
    expect<GameResult | null>((await client.next("gameOver")).result).toEqual(table.result);
    const types = client.received.map((message) => message.type);
    expect(types.indexOf("gameOver")).toBe(types.indexOf("playerView") + 1);
  });

  test("a big screen that resumes after game over receives gameOver again, straight after its view", async () => {
    const client = await resumeHost(table);
    await client.next("hostView");
    expect<GameResult | null>((await client.next("gameOver")).result).toEqual(table.result);
    const types = client.received.map((message) => message.type);
    expect(types.indexOf("gameOver")).toBe(types.indexOf("hostView") + 1);
    client.close();
  });
});
