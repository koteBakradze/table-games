// The card abilities, through the assembled Low Four module only: when they are offered, what each
// one does, what it shows and to whom, and that the turn passes afterwards.

import { describe, expect, test } from "bun:test";
import type { Rng } from "../../shared/game";
import { lowFour } from "./index";
import type { LowFourAction, LowFourPlayerView, LowFourState } from "./types";
import { cardsInPlay, countFaces, holding, seededRng } from "./test-helpers";

const rng: Rng = seededRng(7);
const HANDS = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [8, 9, 10, 11],
];

function act(state: LowFourState, seat: number, action: LowFourAction): LowFourState {
  return lowFour.apply(state, seat, action, rng);
}

function types(state: LowFourState, seat: number): string[] {
  return lowFour.legalActions(state, seat).map((action) => action.type);
}

function view(state: LowFourState, seat: number): LowFourPlayerView {
  return lowFour.playerView(state, seat);
}

/** Seat 0 holds a drawn `card` and has discarded it to use its ability. */
function using(card: number, hands = HANDS): LowFourState {
  return act(holding(hands, card), 0, { type: "useAbility" });
}

describe("when an ability is offered", () => {
  test("a drawn card with an ability may be used, swapped in or discarded without using it", () => {
    for (const card of [7, 8, 9, 10, 11, 12]) {
      expect(types(holding(HANDS, card), 0)).toContain("useAbility");
      expect(types(holding(HANDS, card), 0)).toContain("discard");
    }
  });

  test("a drawn card without an ability offers none", () => {
    for (const card of [0, 1, 2, 3, 4, 5, 6, 13]) expect(types(holding(HANDS, card), 0)).not.toContain("useAbility");
  });

  test("a card taken from the discard pile never offers one", () => {
    expect(types(holding(HANDS, 9, 0, "discard"), 0)).not.toContain("useAbility");
  });

  test("another seat is offered nothing, and an ability action before useAbility is refused", () => {
    const state = holding(HANDS, 7);
    expect(lowFour.legalActions(state, 1)).toEqual([]);
    expect(() => act(state, 0, { type: "abilityPeek", cardIndex: 0 })).toThrow();
  });

  test("skipping, the plain discard, passes the turn with no ability", () => {
    const state = act(holding(HANDS, 9), 0, { type: "discard" });
    expect(lowFour.hostView(state).turn).toBe(1);
    expect(state.usingAbility).toBeNull();
  });

  test("using it discards the card, keeps the turn and shows nothing but the ability on the big screen", () => {
    const state = using(9);
    const host = lowFour.hostView(state);
    expect(host.turn).toBe(0);
    expect(host.discardTop).toEqual({ value: 9, ability: "spy" });
    expect(host.holding).toBeNull();
    expect(host.lastMove).toEqual({ type: "usedAbility", seat: 0, ability: "spy" });
    expect(cardsInPlay(state)).toBe(cardsInPlay(holding(HANDS, 9)));
  });
});

describe("PEEK", () => {
  test("offers each of your own cards and nothing else", () => {
    expect(lowFour.legalActions(using(7), 0)).toEqual([0, 1, 2, 3].map((cardIndex) => ({ type: "abilityPeek", cardIndex })));
  });

  test("shows the chosen card to its user alone, then Done passes the turn with the hand unchanged", () => {
    const peeked = act(using(7), 0, { type: "abilityPeek", cardIndex: 2 });
    expect(view(peeked, 0).usingAbility).toEqual({ ability: "peek", seen: { seat: 0, cardIndex: 2, face: { value: 2, ability: null } } });
    expect(view(peeked, 1).usingAbility).toBeNull();
    expect(countFaces(lowFour.hostView(peeked))).toBe(1); // only the discard top
    expect(countFaces(view(peeked, 1))).toBe(1);
    expect(lowFour.legalActions(peeked, 0)).toEqual([{ type: "doneAbility" }]);

    const done = act(peeked, 0, { type: "doneAbility" });
    expect(lowFour.hostView(done).turn).toBe(1);
    expect(done.players[0]?.hand).toEqual([0, 1, 2, 3]);
    expect(done.usingAbility).toBeNull();
    expect(lowFour.hostView(done).lastMove).toEqual({ type: "peeked", seat: 0 });
  });
});

describe("SPY", () => {
  test("offers each card of each other player, never your own", () => {
    const actions = lowFour.legalActions(using(9), 0);
    expect(actions).toHaveLength(8);
    expect(actions.every((action) => action.type === "abilitySpy" && action.seat !== 0)).toBe(true);
  });

  test("with two players only the other player's cards are offered", () => {
    expect(lowFour.legalActions(using(10, HANDS.slice(0, 2)), 0)).toHaveLength(4);
  });

  test("shows the chosen card to the spy alone and says on the big screen who spied on whom, not where", () => {
    const spied = act(using(9), 0, { type: "abilitySpy", seat: 2, cardIndex: 3 });
    expect(view(spied, 0).usingAbility?.seen).toEqual({ seat: 2, cardIndex: 3, face: { value: 11, ability: "swap" } });
    expect(view(spied, 1).usingAbility).toBeNull();
    expect(view(spied, 2).usingAbility).toBeNull();
    expect(countFaces(view(spied, 2))).toBe(1);
    expect(lowFour.legalActions(spied, 0)).toEqual([{ type: "doneAbility" }]);

    const done = act(spied, 0, { type: "doneAbility" });
    expect(lowFour.hostView(done).turn).toBe(1);
    expect(done.players.map((player) => player.hand)).toEqual(HANDS);
    expect(lowFour.hostView(done).lastMove).toEqual({ type: "spied", seat: 0, target: 2 });
  });

  test("spying on yourself or on a seat that does not exist is refused", () => {
    expect(() => act(using(9), 0, { type: "abilitySpy", seat: 0, cardIndex: 0 })).toThrow();
    expect(() => act(using(9), 0, { type: "abilitySpy", seat: 5, cardIndex: 0 })).toThrow();
    expect(() => act(using(9), 0, { type: "abilitySpy", seat: 1, cardIndex: 4 })).toThrow();
  });
});

describe("SWAP", () => {
  test("offers every pairing of one of your cards with one of another player's", () => {
    const actions = lowFour.legalActions(using(11), 0);
    expect(actions).toHaveLength(4 * 2 * 4);
    expect(actions.every((action) => action.type === "abilitySwap" && action.seat !== 0)).toBe(true);
  });

  test("trades the two cards unseen and passes the turn at once", () => {
    const state = act(using(11), 0, { type: "abilitySwap", cardIndex: 1, seat: 2, targetIndex: 0 });
    expect(state.players[0]?.hand).toEqual([0, 8, 2, 3]);
    expect(state.players[2]?.hand).toEqual([1, 9, 10, 11]);
    expect(lowFour.hostView(state).turn).toBe(1);
    expect(lowFour.hostView(state).lastMove).toEqual({ type: "swappedWith", seat: 0, target: 2 });
    expect(view(state, 0).usingAbility).toBeNull();
    expect(cardsInPlay(state)).toBe(cardsInPlay(holding(HANDS, 11)));
  });

  test("swapping with yourself is refused", () => {
    expect(() => act(using(12), 0, { type: "abilitySwap", cardIndex: 0, seat: 0, targetIndex: 1 })).toThrow();
  });
});

describe("abilities after a knock", () => {
  test("the knocker's hand can be spied on and swapped, and the round ends once the last final turn is done", () => {
    // Seat 1 knocked; seat 0 is on the last final turn.
    const state = holding([[0, 0, 0, 1], [9, 9, 9, 9]], 11, 0, "draw", 1);
    const used = act(state, 0, { type: "useAbility" });
    const swapped = act(used, 0, { type: "abilitySwap", cardIndex: 3, seat: 1, targetIndex: 0 });
    expect(swapped.players[1]?.hand).toEqual([1, 9, 9, 9]);
    expect(lowFour.hostView(swapped).phase).toBe("reveal");
  });

  test("a SPY on the last final turn ends the round only after Done", () => {
    const used = act(holding([[0, 0, 0, 1], [9, 9, 9, 9]], 9, 0, "draw", 1), 0, { type: "useAbility" });
    const spied = act(used, 0, { type: "abilitySpy", seat: 1, cardIndex: 0 });
    expect(lowFour.hostView(spied).phase).toBe("playing");
    expect(lowFour.hostView(act(spied, 0, { type: "doneAbility" })).phase).toBe("reveal");
  });
});
