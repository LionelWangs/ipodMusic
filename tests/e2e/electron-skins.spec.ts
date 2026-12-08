import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { test, expect } from "@playwright/test";
import { _electron as electron } from "playwright";

test("30% scale shrinks the native window while keeping the logical canvas", async () => {
  const userDataDir = await mkdtemp(join(tmpdir(), "lionel-music-scale-e2e-"));
  const electronApp = await electron.launch({
    args: ["."],
    env: {
      ...process.env,
      LIONEL_USER_DATA_DIR: userDataDir,
    },
  });

  try {
    const page = await electronApp.firstWindow();
    await page.waitForLoadState("domcontentloaded");

    const readBounds = async () => {
      const native = await electronApp.evaluate(({ BrowserWindow }) => {
        const window = BrowserWindow.getAllWindows()[0];
        return window ? window.getBounds() : null;
      });
      const viewport = await page.evaluate(() => ({
        width: innerWidth,
        height: innerHeight,
      }));

      return { native, viewport };
    };

    const before = await readBounds();
    await page.evaluate(() => window.lionel?.pet.setScale(0.3));
    await page.waitForTimeout(250);
    const after = await readBounds();

    expect(after.native?.width).toBe(129);
    expect(after.native?.height).toBe(222);
    expect(after.viewport.width).toBe(430);
    expect(after.viewport.height).toBe(740);
    expect(after.native?.x).toBe(before.native?.x);
    expect(after.native?.y).toBe(before.native?.y);
  } finally {
    await electronApp.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});

test("renderer zoom resets after restarting the app", async () => {
  const userDataDir = await mkdtemp(join(tmpdir(), "lionel-zoom-reset-e2e-"));
  const launch = () =>
    electron.launch({
      args: ["."],
      env: { ...process.env, LIONEL_USER_DATA_DIR: userDataDir },
    });
  const readViewport = async (electronApp: Awaited<ReturnType<typeof launch>>) => {
    const page = await electronApp.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    return page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
  };

  try {
    const firstApp = await launch();
    const page = await firstApp.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    await page.evaluate(() => window.lionel?.pet.setScale(0.3));
    await page.waitForTimeout(250);
    await firstApp.close();

    const secondApp = await launch();
    expect(await readViewport(secondApp)).toEqual({
      width: 430,
      height: 740,
    });
    await secondApp.close();
  } finally {
    await rm(userDataDir, { recursive: true, force: true });
  }
});

test("landscape mode resizes the player and shows Cover Flow", async () => {
  const userDataDir = await mkdtemp(join(tmpdir(), "lionel-landscape-e2e-"));
  const electronApp = await electron.launch({
    args: ["."],
    env: { ...process.env, LIONEL_USER_DATA_DIR: userDataDir },
  });

  try {
    const page = await electronApp.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    const device = await page.getByTestId("ipod-device").boundingBox();
    await page.mouse.click(
      (device?.x ?? 0) + (device?.width ?? 0) / 2,
      (device?.y ?? 0) + (device?.height ?? 0) / 2,
      { button: "right" },
    );
    await expect
      .poll(() =>
        electronApp
          .windows()
          .some((window) => window.url().includes("surface=menu")),
      )
      .toBe(true);

    const menuPage = electronApp
      .windows()
      .find((window) => window.url().includes("surface=menu"));
    if (!menuPage) {
      throw new Error("Menu window page was not found");
    }

    await menuPage.getByRole("tab", { name: "系统" }).click();
    await menuPage.getByRole("switch", { name: /横屏模式/ }).click();
    await page.waitForTimeout(300);

    const bounds = await electronApp.evaluate(
      ({ BrowserWindow }) =>
        BrowserWindow.getAllWindows().find(
          (window) => !window.webContents.getURL().includes("surface=menu"),
        )?.getBounds(),
    );
    expect(bounds?.width).toBe(740);
    expect(bounds?.height).toBe(430);
    await expect(page.getByTestId("cover-flow")).toBeVisible();
  } finally {
    await electronApp.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});

test("menu follows the active skin", async () => {
  const userDataDir = await mkdtemp(join(tmpdir(), "lionel-menu-skin-e2e-"));
  const electronApp = await electron.launch({
    args: ["."],
    env: { ...process.env, LIONEL_USER_DATA_DIR: userDataDir },
  });

  try {
    const page = await electronApp.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    const device = await page.getByTestId("ipod-device").boundingBox();
    await page.mouse.click(
      (device?.x ?? 0) + (device?.width ?? 0) / 2,
      (device?.y ?? 0) + (device?.height ?? 0) / 2,
      { button: "right" },
    );
    await expect
      .poll(() =>
        electronApp
          .windows()
          .some((window) => window.url().includes("surface=menu")),
      )
      .toBe(true);

    const menuPage = electronApp
      .windows()
      .find((window) => window.url().includes("surface=menu"));
    if (!menuPage) {
      throw new Error("Menu window page was not found");
    }

    await menuPage.locator(".pet-menu").waitFor();
    const focusStyle = await menuPage.evaluate(() => {
      const close = document.querySelector<HTMLElement>(
        '[aria-label="关闭菜单"]',
      );
      const body = document.querySelector<HTMLElement>(".pet-menu__body");
      return {
        outline: close ? getComputedStyle(close).outlineWidth : "missing",
        scrollbar: body ? getComputedStyle(body).scrollbarWidth : "auto",
      };
    });
    expect(focusStyle).toEqual({ outline: "1px", scrollbar: "thin" });

    const readStyle = () =>
      menuPage.locator(".pet-menu").evaluate((element) => ({
        background: getComputedStyle(element).backgroundColor,
        color: getComputedStyle(element).color,
      }));

    expect(await readStyle()).toEqual({
      background: "rgba(235, 237, 235, 0.96)",
      color: "rgb(38, 48, 42)",
    });

    await menuPage.getByRole("button", { name: /午夜玻璃/ }).click();
    await expect.poll(readStyle).toEqual({
      background: "rgba(9, 10, 11, 0.96)",
      color: "rgb(255, 248, 242)",
    });

    await menuPage.getByRole("button", { name: /透明收藏版/ }).click();
    await expect.poll(readStyle).toEqual({
      background: "rgba(17, 43, 40, 0.88)",
      color: "rgb(239, 255, 250)",
    });
  } finally {
    await electronApp.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});

test("settings menu stays a fixed independent window while scaling", async () => {
  const userDataDir = await mkdtemp(join(tmpdir(), "lionel-menu-window-e2e-"));
  const electronApp = await electron.launch({
    args: ["."],
    env: { ...process.env, LIONEL_USER_DATA_DIR: userDataDir },
  });

  try {
    const page = await electronApp.firstWindow();
    await page.waitForLoadState("domcontentloaded");
    const device = await page.getByTestId("ipod-device").boundingBox();
    await page.mouse.click(
      (device?.x ?? 0) + (device?.width ?? 0) / 2,
      (device?.y ?? 0) + (device?.height ?? 0) / 2,
      { button: "right" },
    );
    await page.waitForTimeout(300);

    const readWindows = () =>
      electronApp.evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows().map((window) => ({
          bounds: window.getBounds(),
          zoom: window.webContents.getZoomFactor(),
          url: window.webContents.getURL(),
        })),
      );

    const before = await readWindows();
    expect(before).toHaveLength(2);
    const menuWindow = before.find((window) =>
      window.url.includes("surface=menu"),
    );
    expect(menuWindow?.bounds.width).toBe(346);
    expect(menuWindow?.bounds.height).toBe(610);
    expect(menuWindow?.zoom).toBe(1);

    const menuPage = electronApp
      .windows()
      .find((window) => window.url().includes("surface=menu"));
    expect(menuPage).toBeDefined();
    if (!menuPage) {
      throw new Error("Menu window page was not found");
    }
    expect(await menuPage.evaluate(() => innerWidth)).toBe(346);
    expect(await menuPage.evaluate(() => innerHeight)).toBe(610);

    await page.evaluate(() => window.lionel?.pet.setScale(0.3));
    await page.waitForTimeout(300);

    const after = await readWindows();
    const scaledMenuWindow = after.find((window) =>
      window.url.includes("surface=menu"),
    );
    expect(scaledMenuWindow?.bounds).toEqual(menuWindow?.bounds);
    expect(scaledMenuWindow?.zoom).toBe(1);
    expect(await menuPage.evaluate(() => innerWidth)).toBe(346);
    expect(await menuPage.evaluate(() => innerHeight)).toBe(610);
  } finally {
    await electronApp.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});

test("all skins show the default QR page when logged out", async () => {
  const screenshotDir = join(process.cwd(), "test-results", "skins");
  await mkdir(screenshotDir, { recursive: true });
  const userDataDir = await mkdtemp(join(tmpdir(), "lionel-music-e2e-"));

  const electronApp = await electron.launch({
    args: ["."],
    env: {
      ...process.env,
      LIONEL_USER_DATA_DIR: userDataDir,
    },
  });

  try {
    const page = await electronApp.firstWindow();
    await page.waitForLoadState("domcontentloaded");

    const application = page.locator("[role='application']");

    expect(await application.getAttribute("data-skin")).toBe("classic");
    await expect(page.getByTestId("ipod-screen")).toHaveAttribute(
      "data-route",
      "account",
    );
    expect(
      await page.evaluate(
        () => getComputedStyle(document.body).backgroundColor,
      ),
    ).toBe("rgba(0, 0, 0, 0)");
    expect(
      await page.locator(".ipod-hardware-image").evaluate(
        (element) => getComputedStyle(element).filter,
      ),
    ).toBe("none");
    expect(
      await page.locator(".desktop-pet-stage").evaluate(
        (element) => getComputedStyle(element, "::after").content,
      ),
    ).toBe("none");

    await page.screenshot({
      path: join(screenshotDir, "classic.png"),
      omitBackground: true,
    });

    for (const [shortcut, skin] of [
      ["2", "midnight"],
      ["3", "clear"],
    ] as const) {
      await page.keyboard.press(`ControlOrMeta+${shortcut}`);
      await expect(application).toHaveAttribute("data-skin", skin);
      await expect(page.getByTestId("ipod-screen")).toHaveAttribute(
        "data-route",
        "account",
      );
      expect(await page.getByTestId("current-track-title").count()).toBe(0);
      await page.screenshot({
        path: join(screenshotDir, `${skin}.png`),
        omitBackground: true,
      });
    }

    const device = page.getByTestId("ipod-device");
    const box = await device.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.click(
      (box?.x ?? 0) + (box?.width ?? 0) / 2,
      (box?.y ?? 0) + (box?.height ?? 0) / 2,
      { button: "right" },
    );
    await expect
      .poll(() =>
        electronApp.windows().some((window) => window.url().includes("surface=menu")),
      )
      .toBe(true);

    const menuPage = electronApp
      .windows()
      .find((window) => window.url().includes("surface=menu"));
    expect(menuPage).toBeDefined();
    if (!menuPage) {
      throw new Error("Menu window page was not found");
    }
    const menu = menuPage.getByRole("dialog", { name: "播放器菜单" });
    await expect(menu).toBeVisible();
    await page.waitForTimeout(250);
    expect(
      await menuPage.locator(".pet-menu-backdrop").evaluate(
        (element) => getComputedStyle(element).backgroundColor,
      ),
    ).toBe("rgba(0, 0, 0, 0)");

    for (const locator of [
      menu.getByRole("button", { name: "关闭菜单" }),
      menu.getByRole("tab", { name: "外观" }),
      menu.getByRole("tab", { name: "系统" }),
      page.locator(".click-wheel__control--previous"),
      page.locator(".click-wheel__control--next"),
      page.locator(".click-wheel__center"),
      menu.getByRole("slider", { name: "尺寸缩放" }),
    ]) {
      const targetBox = await locator.boundingBox();
      expect(targetBox?.width ?? 0).toBeGreaterThanOrEqual(44);
      expect(targetBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    }

    await menu.getByRole("button", { name: /午夜玻璃/ }).click();
    await expect(application).toHaveAttribute("data-skin", "midnight");
    await expect(page.getByTestId("ipod-screen")).toHaveAttribute(
      "data-route",
      "account",
    );
    await menuPage.screenshot({
      path: join(screenshotDir, "context-menu.png"),
      omitBackground: true,
    });

    const scale = menu.getByRole("slider", { name: "尺寸缩放" });
    await scale.evaluate((element) => {
      const input = element as HTMLInputElement;
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set;
      setter?.call(input, "70");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await page.waitForTimeout(350);

    await expect(
      menu.locator(".pet-menu__range-head output").first(),
    ).toHaveText("70%");
    const mainWindowBounds = await electronApp.evaluate(
      ({ BrowserWindow }) =>
        BrowserWindow.getAllWindows().find(
          (window) => !window.webContents.getURL().includes("surface=menu"),
        )?.getBounds(),
    );
    expect(mainWindowBounds?.width).toBe(301);
    expect(mainWindowBounds?.height).toBe(518);

    const scaledMetrics = await menuPage.evaluate(() => {
      const menuBox = document
        .querySelector(".pet-menu")
        ?.getBoundingClientRect();

      return {
        width: innerWidth,
        height: innerHeight,
        menu: menuBox?.toJSON(),
      };
    });
    expect(scaledMetrics.menu?.left ?? -1).toBeGreaterThanOrEqual(0);
    expect(scaledMetrics.menu?.top ?? -1).toBeGreaterThanOrEqual(0);
    expect(scaledMetrics.menu?.right ?? 9999).toBeLessThanOrEqual(
      scaledMetrics.width,
    );
    expect(scaledMetrics.menu?.bottom ?? 9999).toBeLessThanOrEqual(
      scaledMetrics.height,
    );

    const mainWidthBeforeInvalidScale = await page.evaluate(() => innerWidth);
    await page.evaluate(async () => {
      await window.lionel?.pet.setScale(Number.NaN);
    });
    await page.waitForTimeout(150);
    expect(await page.evaluate(() => innerWidth)).toBe(
      mainWidthBeforeInvalidScale,
    );

    let dialogFocusStayedInside = true;
    for (let index = 0; index < 20; index += 1) {
      const focusInside = await menu.evaluate((dialog) =>
        dialog.contains(document.activeElement),
      );
      if (!focusInside) {
        dialogFocusStayedInside = false;
        break;
      }
      await menuPage.keyboard.press("Tab");
    }
    expect(dialogFocusStayedInside).toBe(true);
  } finally {
    await electronApp.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});
