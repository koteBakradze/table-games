// The phone screen for Low Four's first peek: the player's cards enlarged and face
// down, two of them tapped face up, then Done.

import type { LowFourAction, LowFourPlayerView } from "../games/low-four/types";
import { Card } from "./Card";

/** The line under the title, telling the player what to do next. */
function hintFor(peeksLeft: number): string {
  if (peeksLeft === 0) return "Remember them, then press Done";
  if (peeksLeft === 1) return "Tap 1 more card";
  return `Tap ${peeksLeft} cards`;
}

/**
 * Low Four's first peek on the phone. It decides nothing about the rules: a card can
 * be tapped and Done can be pressed only when the server lists that action, and a
 * card turns face up only when the server sends a view that shows its face.
 */
export function Peek(props: {
  /** This player's private view. */
  view: LowFourPlayerView;
  /** What the server says this player may do right now. */
  legalActions: LowFourAction[];
  /** Sends an action to the server. */
  act: (action: LowFourAction) => void;
}) {
  const { view, legalActions, act } = props;

  const canDone = legalActions.some((action) => action.type === "donePeeking");

  function canPeek(cardIndex: number): boolean {
    return legalActions.some((action) => action.type === "peek" && action.cardIndex === cardIndex);
  }

  return (
    <main className="peek">
      <h1 className="peek-title">Look at {view.peekCount} of your cards</h1>
      <p className="peek-hint" role="status">
        {hintFor(view.peeksLeft)}
      </p>
      <div className="peek-cards">
        {view.hand.map((slot, i) => {
          const label = `Card ${i + 1} of ${view.hand.length}`;
          if (slot !== null) return <Card key={i} face={slot} large label={label} />;
          return (
            <Card
              key={i}
              face={slot}
              large
              label={label}
              onTap={() => act({ type: "peek", cardIndex: i })}
              disabled={!canPeek(i)}
            />
          );
        })}
      </div>
      <button className="peek-done" type="button" disabled={!canDone} onClick={() => act({ type: "donePeeking" })}>
        Done
      </button>
    </main>
  );
}
