export interface MenuPoint {
  x: number;
  y: number;
}

export interface MenuSize {
  width: number;
  height: number;
}

export function clampMenuPosition(
  anchor: MenuPoint,
  menu: MenuSize,
  viewport: MenuSize,
  gap = 8,
): MenuPoint {
  return {
    x: Math.max(gap, Math.min(anchor.x, viewport.width - menu.width - gap)),
    y: Math.max(gap, Math.min(anchor.y, viewport.height - menu.height - gap)),
  };
}
