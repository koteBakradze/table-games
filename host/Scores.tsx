import type { Seat } from "../shared/game";
import type { LowFourRoundScore } from "../games/low-four/types";

export type ScoreRow = {
  seat: Seat;
  name: string;
  /** The player's total. */
  total: number;
  /** The player's round score, shown in the reveal only; null otherwise. */
  round: LowFourRoundScore | null;
  /** True once the game is over if this player is a winner. */
  winner: boolean;
  /** The final place, 1 for the lowest total, once the game is over; null while it runs. */
  place: number | null;
  /** True once the game is over for the player with the highest total, who loses. */
  last: boolean;
};

/** One round score: the points added this round, with a mark when the knock penalty doubled them. */
function RoundScore(props: { round: LowFourRoundScore }) {
  const { round } = props;
  return (
    <span
      className="score-round"
      aria-label={`Round ${round.points}${round.doubled ? ", doubled" : ""}${round.dropped ? ", exactly 100, dropped to 50" : ""}`}
    >
      +{round.points}
      {round.doubled ? <span className="score-doubled">×2</span> : null}
      {round.dropped ? <span className="score-dropped">100 → 50</span> : null}
    </span>
  );
}

/**
 * The totals on the big screen: each player's name and total, marking whose turn it is.
 * In the reveal each total has that round's score beside it, marked when it was doubled.
 * Once the game is over the rows are numbered by place, the winners' rows are marked and the last one says it lost.
 */
export function Scores(props: {
  /** One row per player, in seat order. */
  rows: ScoreRow[];
  /** The seat whose turn it is, or null when nobody's turn is shown. */
  turn: Seat | null;
}) {
  return (
    <section className="scores" aria-label="Totals">
      <h2 className="scores-title">Totals</h2>
      <ol className="score-list">
        {props.rows.map((row) => {
          const isTurn = row.seat === props.turn;
          return (
            <li
              key={row.seat}
              className={["score-row", isTurn && "score-row-turn", row.place !== null && "score-row-final"]
                .filter((name): name is string => typeof name === "string")
                .join(" ")}
              aria-current={isTurn ? "true" : undefined}
            >
              {row.place === null ? null : <span className="score-place">{row.place}.</span>}
              <span className="score-name">{row.name}</span>
              {isTurn ? <span className="score-turn">Turn</span> : null}
              {row.winner ? <span className="score-winner">Winner</span> : null}
              {row.last ? <span className="score-loser">Lost</span> : null}
              {row.round !== null ? <RoundScore round={row.round} /> : null}
              <span className="score-value">{row.total}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
