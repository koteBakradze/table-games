// The phone's stable identity: a random token kept in localStorage so the server can give the
// phone its old seat back after a refresh or a locked screen.

import type { PlayerToken } from "../shared/messages";

const STORAGE_KEY = "table-games.token";

/** Fallback for when localStorage is unavailable; also avoids re-reading storage on later calls. */
let cached: PlayerToken | null = null;

function readStored(): PlayerToken | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value !== null && value !== "" ? value : null;
  } catch {
    return null;
  }
}

function writeStored(token: PlayerToken): void {
  try {
    localStorage.setItem(STORAGE_KEY, token);
  } catch {
    // Storage is disabled or full; the module-level copy keeps the token for this page's life.
  }
}

/**
 * 32 lowercase hex characters from 16 random bytes. Uses `getRandomValues` because the page is
 * served over plain http on the LAN, which is not a secure context, so `randomUUID` is missing.
 */
function generate(): PlayerToken {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let hex = "";
  for (const byte of bytes) {
    hex += byte.toString(16).padStart(2, "0");
  }
  return hex;
}

/** The phone's token. Created and stored on first call; the same value on every later call in this browser. */
export function getToken(): PlayerToken {
  if (cached !== null) return cached;

  const stored = readStored();
  if (stored !== null) {
    cached = stored;
    return stored;
  }

  const token = generate();
  cached = token;
  writeStored(token);
  return token;
}
