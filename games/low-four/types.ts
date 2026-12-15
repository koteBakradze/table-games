/**
 * Every type for the card game Low Four, in one entry file.
 *
 * Types only. This file has no runtime code. It is the contract for the rest of
 * `games/low-four/` and the only file the host and phone screens may import from a
 * game (with `import type`). The types themselves live in three files by job. Those
 * three import from each other; everything else, the rest of `games/low-four/`
 * included, imports the types from here:
 *
 * - `./action-types`: what a player asks for, and the moves the table saw.
 * - `./state-types`: the cards and the full server-side state (the state is never sent to a client).
 * - `./view-types`: what the big screen and each phone are sent.
 *
 * Hidden information rule: a card value reaches a client in exactly seven places:
 * `LowFourPlayerView.hand` (that player's own cards, only while they are peeking at
 * them, or once a card lies face up), `LowFourPublicPlayer.shown` (every card lying face up,
 * after a wrong exchange or put in from the discard pile; public), `LowFourPlayerView.held` (the card that player has taken this turn, sent to
 * that player alone), `heldFace` (the held card, public, only when it came from the discard pile),
 * `LowFourPlayerView.usingAbility.seen` (the one card a PEEK or SPY just
 * showed, to its user alone), `discardTop` (public) and the reveal. The reveal is the phase a
 * round ends in, and only in that phase `LowFourHostView.revealedHands` holds every
 * hand (public) and `LowFourPlayerView.revealedHand` holds that player's own hand; a
 * phone is never sent another player's hand. Nothing else in a view holds a card
 * value: `LowFourMove` and `LowFourHostView.holding` hold none. A later change that
 * adds another place must add it as an explicit, documented field rather than widening
 * an existing one.
 *
 * Round scores are sums of whole hands, so they follow the same rule as the hands: present
 * only in the reveal, every seat's on the big screen (`LowFourHostView.roundScores`) and only
 * a player's own on that player's phone (`LowFourPlayerView.roundScore`).
 */

export type * from "./action-types";
export type * from "./state-types";
export type * from "./view-types";
