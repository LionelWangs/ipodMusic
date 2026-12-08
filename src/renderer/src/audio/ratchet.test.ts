import { describe, expect, it, vi } from "vitest";
import { playRatchetClick } from "./ratchet";

describe("playRatchetClick", () => {
  it("emits a short descending click", () => {
    const frequency = {
      setValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    };
    const gain = {
      gain: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    };
    const oscillator = {
      type: "sine",
      frequency,
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
    const context = {
      currentTime: 10,
      destination: {},
      createOscillator: () => oscillator,
      createGain: () => gain,
    } as unknown as AudioContext;

    playRatchetClick(context, 10);

    expect(oscillator.type).toBe("square");
    expect(frequency.setValueAtTime).toHaveBeenCalledWith(1800, 10);
    expect(frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(
      620,
      10.024,
    );
    expect(gain.gain.setValueAtTime).toHaveBeenCalledWith(0.035, 10);
    expect(oscillator.start).toHaveBeenCalledWith(10);
    expect(oscillator.stop).toHaveBeenCalledWith(10.032);
  });
});
