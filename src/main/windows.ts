import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { BrowserWindow } from "electron";
import { MIN_PET_HEIGHT, MIN_PET_WIDTH } from "./pet-window";

const RENDERER_FILE = join(__dirname, "../renderer/index.html");
export const MENU_WINDOW_WIDTH = 346;
export const MENU_WINDOW_HEIGHT = 610;

function getRendererLocation(surface?: "menu"): string {
  const rendererUrl = process.env.ELECTRON_RENDERER_URL;
  if (rendererUrl) {
    const url = new URL(rendererUrl);
    if (surface) {
      url.searchParams.set("surface", surface);
    }
    return url.href;
  }

  const fileUrl = pathToFileURL(RENDERER_FILE).href;
  return surface ? `${fileUrl}?surface=${surface}` : fileUrl;
}

function configureRenderer(window: BrowserWindow): void {
  const rendererUrl = process.env.ELECTRON_RENDERER_URL;
  const baseFileUrl = pathToFileURL(RENDERER_FILE).href;

  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event, url) => {
    const allowed = rendererUrl
      ? new URL(url).origin === new URL(rendererUrl).origin
      : url.startsWith(baseFileUrl);

    if (!allowed) {
      event.preventDefault();
    }
  });

  window.webContents.setZoomFactor(1);
  window.webContents.on("did-finish-load", () => {
    if (!window.webContents.isDestroyed()) {
      window.webContents.setZoomFactor(1);
    }
  });
}

function loadRenderer(window: BrowserWindow, surface?: "menu"): void {
  const location = getRendererLocation(surface);
  if (location.startsWith("file:")) {
    void window.loadFile(
      RENDERER_FILE,
      surface ? { query: { surface } } : undefined,
    );
    return;
  }
  void window.loadURL(location);
}

export function createMainWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 430,
    height: 740,
    minWidth: MIN_PET_WIDTH,
    minHeight: MIN_PET_HEIGHT,
    frame: false,
    transparent: true,
    hasShadow: false,
    show: false,
    backgroundColor: "#00000000",
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });

  window.once("ready-to-show", () => {
    window.show();
  });

  configureRenderer(window);
  loadRenderer(window);

  return window;
}

export function createMenuWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: MENU_WINDOW_WIDTH,
    height: MENU_WINDOW_HEIGHT,
    minWidth: MENU_WINDOW_WIDTH,
    minHeight: MENU_WINDOW_HEIGHT,
    maxWidth: MENU_WINDOW_WIDTH,
    maxHeight: MENU_WINDOW_HEIGHT,
    frame: false,
    transparent: true,
    hasShadow: false,
    show: false,
    resizable: false,
    movable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    backgroundColor: "#00000000",
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });

  window.once("ready-to-show", () => {
    window.show();
  });
  configureRenderer(window);
  loadRenderer(window, "menu");

  return window;
}

