// The phone screen for a Low Four turn right after drawing: the drawn card large and
// face up, the player's own cards small below it, then Swap or Discard.

import type { LowFourAction, LowFourHeldFace, LowFourPlayerView } from "../games/low-four/types";
import { Card } from "./Card";
import { handCardsClass } from "./pickGrid";

/**
 * The card a Low Four player has just drawn, on the phone. It decides nothing about the
 * rules: Swap and Discard can be pressed only when the server lists that action. Swap
 * sends nothing; it asks the parent to open the screen for choosing the card to replace.
 * The player's own cards are shown exactly as the view holds them, never turned face up here.
 */
export function HeldCard(props: {
  /** This player's private view. */
  view: LowFourPlayerView;
  /** The card this player holds. */
  held: LowFourHeldFace;
  /** What the server says this player may do right now. */
  legalActions: LowFourAction[];
  /** Sends an action to the server. */
  act: (action: LowFourAction) => void;
  /** Opens the screen for choosing the card to replace. Client-only; sends nothing. */
  onSwap: () => void;
  /** Opens the exchange screens. Client-only; sends nothing. */
  onExchange: () => void;
}) {
  const { view, held, legalActions, act, onSwap, onExchange } = props;

  const canSwap = legalActions.some((action) => action.type === "swap");
  const canExchange = legalActions.some((action) => action.type === "exchange");
  const canDiscard = legalActions.some((action) => action.type === "discard");
  // Offered only for a card drawn from the pile that carries an ability; Discard then skips it.
  const canUse = legalActions.some((action) => action.type === "useAbility");

  return (
    <main className={canUse || canExchange ? "hand turn-held turn-held-extra-row" : "hand turn-held"}>
      <h1 className="turn-title">You drew</h1>
      <div className="turn-held-card">
        <Card face={held.face} large label="The card you are holding" />
      </div>
      <div className={handCardsClass(view.hand.length)}>
        {view.hand.map((slot, i) => (
          <Card key={i} face={slot} label={`Card ${i + 1} of ${view.hand.length}`} />
        ))}
      </div>
      <div className="turn-buttons turn-buttons-row">
        <button type="button" className="turn-button" disabled={!canSwap} onClick={() => onSwap()}>
          Swap
        </button>
        <button type="button" className="turn-button" disabled={!canDiscard} onClick={() => act({ type: "discard" })}>
          Discard
        </button>
      </div>
      {canExchange || canUse ? (
        <div className={canExchange && canUse ? "turn-buttons turn-buttons-row" : "turn-buttons"}>
          {canExchange ? (
            <button type="button" className="turn-button turn-button-quiet" onClick={() => onExchange()}>
              Exchange
            </button>
          ) : null}
          {canUse ? (
            <button type="button" className="turn-button turn-button-ability" onClick={() => act({ type: "useAbility" })}>
              Use {held.face.ability}
            </button>
          ) : null}
        </div>
      ) : null}
    </main>
  );
}
