// The pick screen of the one Exchange button on the phone: the held card small and face up, the
// player's own cards enlarged, one or more marked. One card is swapped in at once; two or more go on
// to choosing the place.

import type { LowFourAction, LowFourHeldFace, LowFourPlayerView } from "../games/low-four/types";
import { Card } from "./Card";
import { pickGridClass } from "./pickGrid";
import { pickOutcome } from "./exchangeChoice";

/**
 * Choosing which own cards to exchange. Tapping a card only marks or unmarks it on this phone, so a
 * single stray tap sends nothing; the screen never says whether the marked cards match: the player
 * has to remember. `marked` is kept in ascending order by the parent. It decides nothing about the
 * rules: Exchange is enabled only when the server lists that swap or exchange.
 */
export function ExchangePick(props: {
  /** This player's private view; its own face up cards are shown as such. */
  view: LowFourPlayerView;
  /** The card this player holds. */
  held: LowFourHeldFace;
  /** What the server says this player may do right now. */
  legalActions: LowFourAction[];
  /** The positions marked so far, ascending. */
  marked: readonly number[];
  /** Marks or unmarks one position. Client-only. */
  onToggle: (cardIndex: number) => void;
  /** Goes on to choosing where the held card goes. Client-only; sends nothing. */
  onNext: () => void;
  /** Sends an action to the server (the plain swap of one marked card). */
  act: (action: LowFourAction) => void;
  /** When given, a Back button is shown and goes back to the screen before. Client-only; sends nothing. */
  onBack?: () => void;
}) {
  const { view, held, legalActions, marked, onToggle, onNext, act, onBack } = props;
  const outcome = pickOutcome(legalActions, marked);

  function press(): void {
    if (outcome.kind === "swap") act({ type: "swap", cardIndex: outcome.cardIndex });
    else if (outcome.kind === "place") onNext();
  }

  return (
    <main className="hand turn-replace turn-exchange">
      <h1 className="turn-title">Exchange which cards?</h1>
      <div className="turn-held-small">
        <Card face={held.face} label="The card you are holding" />
      </div>
      <div className={pickGridClass(view.hand.length)}>
        {view.hand.map((slot, i) => (
          <Card
            key={i}
            face={slot}
            large
            selected={marked.includes(i)}
            onTap={() => onToggle(i)}
            label={`Card ${i + 1} of ${view.hand.length}`}
          />
        ))}
      </div>
      <p className="turn-hint">Tap one card to swap it, or two or more to exchange them</p>
      <div className={onBack === undefined ? "turn-buttons" : "turn-buttons turn-buttons-row"}>
        {onBack !== undefined && (
          <button type="button" className="turn-button turn-button-quiet" onClick={onBack}>
            Back
          </button>
        )}
        <button type="button" className="turn-button" disabled={outcome.kind === "none"} onClick={press}>
          Exchange
        </button>
      </div>
    </main>
  );
}
