// The phone screen that asks a player to confirm a knock, so a stray tap cannot end the round.

/**
 * The second tap of a knock. Nothing has been sent when this screen appears: "Yes, knock"
 * sends the one knock action and "Back" returns to the start of the turn with nothing sent.
 */
export function KnockConfirm(props: {
  /** False if the server no longer lists the knock as a legal action. */
  canKnock: boolean;
  /** Sends the knock. */
  onConfirm: () => void;
  /** Returns to the start of the turn. */
  onBack: () => void;
}) {
  return (
    <main className="hand">
      <h1 className="turn-title">Knock and end the round?</h1>
      <p className="knock-line">This is your whole turn. Everyone else gets one final turn, then all cards are turned over.</p>
      <div className="turn-buttons">
        <button type="button" className="turn-button" disabled={!props.canKnock} onClick={props.onConfirm}>
          Yes, knock
        </button>
        <button type="button" className="turn-button turn-button-quiet" onClick={props.onBack}>
          Back
        </button>
      </div>
    </main>
  );
}
