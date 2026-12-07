import {
  fireEvent,
  render,
  screen,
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
  logout.mockClear();
  window.lionel = {
    platform: "darwin",
    pet: {
      setScale,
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
      logout,
    },
  };
});

describe("DesktopPetMenu", () => {
  it("keeps focus on a range control while resizing", () => {
    render(<App />);
    const menu = openMenu();
    const scale = within(menu).getByRole("slider", { name: "尺寸缩放" });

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
});
