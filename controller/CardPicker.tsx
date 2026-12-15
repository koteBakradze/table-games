// A phone screen that asks the player to pick one card position out of a hand, then confirm.

import { useState } from "react";
import type { LowFourSlot } from "../games/low-four/types";
import { Card } from "./Card";
import { pickGridClass } from "./pickGrid";

/**
 * Large cards to mark one of, a confirm button and an optional Back. A card lying face up shows its face;
 * the others are face down. Picking sends nothing: only the confirm button calls `onConfirm`, with the marked
 * position. The marked position is client-only and starts empty every time this screen appears (the parent gives each
 * stage its own key), so one stray tap can never confirm anything.
 */
export function CardPicker(props: {
  title: string;
  /** The hand picked from, in position order: a face for a card lying face up, null for a card face down. */
  faces: readonly LowFourSlot[];
  /** Positions the server allows; the others are shown but cannot be marked. */
  allowed: readonly number[];
  /** Text of the confirm button. */
  confirmLabel: string;
  onConfirm: (cardIndex: number) => void;
  /** When given, a Back button is shown. Client-only; sends nothing. */
  onBack?: () => void;
}) {
  const { title, faces, allowed, confirmLabel, onConfirm, onBack } = props;
  const [chosen, setChosen] = useState<number | null>(null);

  return (
    <main className="hand turn-replace">
      <h1 className="turn-title">{title}</h1>
      <div className={pickGridClass(faces.length)}>
        {faces.map((face, i) => (
          <Card
            key={i}
            face={face}
            large
            selected={chosen === i}
            onTap={() => setChosen(i)}
            disabled={!allowed.includes(i)}
            label={`Card ${i + 1} of ${faces.length}`}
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
