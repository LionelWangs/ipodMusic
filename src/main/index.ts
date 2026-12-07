import { resolve } from "node:path";
import { app, BrowserWindow, screen } from "electron";
import {
  registerDesktopPetIpc,
  registerMenuWindowIpc,
  registerNeteaseIpc,
} from "./ipc";
import {
  createMainWindow,
  createMenuWindow,
  MENU_WINDOW_HEIGHT,
  MENU_WINDOW_WIDTH,
} from "./windows";
import {
  MENU_WINDOW_CHANNELS,
  type MenuWindowAction,
  type MenuWindowState,
} from "../shared/menu-window";

let mainWindow: BrowserWindow | null = null;
let menuWindow: BrowserWindow | null = null;
let menuState: MenuWindowState | null = null;

const getWindows = () =>
  [mainWindow, menuWindow].filter((window): window is BrowserWindow => Boolean(window));

function closeMenuWindow(): void {
  if (menuWindow && !menuWindow.isDestroyed()) {
    menuWindow.close();
  }
  menuWindow = null;
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.focus();
  }
}

function openMenuWindow(state: MenuWindowState): void {
  menuState = state;

  if (!menuWindow || menuWindow.isDestroyed()) {
    menuWindow = createMenuWindow();
    menuWindow.on("closed", () => {
      menuWindow = null;
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.focus();
      }
    });
  }

  const display = screen.getDisplayNearestPoint({
    x: state.anchor.x,
    y: state.anchor.y,
  });
  const gap = 8;
  const x = Math.min(
    Math.max(state.anchor.x, display.workArea.x + gap),
    display.workArea.x + display.workArea.width - MENU_WINDOW_WIDTH - gap,
  );
  const y = Math.min(
    Math.max(state.anchor.y, display.workArea.y + gap),
    display.workArea.y + display.workArea.height - MENU_WINDOW_HEIGHT - gap,
  );

  menuWindow.setBounds(
    { x, y, width: MENU_WINDOW_WIDTH, height: MENU_WINDOW_HEIGHT },
    false,
  );
  menuWindow.webContents.send(MENU_WINDOW_CHANNELS.stateChanged, state);
  menuWindow.show();
  menuWindow.focus();
}

function handleMenuAction(action: MenuWindowAction): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(MENU_WINDOW_CHANNELS.action, action);
  }
}

if (process.env.LIONEL_USER_DATA_DIR) {
  app.setPath("userData", resolve(process.env.LIONEL_USER_DATA_DIR));
}

app.whenReady().then(() => {
  registerDesktopPetIpc(getWindows, () => mainWindow);
  registerNeteaseIpc(getWindows);
  registerMenuWindowIpc(getWindows, {
    getState: () => menuState,
    openMenu: openMenuWindow,
    closeMenu: closeMenuWindow,
    handleAction: handleMenuAction,
  });
  mainWindow = createMainWindow();
  mainWindow.on("closed", () => {
    closeMenuWindow();
    mainWindow = null;
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createMainWindow();
      mainWindow.on("closed", () => {
        closeMenuWindow();
        mainWindow = null;
      });
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

