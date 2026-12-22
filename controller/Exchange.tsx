// The phone's Exchange, the one move for swapping in the held card: choose one or more cards (one is a
// plain swap, sent at once), then for two or more the place of the held card. Each of the two screens
// sits in its own `Settle`, so the second tap of a double tap cannot land on the next screen's button.

import { useState } from "react";
import type { LowFourAction, LowFourHeldFace, LowFourPlayerView } from "../games/low-four/types";
import { ExchangePick } from "./ExchangePick";
import { ExchangePlace } from "./ExchangePlace";
import { Settle } from "./Settle";

/**
 * Holds what the player has marked: the cards (ascending) and, on the second screen, the place. All
 * of it is client-only and never sent until Place card. It is cleared by this component being
 * unmounted, which `Turn` does whenever the player leaves the exchange or the turn passes.
 */
export function Exchange(props: {
  /** This player's private view. */
  view: LowFourPlayerView;
  /** The card this player holds. */
  held: LowFourHeldFace;
  /** What the server says this player may do right now. */
  legalActions: LowFourAction[];
  /** Sends an action to the server. */
  act: (action: LowFourAction) => void;
  /** When given, the pick screen shows Back and it leaves the exchange for the screen before. Client-only; sends nothing. */
  onBack?: () => void;
}) {
  const { view, held, legalActions, act, onBack } = props;
  const [marked, setMarked] = useState<number[]>([]);
  const [choosingPlace, setChoosingPlace] = useState(false);
  const [place, setPlace] = useState<number | null>(null);

  function toggle(cardIndex: number): void {
    setMarked((now) => (now.includes(cardIndex) ? now.filter((i) => i !== cardIndex) : [...now, cardIndex].sort((a, b) => a - b)));
  }

  if (choosingPlace) {
    return (
      <Settle key="place">
        <ExchangePlace
          view={view}
          held={held}
          marked={marked}
          legalActions={legalActions}
          place={place}
          onPlace={setPlace}
          act={act}
          onBack={() => {
            setChoosingPlace(false);
            setPlace(null);
          }}
        />
      </Settle>
    );
  }
  return (
    <Settle key="cards">
      <ExchangePick
        view={view}
        held={held}
        legalActions={legalActions}
        marked={marked}
        onToggle={toggle}
        onNext={() => setChoosingPlace(true)}
        act={act}
        onBack={onBack}
      />
    </Settle>
  );
}
