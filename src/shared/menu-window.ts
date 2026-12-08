export const MENU_WINDOW_CHANNELS = {
  open: "lionel:menu:open",
  close: "lionel:menu:close",
  getState: "lionel:menu:get-state",
  stateChanged: "lionel:menu:state-changed",
  action: "lionel:menu:action",
} as const;

export interface MenuAnchor {
  x: number;
  y: number;
}

export interface MenuWindowState {
  anchor: MenuAnchor;
  opacity: number;
  scale: number;
  alwaysOnTop: boolean;
  activeSkin: string;
  isPlaying: boolean;
  isBackFacing: boolean;
  isLandscape: boolean;
}

export type MenuWindowAction =
  | { type: "setOpacity"; value: number }
  | { type: "setScale"; value: number }
  | { type: "setAlwaysOnTop"; value: boolean }
  | { type: "setSkin"; value: string }
  | { type: "togglePlayback" }
  | { type: "previous" }
  | { type: "next" }
  | { type: "openAccount" }
  | { type: "openPlaylists" }
  | { type: "toggleView" }
  | { type: "toggleOrientation" };

export interface MenuWindowApi {
  open(state: MenuWindowState): Promise<void>;
  close(): Promise<void>;
  getState(): Promise<MenuWindowState | null>;
  action(action: MenuWindowAction): Promise<void>;
  onAction(listener: (action: MenuWindowAction) => void): () => void;
  onState(listener: (state: MenuWindowState) => void): () => void;
}
