import { resolve } from "node:path";
import { app, BrowserWindow } from "electron";
import { registerDesktopPetIpc, registerNeteaseIpc } from "./ipc";
import { createMainWindow } from "./windows";

let mainWindow: BrowserWindow | null = null;

if (process.env.LIONEL_USER_DATA_DIR) {
  app.setPath("userData", resolve(process.env.LIONEL_USER_DATA_DIR));
}

app.whenReady().then(() => {
  registerDesktopPetIpc(() => mainWindow);
  registerNeteaseIpc(() => mainWindow);
  mainWindow = createMainWindow();
  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createMainWindow();
      mainWindow.on("closed", () => {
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

