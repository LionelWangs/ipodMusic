import { describe, expect, it } from "vitest";
import {
  calculateModeBounds,
  calculateScaledPetBounds,
  normalizePetScale,
} from "./pet-window";

describe("pet window helpers", () => {
  it("accepts only finite scale values inside the supported range", () => {
    expect(normalizePetScale(Number.NaN)).toBeNull();
    expect(normalizePetScale(Number.POSITIVE_INFINITY)).toBeNull();
    expect(normalizePetScale("1")).toBeNull();
    expect(normalizePetScale(0.2)).toBe(0.3);
    expect(normalizePetScale(0.4)).toBe(0.4);
    expect(normalizePetScale(0.85)).toBe(0.85);
    expect(normalizePetScale(2)).toBe(1.25);
  });

  it("keeps the window origin fixed while scaling down", () => {
    const bounds = calculateScaledPetBounds(
      { x: 120, y: 80, width: 430, height: 740 },
      0.3,
      { x: 0, y: 0, width: 1440, height: 900 },
    );

    expect(bounds).toEqual({
      x: 120,
      y: 80,
      width: 129,
      height: 222,
    });
  });

  it("clamps a scaled window inside the display work area", () => {
    const bounds = calculateScaledPetBounds(
      { x: 20, y: 30, width: 430, height: 740 },
      1.25,
      { x: 0, y: 0, width: 1440, height: 1000 },
    );

    expect(bounds).toEqual({
      x: 20,
      y: 30,
      width: 538,
      height: 925,
    });
  });

  it("uses landscape bounds while keeping the origin", () => {
    const bounds = calculateModeBounds(
      { x: 120, y: 80, width: 430, height: 740 },
      true,
      { x: 0, y: 0, width: 1440, height: 900 },
    );

    expect(bounds).toEqual({
      x: 120,
      y: 80,
      width: 740,
      height: 430,
    });
  });
});
