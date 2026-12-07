import type { LionelDesktopApi } from "../shared/desktop-api";

declare global {
  interface Window {
    lionel?: LionelDesktopApi;
  }
}

export {};


