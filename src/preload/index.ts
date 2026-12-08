import { contextBridge, ipcRenderer } from "electron";
import {
  type DesktopPlatform,
  type LionelDesktopApi,
  PET_IPC_CHANNELS,
} from "../shared/desktop-api";
import { NETEASE_IPC_CHANNELS } from "../shared/netease";
import {
  MENU_WINDOW_CHANNELS,
  type MenuWindowAction,
  type MenuWindowState,
} from "../shared/menu-window";

function getDesktopPlatform(): DesktopPlatform {
  if (
    process.platform === "darwin" ||
    process.platform === "win32" ||
    process.platform === "linux"
  ) {
    return process.platform;
  }

  return "linux";
}

const desktopApi: LionelDesktopApi = {
  platform: getDesktopPlatform(),
  pet: {
    setScale: (scale) => ipcRenderer.invoke(PET_IPC_CHANNELS.setScale, scale),
    setAlwaysOnTop: (value) =>
      ipcRenderer.invoke(PET_IPC_CHANNELS.setAlwaysOnTop, value),
    setLandscape: (value) =>
      ipcRenderer.invoke(PET_IPC_CHANNELS.setLandscape, value),
    quit: () => ipcRenderer.invoke(PET_IPC_CHANNELS.quit),
  },
  netease: {
    startQr: () => ipcRenderer.invoke(NETEASE_IPC_CHANNELS.startQr),
    checkQr: (key) => ipcRenderer.invoke(NETEASE_IPC_CHANNELS.checkQr, key),
    getStatus: () => ipcRenderer.invoke(NETEASE_IPC_CHANNELS.getStatus),
    getPlaylists: () =>
      ipcRenderer.invoke(NETEASE_IPC_CHANNELS.getPlaylists),
    getPlaylistTracks: (id) =>
      ipcRenderer.invoke(NETEASE_IPC_CHANNELS.getPlaylistTracks, id),
    searchSongs: (keywords) =>
      ipcRenderer.invoke(NETEASE_IPC_CHANNELS.searchSongs, keywords),
    getRecommendations: () =>
      ipcRenderer.invoke(NETEASE_IPC_CHANNELS.getRecommendations),
    getSongUrl: (id) =>
      ipcRenderer.invoke(NETEASE_IPC_CHANNELS.getSongUrl, id),
    logout: () => ipcRenderer.invoke(NETEASE_IPC_CHANNELS.logout),
  },
  menu: {
    open: (state: MenuWindowState) =>
      ipcRenderer.invoke(MENU_WINDOW_CHANNELS.open, state),
    close: () => ipcRenderer.invoke(MENU_WINDOW_CHANNELS.close),
    getState: () => ipcRenderer.invoke(MENU_WINDOW_CHANNELS.getState),
    action: (action: MenuWindowAction) =>
      ipcRenderer.invoke(MENU_WINDOW_CHANNELS.action, action),
    onAction: (listener: (action: MenuWindowAction) => void) => {
      const wrapped = (_event: unknown, action: MenuWindowAction) =>
        listener(action);
      ipcRenderer.on(MENU_WINDOW_CHANNELS.action, wrapped);
      return () => ipcRenderer.off(MENU_WINDOW_CHANNELS.action, wrapped);
    },
    onState: (listener: (state: MenuWindowState) => void) => {
      const wrapped = (_event: unknown, state: MenuWindowState) =>
        listener(state);
      ipcRenderer.on(MENU_WINDOW_CHANNELS.stateChanged, wrapped);
      return () =>
        ipcRenderer.off(MENU_WINDOW_CHANNELS.stateChanged, wrapped);
    },
  },
};

contextBridge.exposeInMainWorld("lionel", desktopApi);

