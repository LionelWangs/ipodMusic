import type { Rectangle } from "electron";

const BASE_WIDTH = 430;
const BASE_HEIGHT = 740;

export function normalizePetScale(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return null;
  }

  return Math.min(Math.max(value, 0.7), 1.25);
}

export function calculateCenteredPetBounds(
  current: Rectangle,
  scale: number,
  workArea: Rectangle,
): Rectangle {
  const width = Math.min(Math.round(BASE_WIDTH * scale), workArea.width);
  const height = Math.min(Math.round(BASE_HEIGHT * scale), workArea.height);
  const x = Math.round(current.x + (current.width - width) / 2);
  const y = Math.round(current.y + (current.height - height) / 2);

  return {
    x: Math.min(Math.max(x, workArea.x), workArea.x + workArea.width - width),
    y: Math.min(Math.max(y, workArea.y), workArea.y + workArea.height - height),
    width,
    height,
  };
}

