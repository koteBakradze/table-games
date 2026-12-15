// The phone screen for the reveal: the round is over and the player's own hand lies face up.
// After the last round it is also the end of the game and says who won.

import { useState } from "react";
import type { LowFourAction, LowFourPlayerView } from "../games/low-four/types";
import { Card } from "./Card";
import { handCardsClass } from "./pickGrid";

/**
 * The reveal on the phone. It shows this player's own hand as the view's `revealedHand` holds
 * it, their round score and their total; the other hands and scores are on the big screen. Any
 * player may press "Next round" to deal the next round for the whole table. Once the game is over
 * it says who won instead. It decides nothing about the rules: the button is shown only when the
 * server lists that action, so the final reveal has none.
 */
export function Reveal(props: {
  /** This player's private view. */
  view: LowFourPlayerView;
  /** What the server says this player may do right now. */
  legalActions: LowFourAction[];
  /** Sends an action to the server. */
  act: (action: LowFourAction) => void;
  /** Who knocked, in words, or null. */
  notice: string | null;
  /** Who won, in words, once the game is over; null while it runs. */
  result: string | null;
}) {
  const { view, legalActions, act, notice, result } = props;
  // `revealedHand` is always present in the reveal; the face-down hand is only a safe fallback.
  const cards = view.revealedHand ?? view.hand;
  const total = view.players[view.seat]?.score ?? 0;
  const place = view.ranking === null ? null : view.ranking.indexOf(view.seat) + 1;
  const round = view.roundScore;
  const canMoveOn = legalActions.some((action) => action.type === "nextRound");
  // The view the press was made on. Once a press is made the button is replaced by a note, until the view
  // changes (the next round's deal, or any new view): a second press from this phone is never sent.
  const [pressedOn, setPressedOn] = useState<LowFourPlayerView | null>(null);
  const starting = pressedOn !== null && pressedOn === view;

  // The hand is one row of four, as during play, so the button fits under it on a short phone.
  return (
    <main className="peek">
      <h1 className="peek-title">{result === null ? `Round ${view.round} over` : "Game over"}</h1>
      <p className="peek-hint" role="status">
        {notice === null ? "Your cards" : `${notice}. Your cards:`}
      </p>
      <div className={handCardsClass(cards.length)}>
        {cards.map((face, i) => (
          <Card key={i} face={face} label={`Card ${i + 1} of ${cards.length}`} />
        ))}
      </div>
      {round !== null ? (
        <p className="reveal-score">
          Round score {round.points}
          {round.doubled ? <span className="reveal-doubled"> (doubled for the knock)</span> : null}
        </p>
      ) : null}
      {round?.dropped ? <p className="reveal-dropped">Exactly 100: your total dropped to 50. This happens once per game.</p> : null}
      <p className="reveal-total">
        Total {total}
        {place === null ? null : ` · ${place}${place === 1 ? "st" : place === 2 ? "nd" : place === 3 ? "rd" : "th"} place${view.ranking?.length === place ? " (last)" : ""}`}
      </p>
      {result === null ? null : (
        <p className="reveal-result" role="status">
          {result}
        </p>
      )}
      {canMoveOn ? (
        starting ? (
          <p className="reveal-starting" role="status">
            Starting the next round…
          </p>
        ) : (
          <button
            className="reveal-next"
            type="button"
            onClick={() => {
              setPressedOn(view);
              act({ type: "nextRound" });
            }}
          >
            Next round
          </button>
        )
      ) : null}
    </main>
  );
}
