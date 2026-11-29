import type { LowFourCardFace } from "../games/low-four/types";

/** The spoken face text, such as "7, peek" or "3", or null for a face-down card. */
function describeFace(face: LowFourCardFace | null): string | null {
  if (face === null) return null;
  return face.ability === null ? `${face.value}` : `${face.value}, ${face.ability}`;
}

/** One playing card on the phone: face down or face up, small or large, optionally tappable. */
export function Card(props: {
  /** null means the card is face down. */
  face: LowFourCardFace | null;
  /** Large cards are used when the player has to pick one. Default false. */
  large?: boolean;
  /** Highlights the card as currently chosen. Default false. */
  selected?: boolean;
  /** When given, the card is a button and calls this when tapped (unless `disabled`). */
  onTap?: () => void;
  /** Shows the card as a button that cannot be tapped right now. Default false. */
  disabled?: boolean;
  /** Spoken position, e.g. "Card 2 of 4". Used as the start of the accessible label. */
  label?: string;
}) {
  const { face, large = false, selected = false, onTap, disabled = false, label } = props;

  const className = ["card", face === null ? "card-down" : "card-up", large && "card-large", selected && "card-selected"]
    .filter((name): name is string => typeof name === "string")
    .join(" ");

  const spoken = describeFace(face);
  const ariaLabel =
    label === undefined
      ? spoken === null ? "Face-down card" : `Card ${spoken}`
      : `${label}, ${spoken ?? "face down"}`;

  const contents = face === null ? null : (
    <>
      <span className="card-value">{face.value}</span>
      {face.ability !== null && <span className="card-ability">{face.ability}</span>}
    </>
  );

  if (onTap !== undefined) {
    return (
      <button type="button" className={className} onClick={onTap} disabled={disabled} aria-pressed={props.selected === undefined ? undefined : selected} aria-label={ariaLabel}>
        {contents}
      </button>
    );
  }
  return <div className={className} role="img" aria-label={ariaLabel}>{contents}</div>;
}
