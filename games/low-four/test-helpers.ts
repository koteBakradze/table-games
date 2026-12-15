/**
 * Helpers shared by the Low Four test files. They reach the game only through the
 * assembled module (`lowFour`), like the tests themselves, with one exception:
 * `cardsInPlay` counts the cards in the state, because no view shows the size of
 * the discard pile.
 */

import type { Rng } from "../../shared/game";
import { lowFour } from "./index";
import type { LowFourState } from "./types";

/** A fixed random source (mulberry32): the same seed always gives the same game. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The first peek of any round finished: every seat looks at its first two cards and presses Done. */
export function finishPeek(state: LowFourState, rng: Rng): LowFourState {
  let next = state;
  for (let seat = 0; seat < state.players.length; seat++) {
    next = lowFour.apply(next, seat, { type: "peek", cardIndex: 0 }, rng);
    next = lowFour.apply(next, seat, { type: "peek", cardIndex: 1 }, rng);
    next = lowFour.apply(next, seat, { type: "donePeeking" }, rng);
  }
  return next;
}

/** A new game in which every seat has looked at its first two cards and pressed Done. */
export function afterPeek(playerCount: number, rng: Rng): LowFourState {
  return finishPeek(lowFour.setup(playerCount, rng), rng);
}

/** The round in play ended at once: the turn seat knocks and every other seat takes a final turn. */
export function knockToReveal(state: LowFourState, rng: Rng): LowFourState {
  let next = lowFour.apply(state, turnSeat(state), { type: "knock" }, rng);
  while (lowFour.hostView(next).phase !== "reveal") next = takeTurn(next, rng);
  return next;
}

/** A new game of `playerCount` played to the reveal of its first round. */
export function firstReveal(playerCount: number, rng: Rng): LowFourState {
  return knockToReveal(afterPeek(playerCount, rng), rng);
}

/** The seat whose turn the big screen shows. Throws if nobody has a turn. */
export function turnSeat(state: LowFourState): number {
  const turn = lowFour.hostView(state).turn;
  if (turn === null) throw new Error("Nobody has a turn");
  return turn;
}

/** One whole normal turn of the turn seat: draw a card, then discard it. */
export function takeTurn(state: LowFourState, rng: Rng): LowFourState {
  const seat = turnSeat(state);
  const holding = lowFour.apply(state, seat, { type: "draw" }, rng);
  return lowFour.apply(holding, seat, { type: "discard" }, rng);
}

/**
 * A state built by hand just before the last final turn: every seat holds the hand given for it,
 * `knocker` has knocked in round `round` (1 unless given), every total is 0, and the seat before
 * the knocker is to play. Built by hand because some hands a rule needs cannot be dealt (the deck
 * has two 0s, so no hand of four 0s), and a tie in the totals is impractical to reach by play.
 */
export function beforeLastFinalTurn(
  hands: number[][],
  knocker: number,
  round = 1,
  /** Each seat's total before this round (0 unless given). */
  totals: number[] = [],
  /** Seats that have already had their one drop from exactly 100 to 50. */
  dropped: number[] = [],
  /** The seat that took the first turn of this round (0 unless given). */
  starter = 0,
): LowFourState {
  const seats = hands.length;
  return {
    phase: "playing",
    players: hands.map((hand, seat) => ({
      hand: [...hand],
      peeked: [],
      donePeeking: true,
      score: totals[seat] ?? 0,
      roundScore: null,
      droppedFrom100: dropped.includes(seat),
      revealed: hand.map(() => false),
    })),
    drawPile: [5, 6],
    discardPile: [4],
    turn: (knocker - 1 + seats) % seats,
    starter,
    round,
    knocker,
    roundEnd: null,
    held: null,
    usingAbility: null,
    lastMove: { type: "knocked", seat: knocker },
  };
}

/**
 * A state built by hand in the middle of a turn: the turn seat holds `card`, taken from `from`,
 * the hands are as given, and nobody has knocked unless `knocker` says so. Built by hand so a test can
 * hold exactly the card it needs.
 */
export function holding(
  hands: number[][],
  card: number,
  turn = 0,
  from: "draw" | "discard" = "draw",
  knocker: number | null = null,
  /** Per seat, the positions that lie face up (none unless given). */
  faceUp: number[][] = [],
  /** The draw pile, top last ([5, 6, 3] unless given, so 3 is the top). */
  drawPile: number[] = [5, 6, 3],
): LowFourState {
  return {
    phase: "playing",
    players: hands.map((hand, seat) => ({
      hand: [...hand],
      peeked: [],
      donePeeking: true,
      score: 0,
      roundScore: null,
      droppedFrom100: false,
      revealed: hand.map((_, position) => faceUp[seat]?.includes(position) ?? false),
    })),
    drawPile: [...drawPile],
    discardPile: [4],
    turn,
    starter: 0,
    round: 1,
    knocker,
    roundEnd: null,
    held: { card, from },
    usingAbility: null,
    lastMove: { type: from === "draw" ? "drew" : "tookDiscard", seat: turn },
  };
}

/** Round `round` (1 unless given) with these hands and this knocker, played through its last final turn into the reveal, the hands unchanged. */
export function revealOf(
  hands: number[][],
  knocker: number,
  round = 1,
  totals: number[] = [],
  dropped: number[] = [],
  starter = 0,
): LowFourState {
  return takeTurn(beforeLastFinalTurn(hands, knocker, round, totals, dropped, starter), seededRng(1));
}

/**
 * How many card faces a view holds anywhere inside it, however deeply nested and under
 * whatever field name. A face is the only shape a card value has in a view.
 */
export function countFaces(view: unknown): number {
  if (typeof view !== "object" || view === null) return 0;
  const own = "value" in view && "ability" in view ? 1 : 0;
  return Object.values(view).reduce<number>((sum, inner) => sum + countFaces(inner), own);
}

/** Every card in the state: the hands, both piles and a held card. Always 52 in a sound game. */
export function cardsInPlay(state: LowFourState): number {
  const inHands = state.players.reduce((sum, player) => sum + player.hand.length, 0);
  return inHands + state.drawPile.length + state.discardPile.length + (state.held === null ? 0 : 1);
}
