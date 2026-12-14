// A phone screen that asks the player to pick one card position out of a hand, then confirm.

import { useState } from "react";
import { Card } from "./Card";
import { pickGridClass } from "./pickGrid";

/**
 * Large face-down cards (as many as the hand has) to mark one of, a confirm button and an optional Back. Picking
 * sends nothing: only the confirm button calls `onConfirm`, with the marked position. The marked
 * position is client-only and starts empty every time this screen appears (the parent gives each
 * stage its own key), so one stray tap can never confirm anything.
 */
export function CardPicker(props: {
  title: string;
  /** How many cards are in the hand being picked from. */
  size: number;
  /** Positions the server allows; the others are shown but cannot be marked. */
  allowed: readonly number[];
  /** Text of the confirm button. */
  confirmLabel: string;
  onConfirm: (cardIndex: number) => void;
  /** When given, a Back button is shown. Client-only; sends nothing. */
  onBack?: () => void;
}) {
  const { title, size, allowed, confirmLabel, onConfirm, onBack } = props;
  const [chosen, setChosen] = useState<number | null>(null);
  const cards = Array.from({ length: size }, (_, i) => i);

  return (
    <main className="hand turn-replace">
      <h1 className="turn-title">{title}</h1>
      <div className={pickGridClass(size)}>
        {cards.map((i) => (
          <Card
            key={i}
            face={null}
            large
            selected={chosen === i}
            onTap={() => setChosen(i)}
            disabled={!allowed.includes(i)}
            label={`Card ${i + 1} of ${size}`}
          />
        ))}
      </div>
      <div className={onBack === undefined ? "turn-buttons" : "turn-buttons turn-buttons-row"}>
        {onBack !== undefined && (
          <button type="button" className="turn-button turn-button-quiet" onClick={() => onBack()}>
            Back
          </button>
        )}
        <button
          type="button"
          className="turn-button"
          disabled={chosen === null || !allowed.includes(chosen)}
          onClick={() => chosen !== null && onConfirm(chosen)}
        >
          {confirmLabel}
        </button>
      </div>
    </main>
  );
}
