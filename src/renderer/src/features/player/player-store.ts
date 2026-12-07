import { create } from "zustand";
import type { Track } from "../../../../shared/music";

export interface PlayerSnapshot {
  queue: Track[];
  currentIndex: number;
  isPlaying: boolean;
  progressMs: number;
  volume: number;
}

export interface PlayerState extends PlayerSnapshot {
  togglePlaying(): void;
  next(): void;
  previous(): void;
  selectTrack(index: number): void;
  replaceQueue(queue: Track[], index?: number): void;
  seek(progressMs: number): void;
}

export const mockTracks: Track[] = [
  {
    id: "mock-midnight-city",
    title: "Midnight City",
    artists: [{ id: "m83", name: "M83" }],
    album: {
      id: "hurry-up-we-are-dreaming",
      name: "Hurry Up, We're Dreaming",
      artworkUrl:
        "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/73/c6/ed/73c6edb3-924c-27f0-28f8-1470906d6780/cover.jpg/600x600bb.jpg",
    },
    durationMs: 243_000,
    source: "mock",
  },
  {
    id: "mock-blinding-lights",
    title: "Blinding Lights",
    artists: [{ id: "the-weeknd", name: "The Weeknd" }],
    album: {
      id: "after-hours",
      name: "After Hours",
      artworkUrl:
        "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/61/e7/3f/61e73f94-018d-5f50-50ec-8521952bc72e/20UM1IM11629.rgb.jpg/600x600bb.jpg",
    },
    durationMs: 200_000,
    source: "mock",
  },
  {
    id: "mock-let-it-happen",
    title: "Let It Happen",
    artists: [{ id: "tame-impala", name: "Tame Impala" }],
    album: {
      id: "currents",
      name: "Currents",
      artworkUrl:
        "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/64/48/5c/64485cc9-968c-68cc-764e-9a7c71733def/00602567155454.rgb.jpg/600x600bb.jpg",
    },
    durationMs: 467_000,
    source: "mock",
  },
];

export function createInitialPlayerState(): PlayerSnapshot {
  return {
    queue: mockTracks.map((track) => ({
      ...track,
      artists: track.artists.map((artist) => ({ ...artist })),
      album: { ...track.album },
    })),
    currentIndex: 0,
    isPlaying: false,
    progressMs: 0,
    volume: 0.72,
  };
}

function wrapIndex(index: number, length: number): number {
  return ((index % length) + length) % length;
}

export const usePlayerStore = create<PlayerState>()((set, get) => ({
  ...createInitialPlayerState(),

  togglePlaying: () => {
    set((state) => ({ isPlaying: !state.isPlaying }));
  },

  next: () => {
    const { queue, currentIndex } = get();
    set({
      currentIndex: wrapIndex(currentIndex + 1, queue.length),
      progressMs: 0,
      isPlaying: true,
    });
  },

  previous: () => {
    const { queue, currentIndex } = get();
    set({
      currentIndex: wrapIndex(currentIndex - 1, queue.length),
      progressMs: 0,
      isPlaying: true,
    });
  },

  selectTrack: (index) => {
    const { queue } = get();
    if (!Number.isInteger(index) || index < 0 || index >= queue.length) {
      return;
    }

    set({
      currentIndex: index,
      progressMs: 0,
    });
  },

  replaceQueue: (queue, index = 0) => {
    if (queue.length === 0) {
      return;
    }

    set({
      queue,
      currentIndex: Math.min(Math.max(index, 0), queue.length - 1),
      progressMs: 0,
      isPlaying: true,
    });
  },

  seek: (progressMs) => {
    const { queue, currentIndex } = get();
    const durationMs = queue[currentIndex]?.durationMs ?? 0;
    set({
      progressMs: Math.min(Math.max(progressMs, 0), durationMs),
    });
  },
}));
