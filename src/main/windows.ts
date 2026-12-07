import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { BrowserWindow } from "electron";

export function createMainWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 430,
    height: 740,
    minWidth: 301,
    minHeight: 518,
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

  const rendererUrl = process.env.ELECTRON_RENDERER_URL;
  const rendererFile = join(__dirname, "../renderer/index.html");
  const allowedRendererUrl = rendererUrl
    ? new URL(rendererUrl).origin
    : pathToFileURL(rendererFile).href;

  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event, url) => {
    const allowed = rendererUrl
      ? new URL(url).origin === allowedRendererUrl
      : url === allowedRendererUrl;

    if (!allowed) {
      event.preventDefault();
    }
  });

  if (rendererUrl) {
    void window.loadURL(rendererUrl);
  } else {
    void window.loadFile(rendererFile);
  }

  return window;
}

