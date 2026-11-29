import type { AnyGameModule } from "../shared/game";

// This is where games are registered: import the module and add it to this array.
const modules: AnyGameModule[] = [];

/** Every game the server can run, keyed by `GameModule.id`. Add one line per game. */
export const games: ReadonlyMap<string, AnyGameModule> = new Map(
  modules.map((module): [string, AnyGameModule] => [module.id, module]),
);

/** The module for a game id, or undefined if no such game is registered. */
export function getGame(gameId: string): AnyGameModule | undefined {
  return games.get(gameId);
}
