import { waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { isSkinId, SKINS } from "../skins/registry";
import { useSkinStore } from "./skin-store";

describe("skin registry", () => {
  it("defines three uniquely identified skins", () => {
    expect(SKINS.map((skin) => skin.id)).toEqual([
      "classic",
      "midnight",
      "clear",
    ]);
    expect(new Set(SKINS.map((skin) => skin.shortcut)).size).toBe(3);
  });

  it("rejects unknown persisted skin ids", () => {
    expect(isSkinId("classic")).toBe(true);
    expect(isSkinId("unknown")).toBe(false);
  });
});

describe("useSkinStore", () => {
  beforeEach(() => {
    localStorage.clear();
    useSkinStore.setState({ activeSkin: "classic" });
  });

  it("persists the selected skin", async () => {
    useSkinStore.getState().setSkin("clear");

    await waitFor(() => {
      expect(localStorage.getItem("lionel-music:skin")).toContain(
        '"activeSkin":"clear"',
      );
    });
  });

  it("cycles classic to midnight to clear and back", () => {
    useSkinStore.getState().cycleSkin();
    expect(useSkinStore.getState().activeSkin).toBe("midnight");

    useSkinStore.getState().cycleSkin();
    expect(useSkinStore.getState().activeSkin).toBe("clear");

    useSkinStore.getState().cycleSkin();
    expect(useSkinStore.getState().activeSkin).toBe("classic");
  });
});
