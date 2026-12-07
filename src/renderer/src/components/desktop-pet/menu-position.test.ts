import { describe, expect, it } from "vitest";
import { clampMenuPosition } from "./menu-position";

describe("clampMenuPosition", () => {
  it("keeps a position that already fits", () => {
    expect(
      clampMenuPosition(
        { x: 100, y: 120 },
        { width: 320, height: 500 },
        { width: 430, height: 740 },
      ),
    ).toEqual({ x: 100, y: 120 });
  });

  it("clamps to the bottom-right edge with an 8px gap", () => {
    expect(
      clampMenuPosition(
        { x: 410, y: 720 },
        { width: 320, height: 500 },
        { width: 430, height: 740 },
      ),
    ).toEqual({ x: 102, y: 232 });
  });

  it("clamps negative coordinates", () => {
    expect(
      clampMenuPosition(
        { x: -20, y: -10 },
        { width: 320, height: 500 },
        { width: 430, height: 740 },
      ),
    ).toEqual({ x: 8, y: 8 });
  });
});
