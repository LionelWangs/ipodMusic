import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useRatchetSound } from "./use-ratchet-sound";

const originalAudioContext = Object.getOwnPropertyDescriptor(
  window,
  "AudioContext",
);

afterEach(() => {
  vi.useRealTimers();
  if (originalAudioContext) {
    Object.defineProperty(window, "AudioContext", originalAudioContext);
  } else {
    Reflect.deleteProperty(window, "AudioContext");
  }
});

describe("useRatchetSound", () => {
  it("throttles rapid wheel steps into one click", () => {
    const oscillator = {
      type: "sine",
      frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
    const createOscillator = vi.fn(() => oscillator);
    class StubAudioContext {
      state = "running";
      currentTime = 0;
      destination = {};
      createOscillator = createOscillator;
      createGain = () => ({
        gain: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
      });
      resume = vi.fn().mockResolvedValue(undefined);
      close = vi.fn().mockResolvedValue(undefined);
    }
    Object.defineProperty(window, "AudioContext", {
      configurable: true,
      value: StubAudioContext,
    });
    vi.useFakeTimers();

    const { result } = renderHook(() => useRatchetSound());
    act(() => result.current());
    act(() => {
      vi.advanceTimersByTime(10);
      result.current();
    });
    act(() => {
      vi.advanceTimersByTime(30);
      result.current();
    });

    expect(createOscillator).toHaveBeenCalledTimes(2);
  });

  it("does nothing without AudioContext", () => {
    Reflect.deleteProperty(window, "AudioContext");
    const { result } = renderHook(() => useRatchetSound());

    expect(() => act(() => result.current())).not.toThrow();
  });
});
