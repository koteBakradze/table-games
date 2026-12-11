// Fixing a lobby over the real server's WebSocket: the big screen can remove a seat before the
// first start, and Start is refused while a seated phone is away (issue #4).

import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { startTestServer, TestClient, type TestServer } from "./test-client";
import { openTable, rejoinPhone, startGame, type TestTable } from "./test-table";
import { fieldOf } from "./test-low-four";

let server: TestServer;
let table: TestTable;

beforeEach(async () => {
  server = startTestServer();
  table = await openTable(server.port, "low-four", ["Ana", "Ben", "Cy"]);
});

afterEach(() => {
  table.close();
  server.stop();
});

function phoneAt(seat: number) {
  const phone = table.phones[seat];
  if (phone === undefined) throw new Error(`No phone at seat ${seat}`);
  return phone;
}

describe("removing a seat in the lobby", () => {
  test("the seats after it move up, and the lobby lists the remaining players", async () => {
    table.host.send({ type: "removeSeat", seat: 1 });
    const { lobby } = await table.host.next("lobby");
    expect(lobby.players.map((player) => [player.seat, player.name])).toEqual([[0, "Ana"], [1, "Cy"]]);
  });

  test("the phone that was removed is told it has no seat, and its token no longer rejoins", async () => {
    table.host.send({ type: "removeSeat", seat: 1 });
    expect((await phoneAt(1).client.next("error")).code).toBe("notSeated");
    const client = await rejoinPhoneRaw();
    expect((await client.next("error")).code).toBe("notSeated");
    client.close();
  });

  test("a phone behind the removed seat is told its new seat", async () => {
    table.host.send({ type: "removeSeat", seat: 1 });
    expect((await phoneAt(2).client.next("joined")).seat).toBe(1);
  });

  test("the game then starts for the remaining players, each in its new seat", async () => {
    table.host.send({ type: "removeSeat", seat: 0 });
    await table.host.next("lobby");
    const [ana, ben, cy] = table.phones;
    if (ana === undefined || ben === undefined || cy === undefined) throw new Error("Expected three phones");
    table.phones.splice(0, 1);
    ben.seat = (await ben.client.next("joined")).seat;
    cy.seat = (await cy.client.next("joined")).seat;
    await startGame(table);
    expect(fieldOf(ben.view.view, "seat")).toBe(0);
    expect(fieldOf(cy.view.view, "seat")).toBe(1);
    ana.client.close();
  });

  test("a seat that does not exist is refused", async () => {
    table.host.send({ type: "removeSeat", seat: 7 });
    expect((await table.host.next("error")).code).toBe("notAllowed");
  });

  test("a phone cannot remove a seat", async () => {
    phoneAt(0).client.send({ type: "removeSeat", seat: 1 });
    expect((await phoneAt(0).client.next("error")).code).toBe("notAllowed");
  });

  test("a seat cannot be removed once the game has started", async () => {
    await startGame(table);
    table.host.send({ type: "removeSeat", seat: 1 });
    expect((await table.host.next("error")).code).toBe("gameAlreadyStarted");
  });
});

describe("starting with a phone away", () => {
  test("start is refused with playerAway until the away seat is removed", async () => {
    phoneAt(2).client.close();
    await waitForAway(2);
    table.host.send({ type: "start" });
    expect((await table.host.next("error")).code).toBe("playerAway");

    table.host.send({ type: "removeSeat", seat: 2 });
    await table.host.next("lobby");
    table.phones.splice(2, 1);
    await startGame(table);
    expect(fieldOf(phoneAt(0).view.view, "phase")).toBe("peeking");
  });

  test("start works again once the away phone rejoins", async () => {
    const phone = phoneAt(2);
    phone.client.close();
    await waitForAway(2);
    await rejoinPhone(table, phone);
    await table.host.next("lobby");
    await startGame(table);
    expect(fieldOf(phone.view.view, "phase")).toBe("peeking");
  });
});

/** Reads host lobbies until the seat shows as away. */
async function waitForAway(seat: number): Promise<void> {
  for (let i = 0; i < 10; i++) {
    const { lobby } = await table.host.next("lobby");
    if (lobby.players.find((player) => player.seat === seat)?.connected === false) return;
  }
  throw new Error("The seat never showed as away");
}

/** A new socket sends the removed phone's token, as a refresh would. */
async function rejoinPhoneRaw() {
  const client = await TestClient.connect(table.port);
  client.send({ type: "rejoin", roomCode: table.roomCode, token: phoneAt(1).token });
  return client;
}
