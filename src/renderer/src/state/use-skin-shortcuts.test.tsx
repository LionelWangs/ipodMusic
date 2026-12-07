import { fireEvent, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useSkinStore } from "./skin-store";
import { useSkinShortcuts } from "./use-skin-shortcuts";

beforeEach(() => {
  useSkinStore.setState({ activeSkin: "classic" });
});

describe("useSkinShortcuts", () => {
  it("switches skins without rendering visible chrome", () => {
    renderHook(() => useSkinShortcuts());

    fireEvent.keyDown(window, { key: "3", metaKey: true });

    expect(useSkinStore.getState().activeSkin).toBe("clear");
  });

  it("does not intercept shortcuts while typing", () => {
    const input = document.createElement("input");
    document.body.append(input);
    input.focus();
    renderHook(() => useSkinShortcuts());

    fireEvent.keyDown(window, { key: "2", metaKey: true });

    expect(useSkinStore.getState().activeSkin).toBe("classic");
    input.remove();
  });
});
