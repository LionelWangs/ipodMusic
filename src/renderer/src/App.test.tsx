import { act, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { useNeteaseStore } from "./state/netease-store";

const getStatus = vi.fn();
const getPlaylists = vi.fn();
const startQr = vi.fn();

beforeEach(() => {
  getStatus.mockReset();
  getPlaylists.mockReset();
  startQr.mockReset();
  useNeteaseStore.setState({
    phase: "idle",
    qrimg: "",
    qrKey: null,
    nickname: undefined,
    profile: undefined,
    playlists: [],
    activePlaylistId: null,
    tracks: [],
    selectedTrackIndex: 0,
    error: undefined,
  });
  window.lionel = {
    platform: "darwin",
    pet: {
      setScale: vi.fn().mockResolvedValue(undefined),
      setLandscape: vi.fn().mockResolvedValue(undefined),
      setAlwaysOnTop: vi.fn().mockResolvedValue(undefined),
      quit: vi.fn().mockResolvedValue(undefined),
    },
    netease: {
      startQr,
      checkQr: vi.fn().mockResolvedValue({ code: 801 }),
      getStatus,
      getPlaylists,
      getPlaylistTracks: vi.fn().mockResolvedValue([]),
      searchSongs: vi.fn().mockResolvedValue([]),
      getRecommendations: vi.fn().mockResolvedValue([]),
      getSongUrl: vi.fn().mockResolvedValue(null),
      logout: vi.fn().mockResolvedValue(undefined),
    },
  };
});

describe("App", () => {
  it("renders an accessible desktop application shell", () => {
    render(<App />);

    expect(
      screen.getByRole("application", { name: "Lionel Music" }),
    ).toBeInTheDocument();
  });

  it("opens the QR account page when the saved session is logged out", async () => {
    getStatus.mockResolvedValue({ loggedIn: false });
    getPlaylists.mockResolvedValue([]);
    startQr.mockResolvedValue({ key: "mock-key", qrimg: "" });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId("ipod-screen")).toHaveAttribute(
        "data-route",
        "account",
      );
    });
    await waitFor(() => {
      expect(startQr).toHaveBeenCalled();
    });
  });

  it("stays on the root menu when the saved session is logged in", async () => {
    getStatus.mockResolvedValue({
      loggedIn: true,
      profile: { userId: "1", nickname: "Tester" },
    });
    getPlaylists.mockResolvedValue([]);

    render(<App />);

    await waitFor(() => {
      expect(useNeteaseStore.getState().phase).toBe("logged-in");
    });
    expect(screen.getByTestId("ipod-screen")).toHaveAttribute(
      "data-route",
      "root",
    );
    expect(startQr).not.toHaveBeenCalled();
  });

  it("switches to Cover Flow when the landscape action arrives", async () => {
    let onMenuAction: ((action: { type: string }) => void) | undefined;
    const setLandscape = vi.fn().mockResolvedValue(undefined);
    window.lionel = {
      ...window.lionel!,
      pet: { ...window.lionel!.pet, setLandscape },
      menu: {
        ...window.lionel!.menu!,
        onAction: (listener: (action: { type: string }) => void) => {
          onMenuAction = listener;
          return () => undefined;
        },
      },
    } as never;

    render(<App />);
    expect(screen.queryByTestId("cover-flow")).not.toBeInTheDocument();

    act(() => {
      onMenuAction?.({ type: "toggleOrientation" });
    });

    expect(await screen.findByTestId("cover-flow")).toBeInTheDocument();
    expect(setLandscape).toHaveBeenCalledWith(true);
  });
});
