import type { SkinDefinition, SkinId } from "./types";

export const SKINS = [
  {
    id: "classic",
    name: "经典银",
    shortName: "Classic Silver",
    shortcut: "1",
    swatches: ["#f4f4f2", "#c7ccce", "#222626"],
    motion: {
      menuDurationMs: 240,
      wheelDamping: 0.82,
      switchDurationMs: 520,
    },
  },
  {
    id: "midnight",
    name: "午夜玻璃",
    shortName: "Midnight Glass",
    shortcut: "2",
    swatches: ["#303335", "#101213", "#dc413b"],
    motion: {
      menuDurationMs: 190,
      wheelDamping: 0.72,
      switchDurationMs: 600,
    },
  },
  {
    id: "clear",
    name: "透明收藏版",
    shortName: "Clear Collector",
    shortcut: "3",
    swatches: ["#d8ebe6", "#809f9a", "#b87750"],
    motion: {
      menuDurationMs: 280,
      wheelDamping: 0.88,
      switchDurationMs: 680,
    },
  },
] as const satisfies readonly SkinDefinition[];

export function isSkinId(value: string): value is SkinId {
  return SKINS.some((skin) => skin.id === value);
}

export function getSkin(id: SkinId): SkinDefinition {
  const skin = SKINS.find((candidate) => candidate.id === id);

  if (!skin) {
    throw new Error(`Unknown skin: ${id}`);
  }

  return skin;
}

