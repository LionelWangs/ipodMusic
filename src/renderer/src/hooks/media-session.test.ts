import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Track } from "../../../shared/music";
import { syncMediaSession } from "./media-session";

const track: Track = {
  id: "track-1",
  title: "第一首",
  artists: [{ id: "artist-1", name: "歌手一" }],
  album: {
    id: "album-1",
    name: "专辑一",
    artworkUrl: "https://example.com/cover.jpg",
  },
  durationMs: 180000,
  source: "netease",
};

const originalMediaSession = Object.getOwnPropertyDescriptor(
  navigator,
  "mediaSession",
);
const originalMediaMetadata = Object.getOwnPropertyDescriptor(
  globalThis,
  "MediaMetadata",
);

class StubMediaMetadata {
  constructor(init: MediaMetadataInit) {
    Object.assign(this, init);
  }
}

beforeEach(() => {
  Object.defineProperty(globalThis, "MediaMetadata", {
    configurable: true,
    value: StubMediaMetadata,
  });
  Object.defineProperty(navigator, "mediaSession", {
    configurable: true,
    value: {
      metadata: null,
      playbackState: "none",
      setActionHandler: vi.fn(),
    },
  });
});

afterEach(() => {
  if (originalMediaSession) {
    Object.defineProperty(navigator, "mediaSession", originalMediaSession);
  } else {
    Reflect.deleteProperty(navigator, "mediaSession");
  }
  if (originalMediaMetadata) {
    Object.defineProperty(globalThis, "MediaMetadata", originalMediaMetadata);
  } else {
    Reflect.deleteProperty(globalThis, "MediaMetadata");
  }
});

describe("syncMediaSession", () => {
  it("publishes the current track artwork and playback state", () => {
    const onPlay = vi.fn();
    const setActionHandler = vi.fn();
    Object.defineProperty(navigator, "mediaSession", {
      configurable: true,
      value: { metadata: null, playbackState: "none", setActionHandler },
    });

    syncMediaSession(track, true, {
      onPlay,
      onPause: vi.fn(),
      onPrevious: vi.fn(),
      onNext: vi.fn(),
    });

    const session = navigator.mediaSession as unknown as {
      metadata: { artwork: Array<{ src: string }> };
      playbackState: string;
    };
    expect(session.metadata.artwork[0].src).toBe(
      "https://example.com/cover.jpg",
    );
    expect(session.playbackState).toBe("playing");
    expect(setActionHandler).toHaveBeenCalledWith("play", onPlay);
  });

  it("does nothing when MediaSession is unavailable", () => {
    Reflect.deleteProperty(navigator, "mediaSession");

    expect(() => syncMediaSession(track, true)).not.toThrow();
  });
});
