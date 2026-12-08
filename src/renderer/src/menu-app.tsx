import { useEffect, useState } from "react";
import { DesktopPetMenu } from "./components/desktop-pet/DesktopPetMenu";
import { usePlayerStore } from "./features/player/player-store";
import { isSkinId } from "./skins/registry";
import { useSkinStore } from "./state/skin-store";
import type {
  MenuWindowAction,
  MenuWindowState,
} from "../../shared/menu-window";

export function MenuApp() {
  const [state, setState] = useState<MenuWindowState | null>(null);

  useEffect(() => {
    let active = true;
    void window.lionel?.menu?.getState().then((current) => {
      if (active && current) {
        setState(current);
      }
    });
    const offState = window.lionel?.menu?.onState(setState);
    return () => {
      active = false;
      offState?.();
    };
  }, []);

  useEffect(() => {
    if (!state) {
      return;
    }

    usePlayerStore.setState({ isPlaying: state.isPlaying });
    if (isSkinId(state.activeSkin)) {
      useSkinStore.setState({ activeSkin: state.activeSkin });
    }
  }, [state]);

  if (!state) {
    return null;
  }

  const send = (action: MenuWindowAction) => {
    setState((current) => {
      if (!current) {
        return current;
      }

      switch (action.type) {
        case "setOpacity":
          return { ...current, opacity: action.value };
        case "setScale":
          return { ...current, scale: action.value };
        case "setAlwaysOnTop":
          return { ...current, alwaysOnTop: action.value };
        case "setSkin":
          return isSkinId(action.value)
            ? { ...current, activeSkin: action.value }
            : current;
        case "togglePlayback":
          return { ...current, isPlaying: !current.isPlaying };
        case "toggleView":
          return { ...current, isBackFacing: !current.isBackFacing };
        case "toggleOrientation":
          return { ...current, isLandscape: !current.isLandscape };
        default:
          return current;
      }
    });
    void window.lionel?.menu?.action(action);
  };

  return (
    <div
      className="menu-window"
      data-testid="ipod-menu-surface"
      data-skin={state.activeSkin}
    >
      <DesktopPetMenu
        anchor={{ x: 0, y: 0 }}
        opacity={state.opacity}
        scale={state.scale}
        alwaysOnTop={state.alwaysOnTop}
        isBackFacing={state.isBackFacing}
        isLandscape={state.isLandscape}
        onClose={() => void window.lionel?.menu?.close()}
        onOpenAccount={() => send({ type: "openAccount" })}
        onOpenPlaylists={() => send({ type: "openPlaylists" })}
        onToggleView={() => send({ type: "toggleView" })}
        onToggleOrientation={() => send({ type: "toggleOrientation" })}
        onOpacityChange={(value) => send({ type: "setOpacity", value })}
        onScaleChange={(value) => send({ type: "setScale", value })}
        onAlwaysOnTopChange={(value) =>
          send({ type: "setAlwaysOnTop", value })
        }
        onSkinChange={(value) => {
          if (isSkinId(value)) {
            send({ type: "setSkin", value });
          }
        }}
        onTogglePlayback={() => send({ type: "togglePlayback" })}
        onPrevious={() => send({ type: "previous" })}
        onNext={() => send({ type: "next" })}
      />
    </div>
  );
}
