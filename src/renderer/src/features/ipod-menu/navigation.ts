import {
  getMenuItems,
  type IpodRoute,
} from "./menu-data";

export type { IpodRoute } from "./menu-data";

export interface IpodNavigationState {
  stack: IpodRoute[];
  selectedIndexByRoute: Partial<Record<IpodRoute, number>>;
}

export function createNavigationState(): IpodNavigationState {
  return {
    stack: ["root"],
    selectedIndexByRoute: {},
  };
}

export function currentRoute(state: IpodNavigationState): IpodRoute {
  return state.stack[state.stack.length - 1] ?? "root";
}

export function currentSelection(state: IpodNavigationState): number {
  return state.selectedIndexByRoute[currentRoute(state)] ?? 0;
}

export function moveSelection(
  state: IpodNavigationState,
  delta: number,
): IpodNavigationState {
  const route = currentRoute(state);
  const itemCount = getMenuItems(route).length;

  if (itemCount === 0) {
    return state;
  }

  const nextIndex = Math.min(
    itemCount - 1,
    Math.max(0, currentSelection(state) + delta),
  );

  return {
    ...state,
    selectedIndexByRoute: {
      ...state.selectedIndexByRoute,
      [route]: nextIndex,
    },
  };
}

export function selectCurrentItem(
  state: IpodNavigationState,
): IpodNavigationState {
  const route = currentRoute(state);
  const item = getMenuItems(route)[currentSelection(state)];

  if (!item || item.route === route) {
    return state;
  }

  return {
    ...state,
    stack: [...state.stack, item.route],
  };
}

export function goBack(
  state: IpodNavigationState,
): IpodNavigationState {
  const route = currentRoute(state);

  if (state.stack.length > 1) {
    return {
      ...state,
      stack: state.stack.slice(0, -1),
    };
  }

  if (route === "root") {
    return {
      ...state,
      stack: ["now-playing"],
    };
  }

  return {
    ...state,
    stack: ["root"],
  };
}
