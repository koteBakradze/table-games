import type { LobbyPlayer } from "../shared/messages";
import type { LowFourHostView, LowFourPublicPlayer } from "../games/low-four/types";
import { Card } from "./Card";
import { nameOf } from "./names";

/** The line under one hand: the knocker's marker, or during the first peek whether the player is done. */
function HandStatus(props: { view: LowFourHostView; hand: LowFourPublicPlayer }) {
  const { view, hand } = props;
  if (view.knocker === hand.seat) {
    return (
      <p className="table-hand-status">
        <span className="table-hand-knocked">Knocked</span>
      </p>
    );
  }
  if (view.phase !== "peeking") return null;
  return hand.donePeeking ? (
    <p className="table-hand-status table-hand-ready">Ready</p>
  ) : (
    <p className="table-hand-status">Peeking…</p>
  );
}

/** The row of cards of one hand: smaller cards from five on, the smallest from seven, so a big hand fits the screen. */
function handCardsClass(count: number): string {
  if (count > 6) return "table-hand-cards table-hand-lots";
  return count > 4 ? "table-hand-cards table-hand-many" : "table-hand-cards";
}

/**
 * Every player's hand on the big screen, with the turn player outlined and the knocker marked.
 * The cards are face down, except cards lying face up (a wrong exchange, a card from the discard pile) and, in the reveal, when
 * the view holds every hand and they are all shown face up. It shows a card value only when the view holds one.
 */
export function Hands(props: {
  /** The public table view from the server. */
  view: LowFourHostView;
  /** The lobby's players, used only for names and the away mark. */
  players: LobbyPlayer[];
}) {
  const { view, players } = props;

  return (
    <section className="table-hands" aria-label="Hands">
      {view.players.map((hand) => {
        const away = players.some((p) => p.seat === hand.seat && !p.connected);
        const faces = view.revealedHands?.[hand.seat];
        return (
          <div key={hand.seat} className={view.turn === hand.seat ? "table-hand table-hand-turn" : "table-hand"}>
            <h2 className="table-hand-name">
              <span className="table-hand-label">{nameOf(players, hand.seat)}</span>
              {away ? <span className="table-hand-away">(away)</span> : null}
            </h2>
            <div className={handCardsClass(hand.cardCount)}>
              {faces === undefined
                ? hand.shown.map((face, index) => <Card key={index} face={face} />)
                : faces.map((face, index) => <Card key={index} face={face} />)}
            </div>
            <HandStatus view={view} hand={hand} />
          </div>
        );
      })}
    </section>
  );
}
