// The parent of the phone's Low Four turn screens: it shows exactly one of the start
// of the turn, the knock confirmation, the drawn card, or the card picker, inside one plain wrapper
// element that ignores a tap arriving too soon after the screen appeared.

import { useState } from "react";
import type { ReactNode } from "react";
import type { LowFourAction, LowFourPlayerView } from "../games/low-four/types";
import { TurnStart } from "./TurnStart";
import { KnockConfirm } from "./KnockConfirm";
import { HeldCard } from "./HeldCard";
import { Replace } from "./Replace";

/**
 * How long, in milliseconds, a turn screen ignores taps after it appears. The second tap
 * of a double tap comes within about 300, while a player who means a tap has to see the
 * new screen first and takes longer.
 */
const SETTLE_MS = 400;

/**
 * Wraps one turn screen. A click that arrives less than `SETTLE_MS` after the wrapper
 * appeared is stopped in the capture phase, on the way down, so it never reaches the
 * `onClick` of any button or card inside. That covers every control of the screen that
 * acts in an `onClick`, including any added later, whether the click comes from touch,
 * mouse or keyboard. The click's default action is not prevented, so a control that
 * worked through it instead (a link, a form's submit button) would not be covered.
 * During that time a control looks as usual and simply does not react.
 * Nothing is ever sent or delayed by it: there is no timer, only the time the wrapper
 * mounted compared with the time of each click.
 */
function Settle(props: { children: ReactNode }) {
  // Taken once, when the wrapper mounts. A new view for the same screen does not change it.
  const [shownAt] = useState(() => performance.now());

  return (
    <div
      onClickCapture={(event) => {
        if (performance.now() - shownAt < SETTLE_MS) event.stopPropagation();
      }}
    >
      {props.children}
    </div>
  );
}

/**
 * This player's own Low Four turn on the phone. It decides nothing about the rules and
 * sends nothing itself: it picks a screen from the card the server says this player
 * holds, and the screens enable their own controls from the legal actions. The held
 * card lives in the view, not here, so a refresh mid-turn brings the same card back.
 */
export function Turn(props: {
  /** This player's private view. */
  view: LowFourPlayerView;
  /** What the server says this player may do right now. */
  legalActions: LowFourAction[];
  /** Sends an action to the server. */
  act: (action: LowFourAction) => void;
  /** Who knocked and that this is the final turn, in words, or null while nobody has knocked. */
  notice: string | null;
}) {
  const { view, legalActions, act, notice } = props;

  // True once the player has pressed Swap on a drawn card. Client-only and never sent.
  // No effect resets it. That relies on the parent showing this component only to the
  // player whose turn it is: it is then unmounted every time the turn passes, and the
  // player's next turn starts with `choosing` false.
  const [choosing, setChoosing] = useState(false);

  // True once the player has pressed Knock and not yet confirmed or backed out. Client-only
  // and never sent, and reset the same way as `choosing`: by this component being unmounted.
  const [confirmingKnock, setConfirmingKnock] = useState(false);

  const held = view.held;

  // Both flags only mean something at one point of the turn: `choosing` while a card is held,
  // `confirmingKnock` while none is. Where they do not belong they are cleared, in case a page
  // frozen in the background handled several views at once and this component was never
  // unmounted between two turns of the same player.
  if (held === null && choosing) setChoosing(false);
  if (held !== null && confirmingKnock) setConfirmingKnock(false);

  // Each screen sits in a `Settle` wrapper with its own key, so whenever the screen
  // changes React unmounts the old wrapper with its screen and mounts a new one: the new
  // screen starts fresh and its `SETTLE_MS` start again. A card can only be taken on
  // `TurnStart`, so while this component stays mounted `TurnStart` or `HeldCard` always
  // comes between two showings of `Replace`; a refresh or a lost connection unmounts
  // this component and every screen with it. Either way `Replace` always starts with no
  // card marked. That is what keeps "a single stray tap can never swap a card" true. It
  // is also why the two `Replace` returns may share the key "pick": one never follows
  // the other directly, so the shared key never carries a wrapper or a marked card over
  // from one to the other.

  // Holding nothing and Knock pressed: the confirmation. It has its own `Settle`, so the
  // second tap of a double tap on Knock cannot land on "Yes, knock".
  if (held === null && confirmingKnock) {
    return (
      <Settle key="knock">
        <KnockConfirm
          canKnock={legalActions.some((action) => action.type === "knock")}
          onConfirm={() => act({ type: "knock" })}
          onBack={() => setConfirmingKnock(false)}
        />
      </Settle>
    );
  }

  // Holding nothing: draw a card, take the top of the discard pile, or knock.
  if (held === null) {
    return (
      <Settle key="start">
        <TurnStart
          view={view}
          legalActions={legalActions}
          act={act}
          notice={notice}
          onKnock={() => setConfirmingKnock(true)}
        />
      </Settle>
    );
  }

  // A card taken from the discard pile must be swapped in, so there is no way back.
  if (held.from === "discard") {
    return (
      <Settle key="pick">
        <Replace view={view} held={held} legalActions={legalActions} act={act} />
      </Settle>
    );
  }

  // A card from the draw pile: Swap or Discard first, then the picker with a Back button.
  if (choosing) {
    return (
      <Settle key="pick">
        <Replace view={view} held={held} legalActions={legalActions} act={act} onBack={() => setChoosing(false)} />
      </Settle>
    );
  }
  return (
    <Settle key="held">
      <HeldCard view={view} held={held} legalActions={legalActions} act={act} onSwap={() => setChoosing(true)} />
    </Settle>
  );
}
