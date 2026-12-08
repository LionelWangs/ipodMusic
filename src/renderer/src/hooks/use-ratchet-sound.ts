import { useCallback, useEffect, useRef } from "react";
import { playRatchetClick } from "../audio/ratchet";

type AudioContextConstructor = typeof AudioContext;

export function useRatchetSound(): () => void {
  const contextRef = useRef<AudioContext | null>(null);
  const lastPlayedRef = useRef(Number.NEGATIVE_INFINITY);

  useEffect(
    () => () => {
      void contextRef.current?.close();
      contextRef.current = null;
    },
    [],
  );

  return useCallback(() => {
    const now = Date.now();
    if (now - lastPlayedRef.current < 25) {
      return;
    }

    const AudioContextClass =
      window.AudioContext ??
      (
        window as Window & {
          webkitAudioContext?: AudioContextConstructor;
        }
      ).webkitAudioContext;
    if (!AudioContextClass) {
      return;
    }

    lastPlayedRef.current = now;
    const context = contextRef.current ?? new AudioContextClass();
    contextRef.current = context;
    if (context.state === "suspended") {
      void context.resume();
    }

    playRatchetClick(context, context.currentTime);
  }, []);
}
