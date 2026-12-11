// Playing again over the real server's WebSocket: once a game is over the big screen's `start`
// sets up a new game for the same seated players, while a game in progress cannot be restarted.

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { ServerMessage } from "../shared/messages";
import { startTestServer, type TestServer } from "./test-client";
import { actionOfType, openTable, rejoinPhone, resumeHost, startGame, type TestTable } from "./test-table";
import { fieldOf, finishFirstPeek, playGameToEnd, totalsOf } from "./test-low-four";

let server: TestServer;
let table: TestTable;
/** The totals the big screen showed when the first game ended. */
let firstTotals: unknown[] | null = null;

beforeAll(async () => {
  server = startTestServer();
  table = await openTable(server.port, "low-four", ["Ana", "Ben", "Cy"]);
  await startGame(table);
  await playGameToEnd(table);
  firstTotals = totalsOf(table.hostView.view);
});

afterAll(() => {
  table.close();
  server.stop();
});

function count(messages: ServerMessage[], type: ServerMessage["type"]): number {
  return messages.filter((message) => message.type === type).length;
}

describe("playing again once a game is over", () => {
  test("the first game ended with a result and totals above 0", () => {
    expect(table.result).not.toBeNull();
    expect(firstTotals?.some((total) => total !== 0)).toBe(true);
  });

  test("start is accepted after gameOver, and every client receives views showing round 1, the first peek and totals of 0", async () => {
    await startGame(table);
    expect(fieldOf(table.hostView.view, "round")).toBe(1);
    expect(fieldOf(table.hostView.view, "phase")).toBe("peeking");
    expect(totalsOf(table.hostView.view)).toEqual([0, 0, 0]);
    for (const phone of table.phones) {
      expect(fieldOf(phone.view.view, "round")).toBe(1);
      expect(fieldOf(phone.view.view, "phase")).toBe("peeking");
      expect(fieldOf(phone.view.view, "peeksLeft")).toBe(2);
      expect(fieldOf(phone.view.view, "roundScore")).toBeNull();
      expect(totalsOf(phone.view.view)).toEqual([0, 0, 0]);
      expect(actionOfType(phone.view, "peek")).toBeDefined();
    }
  });

  test("each phone keeps its seat in the new game, without being seated again", () => {
    expect(table.phones.map((phone) => phone.seat)).toEqual([0, 1, 2]);
    for (const phone of table.phones) {
      expect(fieldOf(phone.view.view, "seat")).toBe(phone.seat);
      expect(count(phone.client.received, "joined")).toBe(1);
    }
  });

  test("the lobby still reports the room as started, with the same players", () => {
    const lobbies = table.host.received.filter((message) => message.type === "lobby");
    const latest = lobbies[lobbies.length - 1];
    if (latest?.type !== "lobby") throw new Error("Expected a lobby");
    expect(latest.lobby.started).toBe(true);
    expect(latest.lobby.players.map((player) => [player.seat, player.name])).toEqual([[0, "Ana"], [1, "Ben"], [2, "Cy"]]);
  });

  test("start is refused with gameAlreadyStarted while the new game is in progress", async () => {
    table.host.send({ type: "start" });
    expect((await table.host.next("error")).code).toBe("gameAlreadyStarted");
  });

  test("a phone and a big screen that attach after the new game has begun receive views and no gameOver", async () => {
    const phone = table.phones[1];
    if (phone === undefined) throw new Error("Expected three phones");
    const client = await rejoinPhone(table, phone);
    phone.view = await client.next("playerView");
    expect(fieldOf(phone.view.view, "round")).toBe(1);
    await client.roundTrip();
    expect(count(client.received, "gameOver")).toBe(0);

    const host = await resumeHost(table);
    expect((await host.next("lobby")).lobby.started).toBe(true);
    expect(fieldOf((await host.next("hostView")).view, "round")).toBe(1);
    await host.roundTrip();
    expect(count(host.received, "gameOver")).toBe(0);
    host.close();
  });

  test("seat 0 takes the first turn of the new game", async () => {
    await finishFirstPeek(table);
    expect(table.phones.map((phone) => actionOfType(phone.view, "draw") !== undefined)).toEqual([true, false, false]);
  });

  test("the second game plays to its end and gameOver reaches every client once more", async () => {
    const reveals = await playGameToEnd(table);
    expect(reveals).toEqual(reveals.map((_, i) => i + 1));
    expect(Math.max(...(table.result?.scores ?? []))).toBeGreaterThan(100);
    expect<unknown>(table.result?.scores).toEqual(totalsOf(table.hostView.view));
    for (const phone of table.phones) expect(phone.result).toEqual(table.result);
    for (const client of [table.host, ...table.phones.map((phone) => phone.client)]) {
      await client.roundTrip();
      expect(client.queued("gameOver")).toBe(0);
    }
    expect(count(table.host.received, "gameOver")).toBe(2);
  });
});
