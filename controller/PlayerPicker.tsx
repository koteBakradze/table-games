// A phone screen that asks the player to pick one other player, for SPY and SWAP.

import type { Seat } from "../shared/game";

/** One button per player in `seats`. Choosing is client-only: nothing is sent until the card is chosen too. */
export function PlayerPicker(props: {
  title: string;
  seats: readonly Seat[];
  nameOf: (seat: Seat) => string;
  onPick: (seat: Seat) => void;
  onBack?: () => void;
}) {
  const { title, seats, nameOf, onPick, onBack } = props;
  return (
    <main className="hand">
      <h1 className="turn-title">{title}</h1>
      <div className="turn-buttons">
        {seats.map((seat) => (
          <button key={seat} type="button" className="turn-button" onClick={() => onPick(seat)}>
            {nameOf(seat)}
          </button>
        ))}
        {onBack === undefined ? null : (
          <button type="button" className="turn-button turn-button-quiet" onClick={() => onBack()}>
            Back
          </button>
        )}
      </div>
    </main>
  );
}
