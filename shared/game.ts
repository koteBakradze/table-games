/**
 * The game module interface: the contract every game under `games/` implements
 * and the server's generic game loop consumes.
 *
 * Types only. This file has no runtime code and imports nothing.
 */

/** A player's position at the table, zero based, in join order. */
export type Seat = number;

/** Source of randomness handed to a game. Returns a float in [0, 1), like Math.random. */
export type Rng = () => number;

/**
 * Returned once a game is over.
 *
 * `scores[seat]` is that seat's final score. `scores` has exactly one entry per seat.
 * `winners` lists the winning seats (more than one on a tie).
 *
 * Consumers must use `winners` to decide who won and must not infer it from `scores`: in some
 * games a lower score is better.
 */
export type GameResult = {
  readonly scores: readonly number[];
  readonly winners: readonly Seat[];
};

/**
 * One game, as the server sees it.
 *
 * Contract for every implementation:
 * - All functions are pure: no network, no UI, no timers, no I/O. They never
 *   mutate the state passed in. Randomness comes only from the `rng` argument.
 * - `State`, `Action`, `PlayerView` and `HostView` are plain JSON-serialisable
 *   data.
 * - `playerView` and `hostView` are the only way game state reaches a client,
 *   so hidden information must never appear in their return values, not even
 *   in a field the UI ignores.
 *
 * DO NOT convert the functions below to function-typed properties
 * (`setup: (...) => State`). They are declared with method syntax on purpose:
 * method parameters are checked bivariantly, which keeps a concrete
 * `GameModule<SomeState, ...>` assignable to `AnyGameModule` under
 * `strictFunctionTypes`. Property syntax would break that assignment.
 */
export interface GameModule<State, Action, PlayerView, HostView> {
  /** Stable id used in messages, e.g. a lowercase word. */
  readonly id: string;

  /** Display name shown to people. */
  readonly name: string;

  /** Fewest players the game can be started with. */
  readonly minPlayers: number;

  /** Most players the game can be started with. */
  readonly maxPlayers: number;

  /**
   * Builds the starting state for `playerCount` players, seated 0 to
   * `playerCount - 1`. Pure: all randomness (shuffling, dealing) comes from
   * `rng`.
   *
   * Precondition: `playerCount` must be between `minPlayers` and `maxPlayers`
   * inclusive. `setup` may throw otherwise.
   */
  setup(playerCount: number, rng: Rng): State;

  /**
   * Returns every action `seat` may take right now, or an empty array if it
   * may take none. Returns an empty array for every seat once `result` is
   * non-null. Pure; does not mutate `state`.
   *
   * The server accepts a client's action only if it is deeply equal to one of
   * the actions returned here.
   */
  legalActions(state: State, seat: Seat): Action[];

  /**
   * Returns the new state after `seat` takes `action`. Pure: never mutates
   * `state`, always returns a new state; any randomness comes from `rng`.
   *
   * `action` is deeply equal to one that `legalActions(state, seat)` returns
   * for the same state (not necessarily the same object). `apply` may throw if
   * it is not.
   */
  apply(state: State, seat: Seat, action: Action, rng: Rng): State;

  /**
   * Returns only what `seat` is allowed to see. Whatever this returns is what
   * that seat's client receives, unmodified, and the full state is never sent,
   * so it must contain no hidden information that seat may not know. Pure; does
   * not mutate `state`.
   */
  playerView(state: State, seat: Seat): PlayerView;

  /**
   * Returns only what the shared big screen may show. Everyone in the room can
   * see it, so it must contain no information hidden from any player. Pure;
   * does not mutate `state`.
   */
  hostView(state: State): HostView;

  /**
   * Returns the final result once the game is over, or `null` while it is
   * still running. Pure; does not mutate `state`.
   */
  result(state: State): GameResult | null;
}

/** A module whose concrete types the server does not know. */
export type AnyGameModule = GameModule<unknown, unknown, unknown, unknown>;
