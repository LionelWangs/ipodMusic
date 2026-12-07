import { beforeEach, describe, expect, it } from "vitest";
import {
  createInitialPlayerState,
  mockTracks,
  usePlayerStore,
} from "./player-store";

describe("usePlayerStore", () => {
  beforeEach(() => {
    usePlayerStore.setState(createInitialPlayerState());
  });

  it("toggles playback without changing the selected track", () => {
    const initialId = usePlayerStore.getState().queue[0].id;
    usePlayerStore.getState().togglePlaying();

    expect(usePlayerStore.getState().isPlaying).toBe(true);
    expect(usePlayerStore.getState().queue[0].id).toBe(initialId);
  });

  it("wraps from the last track to the first track", () => {
    usePlayerStore.getState().selectTrack(mockTracks.length - 1);
    usePlayerStore.getState().next();

    expect(usePlayerStore.getState().currentIndex).toBe(0);
  });

  it("clamps seeking to the current track duration", () => {
    usePlayerStore.getState().seek(Number.MAX_SAFE_INTEGER);

    expect(usePlayerStore.getState().progressMs).toBe(
      mockTracks[0].durationMs,
    );
  });
});
