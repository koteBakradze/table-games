import type { CaboCardFace } from "../games/cabo/types";

/** `face` null means the card is face down. */
export function Card(props: { face: CaboCardFace | null }) {
  const { face } = props;

  if (face === null) {
    return (
      <div className="card card-down" role="img" aria-label="Face-down card" />
    );
  }

  const label =
    face.ability === null
      ? `Card ${face.value}`
      : `Card ${face.value}, ${face.ability}`;

  return (
    <div className="card card-up" role="img" aria-label={label}>
      <span className="card-value">{face.value}</span>
      {face.ability !== null && (
        <span className="card-ability">{face.ability}</span>
      )}
    </div>
  );
}
