// The second screen of an exchange on the phone: the hand without the marked cards, and a gap where
// the held card goes. Tapping a cell marks where it goes; Place card sends the exchange.

import type { LowFourAction, LowFourHeldFace, LowFourPlayerView } from "../games/low-four/types";
import { Card } from "./Card";
import { pickGridClass } from "./pickGrid";

/**
 * Choosing where the held card goes in the shrunken hand. The cells are the places of the hand
 * after the exchange, one more than the cards left. Until a place is marked the left cards fill the
 * first cells and the last cell is the open gap; marking a cell shows the held card there and the
 * left cards in order round it. Nothing is sent until Place card, and the screen is the same whether
 * the marked cards match or not. It decides nothing about the rules: Place card is enabled only
 * when the server lists exactly this exchange.
 */
export function ExchangePlace(props: {
  /** This player's private view. */
  view: LowFourPlayerView;
  /** The card this player holds. */
  held: LowFourHeldFace;
  /** The positions marked for the exchange, ascending. */
  marked: readonly number[];
  /** What the server says this player may do right now. */
  legalActions: LowFourAction[];
  /** The place marked for the held card, or null while none is. */
  place: number | null;
  /** Marks a place. Client-only. */
  onPlace: (placeIndex: number) => void;
  /** Sends an action to the server. */
  act: (action: LowFourAction) => void;
  /** Goes back to marking cards. Client-only; sends nothing. */
  onBack: () => void;
}) {
  const { view, held, marked, legalActions, place, onPlace, act, onBack } = props;

  // The cards left in the hand, in order, with their faces as the view shows them.
  const left = view.hand.filter((_, i) => !marked.includes(i));
  const cells = left.length + 1;

  const canSend =
    place !== null &&
    legalActions.some(
      (action) =>
        action.type === "exchange" &&
        action.placeIndex === place &&
        action.cardIndexes.length === marked.length &&
        action.cardIndexes.every((position, i) => position === marked[i]),
    );

  return (
    <main className="hand turn-replace turn-exchange">
      <h1 className="turn-title">Where does the card go?</h1>
      <div className={pickGridClass(cells)}>
        {Array.from({ length: cells }, (_, cell) => {
          if (cell === place) {
            return <Card key={cell} face={held.face} large selected onTap={() => onPlace(cell)} label={`Place ${cell + 1} of ${cells}, your card`} />;
          }
          // Cards before the chosen place keep their cell; the ones after it move one along.
          const leftIndex = place === null || cell < place ? cell : cell - 1;
          const card = left[leftIndex];
          if (leftIndex >= left.length) {
            return (
              <button key={cell} type="button" className="card card-large card-gap" onClick={() => onPlace(cell)} aria-label={`Place ${cell + 1} of ${cells}, empty`}>
                +
              </button>
            );
          }
          return <Card key={cell} face={card ?? null} large onTap={() => onPlace(cell)} label={`Place ${cell + 1} of ${cells}`} />;
        })}
      </div>
      <p className="turn-hint">Tap the place for your card</p>
      <div className="turn-buttons turn-buttons-row">
        <button type="button" className="turn-button turn-button-quiet" onClick={onBack}>
          Back
        </button>
        <button type="button" className="turn-button" disabled={!canSend} onClick={() => place !== null && act({ type: "exchange", cardIndexes: [...marked], placeIndex: place })}>
          Place card
        </button>
      </div>
    </main>
  );
}
