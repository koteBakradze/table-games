// What a player's phone shows in Low Four once the first peek is finished: the
// player's own cards, small and face down, who everyone is waiting for, and who knocked.

import type { LobbyPlayer } from "../shared/messages";
import type { LowFourPlayerView } from "../games/low-four/types";
import { Card } from "./Card";
import { nameOf } from "./names";

/** The one line under the cards. `yourTurn` is true only when it is this player's turn. */
function describeWait(view: LowFourPlayerView, players: LobbyPlayer[]): { text: string; yourTurn: boolean } {
  const { phase, seat, turn } = view;
  if (phase === "peeking") return { text: "Waiting for the others", yourTurn: false };
  if (turn === seat) return { text: "Your turn", yourTurn: true };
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
      <div className="hand-cards">
        {view.hand.map((slot, i) => (
          <Card key={i} face={slot} label={`Card ${i + 1} of ${view.hand.length}`} />
        ))}
      </div>
      <p className={wait.yourTurn ? "hand-message hand-message-turn" : "hand-message"} role="status">
        {wait.text}
      </p>
      {notice === null ? null : <p className="knock-line">{notice}</p>}
    </main>
  );
}
