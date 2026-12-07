import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NeteaseAccount } from "./NeteaseScreens";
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
    render(<NeteaseAccount />);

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

    render(<NeteaseAccount />);

    expect(screen.getByText("测试用户")).toBeInTheDocument();
    expect(screen.getByText("已登录 · 已同步 2 个歌单")).toBeInTheDocument();
    expect(screen.getByText("我喜欢的音乐")).toBeInTheDocument();
    expect(screen.getByText("通勤")).toBeInTheDocument();
  });
});
