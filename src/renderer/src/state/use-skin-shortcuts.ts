import { useEffect } from "react";
import { SKINS } from "../skins/registry";
import { useSkinStore } from "./skin-store";

function isEditableElement(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    target.closest(
      'input, textarea, select, [contenteditable="true"], [role="textbox"]',
    ) !== null
  );
}

export function useSkinShortcuts() {
  const setSkin = useSkinStore((state) => state.setSkin);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (
        (!event.metaKey && !event.ctrlKey) ||
        isEditableElement(event.target) ||
        isEditableElement(document.activeElement)
      ) {
        return;
      }

      const skin = SKINS.find((candidate) => candidate.shortcut === event.key);
      if (!skin) {
        return;
      }

      event.preventDefault();
      setSkin(skin.id);
    };

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [setSkin]);
}
