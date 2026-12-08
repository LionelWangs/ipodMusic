import type { Rectangle } from "electron";

const BASE_WIDTH = 430;
const BASE_HEIGHT = 740;
export const LANDSCAPE_WIDTH = 740;
export const LANDSCAPE_HEIGHT = 430;
export const MIN_PET_SCALE = 0.3;
export const MIN_PET_WIDTH = Math.round(BASE_WIDTH * MIN_PET_SCALE);
export const MIN_PET_HEIGHT = Math.round(BASE_HEIGHT * MIN_PET_SCALE);

export function normalizePetScale(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return null;
  }

  return Math.min(Math.max(value, MIN_PET_SCALE), 1.25);
}

export function calculateScaledPetBounds(
  current: Rectangle,
  scale: number,
  workArea: Rectangle,
): Rectangle {
  const width = Math.min(Math.round(BASE_WIDTH * scale), workArea.width);
  const height = Math.min(Math.round(BASE_HEIGHT * scale), workArea.height);

  return {
    x: Math.min(
      Math.max(current.x, workArea.x),
      workArea.x + workArea.width - width,
    ),
    y: Math.min(
      Math.max(current.y, workArea.y),
      workArea.y + workArea.height - height,
    ),
    width,
    height,
  };
}

export function calculateModeBounds(
  current: Rectangle,
  landscape: boolean,
  workArea: Rectangle,
): Rectangle {
  const width = Math.min(
    landscape ? LANDSCAPE_WIDTH : BASE_WIDTH,
    workArea.width,
  );
  const height = Math.min(
    landscape ? LANDSCAPE_HEIGHT : BASE_HEIGHT,
    workArea.height,
  );

  return {
    x: Math.min(
      Math.max(current.x, workArea.x),
      workArea.x + workArea.width - width,
    ),
    y: Math.min(
      Math.max(current.y, workArea.y),
      workArea.y + workArea.height - height,
    ),
    width,
    height,
  };
}

