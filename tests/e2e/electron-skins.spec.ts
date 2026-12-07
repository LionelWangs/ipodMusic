import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { test, expect } from "@playwright/test";
import { _electron as electron } from "playwright";

test("all skins show honest empty states in the transparent desktop-pet player", async () => {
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
    await expect(page.getByText("暂无播放曲目")).toBeVisible();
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
      await expect(page.getByText("暂无播放曲目")).toBeVisible();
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

    const menu = page.getByRole("dialog", { name: "播放器菜单" });
    await expect(menu).toBeVisible();
    await page.waitForTimeout(250);
    expect(
      await page.locator(".pet-menu-backdrop").evaluate(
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
    await expect(page.getByText("暂无播放曲目")).toBeVisible();
    await page.screenshot({
      path: join(screenshotDir, "context-menu.png"),
      omitBackground: true,
    });

    const scale = menu.getByRole("slider", { name: "尺寸缩放" });
    await scale.evaluate((element) => {
      const input = element as HTMLInputElement;
      input.value = "70";
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await page.waitForTimeout(350);

    const scaledMetrics = await page.evaluate(() => {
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

    const widthBeforeInvalidScale = scaledMetrics.width;
    await page.evaluate(async () => {
      await window.lionel?.pet.setScale(Number.NaN);
    });
    await page.waitForTimeout(150);
    expect(await page.evaluate(() => innerWidth)).toBe(widthBeforeInvalidScale);

    let dialogFocusStayedInside = true;
    for (let index = 0; index < 20; index += 1) {
      const focusInside = await menu.evaluate((dialog) =>
        dialog.contains(document.activeElement),
      );
      if (!focusInside) {
        dialogFocusStayedInside = false;
        break;
      }
      await page.keyboard.press("Tab");
    }
    expect(dialogFocusStayedInside).toBe(true);
  } finally {
    await electronApp.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});
