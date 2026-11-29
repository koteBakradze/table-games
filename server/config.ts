/** Port the server listens on, for HTTP pages and WebSockets alike. */
export const PORT = 3000;

/**
 * Seat limits used for a room whose game id is not in the registry. This lets the lobby be
 * created and joined before any game module exists; pressing Start then fails with "unknownGame".
 */
export const FALLBACK_MIN_PLAYERS = 2;
export const FALLBACK_MAX_PLAYERS = 4;
