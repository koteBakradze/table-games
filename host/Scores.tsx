import type { Seat } from "../shared/game";

export type ScoreRow = { seat: Seat; name: string; score: number };

/** The score list on the big screen: each player's name and running score, marking whose turn it is. */
export function Scores(props: {
  /** One row per player, in seat order. */
  rows: ScoreRow[];
  /** The seat whose turn it is, or null when nobody's turn is shown. */
  turn: Seat | null;
}) {
  return (
    <section className="scores" aria-label="Scores">
      <h2 className="scores-title">Scores</h2>
      <ol className="score-list">
        {props.rows.map((row) => {
          const isTurn = row.seat === props.turn;
          return (
            <li
              key={row.seat}
              className={isTurn ? "score-row score-row-turn" : "score-row"}
              aria-current={isTurn ? "true" : undefined}
            >
              <span className="score-name">{row.name}</span>
              {isTurn ? <span className="score-turn">Turn</span> : null}
              <span className="score-value">{row.score}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
