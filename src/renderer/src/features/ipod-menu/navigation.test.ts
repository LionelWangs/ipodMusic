import { describe, expect, it } from "vitest";
import { ROOT_MENU_ITEMS } from "./menu-data";
import {
  createNavigationState,
  currentRoute,
  currentSelection,
  goBack,
  moveSelection,
  selectCurrentItem,
} from "./navigation";

describe("iPod navigation", () => {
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

  it("keeps the default root screen when MENU is pressed", () => {
    let state = goBack(createNavigationState());
    expect(currentRoute(state)).toBe("root");

    state = selectCurrentItem(state);
    expect(currentRoute(state)).toBe("now-playing");
    state = goBack(state);
    expect(currentRoute(state)).toBe("root");
  });
});
