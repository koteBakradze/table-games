/**
 * Turns the full Low Four state into what one phone, or the shared big screen, may
 * see. These two functions are the only way game state reaches a client, so
 * this is where hidden information is kept hidden. Pure; never returns a
 * reference into the state. A card value can leave the state in exactly seven
 * places: a player's own peeked cards during the first peek (`hand`), a card lying face up
 * (`shown` for everyone, and `hand` on its owner's phone), the card
 * the turn player holds (`held`, sent to that player alone), the same card for everyone
 * when it came from the discard pile (`heldFace`), the card a PEEK or
 * SPY just showed (`usingAbility.seen`, again to the turn player alone), the top
 * of the discard pile, and the hands in the reveal (`revealedHands` on the big screen,
 * `revealedHand` on a player's own phone), which `./reveal-view` builds.
 */

import type { Seat } from "../../shared/game";
import { PEEK_COUNT, faceOf } from "./deck";
import { rankingOf } from "./ranking";
import { revealedHands, roundEndOf, roundScores } from "./reveal-view";
import { abilityFor } from "./ability-view";
import { heldFaceOf, publicMove, publicPlayers } from "./public-view";
import type { LowFourCardFace, LowFourHeldFace, LowFourHostView, LowFourPlayerView, LowFourSlot, LowFourState } from "./types";

/** Whose turn it is, or null while nobody has a turn. */
function turnOf(state: LowFourState): Seat | null {
  return state.phase === "playing" ? state.turn : null;
}

/** The face of the top (last) discard only; the rest of the pile is never exposed. */
function discardTopOf(state: LowFourState): LowFourCardFace | null {
  const top = state.discardPile[state.discardPile.length - 1];
  return top === undefined ? null : faceOf(top);
}

/**
 * The held card as `seat` may see it. This is the only place a card DRAWN from the draw pile
 * leaves the state, and it goes to the holder alone: the seat whose turn it is,
 * while play is under way. Every other seat, and every other phase, gets null.
 */
function heldFor(state: LowFourState, seat: Seat): LowFourHeldFace | null {
  if (state.phase !== "playing") return null;
  if (seat !== state.turn) return null;
  if (state.held === null) return null;
  return { face: faceOf(state.held.card), from: state.held.from };
}

/** What `seat`'s phone may see. Throws if the seat does not exist. */
export function playerView(state: LowFourState, seat: Seat): LowFourPlayerView {
  const player = state.players[seat];
  if (player === undefined) throw new Error("Unknown seat");
  const looking = state.phase === "peeking" && !player.donePeeking;
  // A card is shown to its owner while it is being peeked at, or when it lies face up for everyone.
  const hand: LowFourSlot[] = player.hand.map((card, position) =>
    (looking && player.peeked.includes(position)) || player.revealed[position] === true ? faceOf(card) : null,
  );
  return {
    phase: state.phase,
    round: state.round,
    ranking: rankingOf(state),
    seat,
    hand,
    peekCount: PEEK_COUNT,
    peeksLeft: looking ? Math.max(0, PEEK_COUNT - player.peeked.length) : 0,
    donePeeking: player.donePeeking,
    turn: turnOf(state),
    knocker: state.knocker,
    drawCount: state.drawPile.length,
    discardTop: discardTopOf(state),
    revealedHand: revealedHands(state, [player])?.[0] ?? null,
    roundScore: roundScores(state, [player])?.[0] ?? null,
    roundEnd: roundEndOf(state),
    players: publicPlayers(state),
    held: heldFor(state, seat),
    heldFace: heldFaceOf(state),
    usingAbility: abilityFor(state, seat),
  };
}

/** What the shared big screen may see. It learns which pile a held card came from, its face if that was the discard pile, and the hands only in the reveal. */
export function hostView(state: LowFourState): LowFourHostView {
  return {
    phase: state.phase,
    round: state.round,
    ranking: rankingOf(state),
    turn: turnOf(state),
    knocker: state.knocker,
    peekCount: PEEK_COUNT,
    drawCount: state.drawPile.length,
    discardTop: discardTopOf(state),
    players: publicPlayers(state),
    revealedHands: revealedHands(state, state.players),
    roundScores: roundScores(state, state.players),
    roundEnd: roundEndOf(state),
    holding: state.phase === "playing" && state.held !== null ? state.held.from : null,
    heldFace: heldFaceOf(state),
    lastMove: state.lastMove === null ? null : publicMove(state.lastMove),
  };
}
