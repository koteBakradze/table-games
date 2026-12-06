import type { LobbyPlayer } from "../shared/messages";
import type { LowFourHostView } from "../games/low-four/types";
import { Card } from "./Card";
import { Hands } from "./Hands";
import { MoveLine } from "./MoveLine";
import { Scores } from "./Scores";
import type { ScoreRow } from "./Scores";
import { nameOf } from "./names";

/** The outline shown where a pile has no cards. */
function EmptyPile() {
  return <div className="pile-empty" role="img" aria-label="Empty pile" />;
}

/**
 * The big shared screen once a Low Four game has started: the round counter, the draw and discard
 * piles, the Held slot (whether the turn player is holding a card, always face
 * down), the last move in words, every player's hand, who is still peeking, who
 * knocked, and the totals, with the round scores beside them in the reveal.
 * The only card values it ever shows are the top of the discard pile and, in the
 * reveal, the hands.
 */
export function Table(props: {
  /** The public table view from the server. */
  view: LowFourHostView;
  /** The lobby's players, used only for names and the away mark. */
  players: LobbyPlayer[];
}) {
  const { view, players } = props;
  const peeking = view.phase === "peeking";

  // After a knock the heading itself is the final-turns notice, so no line is added to the table.
  const turnWords =
    view.turn === null
      ? "Low Four"
      : view.knocker === null
        ? `${nameOf(players, view.turn)}'s turn`
        : `Final turns: ${nameOf(players, view.turn)}'s turn`;
  const status = peeking ? "Look at two of your cards" : view.phase === "reveal" ? "Round over" : turnWords;

  const rows: ScoreRow[] = view.players.map((hand) => ({
    seat: hand.seat,
    name: nameOf(players, hand.seat),
    total: hand.score,
    round: view.roundScores?.[hand.seat] ?? null,
  }));

  return (
    <main className="table">
      <header className="table-top">
        <p className="table-round">
          Round {view.round} of {view.roundCount}
        </p>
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

      <Hands view={view} players={players} />

      <Scores rows={rows} turn={view.turn} />
    </main>
  );
}
