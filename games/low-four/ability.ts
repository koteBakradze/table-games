/**
 * The card abilities. Using one discards the drawn card face up (it keeps `held`'s place as the discard
 * top), then the player makes the ability's one choice, then the turn passes: at once after a SWAP,
 * after Done for a PEEK or SPY so the player can look at the card first. The caller has already
 * checked legality. Pure: never mutates the state passed in.
 */

import type { LowFourSeen, LowFourState } from "./types";
import { abilityOf } from "./deck";
import { endTurn } from "./round-end";

/** Fixed message on purpose: an error must never carry state or card values. */
const ILLEGAL = "Illegal action";

function handOf(state: LowFourState, seat: number): readonly number[] {
  const player = state.players[seat];
  if (player === undefined) throw new Error(ILLEGAL);
  return player.hand;
}

function cardAt(state: LowFourState, seat: number, cardIndex: number): number {
  const card = handOf(state, seat)[cardIndex];
  if (card === undefined) throw new Error(ILLEGAL);
  return card;
}

/** The held card, drawn from the draw pile and carrying an ability, goes face up onto the discard pile and its ability starts. */
export function useAbility(state: LowFourState): LowFourState {
  const held = state.held;
  if (held === null || held.from !== "draw") throw new Error(ILLEGAL);
  const ability = abilityOf(held.card);
  if (ability === null) throw new Error(ILLEGAL);
  return {
    ...state,
    discardPile: [...state.discardPile, held.card],
    held: null,
    usingAbility: { ability, seen: null },
    lastMove: { type: "usedAbility", seat: state.turn, ability },
  };
}

/** PEEK or SPY: the turn player looks at one card; it is shown to them until they press Done. */
export function lookAt(state: LowFourState, seat: number, cardIndex: number): LowFourState {
  const using = state.usingAbility;
  if (using === null || using.seen !== null || using.ability === "swap") throw new Error(ILLEGAL);
  const seen: LowFourSeen = { seat, cardIndex, card: cardAt(state, seat, cardIndex) };
  return {
    ...state,
    usingAbility: { ability: using.ability, seen },
    lastMove: using.ability === "peek" ? { type: "peeked", seat: state.turn } : { type: "spied", seat: state.turn, target: seat },
  };
}

/**
 * SWAP: one card of the turn player and one of another player trade places, unseen. The turn passes.
 * A card lying face up stays face up in its new hand: the flag moves with the card.
 */
export function swapCards(state: LowFourState, cardIndex: number, seat: number, targetIndex: number): LowFourState {
  if (state.usingAbility?.ability !== "swap" || seat === state.turn) throw new Error(ILLEGAL);
  const mine = cardAt(state, state.turn, cardIndex);
  const theirs = cardAt(state, seat, targetIndex);
  const myUp = state.players[state.turn]?.revealed[cardIndex] === true;
  const theirUp = state.players[seat]?.revealed[targetIndex] === true;
  const players = state.players.map((player, i) => {
    if (i === state.turn) {
      return {
        ...player,
        hand: player.hand.map((c, p) => (p === cardIndex ? theirs : c)),
        revealed: player.revealed.map((up, p) => (p === cardIndex ? theirUp : up)),
      };
    }
    if (i === seat) {
      return {
        ...player,
        hand: player.hand.map((c, p) => (p === targetIndex ? mine : c)),
        revealed: player.revealed.map((up, p) => (p === targetIndex ? myUp : up)),
      };
    }
    return player;
  });
  return endTurn({
    ...state,
    players,
    usingAbility: null,
    lastMove: { type: "swappedWith", seat: state.turn, target: seat },
  });
}

/** The turn player has looked at the card and presses Done: the turn passes. */
export function doneAbility(state: LowFourState): LowFourState {
  if (state.usingAbility?.seen == null) throw new Error(ILLEGAL);
  return endTurn({ ...state, usingAbility: null });
}
