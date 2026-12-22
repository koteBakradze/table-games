import type { GameResult } from "../shared/game";
import type { LobbyPlayer } from "../shared/messages";
import type { LowFourHostView } from "../games/low-four/types";
import { Card } from "./Card";
import { Hands } from "./Hands";
import { MoveLine } from "./MoveLine";
import { roundEndWords } from "./roundEndWords";
import { Scores } from "./Scores";
import type { ScoreRow } from "./Scores";
import { nameOf } from "./names";
import { winnersLine } from "./winnersLine";

/** The outline shown where a pile has no cards. */
function EmptyPile() {
  return <div className="pile-empty" role="img" aria-label="Empty pile" />;
}

/**
 * The big shared screen once a Low Four game has started: the round counter, the draw and discard
 * piles, the Held slot (whether the turn player is holding a card, always face
 * down, except a card taken from the discard pile, which is shown face up), the last move in words, every player's hand, who is still peeking, who
 * knocked, and the totals, with the round scores beside them in the reveal.
 * Once the game is over (a total above 100) the final reveal names the winner or winners, lists everyone
 * from first place to last, and offers Play again.
 * The only card values it ever shows are the top of the discard pile, a held card taken from the
 * discard pile, cards lying face up in a hand (a wrong exchange, or a card put in from the discard
 * pile) and, in the reveal, the hands.
 */
export function Table(props: {
  /** The public table view from the server. */
  view: LowFourHostView;
  /** The result once the game is over, or null while it runs. */
  result: GameResult | null;
  /** The lobby's players, used only for names and the away mark. */
  players: LobbyPlayer[];
  /** Starts a new game with the same players; offered on the final reveal only. */
  onPlayAgain: () => void;
  /** Takes the room back to the lobby to change who is seated; offered on the final reveal only. */
  onChangePlayers: () => void;
}) {
  const { view, result, players, onPlayAgain, onChangePlayers } = props;
  const peeking = view.phase === "peeking";
  // The final reveal: the only place Play again is offered.
  const gameOver = result !== null && view.phase === "reveal";

  // After a knock the heading itself is the final-turns notice, so no line is added to the table.
  const turnWords =
    view.turn === null
      ? "Low Four"
      : view.knocker === null
        ? `${nameOf(players, view.turn)}'s turn`
        : `Final turns: ${nameOf(players, view.turn)}'s turn`;
  const revealWords = result === null ? "Round over" : "Game over";
  const status = peeking ? `Look at ${view.peekCount} of your cards` : view.phase === "reveal" ? revealWords : turnWords;

  const rows: ScoreRow[] = view.players.map((hand) => ({
    seat: hand.seat,
    name: nameOf(players, hand.seat),
    total: hand.score,
    round: view.roundScores?.[hand.seat] ?? null,
    winner: result?.winners.includes(hand.seat) ?? false,
    place: view.ranking === null ? null : view.ranking.indexOf(hand.seat) + 1,
    last: view.ranking !== null && view.ranking[view.ranking.length - 1] === hand.seat,
  }));
  // Once the game is over the rows are shown in final order, best first and the loser last.
  const shown = view.ranking === null ? rows : view.ranking.flatMap((seat) => rows.filter((row) => row.seat === seat));

  return (
    <main className="table">
      <header className="table-top">
        <p className="table-round">
          Round {view.round}
        </p>
        <h1 className="table-status">{status}</h1>
        {result === null ? null : (
          <div className="table-end">
            <p className="table-winners" role="status">
              {winnersLine(result, players)}
            </p>
            {gameOver ? (
              <div className="game-over-actions">
                <button className="start-button play-again-button" type="button" onClick={onPlayAgain}>
                  Play again
                </button>
                <button className="start-button change-players-button" type="button" onClick={onChangePlayers}>
                  Change players
                </button>
              </div>
            ) : null}
          </div>
        )}
        <MoveLine move={view.lastMove} players={players} instead={roundEndWords(view, players)} />
      </header>

      <section className="table-piles table-piles-three" aria-label="Draw, discard and held">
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
        {/* Kept in place during the first peek, so the piles do not move when play starts. */}
        <div className={peeking ? "pile pile-held pile-held-hidden" : "pile pile-held"} aria-hidden={peeking}>
          <h2 className="pile-title">Held</h2>
          {view.heldFace !== null ? (
            <Card face={view.heldFace} />
          ) : view.holding !== null ? (
            <Card face={null} />
          ) : (
            <div className="held-none" role="img" aria-label="No card held" />
          )}
        </div>
      </section>

      <Hands view={view} players={players} />

      <Scores rows={shown} turn={view.turn} />
    </main>
  );
}
