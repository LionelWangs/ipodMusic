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

