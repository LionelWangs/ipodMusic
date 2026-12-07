# Context Menu Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the oversized lime-green right-click modal with a compact, skin-aware context panel that stays inside the transparent player window.

**Architecture:** `App.tsx` captures the right-click point and passes it to `DesktopPetMenu`. The menu measures its rendered size and uses a pure clamping helper to place itself near the pointer. Existing dialog semantics, focus handling and feature callbacks remain unchanged; visual styling moves to per-skin menu tokens.

**Tech Stack:** React 19, TypeScript, Electron, Vitest, Playwright, CSS custom properties.

**Spec:** `docs/superpowers/specs/2026-12-07-context-menu-refactor-design.md`

## Global Constraints

- Do not commit or push.
- Keep `role="dialog"` and the accessible name `播放器菜单`.
- Keep close, tabs, playback buttons, account/playlist entries, skins, sliders, always-on-top switch and quit action.
- Keep close, tab, playback and slider targets at least 44 x 44 CSS px; the existing e2e test enforces this.
- Keep Escape close, outside click close, Tab focus trap and arrow/Home/End tab navigation.
- Do not touch the user's uncommitted search, click-wheel or NetEase changes.
- All menu colors must come from skin CSS variables; no `#d8ff68` inside `.pet-menu` selectors.

## Review Focus

- Right-click near the right or bottom window edge: the panel must clamp with an 8px gap. Test: `menu-position.test.ts` edge cases plus existing e2e bounds assertions.
- Classic, Midnight and Clear skins: the menu accent and surface must match that skin and stay readable. Test: computed-style check in the e2e run and screenshot review of `test-results/skins/context-menu.png`.
- Small viewport: the panel must cap at `calc(100vh - 16px)` and scroll only in its body. Test: existing e2e bounds assertion and manual window-height check.
- Reduced motion: the panel entrance animation must be disabled. Test: existing `prefers-reduced-motion` CSS rule remains in place.
- Existing keyboard behavior: focus trap and tab arrow navigation survive markup changes. Test: `DesktopPetMenu.test.tsx` cases.

---

### Task 1: Anchor the menu at the right-click point

**Files:**
- Create: `src/renderer/src/components/desktop-pet/menu-position.ts`
- Create: `src/renderer/src/components/desktop-pet/menu-position.test.ts`
- Modify: `src/renderer/src/App.tsx`
- Modify: `src/renderer/src/components/desktop-pet/DesktopPetMenu.tsx`
- Test: `src/renderer/src/components/desktop-pet/DesktopPetMenu.test.tsx`

**Interfaces:**
- Consumes: React `MouseEvent<HTMLElement>.clientX/clientY` from the existing `onContextMenu` handler.
- Produces: `clampMenuPosition(anchor: MenuPoint, menu: MenuSize, viewport: MenuSize, gap?: number): MenuPoint`; `DesktopPetMenuProps.anchor: MenuPoint`.

- [ ] **Step 1: Write the failing position tests**

```ts
import { describe, expect, it } from "vitest";
import { clampMenuPosition } from "./menu-position";

describe("clampMenuPosition", () => {
  it("keeps a position that already fits", () => {
    expect(
      clampMenuPosition(
        { x: 100, y: 120 },
        { width: 320, height: 500 },
        { width: 430, height: 740 },
      ),
    ).toEqual({ x: 100, y: 120 });
  });

  it("clamps to the bottom-right edge with an 8px gap", () => {
    expect(
      clampMenuPosition(
        { x: 410, y: 720 },
        { width: 320, height: 500 },
        { width: 430, height: 740 },
      ),
    ).toEqual({ x: 102, y: 232 });
  });

  it("clamps negative coordinates", () => {
    expect(
      clampMenuPosition(
        { x: -20, y: -10 },
        { width: 320, height: 500 },
        { width: 430, height: 740 },
      ),
    ).toEqual({ x: 8, y: 8 });
  });
});
```

- [ ] **Step 2: Run the position tests and confirm they fail**

Run: `npx vitest run src/renderer/src/components/desktop-pet/menu-position.test.ts`
Expected: FAIL because `menu-position.ts` does not exist.

- [ ] **Step 3: Implement the pure helper**

Create `menu-position.ts` with exported `MenuPoint` and `MenuSize` (`{ x: number; y: number }` and `{ width: number; height: number }`) and `clampMenuPosition` as specified in Interfaces. Default `gap` to `8`. Clamp each axis with `Math.max(gap, Math.min(anchorAxis, viewportAxis - menuAxis - gap))`.

- [ ] **Step 4: Pass the right-click point from `App.tsx`**

Add state initialized to `{ x: 0, y: 0 }`; set it to `{ x: event.clientX, y: event.clientY }` in `openContextMenu`; pass it as `anchor` to `DesktopPetMenu`.

- [ ] **Step 5: Apply the measured position in `DesktopPetMenu.tsx`**

Add the `anchor` prop. In a layout effect, measure `dialogRef.current.getBoundingClientRect()`, call `clampMenuPosition` with desired point `{ x: anchor.x + 8, y: anchor.y + 8 }`, the current viewport size and measured menu size, then store the result. Apply the coordinates as inline `left` and `top` on the dialog; before measurement, use the unclamped desired point. Recompute on `resize`.

- [ ] **Step 6: Verify unit tests**

Run: `npx vitest run src/renderer/src/components/desktop-pet/menu-position.test.ts src/renderer/src/components/desktop-pet/DesktopPetMenu.test.tsx`
Expected: PASS.

### Task 2: Compact the structure and bind colors to skins

**Files:**
- Modify: `src/renderer/src/components/desktop-pet/DesktopPetMenu.tsx`
- Modify: `src/renderer/src/styles/tokens.css`
- Modify: `src/renderer/src/styles/global.css`
- Test: `src/renderer/src/components/desktop-pet/DesktopPetMenu.test.tsx`
- Test: `tests/e2e/electron-skins.spec.ts`

**Interfaces:**
- Consumes: `DesktopPetMenuProps.anchor` from Task 1.
- Produces: CSS variables `--menu-surface`, `--menu-ink`, `--menu-muted`, `--menu-line`, `--menu-accent`, `--menu-accent-soft` for each `[data-skin]`.

- [ ] **Step 1: Write the failing markup test**

Add this case to `DesktopPetMenu.test.tsx`:

```tsx
it("uses a compact header without the app brand identity", () => {
  render(<App />);
  const menu = openMenu();

  expect(within(menu).getByText("播放器菜单")).toBeInTheDocument();
  expect(within(menu).queryByText("Lionel Music")).not.toBeInTheDocument();
  expect(within(menu).queryByText("桌面播放器")).not.toBeInTheDocument();
});
```

- [ ] **Step 2: Run the test and confirm it fails**

Run: `npx vitest run src/renderer/src/components/desktop-pet/DesktopPetMenu.test.tsx -t "compact header"`
Expected: FAIL because the current header renders the brand identity.

- [ ] **Step 3: Replace the header markup**

In `DesktopPetMenu.tsx`, replace the identity block with compact title text `播放器菜单` and keep the existing close button and accessible name. Remove the unused `Disc3` import. Keep the tablist, body and footer DOM order otherwise unchanged.

- [ ] **Step 4: Add menu tokens for all three skins**

In `tokens.css`, define the six menu variables on `:root` and override them in `[data-skin="classic"]`, `[data-skin="midnight"]` and `[data-skin="clear"]`. Use readable accents: `#b9cfb3` for classic, `#ff8d86` for midnight and `#e0ae87` for clear; pair each with a low-opacity soft variant and a skin-tinted menu surface.

- [ ] **Step 5: Rewrite the menu CSS block**

In `global.css`, change `.pet-menu` to `inset: auto`, width `320px`, `max-height: min(520px, calc(100vh - 16px))`, radius `14px` and `background: var(--menu-surface)`. Remove `margin: auto`. Replace every hardcoded `#d8ff68` inside the `.pet-menu` section with `var(--menu-accent)` or `var(--menu-accent-soft)`. Collapse account/section card backgrounds into subtle dividers, keep 44px minimum hit targets, and style the body scrollbar thinly. Keep the existing animation and reduced-motion rules.

- [ ] **Step 6: Verify unit tests and static checks**

Run: `npm run test && npm run lint && npm run typecheck && npm run build`
Expected: all commands exit 0.

- [ ] **Step 7: Verify the real window**

Run: `npm run test:e2e`
Expected: the existing Electron test passes, including menu bounds and focus trap; inspect `test-results/skins/context-menu.png` and confirm a compact panel whose accent follows the selected skin.
