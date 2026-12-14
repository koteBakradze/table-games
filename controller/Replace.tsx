// The phone screen for Low Four's swap: the held card small and face up, the player's
// own cards enlarged and face down, one of them marked, then Swap.

import { useState } from "react";
import type { LowFourAction, LowFourHeldFace, LowFourPlayerView } from "../games/low-four/types";
import { Card } from "./Card";
import { pickGridClass } from "./pickGrid";

/**
 * Choosing which own card the held card replaces. A swap is final and cannot be undone,
 * so it takes two taps: tapping a card only marks it on this phone, and nothing is sent
 * until Swap is pressed, so a single stray tap can never swap a card. It decides nothing
 * about the rules: a card can be marked and Swap can be pressed only when the server
 * lists that swap.
 */
export function Replace(props: {
  /** This player's private view. */
  view: LowFourPlayerView;
  /** The card this player holds. */
  held: LowFourHeldFace;
  /** What the server says this player may do right now. */
  legalActions: LowFourAction[];
  /** Sends an action to the server. */
  act: (action: LowFourAction) => void;
  /** When given, a Back button is shown and calls it. Client-only; sends nothing. */
  onBack?: () => void;
  /** When given and the server lists an exchange, an Exchange button is shown and calls it. Client-only; sends nothing. */
  onExchange?: () => void;
}) {
  const { view, held, legalActions, act, onBack, onExchange } = props;

  // The position marked for the swap. Client-only: it leaves the phone only as the
  // `cardIndex` of the swap that the Swap button sends.
  const [chosen, setChosen] = useState<number | null>(null);

  function canSwap(cardIndex: number): boolean {
    return legalActions.some((action) => action.type === "swap" && action.cardIndex === cardIndex);
  }

  const canConfirm = chosen !== null && canSwap(chosen);

  function sendSwap(): void {
    if (chosen === null) return;
    act({ type: "swap", cardIndex: chosen });
  }

  const showExchange = onExchange !== undefined && legalActions.some((action) => action.type === "exchange");

  return (
    <main className="hand turn-replace">
      <h1 className="turn-title">Replace which card?</h1>
      <div className="turn-held-small">
        <Card face={held.face} label="The card you are holding" />
      </div>
      <div className={pickGridClass(view.hand.length)}>
        {view.hand.map((slot, i) => (
          <Card
            key={i}
            face={slot}
            large
            selected={chosen === i}
            onTap={() => setChosen(i)}
            disabled={!canSwap(i)}
            label={`Card ${i + 1} of ${view.hand.length}`}
          />
        ))}
      </div>
      <div className={onBack === undefined && !showExchange ? "turn-buttons" : "turn-buttons turn-buttons-row"}>
        {onBack !== undefined && (
          <button type="button" className="turn-button turn-button-quiet" onClick={() => onBack()}>
            Back
          </button>
        )}
        {showExchange && (
          <button type="button" className="turn-button turn-button-quiet" onClick={() => onExchange?.()}>
            Exchange
          </button>
        )}
        <button type="button" className="turn-button" disabled={!canConfirm} onClick={sendSwap}>
          Swap
        </button>
      </div>
    </main>
  );
}
