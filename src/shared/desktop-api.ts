import type { NeteaseApi } from "./netease";
import type { MenuWindowApi } from "./menu-window";

export type DesktopPlatform = "darwin" | "win32" | "linux";

export interface PetControlsApi {
  setScale(scale: number): Promise<void>;
  setAlwaysOnTop(value: boolean): Promise<void>;
  setLandscape(value: boolean): Promise<void>;
  quit(): Promise<void>;
}

export interface LionelDesktopApi {
  platform: DesktopPlatform;
  pet: PetControlsApi;
  netease: NeteaseApi;
  menu?: MenuWindowApi;
}

export const PET_IPC_CHANNELS = {
  setScale: "lionel:pet:set-scale",
  setAlwaysOnTop: "lionel:pet:set-always-on-top",
  setLandscape: "lionel:pet:set-landscape",
  quit: "lionel:pet:quit",
} as const;

declare global {
  interface Window {
    lionel?: LionelDesktopApi;
  }
}

