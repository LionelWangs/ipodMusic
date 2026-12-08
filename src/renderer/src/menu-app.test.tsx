import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MenuWindowState } from "../../shared/menu-window";
import {
  createInitialPlayerState,
  usePlayerStore,
} from "./features/player/player-store";
import { MenuApp } from "./menu-app";
import { useSkinStore } from "./state/skin-store";

const action = vi.fn().mockResolvedValue(undefined);
const close = vi.fn().mockResolvedValue(undefined);
const open = vi.fn().mockResolvedValue(undefined);
const setScale = vi.fn().mockResolvedValue(undefined);

const state: MenuWindowState = {
  anchor: { x: 0, y: 0 },
  opacity: 1,
  scale: 1,
  alwaysOnTop: false,
  activeSkin: "classic",
  isPlaying: false,
  isBackFacing: false,
  isLandscape: false,
};

beforeEach(() => {
  action.mockClear();
  close.mockClear();
  open.mockClear();
  setScale.mockClear();
  usePlayerStore.setState(createInitialPlayerState());
  useSkinStore.setState({ activeSkin: "classic" });
  window.lionel = {
    platform: "darwin",
    pet: {
      setScale,
      setLandscape: vi.fn().mockResolvedValue(undefined),
      setAlwaysOnTop: vi.fn().mockResolvedValue(undefined),
      quit: vi.fn().mockResolvedValue(undefined),
    },
    netease: {} as never,
    menu: {
      open,
      close,
      getState: vi.fn().mockResolvedValue(state),
      action,
      onAction: vi.fn(() => () => undefined),
      onState: vi.fn(() => () => undefined),
    },
  };
});

describe("MenuApp", () => {
  it("applies the active skin to the menu surface", async () => {
    render(<MenuApp />);

    expect(await screen.findByTestId("ipod-menu-surface")).toHaveAttribute(
      "data-skin",
      "classic",
    );
  });

  it("updates the scale slider immediately after a change", async () => {
    render(<MenuApp />);
    const slider = await screen.findByRole("slider", { name: "尺寸缩放" });

    fireEvent.change(slider, { target: { value: "85" } });

    expect(slider).toHaveValue("85");
    expect(screen.getByText("85%")).toBeInTheDocument();
    expect(action).toHaveBeenCalledWith({ type: "setScale", value: 0.85 });
  });

  it("sends an orientation toggle from the system tab", async () => {
    render(<MenuApp />);
    await userEvent.click(await screen.findByRole("tab", { name: "系统" }));

    const toggle = screen.getByRole("switch", { name: /横屏模式/ });
    expect(toggle).toHaveAttribute("aria-checked", "false");
    await userEvent.click(toggle);

    expect(action).toHaveBeenCalledWith({ type: "toggleOrientation" });
  });
});
