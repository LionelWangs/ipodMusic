import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { createInitialPlayerState, usePlayerStore } from "./features/player/player-store";
import { useSkinStore } from "./state/skin-store";

const { play } = vi.hoisted(() => ({ play: vi.fn() }));

vi.mock("./hooks/use-ratchet-sound", () => ({
  useRatchetSound: () => play,
}));

beforeEach(() => {
  play.mockClear();
  usePlayerStore.setState(createInitialPlayerState());
  useSkinStore.setState({ activeSkin: "classic" });
  Reflect.deleteProperty(window, "lionel");
});

describe("ratchet feedback", () => {
  it("plays a click when the wheel changes selection", () => {
    render(<App />);

    fireEvent.keyDown(screen.getByRole("group", { name: "点击轮" }), {
      key: "ArrowRight",
    });

    expect(play).toHaveBeenCalledTimes(1);
  });

  it("stays silent at the end of a list", () => {
    render(<App />);
    const wheel = screen.getByRole("group", { name: "点击轮" });

    for (let index = 0; index < 7; index += 1) {
      fireEvent.keyDown(wheel, { key: "ArrowRight" });
    }
    play.mockClear();

    fireEvent.keyDown(wheel, { key: "ArrowRight" });

    expect(play).not.toHaveBeenCalled();
  });
});
