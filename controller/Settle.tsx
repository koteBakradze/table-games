// The wrapper every phone turn screen sits in: it ignores a tap arriving too soon after the screen appeared.

import { useState } from "react";
import type { ReactNode } from "react";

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
export function Settle(props: { children: ReactNode }) {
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
