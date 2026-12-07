import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { isSkinId, SKINS } from "../skins/registry";
import type { SkinId } from "../skins/types";

export const SKIN_STORAGE_KEY = "lionel-music:skin";

interface SkinState {
  activeSkin: SkinId;
  setSkin(id: SkinId): void;
  cycleSkin(): void;
}

export const useSkinStore = create<SkinState>()(
  persist(
    (set, get) => ({
      activeSkin: "classic",

      setSkin: (id) => {
        set({ activeSkin: id });
      },

      cycleSkin: () => {
        const currentIndex = SKINS.findIndex(
          (skin) => skin.id === get().activeSkin,
        );
        const nextIndex = (currentIndex + 1) % SKINS.length;
        set({ activeSkin: SKINS[nextIndex].id });
      },
    }),
    {
      name: SKIN_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ activeSkin: state.activeSkin }),
      merge: (persistedState, currentState) => {
        const candidate = (persistedState as Partial<SkinState> | undefined)
          ?.activeSkin;

        return {
          ...currentState,
          activeSkin:
            typeof candidate === "string" && isSkinId(candidate)
              ? candidate
              : currentState.activeSkin,
        };
      },
    },
  ),
);

