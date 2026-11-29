// The phone screen for the start of a Low Four turn: the player's cards small and
// face down, "Your turn", and one button for each pile a card can be taken from.

import type { LowFourAction, LowFourPlayerView } from "../games/low-four/types";
import { Card } from "./Card";

/**
 * The start of this player's own Low Four turn on the phone, while they hold no card
 * yet. It decides nothing about the rules: a button can be pressed only when the
 * server lists that action, and the cards are shown exactly as the view holds them.
 */
export function TurnStart(props: {
  /** This player's private view. */
  view: LowFourPlayerView;
  /** What the server says this player may do right now. */
  legalActions: LowFourAction[];
  /** Sends an action to the server. */
  act: (action: LowFourAction) => void;
}) {
  const { view, legalActions, act } = props;

  const canDraw = legalActions.some((action) => action.type === "draw");
  const canTake = legalActions.some((action) => action.type === "takeDiscard");

  // The label names the discard pile's top card, so the player need not look up at the big screen.
  const takeLabel = view.discardTop === null ? "Take the discard" : `Take the ${view.discardTop.value}`;

  return (
    <main className="hand turn-start">
      <div className="hand-cards">
        {view.hand.map((slot, i) => (
          <Card key={i} face={slot} label={`Card ${i + 1} of ${view.hand.length}`} />
        ))}
      </div>
      <p className="hand-message hand-message-turn" role="status">
        Your turn
      </p>
      <div className="turn-buttons">
        <button type="button" className="turn-button" disabled={!canDraw} onClick={() => act({ type: "draw" })}>
          Draw a card
        </button>
        <button type="button" className="turn-button" disabled={!canTake} onClick={() => act({ type: "takeDiscard" })}>
          {takeLabel}
        </button>
      </div>
    </main>
  );
}
