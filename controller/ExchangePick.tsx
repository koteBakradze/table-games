// The first screen of an exchange on the phone: the held card small and face up, the player's own
// cards enlarged, any number of them marked, then Exchange to go on to choosing the place.

import type { LowFourAction, LowFourHeldFace, LowFourPlayerView } from "../games/low-four/types";
import { Card } from "./Card";
import { pickGridClass } from "./pickGrid";

/** True if the server lists an exchange of exactly these positions (with any place). */
export function canExchangePick(legalActions: LowFourAction[], marked: readonly number[]): boolean {
  return legalActions.some(
    (action) =>
      action.type === "exchange" &&
      action.cardIndexes.length === marked.length &&
      action.cardIndexes.every((position, i) => position === marked[i]),
  );
}

/**
 * Choosing which own cards to exchange. Tapping a card only marks or unmarks it on this phone;
 * nothing is sent here, and the screen never says whether the marked cards match: the player has to
 * remember. `marked` is kept in ascending order by the parent. It decides nothing about the rules.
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
  /** Goes back to the screen before. Client-only; sends nothing. */
  onBack: () => void;
}) {
  const { view, held, legalActions, marked, onToggle, onNext, onBack } = props;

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
      <p className="turn-hint">Tap two or more cards</p>
      <div className="turn-buttons turn-buttons-row">
        <button type="button" className="turn-button turn-button-quiet" onClick={onBack}>
          Back
        </button>
        <button type="button" className="turn-button" disabled={!canExchangePick(legalActions, marked)} onClick={onNext}>
          Exchange
        </button>
      </div>
    </main>
  );
}
