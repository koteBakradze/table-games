// Test helpers that play Low Four at the WebSocket seam, using only the legal actions the
// server lists for each phone, and the checks that read Low Four's views.

import { act, actionOfType, type TestTable } from "./test-table";

/** Every phone peeks at the cards it is offered and presses Done, one phone at a time. */
export async function finishFirstPeek(table: TestTable): Promise<void> {
  for (const phone of table.phones) {
    let action = actionOfType(phone.view, "peek") ?? actionOfType(phone.view, "donePeeking");
    while (action !== undefined) {
      await act(table, phone, action);
      action = actionOfType(phone.view, "peek") ?? actionOfType(phone.view, "donePeeking");
    }
  }
}

/**
 * Plays the round in progress to its reveal: the first peek, a knock on the first turn, then
 * each final turn draws a card and discards it.
 */
export async function playRoundToReveal(table: TestTable): Promise<void> {
  await finishFirstPeek(table);
  for (;;) {
    const phone = table.phones.find((candidate) =>
      ["knock", "draw", "discard"].some((type) => actionOfType(candidate.view, type) !== undefined),
    );
    if (phone === undefined) return;
    const view = phone.view;
    await act(table, phone, actionOfType(view, "knock") ?? actionOfType(view, "discard") ?? actionOfType(view, "draw"));
  }
}

/** The first phone moves the table on from the reveal to the next round. */
export async function moveOn(table: TestTable): Promise<void> {
  const phone = table.phones[0];
  if (phone === undefined) throw new Error("No phone at the table");
  await act(table, phone, actionOfType(phone.view, "nextRound"));
}

/** The value of `key` on a view or message, or undefined if it is not an object holding that key. */
export function fieldOf(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null && key in value ? Object.getOwnPropertyDescriptor(value, key)?.value : undefined;
}

/**
 * How many card faces `value` holds anywhere inside it, however deeply nested and under
 * whatever field name. A face (`{ value, ability }`) is the only shape a card value has.
 */
export function countFaces(value: unknown): number {
  if (typeof value !== "object" || value === null) return 0;
  const own = "value" in value && "ability" in value ? 1 : 0;
  return Object.values(value).reduce<number>((sum, inner) => sum + countFaces(inner), own);
}

/**
 * The card faces a message to a phone holds outside the reveal that are not that phone's own or
 * public: everything except its own `hand`, its own `held` card and the public `discardTop`.
 */
export function foreignFaces(message: unknown): number {
  if (fieldOf(message, "type") !== "playerView") return countFaces(message);
  const view = fieldOf(message, "view");
  if (typeof view !== "object" || view === null) return 0;
  const rest = Object.entries(view).filter(([key]) => key !== "hand" && key !== "held" && key !== "discardTop");
  return countFaces(Object.fromEntries(rest));
}

/**
 * Plays the game in progress to its end, knocking on the first turn of each round, and returns
 * the round the big screen showed at each reveal.
 */
export async function playGameToEnd(table: TestTable): Promise<unknown[]> {
  const reveals: unknown[] = [];
  for (;;) {
    await playRoundToReveal(table);
    reveals.push(fieldOf(table.hostView.view, "round"));
    if (table.result !== null) return reveals;
    await moveOn(table);
  }
}

/** Each player's total in a view's public `players`, in seat order, or null if it has none. */
export function totalsOf(view: unknown): unknown[] | null {
  const players = fieldOf(view, "players");
  return Array.isArray(players) ? players.map((player: unknown) => fieldOf(player, "score")) : null;
}
