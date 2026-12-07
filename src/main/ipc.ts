import {
  app,
  BrowserWindow,
  ipcMain,
  screen,
  type IpcMainInvokeEvent,
} from "electron";
import { PET_IPC_CHANNELS } from "../shared/desktop-api";
import { NETEASE_IPC_CHANNELS } from "../shared/netease";
import {
  checkNeteaseQr,
  getNeteasePlaylistTracks,
  getNeteasePlaylists,
  getNeteaseSongUrl,
  getNeteaseStatus,
  logoutNetease,
  startNeteaseQr,
} from "./netease-service";
import {
  calculateCenteredPetBounds,
  normalizePetScale,
} from "./pet-window";

type WindowResolver = () => BrowserWindow | null;

function requireTrustedSender(
  event: IpcMainInvokeEvent,
  getMainWindow: WindowResolver,
): BrowserWindow {
  const window = getMainWindow();
  if (
    !window ||
    event.sender !== window.webContents ||
    event.senderFrame !== window.webContents.mainFrame
  ) {
    throw new Error("Unauthorized desktop-pet IPC sender");
  }

  return window;
}

export function registerDesktopPetIpc(getMainWindow: WindowResolver): void {
  ipcMain.handle(PET_IPC_CHANNELS.setScale, (event, requestedScale) => {
    const window = requireTrustedSender(event, getMainWindow);
    const scale = normalizePetScale(requestedScale);

    if (!scale) {
      return;
    }

    const bounds = window.getBounds();
    const display = screen.getDisplayMatching(bounds);
    window.setBounds(
      calculateCenteredPetBounds(bounds, scale, display.workArea),
      true,
    );
  });

  ipcMain.handle(PET_IPC_CHANNELS.setAlwaysOnTop, (event, enabled: unknown) => {
    const window = requireTrustedSender(event, getMainWindow);

    if (typeof enabled !== "boolean") {
      return;
    }

    window.setAlwaysOnTop(enabled);
  });

  ipcMain.handle(PET_IPC_CHANNELS.quit, (event) => {
    requireTrustedSender(event, getMainWindow);
    app.quit();
  });
}

export function registerNeteaseIpc(getMainWindow: WindowResolver): void {
  ipcMain.handle(NETEASE_IPC_CHANNELS.startQr, async (event) => {
    requireTrustedSender(event, getMainWindow);
    return startNeteaseQr();
  });

  ipcMain.handle(NETEASE_IPC_CHANNELS.checkQr, async (event, key: unknown) => {
    requireTrustedSender(event, getMainWindow);
    if (typeof key !== "string" || key.length === 0) {
      throw new Error("Invalid QR key");
    }
    return checkNeteaseQr(key);
  });

  ipcMain.handle(NETEASE_IPC_CHANNELS.getStatus, async (event) => {
    requireTrustedSender(event, getMainWindow);
    return getNeteaseStatus();
  });

  ipcMain.handle(NETEASE_IPC_CHANNELS.getPlaylists, async (event) => {
    requireTrustedSender(event, getMainWindow);
    return getNeteasePlaylists();
  });

  ipcMain.handle(
    NETEASE_IPC_CHANNELS.getPlaylistTracks,
    async (event, id: unknown) => {
      requireTrustedSender(event, getMainWindow);
      if (typeof id !== "string" || id.length === 0) {
        throw new Error("Invalid playlist id");
      }
      return getNeteasePlaylistTracks(id);
    },
  );

  ipcMain.handle(NETEASE_IPC_CHANNELS.getSongUrl, async (event, id: unknown) => {
    requireTrustedSender(event, getMainWindow);
    if (typeof id !== "string" || id.length === 0) {
      throw new Error("Invalid song id");
    }
    return getNeteaseSongUrl(id);
  });

  ipcMain.handle(NETEASE_IPC_CHANNELS.logout, async (event) => {
    requireTrustedSender(event, getMainWindow);
    await logoutNetease();
  });
}

