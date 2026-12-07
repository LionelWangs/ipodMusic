import { beforeEach, describe, expect, it } from "vitest";
import type { Track } from "../../../../shared/music";
import { createInitialPlayerState, usePlayerStore } from "./player-store";

const testTracks: Track[] = [
  {
    id: "track-1",
    title: "第一首",
    artists: [{ id: "artist-1", name: "歌手一" }],
    album: { id: "album-1", name: "专辑一", artworkUrl: "" },
    durationMs: 180_000,
    source: "netease",
  },
  {
    id: "track-2",
    title: "第二首",
    artists: [{ id: "artist-2", name: "歌手二" }],
    album: { id: "album-2", name: "专辑二", artworkUrl: "" },
    durationMs: 210_000,
    source: "netease",
  },
];

describe("usePlayerStore", () => {
  beforeEach(() => {
    usePlayerStore.setState(createInitialPlayerState());
  });

  it("starts with an empty queue and no active track", () => {
    expect(usePlayerStore.getState().queue).toEqual([]);
    expect(usePlayerStore.getState().isPlaying).toBe(false);
    expect(usePlayerStore.getState().progressMs).toBe(0);
  });

  it("toggles playback without changing the selected track", () => {
    usePlayerStore.setState({
      ...createInitialPlayerState(),
      queue: testTracks,
    });
    const initialId = usePlayerStore.getState().queue[0].id;
    usePlayerStore.getState().togglePlaying();

    expect(usePlayerStore.getState().isPlaying).toBe(true);
    expect(usePlayerStore.getState().queue[0].id).toBe(initialId);
  });

  it("wraps from the last track to the first track", () => {
    usePlayerStore.getState().replaceQueue(testTracks, testTracks.length - 1);
    usePlayerStore.getState().next();

    expect(usePlayerStore.getState().currentIndex).toBe(0);
  });

  it("clamps seeking to the current track duration", () => {
    usePlayerStore.getState().replaceQueue(testTracks);
    usePlayerStore.getState().seek(Number.MAX_SAFE_INTEGER);

    expect(usePlayerStore.getState().progressMs).toBe(
      testTracks[0].durationMs,
    );
  });

  it("records the selected track in recent playback history", () => {
    usePlayerStore.getState().replaceQueue(testTracks, 1);

    expect(usePlayerStore.getState().history).toEqual([testTracks[1]]);
  });
});
