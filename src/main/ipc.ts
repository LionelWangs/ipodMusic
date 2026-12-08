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
  getNeteaseRecommendations,
  getNeteaseSongUrl,
  getNeteaseStatus,
  logoutNetease,
  searchNeteaseSongs,
  startNeteaseQr,
} from "./netease-service";
import {
  calculateModeBounds,
  calculateScaledPetBounds,
  normalizePetScale,
} from "./pet-window";
import {
  MENU_WINDOW_CHANNELS,
  type MenuWindowAction,
  type MenuWindowState,
} from "../shared/menu-window";

type WindowResolver = () => BrowserWindow[];

function requireTrustedSender(
  event: IpcMainInvokeEvent,
  getMainWindow: WindowResolver,
): BrowserWindow {
  const window = getMainWindow().find(
    (candidate) =>
      event.sender === candidate.webContents &&
      event.senderFrame === candidate.webContents.mainFrame,
  );
  if (!window) {
    throw new Error("Unauthorized desktop-pet IPC sender");
  }

  return window;
}

interface MenuWindowHandlers {
  getState(): MenuWindowState | null;
  openMenu(state: MenuWindowState): void;
  closeMenu(): void;
  handleAction(action: MenuWindowAction): void;
}

export function registerMenuWindowIpc(
  getWindows: WindowResolver,
  handlers: MenuWindowHandlers,
): void {
  ipcMain.handle(MENU_WINDOW_CHANNELS.open, (event, state: MenuWindowState) => {
    requireTrustedSender(event, getWindows);
    handlers.openMenu(state);
  });

  ipcMain.handle(MENU_WINDOW_CHANNELS.close, (event) => {
    requireTrustedSender(event, getWindows);
    handlers.closeMenu();
  });

  ipcMain.handle(MENU_WINDOW_CHANNELS.getState, (event) => {
    requireTrustedSender(event, getWindows);
    return handlers.getState();
  });

  ipcMain.handle(
    MENU_WINDOW_CHANNELS.action,
    (event, action: MenuWindowAction) => {
      requireTrustedSender(event, getWindows);
      handlers.handleAction(action);
    },
  );
}

export function registerDesktopPetIpc(
  getWindows: WindowResolver,
  getMainWindow: () => BrowserWindow | null,
): void {
  ipcMain.handle(PET_IPC_CHANNELS.setScale, (event, requestedScale) => {
    requireTrustedSender(event, getWindows);
    const scale = normalizePetScale(requestedScale);
    const mainWindow = getMainWindow();

    if (!scale || !mainWindow) {
      return;
    }

    const bounds = mainWindow.getBounds();
    const display = screen.getDisplayMatching(bounds);
    mainWindow.setBounds(
      calculateScaledPetBounds(bounds, scale, display.workArea),
      true,
    );
    mainWindow.webContents.setZoomFactor(scale);
  });

  ipcMain.handle(PET_IPC_CHANNELS.setAlwaysOnTop, (event, enabled: unknown) => {
    requireTrustedSender(event, getWindows);
    const mainWindow = getMainWindow();

    if (typeof enabled !== "boolean" || !mainWindow) {
      return;
    }

    mainWindow.setAlwaysOnTop(enabled);
  });

  ipcMain.handle(PET_IPC_CHANNELS.setLandscape, (event, enabled: unknown) => {
    requireTrustedSender(event, getWindows);
    const mainWindow = getMainWindow();

    if (typeof enabled !== "boolean" || !mainWindow) {
      return;
    }

    const bounds = mainWindow.getBounds();
    const display = screen.getDisplayMatching(bounds);
    mainWindow.setBounds(
      calculateModeBounds(bounds, enabled, display.workArea),
      true,
    );
  });

  ipcMain.handle(PET_IPC_CHANNELS.quit, (event) => {
    requireTrustedSender(event, getWindows);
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

  ipcMain.handle(NETEASE_IPC_CHANNELS.searchSongs, async (event, keywords: unknown) => {
    requireTrustedSender(event, getMainWindow);
    if (typeof keywords !== "string" || keywords.trim().length === 0) {
      return [];
    }
    return searchNeteaseSongs(keywords.trim());
  });

  ipcMain.handle(NETEASE_IPC_CHANNELS.getRecommendations, async (event) => {
    requireTrustedSender(event, getMainWindow);
    return getNeteaseRecommendations();
  });

  ipcMain.handle(NETEASE_IPC_CHANNELS.logout, async (event) => {
    requireTrustedSender(event, getMainWindow);
    await logoutNetease();
  });
}

