// Which port the server listens on, for HTTP pages and WebSockets alike.

/** The port used when none is chosen at start-up. */
export const DEFAULT_PORT = 3000;

const HIGHEST_PORT = 65535;

/**
 * The port chosen at start-up, from the text of the `PORT` environment variable.
 * Unset or blank gives `DEFAULT_PORT`. "0" lets the system pick a spare port.
 * Throws on anything that is not a whole number from 0 to 65535, so a typo stops the
 * server instead of starting it somewhere unexpected.
 */
export function chosenPort(value: string | undefined): number {
  const text = value?.trim() ?? "";
  if (text === "") return DEFAULT_PORT;
  if (!/^\d+$/.test(text)) throw new Error(`PORT must be a whole number, got "${text}"`);
  const port = Number(text);
  if (port > HIGHEST_PORT) throw new Error(`PORT must be at most ${HIGHEST_PORT}, got ${port}`);
  return port;
}
