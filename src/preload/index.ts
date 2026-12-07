import { contextBridge, ipcRenderer } from "electron";
import {
  type DesktopPlatform,
  type LionelDesktopApi,
  PET_IPC_CHANNELS,
} from "../shared/desktop-api";
import { NETEASE_IPC_CHANNELS } from "../shared/netease";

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
    getSongUrl: (id) =>
      ipcRenderer.invoke(NETEASE_IPC_CHANNELS.getSongUrl, id),
    logout: () => ipcRenderer.invoke(NETEASE_IPC_CHANNELS.logout),
  },
};

contextBridge.exposeInMainWorld("lionel", desktopApi);

