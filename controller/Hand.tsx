// What a player's phone shows in Low Four once the first peek is finished: the
// player's own cards, small and face down, who everyone is waiting for, and who knocked.

import type { LobbyPlayer } from "../shared/messages";
import type { LowFourPlayerView } from "../games/low-four/types";
import { Card } from "./Card";
import { nameOf } from "./names";
import { handCardsClass } from "./pickGrid";

/** The one line under the cards. `yourTurn` is true only when it is this player's turn. */
function describeWait(view: LowFourPlayerView, players: LobbyPlayer[]): { text: string; yourTurn: boolean } {
  const { phase, seat, turn } = view;
  if (phase === "peeking") return { text: "Waiting for the others", yourTurn: false };
  // `Hand` is shown only when it is NOT this player's turn; App.tsx shows `Turn` then.
  if (turn !== null) return { text: `Waiting for ${nameOf(players, turn)}`, yourTurn: false };
  return { text: "Waiting", yourTurn: false };
}

/** The Low Four hand screen: this player's cards as the server's view shows them, and a status line. Display only. */
export function Hand(props: {
  /** This player's private view. */
  view: LowFourPlayerView;
  /** The lobby's players, used only for names. */
  players: LobbyPlayer[];
  /** Who knocked and that these are the final turns, in words, or null while nobody has knocked. */
  notice: string | null;
}) {
  const { view, players, notice } = props;
  const wait = describeWait(view, players);

  return (
    <main className="hand">
      <div className={handCardsClass(view.hand.length)}>
        {view.hand.map((slot, i) => (
          <Card key={i} face={slot} label={`Card ${i + 1} of ${view.hand.length}`} />
        ))}
      </div>
      <p className={wait.yourTurn ? "hand-message hand-message-turn" : "hand-message"} role="status">
        {wait.text}
      </p>
      {view.heldFace !== null && view.turn !== null && view.turn !== view.seat ? (
        <div className="hand-held-public">
          <p>{nameOf(players, view.turn)} took</p>
          <Card face={view.heldFace} label="The discard card they are holding" />
        </div>
      ) : null}
      {notice === null ? null : <p className="knock-line">{notice}</p>}
    </main>
  );
}
