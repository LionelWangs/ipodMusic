# Interactive Skin Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a runnable Electron desktop shell with three complete, switchable iPod-inspired skins, a shared click-wheel/menu system, responsive collapsed/expanded layouts, and mock player data ready for the later audio engine.

**Architecture:** Electron Vite hosts a sandboxed React renderer behind a typed preload bridge. One Zustand player store owns playback presentation state; a separate persisted skin store selects one of three registry entries. The click wheel and iPod navigation use pure reducers so pointer, keyboard, and future audio behavior share the same state transitions.

**Tech Stack:** Electron, Electron Vite, React, TypeScript, Zustand, Motion, Lucide React, Vitest, Testing Library, Playwright

**Spec:** `docs/superpowers/specs/2026-12-04-lionel-music-design.md`

> **Execution revision:** During Task 8 the user superseded the original two-column design. Tasks 4, 5, 8, and 9 were adapted to a transparent desktop-pet player: visible title bar/window controls and the skin-switcher button were removed, the expanded panel was deleted, the window became `430 x 740` with transparent background, and skin/system controls moved into a custom right-click menu. The ledger records each ruling and its verification evidence.

## Global Constraints

- This plan implements M0 and M1 only; audio streaming and NetEase integration belong to later plans.
- All three skins are complete products, not color-only variants.
- Skin switching preserves the selected track and menu stack and does not recreate the audio instance.
- Renderer security: `nodeIntegration: false`, `contextIsolation: true`, `sandbox: true`; expose only typed preload methods.
- TypeScript strict mode is required.
- Use original hardware rendering and branding; do not include Apple logos or official product artwork.
- Primary UI copy is Simplified Chinese; short hardware labels may stay English.
- Text contrast must be at least 4.5:1 and primary hit targets at least 44 x 44 CSS px.
- Honor `prefers-reduced-motion`.
- Verify the final transparent player at `430 x 740` and across the supported 70%-125% window scale with no text or control overlap.
- Use Lucide icons for product controls when an icon exists.
- No automatic `git commit` or `git push`; user instructions override the normal commit checkpoints. At each checkpoint, provide a suggested commit message only.
- Pin installed dependencies in `package-lock.json`.

## Review Focus

- Wrapping pointer angles near 0/360 degrees must still produce short, predictable wheel steps.
- Rapid skin switching, keyboard changes, and menu movement must not reset the current track or navigation stack.
- Keyboard shortcuts must not fire while the user is editing a text field.
- Collapsed and expanded layouts must remain usable while crossing breakpoints during a live resize.
- Reduced-motion and tab focus must keep every control operable without relying on animation or hover.

---

## File Map

```text
package.json
electron.vite.config.ts
tsconfig.json
tsconfig.node.json
tsconfig.web.json
eslint.config.js
vitest.config.ts
src/
  main/
    index.ts
    windows.ts
    ipc.ts
  preload/
    index.ts
    index.d.ts
  shared/
    desktop-api.ts
    music.ts
  renderer/
    index.html
    src/
      main.tsx
      App.tsx
      app/
        AppShell.tsx
        TitleBar.tsx
        WindowControls.tsx
      components/
        click-wheel/
          ClickWheel.tsx
          geometry.ts
          useWheelDrag.ts
        expanded-panel/
          ExpandedPanel.tsx
        hardware/
          IpodDevice.tsx
          ScreenContent.tsx
          SkinAtmosphere.tsx
        skin-switcher/
          SkinSwitcher.tsx
          SkinTransition.tsx
      features/
        ipod-menu/
          navigation.ts
          menu-data.ts
        player/
          player-store.ts
      skins/
        registry.ts
        types.ts
      state/
        skin-store.ts
      styles/
        global.css
        tokens.css
tests/
  setup.ts
  e2e/
    electron-skins.spec.ts
    playwright.config.ts
```

---

### Task 1: Bootstrap the Secure Electron Application

**Files:**
- Create: `package.json`
- Create: `electron.vite.config.ts`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `tsconfig.web.json`
- Create: `eslint.config.js`
- Create: `vitest.config.ts`
- Create: `tests/setup.ts`
- Create: `src/main/index.ts`
- Create: `src/main/windows.ts`
- Create: `src/preload/index.ts`
- Create: `src/preload/index.d.ts`
- Create: `src/renderer/index.html`
- Create: `src/renderer/src/main.tsx`
- Create: `src/renderer/src/App.tsx`
- Create: `src/renderer/src/styles/global.css`
- Test: `src/renderer/src/App.test.tsx`

**Interfaces:**
- Consumes: Node.js 22 or newer and npm.
- Produces: `App(): JSX.Element`; an Electron window sized `920 x 760` with minimum size `430 x 680`; `npm run dev`, `npm run build`, `npm run test`, `npm run typecheck`.

- [ ] **Step 1: Write the failing application-shell test**

```tsx
// src/renderer/src/App.test.tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App", () => {
  it("renders an accessible desktop application shell", () => {
    render(<App />);

    expect(
      screen.getByRole("application", { name: "Lionel Music" }),
    ).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Create package configuration and install dependencies**

Use npm. Runtime dependencies are React, Zustand, Motion, and Lucide React. Development dependencies include Electron, Electron Vite, Vite, the React Vite plugin, TypeScript, Vitest, jsdom, Testing Library, jest-dom, ESLint, and Playwright.

Set at least these scripts:

```json
{
  "dev": "electron-vite dev",
  "build": "npm run typecheck && electron-vite build",
  "test": "vitest run",
  "test:watch": "vitest",
  "typecheck": "tsc --noEmit -p tsconfig.web.json && tsc --noEmit -p tsconfig.node.json",
  "lint": "eslint ."
}
```

The `package.json` must use Electron Vite's CommonJS output for main/preload so `__dirname` and `../preload/index.js` resolve consistently. It must include a concrete application `name`, `productName`, `version`, and Electron entry point.

- [ ] **Step 3: Run the test to verify it fails**

Run: `npm run test -- src/renderer/src/App.test.tsx`

Expected: FAIL because `src/renderer/src/App.tsx` does not exist.

- [ ] **Step 4: Implement the minimal secure window and shell**

`createMainWindow()` in `src/main/windows.ts` creates a frameless `BrowserWindow` with:

```ts
{
  width: 920,
  height: 760,
  minWidth: 430,
  minHeight: 680,
  frame: false,
  show: false,
  backgroundColor: "#0d0f10",
  webPreferences: {
    preload: join(__dirname, "../preload/index.js"),
    nodeIntegration: false,
    contextIsolation: true,
    sandbox: true
  }
}
```

`App` returns:

```tsx
<main role="application" aria-label="Lionel Music">
  <div className="app-shell" />
</main>
```

Configure Vitest with jsdom and import `@testing-library/jest-dom/vitest` from `tests/setup.ts`.

- [ ] **Step 5: Run tests and type checks**

Run: `npm run test -- src/renderer/src/App.test.tsx`

Expected: PASS.

Run: `npm run typecheck`

Expected: both Electron and renderer projects pass with exit code 0.

- [ ] **Step 6: Verify the Electron window launches**

Run: `npm run dev`

Expected: an Electron window opens and remains running without a renderer console error.

- [ ] **Step 7: Record the checkpoint without committing**

Suggested commit message:

```text
chore(electron): 初始化安全桌面应用底座
- 建立 Electron Vite、React 与 TypeScript 工程
- 配置窗口安全边界、严格类型检查和 Vitest
- 添加 Electron 无边框窗口启动入口
```

---

### Task 2: Add Shared Music Models and the Mock Player Store

**Files:**
- Create: `src/shared/music.ts`
- Create: `src/renderer/src/features/player/player-store.ts`
- Test: `src/renderer/src/features/player/player-store.test.ts`

**Interfaces:**
- Consumes: Zustand from Task 1.
- Produces:
  - `Track`, `ArtistRef`, `AlbumRef`
  - `usePlayerStore`
  - `PlayerState` methods `togglePlaying()`, `next()`, `previous()`, `selectTrack(index)`, `seek(progressMs)`
  - `mockTracks: Track[]` with at least three valid tracks

- [ ] **Step 1: Write failing player-store tests**

```ts
describe("usePlayerStore", () => {
  beforeEach(() => usePlayerStore.setState(createInitialPlayerState()));

  it("toggles playback without changing the selected track", () => {
    const initialId = usePlayerStore.getState().queue[0].id;
    usePlayerStore.getState().togglePlaying();
    expect(usePlayerStore.getState().isPlaying).toBe(true);
    expect(usePlayerStore.getState().queue[0].id).toBe(initialId);
  });

  it("wraps from the last track to the first track", () => {
    usePlayerStore.getState().selectTrack(mockTracks.length - 1);
    usePlayerStore.getState().next();
    expect(usePlayerStore.getState().currentIndex).toBe(0);
  });

  it("clamps seeking to the current track duration", () => {
    usePlayerStore.getState().seek(Number.MAX_SAFE_INTEGER);
    expect(usePlayerStore.getState().progressMs).toBe(
      mockTracks[0].durationMs,
    );
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test -- src/renderer/src/features/player/player-store.test.ts`

Expected: FAIL because the shared music types and store do not exist.

- [ ] **Step 3: Implement exact domain types and the store**

```ts
export interface ArtistRef {
  id: string;
  name: string;
}

export interface AlbumRef {
  id: string;
  name: string;
  artworkUrl: string;
}

export interface Track {
  id: string;
  title: string;
  artists: ArtistRef[];
  album: AlbumRef;
  durationMs: number;
  source: "mock" | "netease";
}
```

`createInitialPlayerState()` returns a fresh state using `mockTracks`. Keep `queue`, `currentIndex`, `isPlaying`, `progressMs`, and `volume` in the single player store. Do not add audio APIs yet.

- [ ] **Step 4: Run the focused tests**

Run: `npm run test -- src/renderer/src/features/player/player-store.test.ts`

Expected: all three player-store tests pass.

- [ ] **Step 5: Record the checkpoint without committing**

Suggested commit message:

```text
feat(player): 建立共享音乐模型与演示播放状态
- 定义歌曲、歌手和专辑领域类型
- 添加可复用的演示播放队列
- 实现切歌、播放切换与进度边界逻辑
```

---

### Task 3: Implement the Skin Registry and Persisted Active Skin

**Files:**
- Create: `src/renderer/src/skins/types.ts`
- Create: `src/renderer/src/skins/registry.ts`
- Create: `src/renderer/src/state/skin-store.ts`
- Create: `src/renderer/src/styles/tokens.css`
- Test: `src/renderer/src/state/skin-store.test.ts`

**Interfaces:**
- Consumes: Zustand and the persistence middleware from Task 1.
- Produces:
  - `type SkinId = "classic" | "midnight" | "clear"`
  - `interface SkinDefinition`
  - `SKINS: readonly SkinDefinition[]`
  - `getSkin(id: SkinId): SkinDefinition`
  - `isSkinId(value: string): value is SkinId`
  - `useSkinStore` with `activeSkin`, `setSkin(id)`, and `cycleSkin()`
  - localStorage key `lionel-music:skin`

- [ ] **Step 1: Write failing registry and persistence tests**

```ts
describe("skin registry", () => {
  it("defines three uniquely identified skins", () => {
    expect(SKINS.map((skin) => skin.id)).toEqual([
      "classic",
      "midnight",
      "clear",
    ]);
    expect(new Set(SKINS.map((skin) => skin.shortcut)).size).toBe(3);
  });

  it("rejects unknown persisted skin ids", () => {
    expect(isSkinId("classic")).toBe(true);
    expect(isSkinId("unknown")).toBe(false);
  });
});

describe("useSkinStore", () => {
  beforeEach(() => {
    localStorage.clear();
    useSkinStore.setState({ activeSkin: "classic" });
  });

  it("persists the selected skin", async () => {
    useSkinStore.getState().setSkin("clear");
    await waitFor(() => {
      expect(localStorage.getItem("lionel-music:skin")).toContain(
        '"activeSkin":"clear"',
      );
    });
  });

  it("cycles classic to midnight to clear and back", () => {
    useSkinStore.getState().cycleSkin();
    expect(useSkinStore.getState().activeSkin).toBe("midnight");
    useSkinStore.getState().cycleSkin();
    expect(useSkinStore.getState().activeSkin).toBe("clear");
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test -- src/renderer/src/state/skin-store.test.ts`

Expected: FAIL because registry and store modules do not exist.

- [ ] **Step 3: Implement the registry and persisted store**

```ts
export type SkinId = "classic" | "midnight" | "clear";

export interface SkinDefinition {
  id: SkinId;
  name: string;
  shortName: string;
  shortcut: "1" | "2" | "3";
  swatches: readonly [string, string, string];
  motion: {
    menuDurationMs: number;
    wheelDamping: number;
    switchDurationMs: number;
  };
}
```

Registry order is `classic`, `midnight`, `clear`. Use `persist` with `partialize` to persist only `activeSkin`. During rehydration, replace an invalid value with `classic`.

Define all shared tokens in `tokens.css`; skin-specific values live in selectors such as `[data-skin="classic"]`, `[data-skin="midnight"]`, and `[data-skin="clear"]`.

- [ ] **Step 4: Run the focused tests**

Run: `npm run test -- src/renderer/src/state/skin-store.test.ts`

Expected: all registry and persistence tests pass.

- [ ] **Step 5: Record the checkpoint without committing**

Suggested commit message:

```text
feat(skin): 添加三套皮肤注册表与持久化状态
- 定义经典银、午夜玻璃和透明收藏版皮肤元数据
- 建立共享设计令牌和皮肤级 CSS 变量
- 持久化上次选择并校验存储值
```

---

### Task 4: Add the Typed Window Bridge and Custom Title Bar

**Files:**
- Create: `src/shared/desktop-api.ts`
- Create: `src/main/ipc.ts`
- Modify: `src/main/index.ts`
- Modify: `src/preload/index.ts`
- Modify: `src/preload/index.d.ts`
- Create: `src/renderer/src/app/WindowControls.tsx`
- Create: `src/renderer/src/app/TitleBar.tsx`
- Create: `src/renderer/src/app/AppShell.tsx`
- Modify: `src/renderer/src/App.tsx`
- Test: `src/renderer/src/app/WindowControls.test.tsx`

**Interfaces:**
- Consumes: Electron IPC and the secure preload from Task 1.
- Produces:

```ts
export type DesktopPlatform = "darwin" | "win32" | "linux";

export interface WindowControlsApi {
  minimize(): Promise<void>;
  toggleMaximize(): Promise<void>;
  close(): Promise<void>;
}

export interface LionelDesktopApi {
  platform: DesktopPlatform;
  window: WindowControlsApi;
}
```

- [ ] **Step 1: Write a failing window-control test**

```tsx
const minimize = vi.fn().mockResolvedValue(undefined);
const close = vi.fn().mockResolvedValue(undefined);

beforeEach(() => {
  window.lionel = {
    platform: "darwin",
    window: { minimize, toggleMaximize: vi.fn(), close },
  };
});

it("invokes the typed desktop bridge", async () => {
  render(<WindowControls />);
  await userEvent.click(screen.getByRole("button", { name: "最小化" }));
  await userEvent.click(screen.getByRole("button", { name: "关闭" }));
  expect(minimize).toHaveBeenCalledOnce();
  expect(close).toHaveBeenCalledOnce();
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -- src/renderer/src/app/WindowControls.test.tsx`

Expected: FAIL because the bridge and component do not exist.

- [ ] **Step 3: Implement IPC handlers, preload exposure, and title bar**

Use exact IPC channels:

- `lionel:window:minimize`
- `lionel:window:toggle-maximize`
- `lionel:window:close`

Register all handlers once in `registerWindowIpc(getMainWindow)`. Use `ipcRenderer.invoke` in preload and `contextBridge.exposeInMainWorld("lionel", api)`.

`TitleBar` includes:

- A drag region with `-webkit-app-region: drag`.
- Window controls with `-webkit-app-region: no-drag`.
- A reserved right-side slot for the skin switcher.
- Lucide `Minus`, `Square`, and `X` icons.
- Accessible Chinese labels and tooltips.

- [ ] **Step 4: Run tests and verify security flags**

Run: `npm run test -- src/renderer/src/app/WindowControls.test.tsx`

Expected: PASS.

Inspect `src/main/windows.ts` and confirm `nodeIntegration`, `contextIsolation`, and `sandbox` still equal the Task 1 values.

- [ ] **Step 5: Record the checkpoint without committing**

Suggested commit message:

```text
feat(desktop): 接入无边框窗口控制与安全 IPC
- 添加最小化、最大化和关闭窗口的类型化桥接
- 构建可拖动标题栏与桌面窗口按钮
- 保持渲染进程隔离并限制 preload 暴露面
```

---

### Task 5: Build the Skin Switcher, Shortcuts, and Transition

**Files:**
- Create: `src/renderer/src/components/skin-switcher/SkinSwitcher.tsx`
- Create: `src/renderer/src/components/skin-switcher/SkinTransition.tsx`
- Create: `src/renderer/src/components/skin-switcher/SkinSwitcher.test.tsx`
- Modify: `src/renderer/src/app/AppShell.tsx`
- Modify: `src/renderer/src/App.tsx`

**Interfaces:**
- Consumes: `SKINS`, `useSkinStore`, and `TitleBar` slot from Tasks 3 and 4.
- Produces: an accessible switcher button named `切换皮肤`; a popover with three `role="menuitemradio"` controls; global shortcuts `Cmd/Ctrl+1/2/3`.

- [ ] **Step 1: Write failing switch and shortcut tests**

```tsx
it("switches skin from the material button", async () => {
  render(<SkinSwitcher />);
  await userEvent.click(screen.getByRole("button", { name: "切换皮肤" }));
  await userEvent.click(screen.getByRole("menuitemradio", { name: /午夜玻璃/ }));
  expect(useSkinStore.getState().activeSkin).toBe("midnight");
});

it("supports modifier shortcuts", () => {
  render(<SkinSwitcher />);
  fireEvent.keyDown(window, { key: "3", metaKey: true });
  expect(useSkinStore.getState().activeSkin).toBe("clear");
});

it("ignores shortcuts while an input is focused", () => {
  render(
    <>
      <SkinSwitcher />
      <input aria-label="搜索" />
    </>,
  );
  screen.getByRole("textbox", { name: "搜索" }).focus();
  fireEvent.keyDown(window, { key: "2", metaKey: true });
  expect(useSkinStore.getState().activeSkin).toBe("classic");
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test -- src/renderer/src/components/skin-switcher/SkinSwitcher.test.tsx`

Expected: FAIL because `SkinSwitcher` does not exist.

- [ ] **Step 3: Implement the switcher, shortcuts, and non-blocking transition**

- Use three overlapping swatches as the trigger visual.
- Popover closes on Escape, selection, or an outside pointer press.
- `Cmd+1/2/3` on macOS and `Ctrl+1/2/3` elsewhere.
- Ignore shortcuts when the event target is inside `input`, `textarea`, `select`, or `[contenteditable="true"]`.
- Change `data-skin` on the root application element.
- Render `SkinTransition` as a non-blocking decorative `AnimatePresence` layer.
- Do not key or remount `PlayerStore`, navigation state, or the entire application when the skin changes.
- With reduced motion, change the skin without multi-stage animation.

- [ ] **Step 4: Run the focused tests**

Run: `npm run test -- src/renderer/src/components/skin-switcher/SkinSwitcher.test.tsx`

Expected: all switcher tests pass.

- [ ] **Step 5: Verify keyboard accessibility manually**

Run: `npm run dev`

Expected: Tab reaches the material button, Enter opens it, arrow keys move between three radio items, Enter selects, Escape closes, and focus returns to the trigger.

- [ ] **Step 6: Record the checkpoint without committing**

Suggested commit message:

```text
feat(skin): 实现皮肤切换按钮与快捷键
- 添加材质色块切换入口和可访问选择面板
- 支持 Cmd/Ctrl 数字快捷键并避开输入场景
- 添加不打断播放状态的皮肤过渡层
```

---

### Task 6: Implement the Click-Wheel Geometry and Accessible Control

**Files:**
- Create: `src/renderer/src/components/click-wheel/geometry.ts`
- Create: `src/renderer/src/components/click-wheel/useWheelDrag.ts`
- Create: `src/renderer/src/components/click-wheel/ClickWheel.tsx`
- Test: `src/renderer/src/components/click-wheel/geometry.test.ts`
- Test: `src/renderer/src/components/click-wheel/ClickWheel.test.tsx`

**Interfaces:**
- Consumes: `SkinDefinition` motion values from Task 3 and Lucide controls from Task 1.
- Produces:

```ts
export interface Point2D { x: number; y: number }

export function normalizeAngle(angle: number): number;
export function angleFromPoint(point: Point2D, center: Point2D): number;
export function signedAngleDelta(previous: number, current: number): number;
export function stepsFromAngleDelta(delta: number): number;

export interface ClickWheelProps {
  skin: SkinDefinition;
  onStep(delta: number): void;
  onMenu(): void;
  onPrevious(): void;
  onNext(): void;
  onPlayPause(): void;
  onSelect(): void;
}
```

- [ ] **Step 1: Write failing geometry tests**

```ts
it("normalizes angles into a clockwise 0..360 clock", () => {
  expect(normalizeAngle(-10)).toBe(350);
  expect(normalizeAngle(370)).toBe(10);
});

it("uses the short direction across the 0/360 boundary", () => {
  expect(signedAngleDelta(350, 10)).toBe(20);
  expect(signedAngleDelta(10, 350)).toBe(-20);
});

it("returns signed whole steps at an 18 degree threshold", () => {
  expect(stepsFromAngleDelta(35)).toBe(1);
  expect(stepsFromAngleDelta(-37)).toBe(-2);
  expect(stepsFromAngleDelta(17)).toBe(0);
});
```

- [ ] **Step 2: Run geometry tests to verify they fail**

Run: `npm run test -- src/renderer/src/components/click-wheel/geometry.test.ts`

Expected: FAIL because `geometry.ts` does not exist.

- [ ] **Step 3: Implement angle normalization and signed stepping**

Angle zero points upward and increases clockwise. Normalize into `[0, 360)`. Convert the shortest signed delta into the range `(-180, 180]`. Use `Math.trunc(delta / 18)` for whole steps.

- [ ] **Step 4: Run geometry tests to verify they pass**

Run: `npm run test -- src/renderer/src/components/click-wheel/geometry.test.ts`

Expected: PASS.

- [ ] **Step 5: Write failing control tests**

```tsx
it("maps all click-wheel buttons to their callbacks", async () => {
  const props = createClickWheelProps();
  render(<ClickWheel {...props} />);

  await userEvent.click(screen.getByRole("button", { name: "返回" }));
  await userEvent.click(screen.getByRole("button", { name: "上一首" }));
  await userEvent.click(screen.getByRole("button", { name: "下一首" }));
  await userEvent.click(screen.getByRole("button", { name: "播放或暂停" }));
  await userEvent.click(screen.getByRole("button", { name: "确认" }));

  expect(props.onMenu).toHaveBeenCalledOnce();
  expect(props.onPrevious).toHaveBeenCalledOnce();
  expect(props.onNext).toHaveBeenCalledOnce();
  expect(props.onPlayPause).toHaveBeenCalledOnce();
  expect(props.onSelect).toHaveBeenCalledOnce();
});
```

- [ ] **Step 6: Run control tests to verify they fail**

Run: `npm run test -- src/renderer/src/components/click-wheel/ClickWheel.test.tsx`

Expected: FAIL because `ClickWheel` does not exist.

- [ ] **Step 7: Implement pointer dragging and accessible overlays**

`useWheelDrag` keeps the previous angle and unspent angle remainder. On each pointer move:

1. Convert the pointer into polar coordinates.
2. Compute the shortest signed delta.
3. Add it to the remainder.
4. Emit whole steps.
5. Retain the sub-threshold remainder.
6. Clear all drag state on pointer up or cancel.

Use Pointer Events and `setPointerCapture`. The visual wheel must have separate accessible controls for Menu, Previous, Next, Play/Pause, and Select. Hide no functionality behind drag alone.

- [ ] **Step 8: Run both click-wheel test files**

Run: `npm run test -- src/renderer/src/components/click-wheel/geometry.test.ts src/renderer/src/components/click-wheel/ClickWheel.test.tsx`

Expected: all geometry and callback tests pass.

- [ ] **Step 9: Record the checkpoint without committing**

Suggested commit message:

```text
feat(click-wheel): 实现点击轮几何计算与无障碍控制
- 处理跨 0 度和 360 度的顺时针旋转
- 将连续拖动转换为带余量的整数菜单步进
- 为返回、切歌、播放和确认提供独立可访问入口
```

---

### Task 7: Implement the iPod Menu Navigation Reducer

**Files:**
- Create: `src/renderer/src/features/ipod-menu/menu-data.ts`
- Create: `src/renderer/src/features/ipod-menu/navigation.ts`
- Test: `src/renderer/src/features/ipod-menu/navigation.test.ts`

**Interfaces:**
- Consumes: shared `Track` data for labels only.
- Produces:

```ts
export type IpodRoute =
  | "root"
  | "now-playing"
  | "music"
  | "discover"
  | "playlists"
  | "favorites"
  | "search"
  | "account"
  | "settings"
  | "songs"
  | "albums"
  | "artists"
  | "recently-played";

export interface IpodNavigationState {
  stack: IpodRoute[];
  selectedIndexByRoute: Partial<Record<IpodRoute, number>>;
}

export function createNavigationState(): IpodNavigationState;
export function currentRoute(state: IpodNavigationState): IpodRoute;
export function currentSelection(state: IpodNavigationState): number;
export function moveSelection(
  state: IpodNavigationState,
  delta: number,
): IpodNavigationState;
export function selectCurrentItem(state: IpodNavigationState): IpodNavigationState;
export function goBack(state: IpodNavigationState): IpodNavigationState;
```

- [ ] **Step 1: Write failing navigation tests**

```ts
it("moves selection only inside the current route bounds", () => {
  let state = createNavigationState();
  state = moveSelection(state, -1);
  expect(currentSelection(state)).toBe(0);
  state = moveSelection(state, 999);
  expect(currentSelection(state)).toBe(ROOT_MENU_ITEMS.length - 1);
});

it("enters Music and remembers the root selection when going back", () => {
  let state = createNavigationState();
  state = moveSelection(state, 1);
  state = selectCurrentItem(state);
  expect(currentRoute(state)).toBe("music");
  state = moveSelection(state, 2);
  state = goBack(state);
  expect(currentRoute(state)).toBe("root");
  expect(currentSelection(state)).toBe(1);
});

it("keeps selection independently for each route", () => {
  let state = createNavigationState();
  state = moveSelection(state, 1);
  state = selectCurrentItem(state);
  state = moveSelection(state, 2);
  state = goBack(state);
  state = moveSelection(state, 2);
  state = selectCurrentItem(state);
  expect(currentRoute(state)).toBe("playlists");
  expect(currentSelection(state)).toBe(0);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test -- src/renderer/src/features/ipod-menu/navigation.test.ts`

Expected: FAIL because navigation modules do not exist.

**Step 3: Define the menu graph**

Root items in order:

```ts
[
  "Now Playing",
  "Music",
  "Discover",
  "Playlists",
  "Favorites",
  "Search",
  "Account",
  "Settings"
]
```

Music items in order:

```ts
["Songs", "Albums", "Artists", "Recently Played"]
```

`selectCurrentItem` pushes the child route when one exists. `goBack` pops one route while keeping every route's last selection. When only `root` remains, `goBack` replaces the stack with `["now-playing"]`; from Now Playing, it returns to root.

- [ ] **Step 4: Run navigation tests to verify they pass**

Run: `npm run test -- src/renderer/src/features/ipod-menu/navigation.test.ts`

Expected: all navigation tests pass.

- [ ] **Step 5: Record the checkpoint without committing**

Suggested commit message:

```text
feat(menu): 建立 iPod 导航状态机
- 定义主菜单与音乐子菜单路由图
- 保存各层级独立选中位置
- 实现进入、返回和 Now Playing 回退逻辑
```

---

### Task 8: Compose the Hardware, Screens, and Expanded Panel

**Files:**
- Create: `src/renderer/src/components/hardware/SkinAtmosphere.tsx`
- Create: `src/renderer/src/components/hardware/IpodDevice.tsx`
- Create: `src/renderer/src/components/hardware/ScreenContent.tsx`
- Create: `src/renderer/src/components/expanded-panel/ExpandedPanel.tsx`
- Modify: `src/renderer/src/app/AppShell.tsx`
- Modify: `src/renderer/src/App.tsx`
- Modify: `src/renderer/src/styles/global.css`
- Modify: `src/renderer/src/styles/tokens.css`
- Test: `src/renderer/src/components/hardware/IpodDevice.test.tsx`

**Interfaces:**
- Consumes: `usePlayerStore`, `ClickWheel`, navigation reducers, and the active skin from Tasks 2, 3, 6, and 7.
- Produces: a shared device composition rendering `screen`, `click wheel`, and `expanded panel` with `data-testid="ipod-device"` and `data-skin` on the application root.

- [ ] **Step 1: Write failing device-composition tests**

```tsx
it("renders the same current track in every skin", () => {
  const currentTitle = usePlayerStore.getState().queue[0].title;

  for (const skin of SKINS) {
    useSkinStore.setState({ activeSkin: skin.id });
    const { unmount } = render(<App />);
    expect(screen.getByText(currentTitle)).toBeInTheDocument();
    expect(document.querySelector("[role='application']")).toHaveAttribute(
      "data-skin",
      skin.id,
    );
    unmount();
  }
});

it("does not reset selected route or track when skin changes", async () => {
  render(<App />);
  const title = usePlayerStore.getState().queue[0].title;
  useSkinStore.getState().setSkin("midnight");
  expect(screen.getByText(title)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "返回" })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test -- src/renderer/src/components/hardware/IpodDevice.test.tsx`

Expected: FAIL because the device composition and skin-aware App do not exist.

**Step 3: Implement one shared device structure**

`IpodDevice` must contain, in order:

1. `SkinAtmosphere`
2. status strip
3. screen viewport
4. `ClickWheel`
5. hardware brand/engraving

`ScreenContent` switches by route but not by skin. It renders menu rows, Now Playing metadata, and artwork from the shared player store. Skin differences come from `data-skin` CSS and skin-specific pseudo-elements, not duplicated navigation logic.

`ExpandedPanel` contains mock Queue and Lyrics tabs. It uses `aria-selected`, supports arrow-key tabs, and remains mounted when closed so local scroll/selection state can be preserved.

**Step 4: Add responsive shell behavior**

- At widths above 820px, show the device and expanded panel side by side.
- At widths from 600px to 820px, reduce padding and panel width.
- Below 600px, collapse the panel by default and expose an explicit `展开功能面板` button.
- Use container-aware CSS and avoid JS resize listeners unless CSS cannot express the behavior.
- The 430px compact width must keep the device fully visible and the title bar operable.
- Use transform/opacity transitions only for panel reveal.

**Step 5: Add material behavior**

At minimum:

- Classic: satin metal gradients, white wheel, subdued LCD.
- Midnight: dark glass, smoked wheel, OLED screen, restrained red active signal.
- Clear: translucent shell layers, cool edge light, copper internal seam.

No skin may rely solely on hue changes. Do not add floating decorative orbs or blurred background blobs.

- [ ] **Step 6: Run component tests**

Run: `npm run test -- src/renderer/src/components/hardware/IpodDevice.test.tsx`

Expected: PASS.

- [ ] **Step 7: Verify keyboard focus and reduced motion**

Run: `npm run dev`

Expected:

- Tab reaches title bar controls, skin switcher, wheel controls, and panel tabs.
- Focus is always visible.
- With macOS “Reduce motion” enabled, no continuous hardware float or parallax remains.
- No controls overlap at 430px.

- [ ] **Step 8: Record the checkpoint without committing**

Suggested commit message:

```text
feat(ui): 组装三套 iPod 皮肤与桌面功能面板
- 使用统一设备结构承载屏幕、点击轮和品牌区
- 实现经典银、午夜玻璃和透明收藏版材质层
- 添加响应式展开面板与无布局跳动的收起交互
```

---

### Task 9: Add Electron Visual and Interaction Smoke Tests

**Files:**
- Create: `tests/e2e/playwright.config.ts`
- Create: `tests/e2e/electron-skins.spec.ts`
- Modify: `package.json`
- Modify: `src/renderer/src/App.tsx`
- Modify: `src/renderer/src/components/click-wheel/ClickWheel.tsx`
- Modify: `src/renderer/src/components/skin-switcher/SkinSwitcher.tsx`

**Interfaces:**
- Consumes: built Electron application and all M1 controllers from Tasks 1-8.
- Produces: a Playwright Electron smoke suite and one screenshot per skin under `test-results/skins/`.

- [ ] **Step 1: Write the failing Electron smoke test**

```ts
test("all skins are reachable and preserve the current track", async () => {
  const app = await electron.launch({ args: ["."] });
  const page = await app.firstWindow();

  const title = page.getByTestId("current-track-title");
  const initialTitle = await title.textContent();

  for (const [shortcut, skin] of [
    ["1", "classic"],
    ["2", "midnight"],
    ["3", "clear"],
  ] as const) {
    await page.keyboard.press(`ControlOrMeta+${shortcut}`);
    await expect(page.locator("[role='application']")).toHaveAttribute(
      "data-skin",
      skin,
    );
    await expect(title).toHaveText(initialTitle ?? "");
    await page.screenshot({
      path: `test-results/skins/${skin}.png`,
      fullPage: true,
    });
  }

  await app.close();
});
```

- [ ] **Step 2: Run the smoke test to verify it fails**

Run: `npm run build && npx playwright test --config tests/e2e/playwright.config.ts`

Expected: FAIL because the current-track test id and/or Electron test configuration is missing.

- [ ] **Step 3: Complete the required stable selectors and test config**

- Build before launching Electron.
- Launch the built app with `_electron.launch`.
- Set the test viewport to `920 x 760`.
- Add `data-testid="current-track-title"` to the Now Playing title element.
- Ensure the application exits cleanly after each test.
- Capture screenshots for all three skins.

- [ ] **Step 4: Run the full verification suite**

Run: `npm run lint`

Expected: exit code 0.

Run: `npm run typecheck`

Expected: exit code 0.

Run: `npm run test`

Expected: all unit and component tests pass.

Run: `npm run build`

Expected: main, preload, and renderer builds complete.

Run: `npm run build && npx playwright test --config tests/e2e/playwright.config.ts`

Expected: the Electron smoke suite passes and writes three nonblank screenshots.

- [ ] **Step 5: Inspect screenshots at required widths**

Use the Electron window and browser screenshot harness to verify:

- 1440px
- 1024px
- 920px
- 760px
- 430px

Expected: no overlap, clipping, missing artwork, horizontal scrollbar, or unreadable active menu item.

- [ ] **Step 6: Record the checkpoint without committing**

Suggested commit message:

```text
test(app): 添加三套皮肤 Electron 冒烟测试
- 验证快捷键切换皮肤时当前歌曲保持不变
- 输出三套皮肤自动截图供视觉验收
- 覆盖类型检查、单元测试和桌面构建
```

---

## Self-Review

### Spec Coverage

- M0 secure Electron shell: Task 1 and Task 4.
- Three complete skins: Tasks 3 and 8.
- Skin switcher and persistence: Tasks 3 and 5.
- Click-wheel mouse and keyboard equivalence: Task 6 and Task 9.
- iPod menu routes: Task 7.
- Expanded queue/lyrics panel: Task 8.
- Responsive collapsed/expanded windows: Task 8 and Task 9.
- Reduced motion, contrast, focus, and hit targets: Tasks 5, 6, 8, and 9.
- No playback reset during skin changes: Tasks 5, 8, and 9.
- Original branding: Global Constraints and Task 8.
- Audio streaming and NetEase capabilities: intentionally deferred to the next implementation plans.

### Type Consistency

- `SkinId` and `SkinDefinition` are defined in Task 3 and reused unchanged.
- `ClickWheelProps` in Task 6 consumes the Task 3 `SkinDefinition`.
- `Track` in Task 2 is the only song type used by Task 8.
- `IpodRoute` and navigation functions in Task 7 match the App integration in Task 8.
- IPC channel names and `LionelDesktopApi` are defined only in Task 4.

### Review Focus Coverage

- Angle wrap: Task 6 geometry tests.
- State preservation during switching: Tasks 5, 8, and 9.
- Shortcut/input conflict: Task 5.
- Live responsive resizing: Task 8 and Task 9 screenshot widths.
- Reduced motion and focus: Tasks 5, 6, 8, and 9.
