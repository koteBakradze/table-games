// "Change players" is refused unless the room's game is over. It is refused in a lobby that has
// never played, while a game is in progress, from a phone (only the big screen has the button),
// and a second time once the room is back in the lobby. Each is refused with `notAllowed`.

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { startTestServer, type TestServer } from "./test-client";
import { latestLobby, openTable, startGame, type TestTable } from "./test-table";
import { playGameToEnd } from "./test-low-four";

let server: TestServer;

beforeAll(() => {
  server = startTestServer();
});

afterAll(() => {
  server.stop();
});

describe("refusing Change players when no game is over", () => {
  test("in a lobby that has never played, the big screen is refused with notAllowed", async () => {
    const table = await openTable(server.port, "low-four", ["Ana", "Ben"]);
    table.host.send({ type: "changePlayers" });
    expect((await table.host.next("error")).code).toBe("notAllowed");
    table.close();
  });

  test("during a game, the big screen is refused, and the game carries on", async () => {
    const table = await openTable(server.port, "low-four", ["Ana", "Ben"]);
    await startGame(table);
    table.host.send({ type: "changePlayers" });
    expect((await table.host.next("error")).code).toBe("notAllowed");
    table.host.send({ type: "start" });
    expect((await table.host.next("error")).code).toBe("gameAlreadyStarted");
    table.close();
  });

  test("a phone is refused with notAllowed, even once the game is over", async () => {
    const table = await finishedTable();
    const phone = table.phones[0];
    if (phone === undefined) throw new Error("Expected a phone");
    phone.client.send({ type: "changePlayers" });
    expect((await phone.client.next("error")).code).toBe("notAllowed");
    table.close();
  });

  test("once the room is back in the lobby, a second Change players is refused", async () => {
    const table = await finishedTable();
    table.host.send({ type: "changePlayers" });
    expect((await latestLobby(table.host)).started).toBe(false);
    table.host.send({ type: "changePlayers" });
    expect((await table.host.next("error")).code).toBe("notAllowed");
    table.close();
  });
});

/** A two-player table whose game has been played to its end. */
async function finishedTable(): Promise<TestTable> {
  const table = await openTable(server.port, "low-four", ["Ana", "Ben"]);
  await startGame(table);
  await playGameToEnd(table);
  return table;
}
