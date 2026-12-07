import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NeteaseAccount, NeteaseTracks } from "./NeteaseScreens";
import { useNeteaseStore } from "../../state/netease-store";

beforeEach(() => {
  Reflect.deleteProperty(window, "lionel");
  useNeteaseStore.setState({
    phase: "idle",
    qrimg: "",
    qrKey: null,
    nickname: undefined,
    profile: undefined,
    playlists: [],
    error: undefined,
  });
});

describe("NeteaseAccount", () => {
  it("tells web preview users that QR login needs the desktop app", () => {
    render(<NeteaseAccount onOpenPlaylist={vi.fn()} />);

    expect(screen.getByText("网页预览不支持扫码登录")).toBeInTheDocument();
    expect(screen.queryByText("使用网易云音乐 App 扫码")).not.toBeInTheDocument();
  });

  it("shows synced playlists after login", () => {
    window.lionel = {
      platform: "darwin",
      pet: {
        setScale: vi.fn().mockResolvedValue(undefined),
        setAlwaysOnTop: vi.fn().mockResolvedValue(undefined),
        quit: vi.fn().mockResolvedValue(undefined),
      },
      netease: {
        startQr: vi.fn().mockResolvedValue({ key: "mock", qrimg: "" }),
        checkQr: vi.fn().mockResolvedValue({ code: 801 }),
        getStatus: vi.fn().mockResolvedValue({ loggedIn: false }),
        getPlaylists: vi.fn().mockResolvedValue([]),
        getPlaylistTracks: vi.fn().mockResolvedValue([]),
        getSongUrl: vi.fn().mockResolvedValue(null),
        logout: vi.fn().mockResolvedValue(undefined),
      },
    };
    useNeteaseStore.setState({
      phase: "logged-in",
      nickname: "测试用户",
      playlists: [
        { id: "1", name: "我喜欢的音乐", coverUrl: "", trackCount: 12 },
        { id: "2", name: "通勤", coverUrl: "", trackCount: 8 },
      ],
    });

    render(<NeteaseAccount onOpenPlaylist={vi.fn()} />);

    expect(screen.getByText("测试用户")).toBeInTheDocument();
    expect(screen.getByText("已登录 · 已同步 2 个歌单")).toBeInTheDocument();
    expect(screen.getByText("我喜欢的音乐")).toBeInTheDocument();
    expect(screen.getByText("通勤")).toBeInTheDocument();
  });

  it("opens a playlist from the account summary", async () => {
    window.lionel = {
      platform: "darwin",
      pet: {
        setScale: vi.fn().mockResolvedValue(undefined),
        setAlwaysOnTop: vi.fn().mockResolvedValue(undefined),
        quit: vi.fn().mockResolvedValue(undefined),
      },
      netease: {
        startQr: vi.fn().mockResolvedValue({ key: "mock", qrimg: "" }),
        checkQr: vi.fn().mockResolvedValue({ code: 801 }),
        getStatus: vi.fn().mockResolvedValue({ loggedIn: false }),
        getPlaylists: vi.fn().mockResolvedValue([]),
        getPlaylistTracks: vi.fn().mockResolvedValue([]),
        getSongUrl: vi.fn().mockResolvedValue(null),
        logout: vi.fn().mockResolvedValue(undefined),
      },
    };
    useNeteaseStore.setState({
      phase: "logged-in",
      playlists: [
        { id: "playlist-1", name: "我喜欢的音乐", coverUrl: "", trackCount: 238 },
      ],
    });
    const onOpenPlaylist = vi.fn();

    render(<NeteaseAccount onOpenPlaylist={onOpenPlaylist} />);
    await userEvent.click(
      screen.getByRole("button", { name: /我喜欢的音乐/ }),
    );

    expect(onOpenPlaylist).toHaveBeenCalledWith("playlist-1");
  });

  it("plays a clicked track from the track list", async () => {
    useNeteaseStore.setState({
      tracks: [
        {
          id: "track-1",
          title: "第一首",
          artists: [{ id: "artist-1", name: "歌手一" }],
          album: { id: "album-1", name: "专辑一", artworkUrl: "" },
          durationMs: 180_000,
          source: "netease",
        },
      ],
      selectedTrackIndex: 0,
      error: undefined,
    });
    const onPlayTrack = vi.fn();

    render(<NeteaseTracks onPlayTrack={onPlayTrack} />);
    await userEvent.click(screen.getByRole("button", { name: /第一首/ }));

    expect(onPlayTrack).toHaveBeenCalledWith(0);
  });
});
