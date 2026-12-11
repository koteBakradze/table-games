// The phone screen that shows the one card a PEEK or SPY just revealed, until the player presses Done.

import type { LowFourSeenFace } from "../games/low-four/types";
import { Card } from "./Card";

/** The card looked at, large and face up, and whose it is. Done is the only way on; it passes the turn. */
export function AbilitySeen(props: {
  seen: LowFourSeenFace;
  /** True if the card was one of the player's own. */
  own: boolean;
  /** The owner's name when it was not the player's own card. */
  ownerName: string;
  canDone: boolean;
  onDone: () => void;
}) {
  const { seen, own, ownerName, canDone, onDone } = props;
  const whose = own ? `Your card ${seen.cardIndex + 1}` : `${ownerName}'s card ${seen.cardIndex + 1}`;
  return (
    <main className="hand turn-held">
      <h1 className="turn-title">{whose}</h1>
      <div className="turn-held-card">
        <Card face={seen.face} large label={whose} />
      </div>
      <p className="knock-line">Remember it. It goes back face down.</p>
      <div className="turn-buttons">
        <button type="button" className="turn-button" disabled={!canDone} onClick={onDone}>
          Done
        </button>
      </div>
    </main>
  );
}
