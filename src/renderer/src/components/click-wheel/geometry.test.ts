import { describe, expect, it } from "vitest";
import {
  angleFromPoint,
  coastStepsFromVelocity,
  normalizeAngle,
  signedAngleDelta,
  stepsFromAngleDelta,
} from "./geometry";

describe("click-wheel geometry", () => {
  it("normalizes angles into a clockwise 0..360 clock", () => {
    expect(normalizeAngle(-10)).toBe(350);
    expect(normalizeAngle(370)).toBe(10);
  });

  it("uses the short direction across the 0/360 boundary", () => {
    expect(signedAngleDelta(350, 10)).toBe(20);
    expect(signedAngleDelta(10, 350)).toBe(-20);
  });

  it("returns signed whole steps at an 18 degree threshold", () => {
    expect(stepsFromAngleDelta(35)).toBe(1);
    expect(stepsFromAngleDelta(-37)).toBe(-2);
    expect(stepsFromAngleDelta(17)).toBe(0);
  });

  it("measures clockwise from the top of the wheel", () => {
    const center = { x: 0, y: 0 };

    expect(angleFromPoint({ x: 0, y: -1 }, center)).toBe(0);
    expect(angleFromPoint({ x: 1, y: 0 }, center)).toBe(90);
    expect(angleFromPoint({ x: 0, y: 1 }, center)).toBe(180);
    expect(angleFromPoint({ x: -1, y: 0 }, center)).toBe(270);
  });

  it("produces bounded signed coast steps from release velocity", () => {
    expect(coastStepsFromVelocity(0.2, 0.82)).toBe(0);
    expect(coastStepsFromVelocity(0.9, 0.82)).toBe(1);
    expect(coastStepsFromVelocity(-2.1, 0.82)).toBe(-2);
    expect(coastStepsFromVelocity(99, 0.82)).toBe(3);
  });
});
