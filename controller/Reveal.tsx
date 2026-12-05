// The phone screen for the reveal: the round is over and the player's own hand lies face up.

import type { LowFourPlayerView } from "../games/low-four/types";
import { Card } from "./Card";

/**
 * The reveal on the phone. Display only: nothing can be done here yet. It shows this
 * player's own hand as the view's `revealedHand` holds it, their round score and their total;
 * the other hands and scores are on the big screen.
 */
export function Reveal(props: {
  /** This player's private view. */
  view: LowFourPlayerView;
  /** Who knocked, in words, or null. */
  notice: string | null;
}) {
  const { view, notice } = props;
  // `revealedHand` is always present in the reveal; the face-down hand is only a safe fallback.
  const cards = view.revealedHand ?? view.hand;
  const total = view.players[view.seat]?.score ?? 0;
  const round = view.roundScore;

  return (
    <main className="peek">
      <h1 className="peek-title">Round over</h1>
      <p className="peek-hint" role="status">
        {notice === null ? "Your cards" : `${notice}. Your cards:`}
      </p>
      <div className="peek-cards">
        {cards.map((face, i) => (
          <Card key={i} face={face} large label={`Card ${i + 1} of ${cards.length}`} />
        ))}
      </div>
      {round !== null ? (
        <p className="reveal-score">
          Round score {round.points}
          {round.doubled ? <span className="reveal-doubled"> (doubled for the knock)</span> : null}
        </p>
      ) : null}
      <p className="reveal-total">Total {total}</p>
    </main>
  );
}
