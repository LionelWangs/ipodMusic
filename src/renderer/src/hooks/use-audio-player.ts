import { useEffect, useRef } from "react";
import { usePlayerStore } from "../features/player/player-store";
import { syncMediaSession } from "./media-session";

export function useAudioPlayer(): void {
  const queue = usePlayerStore((state) => state.queue);
  const currentIndex = usePlayerStore((state) => state.currentIndex);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const track = queue[currentIndex];

  useEffect(() => {
    syncMediaSession(track, isPlaying, {
      onPlay: () => {
        const state = usePlayerStore.getState();
        if (!state.isPlaying) {
          state.togglePlaying();
        }
      },
      onPause: () => {
        const state = usePlayerStore.getState();
        if (state.isPlaying) {
          state.togglePlaying();
        }
      },
      onPrevious: () => usePlayerStore.getState().previous(),
      onNext: () => usePlayerStore.getState().next(),
    });
  }, [track, isPlaying]);

  useEffect(() => () => syncMediaSession(undefined, false), []);

  useEffect(() => {
    if (typeof Audio === "undefined") {
      return;
    }

    const audio = new Audio();
    audio.preload = "metadata";
    audio.setAttribute("referrerpolicy", "no-referrer");
    const handleTimeUpdate = () => {
      usePlayerStore.getState().seek(audio.currentTime * 1000);
    };
    const handleEnded = () => {
      usePlayerStore.getState().next();
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);
    audioRef.current = audio;

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
      audio.pause();
      audio.removeAttribute("src");
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }

    let cancelled = false;
    audio.pause();
    audio.removeAttribute("src");
    usePlayerStore.getState().seek(0);

    if (!track || track.source !== "netease") {
      return;
    }

    const api = window.lionel?.netease;
    if (!api) {
      return;
    }

    void api.getSongUrl(track.id).then((url) => {
      if (cancelled) {
        return;
      }
      if (!url) {
        usePlayerStore.getState().next();
        return;
      }
      audio.src = url;
      audio.load();
      if (usePlayerStore.getState().isPlaying) {
        void audio.play().catch(() => undefined);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [track]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audio.src) {
      return;
    }

    if (isPlaying) {
      void audio.play().catch(() => undefined);
    } else {
      audio.pause();
    }
  }, [isPlaying, track?.id]);

  useEffect(() => {
    if (!isPlaying || !track || track.source === "netease") {
      return;
    }

    const timer = window.setInterval(() => {
      const state = usePlayerStore.getState();
      state.seek(state.progressMs + 250);
      if (state.progressMs >= track.durationMs) {
        state.next();
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [isPlaying, track]);
}
