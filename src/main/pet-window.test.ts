import { describe, expect, it } from "vitest";
import {
  calculateCenteredPetBounds,
  normalizePetScale,
} from "./pet-window";

describe("pet window helpers", () => {
  it("accepts only finite scale values inside the supported range", () => {
    expect(normalizePetScale(Number.NaN)).toBeNull();
    expect(normalizePetScale(Number.POSITIVE_INFINITY)).toBeNull();
    expect(normalizePetScale("1")).toBeNull();
    expect(normalizePetScale(0.4)).toBe(0.7);
    expect(normalizePetScale(0.85)).toBe(0.85);
    expect(normalizePetScale(2)).toBe(1.25);
  });

  it("recenters a scaled window inside the display work area", () => {
    const bounds = calculateCenteredPetBounds(
      { x: 20, y: 30, width: 430, height: 740 },
      1.25,
      { x: 0, y: 0, width: 1440, height: 1000 },
    );

    expect(bounds).toEqual({
      x: 0,
      y: 0,
      width: 538,
      height: 925,
    });
  });
});
