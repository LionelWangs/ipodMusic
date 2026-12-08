# Skin Matched Menu Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the independent settings menu so its material, ink, accent and controls match the active iPod skin.

**Architecture:** `MenuApp` wraps the menu in a surface carrying `data-skin`, making skin tokens available inside the separate renderer window. CSS then derives menu surface, text, dividers, focus and control materials from those tokens without changing menu behavior or IPC.

**Tech Stack:** React 19, TypeScript, CSS custom properties, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-08-skin-matched-menu-design.md`

## Global Constraints

- Do not commit or push.
- Keep the independent menu window at `346x610`.
- Keep all current menu actions, labels, keyboard navigation and IPC contracts.
- Preserve visible keyboard focus; use subtle focus, not no focus.
- Keep 44px minimum hit targets for buttons and sliders.
- No third-party UI component library.

## Review Focus

- Skin propagation: the menu root must carry the same `activeSkin` as the player. Test: `menu-app.test.tsx`.
- Per-skin contrast: classic uses dark ink on light silver; midnight and clear use light ink on dark surfaces. Test: E2E computed-style assertions plus screenshots.
- Focus visibility: keyboard focus must remain visible without a bright 2px ring. Test: component test for focus classes and visual review.
- Scrolling: the skin styling must not clip or hide menu content. Test: existing menu scroll/target assertions in E2E.
- Functionality: changing skin inside the menu must still update both renderers. Test: existing menu-app and E2E skin-switch assertions.

---

### Task 1: Propagate skin into the menu window

**Files:**
- Modify: `src/renderer/src/menu-app.tsx`
- Modify: `src/renderer/src/menu-app.test.tsx`
- Modify: `src/renderer/src/styles/global.css`

**Interfaces:**
- Consumes: `MenuWindowState.activeSkin`.
- Produces: `.menu-window[data-skin]` wrapper around `DesktopPetMenu`.

- [ ] **Step 1: Write the failing skin propagation test**

```tsx
it("applies the active skin to the menu surface", async () => {
  render(<MenuApp />);
  expect(await screen.findByTestId("ipod-menu-surface")).toHaveAttribute(
    "data-skin",
    "classic",
  );
});
```

- [ ] **Step 2: Run `npx vitest run src/renderer/src/menu-app.test.tsx`**

Expected: FAIL because no menu surface exists.

- [ ] **Step 3: Wrap `DesktopPetMenu`**

Render a full-window `<div className="menu-window" data-testid="ipod-menu-surface" data-skin={state.activeSkin}>` around `DesktopPetMenu`, and add CSS making it fill the window.

- [ ] **Step 4: Run `npx vitest run src/renderer/src/menu-app.test.tsx`**

Expected: PASS.

### Task 2: Redefine skin-matched menu tokens

**Files:**
- Modify: `src/renderer/src/styles/tokens.css`
- Test: `tests/e2e/electron-skins.spec.ts`

**Interfaces:**
- Consumes: existing `[data-skin]` selectors.
- Produces: `--menu-control` and `--menu-shadow` plus revised `--menu-surface`, `--menu-ink`, `--menu-muted`, `--menu-line`, `--menu-accent`, `--menu-accent-soft`.

- [ ] **Step 1: Add E2E computed-style assertions**

Open the menu under classic, assert `.pet-menu` computed `backgroundColor` is the light silver token and computed `color` is the dark classic ink. Switch to midnight and clear through the menu, asserting both values change to the corresponding dark tokens.

- [ ] **Step 2: Run the new E2E case**

Run: `npx electron-vite build && npx playwright test --config tests/e2e/playwright.config.ts -g "menu follows skin"`
Expected: FAIL because the current tokens are all near-black.

- [ ] **Step 3: Replace menu token values per skin**

Classic: light silver surface, dark green-gray ink, gray-green accent. Midnight: near-black glass, warm white ink, red accent. Clear: frosted teal surface, pale cyan ink, copper accent. Add matching control backgrounds and shadows.

- [ ] **Step 4: Run the E2E case**

Expected: PASS.

### Task 3: Restyle menu controls

**Files:**
- Modify: `src/renderer/src/styles/global.css`
- Test: `tests/e2e/electron-skins.spec.ts`

**Interfaces:**
- Consumes: skin-matched menu tokens.
- Produces: hardware-like header, segmented tabs, inset action rows, soft focus rings and skin-specific sliders.

- [ ] **Step 1: Record current visual assertions**

Add E2E assertions that the close-button focus outline width is `1px` and the menu scrollbar is not visibly wide (`scrollbar-width: thin` or hidden).

- [ ] **Step 2: Run the assertions**

Expected: FAIL because the current outline is `2px`.

- [ ] **Step 3: Rewrite `.pet-menu*` presentation rules**

Use `--menu-control` for tab/button backgrounds, `--menu-shadow` for depth, 1px focus outline with offset, engraved header typography, subtle separators, and slider thumbs derived from `--menu-accent`.

- [ ] **Step 4: Run full verification**

Run: `npm run test && npm run lint && npx tsc --noEmit -p tsconfig.web.json && npx tsc --noEmit -p tsconfig.node.json && npx electron-vite build && npx playwright test --config tests/e2e/playwright.config.ts`
Expected: all commands exit 0.
