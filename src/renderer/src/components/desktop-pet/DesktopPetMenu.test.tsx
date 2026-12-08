import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../../App";
import {
  createInitialPlayerState,
  usePlayerStore,
} from "../../features/player/player-store";
import { useSkinStore } from "../../state/skin-store";

const setScale = vi.fn().mockResolvedValue(undefined);
const setAlwaysOnTop = vi.fn().mockResolvedValue(undefined);
const quit = vi.fn().mockResolvedValue(undefined);
const startQr = vi.fn().mockResolvedValue({ key: "mock-key", qrimg: "" });
const checkQr = vi.fn().mockResolvedValue({ code: 801 });
const getStatus = vi.fn().mockResolvedValue({ loggedIn: false });
const getPlaylists = vi.fn().mockResolvedValue([]);
const getPlaylistTracks = vi.fn().mockResolvedValue([]);
const getSongUrl = vi.fn().mockResolvedValue(null);
const searchSongs = vi.fn().mockResolvedValue([]);
const getRecommendations = vi.fn().mockResolvedValue([]);
const logout = vi.fn().mockResolvedValue(undefined);

function openMenu() {
  fireEvent.contextMenu(screen.getByTestId("ipod-device"), {
    clientX: 180,
    clientY: 220,
  });

  return screen.getByRole("dialog", { name: "播放器菜单" });
}

beforeEach(() => {
  usePlayerStore.setState(createInitialPlayerState());
  useSkinStore.setState({ activeSkin: "classic" });
  setScale.mockClear();
  setAlwaysOnTop.mockClear();
  quit.mockClear();
  startQr.mockClear();
  checkQr.mockClear();
  getStatus.mockClear();
  getPlaylists.mockClear();
  getPlaylistTracks.mockClear();
  getSongUrl.mockClear();
  searchSongs.mockClear();
  getRecommendations.mockClear();
  logout.mockClear();
  window.lionel = {
    platform: "darwin",
    pet: {
      setScale,
      setLandscape: vi.fn().mockResolvedValue(undefined),
      setAlwaysOnTop,
      quit,
    },
    netease: {
      startQr,
      checkQr,
      getStatus,
      getPlaylists,
      getPlaylistTracks,
      getSongUrl,
      searchSongs,
      getRecommendations,
      logout,
    },
  };
});

describe("DesktopPetMenu", () => {
  it("keeps focus on a range control while resizing", () => {
    render(<App />);
    const menu = openMenu();
    const scale = within(menu).getByRole("slider", { name: "尺寸缩放" });
    expect(scale).toHaveAttribute("min", "30");

    scale.focus();
    fireEvent.change(scale, { target: { value: "85" } });

    expect(document.activeElement).toBe(scale);
    expect(setScale).toHaveBeenCalledWith(0.85);
  });

  it("uses renderer opacity without dimming the native menu", () => {
    render(<App />);
    const menu = openMenu();

    fireEvent.change(
      within(menu).getByRole("slider", { name: "不透明度" }),
      { target: { value: "55" } },
    );

    expect(
      screen.getByTestId("ipod-device").closest(".desktop-pet-stage"),
    ).toHaveStyle({ opacity: "0.55" });
  });

  it("remembers always-on-top after the menu is reopened", async () => {
    render(<App />);
    let menu = openMenu();

    await userEvent.click(
      within(menu).getByRole("tab", { name: "系统" }),
    );
    await userEvent.click(
      within(menu).getByRole("switch", { name: /窗口置顶/ }),
    );
    await userEvent.keyboard("{Escape}");

    menu = openMenu();
    await userEvent.click(
      within(menu).getByRole("tab", { name: "系统" }),
    );

    expect(
      within(menu).getByRole("switch", { name: /窗口置顶/ }),
    ).toHaveAttribute("aria-checked", "true");
  });

  it("supports arrow and Home/End keyboard navigation for tabs", () => {
    render(<App />);
    const menu = openMenu();
    const appearance = within(menu).getByRole("tab", { name: "外观" });
    const system = within(menu).getByRole("tab", { name: "系统" });

    appearance.focus();
    fireEvent.keyDown(appearance, { key: "ArrowRight" });
    expect(system).toHaveFocus();
    expect(system).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(system, { key: "Home" });
    expect(appearance).toHaveFocus();
    expect(appearance).toHaveAttribute("aria-selected", "true");
  });

  it("opens the NetEase login screen from a direct menu entry", async () => {
    render(<App />);
    const menu = openMenu();

    await userEvent.click(
      within(menu).getByRole("button", { name: /账号登录/ }),
    );

    expect(screen.getByTestId("ipod-screen")).toHaveAttribute(
      "data-route",
      "account",
    );
    expect(
      screen.queryByRole("dialog", { name: "播放器菜单" }),
    ).not.toBeInTheDocument();
  });

  it("controls playback from the direct menu buttons", async () => {
    render(<App />);
    const menu = openMenu();
    const initialIndex = usePlayerStore.getState().currentIndex;

    await userEvent.click(within(menu).getByRole("button", { name: "播放" }));
    expect(usePlayerStore.getState().isPlaying).toBe(true);

    await userEvent.click(within(menu).getByRole("button", { name: "下一首" }));
    expect(usePlayerStore.getState().currentIndex).not.toBe(initialIndex);

    await userEvent.click(within(menu).getByRole("button", { name: "暂停" }));
    expect(usePlayerStore.getState().isPlaying).toBe(false);
  });

  it("opens the synced playlist list from the menu", async () => {
    render(<App />);
    const menu = openMenu();

    await userEvent.click(within(menu).getByRole("button", { name: /我的歌单/ }));

    expect(screen.getByTestId("ipod-screen")).toHaveAttribute(
      "data-route",
      "playlists",
    );
    expect(
      screen.queryByRole("dialog", { name: "播放器菜单" }),
    ).not.toBeInTheDocument();
  });

  it("uses a compact header without the app brand identity", () => {
    render(<App />);
    const menu = openMenu();

    expect(within(menu).getByText("播放器菜单")).toBeInTheDocument();
    expect(within(menu).queryByText("Lionel Music")).not.toBeInTheDocument();
    expect(within(menu).queryByText("桌面播放器")).not.toBeInTheDocument();
    expect(within(menu).queryByText(/拖动旋转/)).not.toBeInTheDocument();
    expect(within(menu).queryByText(/Ctrl/)).not.toBeInTheDocument();
  });

  it("clamps against layout size instead of the animated bounding box", async () => {
    const originalWidth = Object.getOwnPropertyDescriptor(window, "innerWidth");
    const originalHeight = Object.getOwnPropertyDescriptor(
      window,
      "innerHeight",
    );
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      value: 430,
    });
    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      value: 740,
    });

    const originalOffsetWidth = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      "offsetWidth",
    );
    const originalOffsetHeight = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      "offsetHeight",
    );
    Object.defineProperty(HTMLElement.prototype, "offsetWidth", {
      configurable: true,
      value: 320,
    });
    Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
      configurable: true,
      value: 520,
    });

    const animatedRect = {
      width: 313.6,
      height: 509.6,
      x: 0,
      y: 0,
      top: 0,
      left: 0,
      right: 313.6,
      bottom: 509.6,
      toJSON() {
        return this;
      },
    } as DOMRect;
    const rectSpy = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue(animatedRect);

    try {
      render(<App />);
      const menu = openMenu();

      await waitFor(() => {
        expect(menu).toHaveStyle({ left: "102px", top: "212px" });
      });
    } finally {
      rectSpy.mockRestore();
      if (originalOffsetWidth) {
        Object.defineProperty(
          HTMLElement.prototype,
          "offsetWidth",
          originalOffsetWidth,
        );
      }
      if (originalOffsetHeight) {
        Object.defineProperty(
          HTMLElement.prototype,
          "offsetHeight",
          originalOffsetHeight,
        );
      }
      if (originalWidth) {
        Object.defineProperty(window, "innerWidth", originalWidth);
      }
      if (originalHeight) {
        Object.defineProperty(window, "innerHeight", originalHeight);
      }
    }
  });

  it("flips the device from front to back and back from the menu", async () => {
    render(<App />);
    const device = screen.getByTestId("ipod-device");
    expect(device).toHaveAttribute("data-view", "front");

    let menu = openMenu();
    await userEvent.click(
      within(menu).getByRole("button", { name: /查看背面/ }),
    );
    expect(device).toHaveAttribute("data-view", "back");

    menu = openMenu();
    await userEvent.click(
      within(menu).getByRole("button", { name: /返回正面/ }),
    );
    expect(device).toHaveAttribute("data-view", "front");
  });
});
