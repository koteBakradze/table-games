import type { Seat } from "../shared/game";
import type { LobbyPlayer } from "../shared/messages";
import type { LowFourHostView } from "../games/low-four/types";
import { Card } from "./Card";
import { MoveLine } from "./MoveLine";
import { Scores } from "./Scores";
import type { ScoreRow } from "./Scores";

/** The name shown for a seat: the lobby player's name, or a numbered fallback when there is none. */
function nameOf(players: LobbyPlayer[], seat: Seat): string {
  const player = players.find((p) => p.seat === seat);
  return player === undefined ? `Player ${seat + 1}` : player.name;
}

/** The outline shown where a pile has no cards. */
function EmptyPile() {
  return <div className="pile-empty" role="img" aria-label="Empty pile" />;
}

/**
 * The big shared screen once a Low Four game has started: the draw and discard
 * piles, the Held slot (whether the turn player is holding a card, always face
 * down), the last move in words, every player's hand face down, who is still
 * peeking, and the scores.
 * The only card value it ever shows is the top of the discard pile.
 */
export function Table(props: {
  /** The public table view from the server. */
  view: LowFourHostView;
  /** The lobby's players, used only for names and the away mark. */
  players: LobbyPlayer[];
}) {
  const { view, players } = props;
  const peeking = view.phase === "peeking";

  const status = peeking
    ? "Look at two of your cards"
    : view.turn !== null
      ? `${nameOf(players, view.turn)}'s turn`
      : "Low Four";

  const rows: ScoreRow[] = view.players.map((hand) => ({
    seat: hand.seat,
    name: nameOf(players, hand.seat),
    score: hand.score,
  }));

  return (
    <main className="table">
      <header className="table-top">
        <h1 className="table-status">{status}</h1>
        <MoveLine move={view.lastMove} players={players} />
      </header>

      <section className="table-piles table-piles-three" aria-label="Piles">
        <div className="pile pile-draw">
          <h2 className="pile-title">Draw</h2>
          {view.drawCount > 0 ? <Card face={null} /> : <EmptyPile />}
          <p className="pile-count">
            {view.drawCount === 1 ? "1 card" : `${view.drawCount} cards`}
          </p>
        </div>
        <div className="pile pile-discard">
          <h2 className="pile-title">Discard</h2>
          {view.discardTop !== null ? <Card face={view.discardTop} /> : <EmptyPile />}
        </div>
        <div className="pile pile-held">
          <h2 className="pile-title">Held</h2>
          {view.holding !== null ? (
            <Card face={null} />
          ) : (
            <div className="held-none" role="img" aria-label="No card held" />
          )}
        </div>
      </section>

      <section className="table-hands" aria-label="Hands">
        {view.players.map((hand) => {
          const away = players.some((p) => p.seat === hand.seat && !p.connected);
          return (
            <div
              key={hand.seat}
              className={view.turn === hand.seat ? "table-hand table-hand-turn" : "table-hand"}
            >
              <h2 className="table-hand-name">
                {nameOf(players, hand.seat)}
                {away ? " (away)" : null}
              </h2>
              <div className="table-hand-cards">
                {Array.from({ length: hand.cardCount }, (_, index) => (
                  <Card key={index} face={null} />
                ))}
              </div>
              {peeking ? (
                hand.donePeeking ? (
                  <p className="table-hand-status table-hand-ready">Ready</p>
                ) : (
                  <p className="table-hand-status">Peeking…</p>
                )
              ) : null}
            </div>
          );
        })}
      </section>

      <Scores rows={rows} turn={view.turn} />
    </main>
  );
}
