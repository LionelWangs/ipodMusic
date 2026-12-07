import { create } from "zustand";
import type { Track } from "../../../../shared/music";

export interface PlayerSnapshot {
  queue: Track[];
  history: Track[];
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

export function createInitialPlayerState(): PlayerSnapshot {
  return {
    queue: [],
    history: [],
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

    const selected = queue[Math.min(Math.max(index, 0), queue.length - 1)];
    set((state) => ({
      queue,
      currentIndex: Math.min(Math.max(index, 0), queue.length - 1),
      progressMs: 0,
      isPlaying: true,
      history: [selected, ...state.history.filter((track) => track.id !== selected.id)].slice(0, 30),
    }));
  },

  seek: (progressMs) => {
    const { queue, currentIndex } = get();
    const durationMs = queue[currentIndex]?.durationMs ?? 0;
    set({
      progressMs: Math.min(Math.max(progressMs, 0), durationMs),
    });
  },
}));
