// The exchange over the real server's WebSocket: every pick of two or more cards is listed as legal
// and accepted whether it matches or not, the views of everyone agree on what it did, and a pick the
// server never listed is refused.

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { startTestServer, type TestServer } from "./test-client";
import { act, actionOfType, openTable, startGame, type TestPhone, type TestTable } from "./test-table";
import { fieldOf, finishFirstPeek } from "./test-low-four";

let server: TestServer;
let table: TestTable;

beforeAll(async () => {
  server = startTestServer();
  table = await openTable(server.port, "low-four", ["Ana", "Ben", "Cy"]);
  await startGame(table);
  await finishFirstPeek(table);
});

afterAll(() => {
  table.close();
  server.stop();
});

/** The phone whose turn it is, which has just drawn: the one with a draw action. */
async function drawCard(): Promise<TestPhone> {
  const phone = table.phones.find((candidate) => actionOfType(candidate.view, "draw") !== undefined);
  if (phone === undefined) throw new Error("Nobody may draw");
  await act(table, phone, actionOfType(phone.view, "draw"));
  return phone;
}

function exchanges(phone: TestPhone): { cardIndexes: number[]; placeIndex: number }[] {
  return phone.view.legalActions.flatMap((action) =>
    typeof action === "object" && action !== null && "type" in action && action.type === "exchange"
      ? [{ cardIndexes: fieldOf(action, "cardIndexes") as number[], placeIndex: fieldOf(action, "placeIndex") as number }]
      : [],
  );
}

describe("an exchange over the WebSocket", () => {
  test("a pick the server never listed is refused, and the turn stays", async () => {
    const phone = await drawCard();
    // 4 cards: 6 pairs x 3 places + 4 triples x 2 + 1 quadruple, whatever the cards are.
    expect(exchanges(phone)).toHaveLength(27);
    for (const bad of [{ cardIndexes: [1], placeIndex: 0 }, { cardIndexes: [2, 0], placeIndex: 0 }, { cardIndexes: [0, 1], placeIndex: 3 }, { cardIndexes: [0, "1"], placeIndex: 0 }]) {
      phone.client.send({ type: "action", action: { type: "exchange", ...bad } });
      expect((await phone.client.next("error")).code).toBe("illegalAction");
    }
    expect(fieldOf(table.hostView.view, "turn")).toBe(phone.seat);
  });

  test("a listed pick is accepted, the turn passes, and every client sees the same result", async () => {
    const phone = table.phones.find((candidate) => actionOfType(candidate.view, "exchange") !== undefined);
    if (phone === undefined) throw new Error("Nobody may exchange");
    await act(table, phone, { type: "exchange", cardIndexes: [0, 2], placeIndex: 0 });

    const host = table.hostView.view;
    const move = fieldOf(host, "lastMove");
    const count = (fieldOf(host, "players") as unknown[]).map((player) => fieldOf(player, "cardCount"))[phone.seat];
    // Right pick: the two cards leave and the held one joins (3 cards). Wrong: both stay, face up, and it joins (5).
    expect(["exchanged", "mismatched"].includes(String(fieldOf(move, "type")))).toBe(true);
    expect(count).toBe(fieldOf(move, "type") === "exchanged" ? 3 : 5);
    expect(fieldOf(host, "turn")).not.toBe(phone.seat);

    // Everyone, the big screen and every phone, sees the same cards face up for that seat.
    const shownOf = (view: unknown) => (fieldOf((fieldOf(view, "players") as unknown[])[phone.seat], "shown") as unknown[]).map((slot) => fieldOf(slot, "value") ?? null);
    const faceUp = shownOf(host);
    expect(faceUp.filter((value) => value !== null)).toHaveLength(fieldOf(move, "type") === "exchanged" ? 0 : 2);
    for (const other of table.phones) expect(shownOf(other.view.view)).toEqual(faceUp);
  });
});
