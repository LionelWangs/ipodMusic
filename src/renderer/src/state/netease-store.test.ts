import { beforeEach, describe, expect, it, vi } from "vitest";
import { useNeteaseStore } from "./netease-store";

const track = {
  id: "track-1",
  title: "搜索结果",
  artists: [{ id: "artist-1", name: "歌手一" }],
  album: { id: "album-1", name: "专辑一", artworkUrl: "" },
  durationMs: 180_000,
  source: "netease" as const,
};

const searchSongs = vi.fn().mockResolvedValue([track]);
const getPlaylistTracks = vi.fn().mockResolvedValue([track]);
const getRecommendations = vi.fn().mockResolvedValue([track]);

beforeEach(() => {
  searchSongs.mockClear();
  getPlaylistTracks.mockClear();
  getRecommendations.mockClear();
  window.lionel = {
    netease: { searchSongs, getPlaylistTracks, getRecommendations },
  } as never;
  useNeteaseStore.setState({
    tracks: [],
    error: undefined,
    playlists: [
      { id: "daily", name: "每日推荐", coverUrl: "", trackCount: 1 },
      { id: "liked", name: "我喜欢的音乐", coverUrl: "", trackCount: 1 },
    ],
  });
});

describe("useNeteaseStore", () => {
  it("searches songs and exposes them as the active track list", async () => {
    await useNeteaseStore.getState().searchSongs("周杰伦");

    expect(searchSongs).toHaveBeenCalledWith("周杰伦");
    expect(useNeteaseStore.getState().tracks).toEqual([track]);
    expect(useNeteaseStore.getState().error).toBeUndefined();
  });

  it("loads liked songs as the default song library", async () => {
    await useNeteaseStore.getState().loadLibraryTracks();

    expect(getPlaylistTracks).toHaveBeenCalledWith("liked");
    expect(useNeteaseStore.getState().tracks).toEqual([track]);
    expect(useNeteaseStore.getState().error).toBeUndefined();
  });

  it("loads recommended songs for the discover page", async () => {
    await useNeteaseStore.getState().loadRecommendations();

    expect(getRecommendations).toHaveBeenCalledOnce();
    expect(useNeteaseStore.getState().tracks).toEqual([track]);
  });
});
