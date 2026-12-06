// Which port the server listens on, as chosen at start-up.

import { describe, expect, test } from "bun:test";
import { chosenPort, DEFAULT_PORT } from "./port";

describe("the port chosen at start-up", () => {
  test("is 3000 when none is given", () => {
    expect(DEFAULT_PORT).toBe(3000);
    expect(chosenPort(undefined)).toBe(3000);
    expect(chosenPort("")).toBe(3000);
    expect(chosenPort("  ")).toBe(3000);
  });

  test("is the given port when one is given", () => {
    expect(chosenPort("3001")).toBe(3001);
    expect(chosenPort(" 8080 ")).toBe(8080);
  });

  test("may be 0, which lets the system pick a spare port", () => {
    expect(chosenPort("0")).toBe(0);
  });

  test("refuses anything that is not a whole number from 0 to 65535", () => {
    for (const bad of ["abc", "30a0", "-1", "65536", "3000.5", "1e3", "0x10"]) {
      expect(() => chosenPort(bad)).toThrow();
    }
  });
});
