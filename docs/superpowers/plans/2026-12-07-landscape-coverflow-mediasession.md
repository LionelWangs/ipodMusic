# Landscape Cover Flow and MediaSession Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a landscape Cover Flow mode and publish track artwork/metadata to the system now-playing surface.

**Architecture:** The renderer owns a `landscape` mode and renders either the existing iPod or a new horizontal cover carousel. The main process resizes the player window through a typed IPC channel when that mode changes. A small media-session helper writes `MediaMetadata` and playback handlers from the shared player store.

**Tech Stack:** React 19, TypeScript, Electron IPC, Zustand, Vitest, Playwright, CSS transforms.

**Spec:** `docs/superpowers/specs/2026-12-07-landscape-coverflow-mediasession-design.md`

## Global Constraints

- Do not commit or push.
- Preserve the portrait iPod layout and all existing skin behavior.
- Landscape window bounds are `740x430`; portrait bounds are `430x740`.
- Cover Flow data comes only from `Track.album.artworkUrl` and `usePlayerStore.queue`.
- No third-party Cover Flow library.
- Web preview and jsdom must degrade silently without `MediaSession`/`MediaMetadata`.
- Keep the existing independent settings window and its fixed `346x610` size.

## Review Focus

- MediaSession artwork: a playing track with a non-empty `artworkUrl` must produce metadata containing that exact URL. Test: `media-session.test.ts`.
- Missing browser APIs: absent `mediaSession` or `MediaMetadata` must not throw. Test: `media-session.test.ts`.
- Landscape resize: toggling mode must resize the main window without moving its origin. Test: pure bounds test and E2E.
- Cover Flow selection: wheel steps move the active cover and confirm plays that track. Test: App and CoverFlow component tests.
- Mode isolation: portrait keeps the iPod surface; landscape hides it. Test: App test and E2E.

---

### Task 1: Publish MediaSession metadata

**Files:**
- Create: `src/renderer/src/hooks/media-session.ts`
- Create: `src/renderer/src/hooks/media-session.test.ts`
- Modify: `src/renderer/src/hooks/use-audio-player.ts`

**Interfaces:**
- Produces: `syncMediaSession(track: Track | undefined, isPlaying: boolean, handlers?: { onPlay(): void; onPause(): void; onPrevious(): void; onNext(): void }): void`
- Consumes: `Track` from `src/shared/music.ts` and `usePlayerStore` actions.

- [ ] **Step 1: Write the failing MediaSession tests**

```ts
it("publishes the current track artwork", () => {
  // stub navigator.mediaSession and globalThis.MediaMetadata
  syncMediaSession(track, true);
  expect(metadata.artwork[0].src).toBe(track.album.artworkUrl);
  expect(navigator.mediaSession.playbackState).toBe("playing");
});

it("does nothing when MediaSession is unavailable", () => {
  delete (navigator as Partial<Navigator>).mediaSession;
  expect(() => syncMediaSession(track, true)).not.toThrow();
});
```

- [ ] **Step 2: Run `npx vitest run src/renderer/src/hooks/media-session.test.ts`**

Expected: FAIL because `media-session.ts` does not exist.

- [ ] **Step 3: Implement `syncMediaSession`**

Use capability checks before touching `navigator.mediaSession` or constructing `MediaMetadata`; set `metadata`, `playbackState`, and action handlers; clear metadata when `track` is undefined.

- [ ] **Step 4: Call `syncMediaSession` from `useAudioPlayer`**

Call it whenever `track` or `isPlaying` changes, passing `togglePlaying`, `previous`, and `next` from `usePlayerStore`.

- [ ] **Step 5: Run `npx vitest run src/renderer/src/hooks/media-session.test.ts`**

Expected: PASS.

### Task 2: Add landscape mode plumbing

**Files:**
- Modify: `src/shared/desktop-api.ts`
- Modify: `src/shared/menu-window.ts`
- Modify: `src/preload/index.ts`
- Modify: `src/main/pet-window.ts`
- Modify: `src/main/ipc.ts`
- Modify: `src/main/pet-window.test.ts`
- Modify: `src/renderer/src/components/desktop-pet/DesktopPetMenu.tsx`
- Modify: `src/renderer/src/components/desktop-pet/DesktopPetMenu.test.tsx`
- Modify: `src/renderer/src/menu-app.tsx`

**Interfaces:**
- Produces: `PET_IPC_CHANNELS.setLandscape`, `PetControlsApi.setLandscape(value: boolean): Promise<void>`, `MenuWindowState.isLandscape`, `MenuWindowAction { type: "toggleOrientation" }`.
- Consumes: existing typed IPC and menu action forwarding.

- [ ] **Step 1: Write the failing bounds test**

```ts
it("uses landscape bounds while keeping the origin", () => {
  expect(calculateModeBounds({ x: 120, y: 80, width: 430, height: 740 }, true, { x: 0, y: 0, width: 1440, height: 900 })).toEqual({ x: 120, y: 80, width: 740, height: 430 });
});
```

- [ ] **Step 2: Run `npx vitest run src/main/pet-window.test.ts`**

Expected: FAIL because `calculateModeBounds` does not exist.

- [ ] **Step 3: Add typed landscape channel and state**

Add the constants `LANDSCAPE_WIDTH = 740`, `LANDSCAPE_HEIGHT = 430`, `calculateModeBounds`, the IPC channel, preload method, menu state field, and menu action.

- [ ] **Step 4: Handle `toggleOrientation` in `MenuApp` and `DesktopPetMenu`**

Add a system-tab switch labelled `横屏模式`, send the action through `MenuApp.send`, and update `state.isLandscape` optimistically.

- [ ] **Step 5: Run the focused tests**

Run: `npx vitest run src/main/pet-window.test.ts src/renderer/src/menu-app.test.tsx src/renderer/src/components/desktop-pet/DesktopPetMenu.test.tsx`
Expected: PASS.

### Task 3: Render landscape Cover Flow

**Files:**
- Create: `src/renderer/src/components/hardware/CoverFlow.tsx`
- Create: `src/renderer/src/components/hardware/CoverFlow.test.tsx`
- Modify: `src/renderer/src/App.tsx`
- Modify: `src/renderer/src/App.test.tsx`
- Modify: `src/renderer/src/styles/global.css`
- Modify: `tests/e2e/electron-skins.spec.ts`

**Interfaces:**
- Consumes: `landscape` App state, `usePlayerStore.queue`, `MenuWindowAction.toggleOrientation`.
- Produces: `CoverFlowProps { tracks: Track[]; selectedIndex: number; onSelect(index: number): void }`.

- [ ] **Step 1: Write failing Cover Flow tests**

```tsx
it("marks the centered cover as selected", () => {
  render(<CoverFlow tracks={tracks} selectedIndex={1} onSelect={vi.fn()} />);
  expect(screen.getByTestId("cover-flow-item-1")).toHaveAttribute("aria-current", "true");
});

it("selects a clicked cover", async () => {
  const onSelect = vi.fn();
  render(<CoverFlow tracks={tracks} selectedIndex={0} onSelect={onSelect} />);
  await userEvent.click(screen.getByRole("button", { name: /第二首/ }));
  expect(onSelect).toHaveBeenCalledWith(1);
});
```

- [ ] **Step 2: Run `npx vitest run src/renderer/src/components/hardware/CoverFlow.test.tsx`**

Expected: FAIL because `CoverFlow.tsx` does not exist.

- [ ] **Step 3: Implement `CoverFlow`**

Render one button per track with `aria-label` from song and artist; use inline transform/scale based on distance from `selectedIndex`; center item has `aria-current="true"`.

- [ ] **Step 4: Wire App state and navigation**

Add `landscape` and `coverIndex`; handle `toggleOrientation` by calling `window.lionel.pet.setLandscape(next)`; in landscape, `onStep` moves `coverIndex` within queue bounds and `onSelect` replaces the queue and plays `coverIndex`.

- [ ] **Step 5: Add CSS**

Add a full-surface `.cover-flow` with horizontal flex, perspective, transform/opacity transitions, and a compact now-playing strip; keep reduced-motion transitions disabled.

- [ ] **Step 6: Add E2E landscape assertion**

Open the settings window, switch to the system tab, enable `横屏模式`, and assert the main window bounds become `740x430`.

- [ ] **Step 7: Run full verification**

Run: `npm run test && npm run lint && npx tsc --noEmit -p tsconfig.web.json && npx tsc --noEmit -p tsconfig.node.json && npx electron-vite build && npx playwright test --config tests/e2e/playwright.config.ts`
Expected: all commands exit 0.
