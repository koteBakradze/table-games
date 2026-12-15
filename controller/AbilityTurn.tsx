// The phone screens for using a card ability: picking the card (and the player) for a PEEK, SPY or
// SWAP, then, for a PEEK or SPY, the card that was looked at. Decides nothing about the rules: the
// choices offered are the ones the server lists as legal.

import { useState } from "react";
import type { Seat } from "../shared/game";
import type { LobbyPlayer } from "../shared/messages";
import type { LowFourAbilityFace, LowFourAction, LowFourPlayerView } from "../games/low-four/types";
import { AbilitySeen } from "./AbilitySeen";
import { CardPicker } from "./CardPicker";
import { PlayerPicker } from "./PlayerPicker";
import { Settle } from "./Settle";
import { nameOf } from "./names";

export function AbilityTurn(props: {
  view: LowFourPlayerView;
  using: LowFourAbilityFace;
  legalActions: LowFourAction[];
  act: (action: LowFourAction) => void;
  players: LobbyPlayer[];
}) {
  const { view, using, legalActions, act, players } = props;
  const name = (seat: Seat) => nameOf(players, seat);

  // Client-only choices; never sent on their own. They reset when this component is unmounted, which
  // happens whenever the ability ends, because the turn then passes.
  const [own, setOwn] = useState<number | null>(null);
  const [target, setTarget] = useState<Seat | null>(null);

  const others = view.players.map((player) => player.seat).filter((seat) => seat !== view.seat);
  // With one other player there is nobody to choose between.
  const only = others.length === 1 ? others[0] ?? null : null;
  const who = target ?? only;
  const chooseWho = who === null;

  const ownAllowed = (type: "abilityPeek" | "abilitySwap") =>
    [...new Set(legalActions.flatMap((a) => (a.type === type ? [a.cardIndex] : [])))];
  const theirAllowed = (seat: Seat) =>
    legalActions.flatMap((a) => (a.type === "abilitySpy" && a.seat === seat ? [a.cardIndex] : a.type === "abilitySwap" && a.seat === seat ? [a.targetIndex] : []));
  // The other player's cards as the table sees them: a face for a card lying face up, null for the rest.
  const shownOf = (seat: Seat) => view.players[seat]?.shown ?? [];
  const backFromCards = only === null ? () => setTarget(null) : undefined;

  if (using.seen !== null) {
    return (
      <Settle key="seen">
        <AbilitySeen
          seen={using.seen}
          own={using.seen.seat === view.seat}
          ownerName={name(using.seen.seat)}
          canDone={legalActions.some((a) => a.type === "doneAbility")}
          onDone={() => act({ type: "doneAbility" })}
        />
      </Settle>
    );
  }

  if (using.ability === "peek") {
    return (
      <Settle key="peek">
        <CardPicker
          title="Look at which of your cards?"
          faces={view.hand}
          allowed={ownAllowed("abilityPeek")}
          confirmLabel="Look"
          onConfirm={(cardIndex) => act({ type: "abilityPeek", cardIndex })}
        />
      </Settle>
    );
  }

  if (using.ability === "spy") {
    if (chooseWho) {
      return (
        <Settle key="spy-who">
          <PlayerPicker title="Spy on whom?" seats={others} nameOf={name} onPick={setTarget} />
        </Settle>
      );
    }
    return (
      <Settle key="spy-card">
        <CardPicker
          title={`Look at which of ${name(who)}'s cards?`}
          faces={shownOf(who)}
          allowed={theirAllowed(who)}
          confirmLabel="Look"
          onConfirm={(cardIndex) => act({ type: "abilitySpy", seat: who, cardIndex })}
          onBack={backFromCards}
        />
      </Settle>
    );
  }

  // SWAP: your card first, then whose, then their card; the swap is blind on both sides.
  if (own === null) {
    return (
      <Settle key="swap-own">
        <CardPicker
          title="Give which of your cards?"
          faces={view.hand}
          allowed={ownAllowed("abilitySwap")}
          confirmLabel="Next"
          onConfirm={setOwn}
        />
      </Settle>
    );
  }
  if (chooseWho) {
    return (
      <Settle key="swap-who">
        <PlayerPicker title="Swap with whom?" seats={others} nameOf={name} onPick={setTarget} onBack={() => setOwn(null)} />
      </Settle>
    );
  }
  return (
    <Settle key="swap-card">
      <CardPicker
        title={`Take which of ${name(who)}'s cards?`}
        faces={shownOf(who)}
        allowed={theirAllowed(who)}
        confirmLabel="Swap"
        onConfirm={(targetIndex) => act({ type: "abilitySwap", cardIndex: own, seat: who, targetIndex })}
        onBack={only === null ? () => setTarget(null) : () => setOwn(null)}
      />
    </Settle>
  );
}
