import { useCallback, useState } from "react";
import type { MouseEvent } from "react";
import { DesktopPetMenu } from "./components/desktop-pet/DesktopPetMenu";
import { IpodDevice } from "./components/hardware/IpodDevice";
import {
  createNavigationState,
  currentRoute,
  goBack,
  moveSelection,
  selectCurrentItem,
} from "./features/ipod-menu/navigation";
import { usePlayerStore } from "./features/player/player-store";
import { useAudioPlayer } from "./hooks/use-audio-player";
import { getSkin } from "./skins/registry";
import { useNeteaseStore } from "./state/netease-store";
import { useSkinStore } from "./state/skin-store";
import { useSkinShortcuts } from "./state/use-skin-shortcuts";

export default function App() {
  const activeSkin = useSkinStore((state) => state.activeSkin);
  const skin = getSkin(activeSkin);
  const [navigation, setNavigation] = useState(createNavigationState);
  const [menuOpen, setMenuOpen] = useState(false);
  const [opacity, setOpacity] = useState(1);
  const [scale, setScale] = useState(1);
  const [alwaysOnTop, setAlwaysOnTop] = useState(false);
  useSkinShortcuts();
  useAudioPlayer();

  const openContextMenu = (event: MouseEvent<HTMLElement>) => {
    event.preventDefault();
    setMenuOpen(true);
  };

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    requestAnimationFrame(() => {
      document.querySelector<HTMLElement>('[data-testid="ipod-device"]')?.focus();
    });
  }, []);

  const handleStep = (delta: number) => {
    const route = currentRoute(navigation);
    const netease = useNeteaseStore.getState();

    if (route === "playlists") {
      netease.scrollPlaylist(delta);
      return;
    }
    if (route === "playlist-tracks") {
      netease.scrollTrack(delta);
      return;
    }

    setNavigation((state) => moveSelection(state, delta));
  };

  const handleSelect = () => {
    const route = currentRoute(navigation);
    const netease = useNeteaseStore.getState();

    if (route === "playlists") {
      const playlist = netease.playlists[netease.selectedPlaylistIndex];
      if (!playlist) {
        return;
      }
      void netease.loadTracks(playlist.id).then(() => {
        setNavigation((state) => ({
          ...state,
          stack: [...state.stack, "playlist-tracks"],
        }));
      });
      return;
    }

    if (route === "playlist-tracks") {
      const { tracks, selectedTrackIndex } = netease;
      if (tracks[selectedTrackIndex]) {
        usePlayerStore.getState().replaceQueue(tracks, selectedTrackIndex);
      }
      return;
    }

    setNavigation((state) => selectCurrentItem(state));
  };

  return (
    <main
      role="application"
      aria-label="Lionel Music"
      data-skin={activeSkin}
      onContextMenu={openContextMenu}
    >
      <div
        className="desktop-pet-stage"
        style={{ opacity }}
        inert={menuOpen}
        aria-hidden={menuOpen}
      >
        <IpodDevice
          skin={skin}
          navigation={navigation}
          onStep={handleStep}
          onMenu={() => setNavigation((state) => goBack(state))}
          onSelect={handleSelect}
        />
      </div>

      {menuOpen ? (
        <DesktopPetMenu
          opacity={opacity}
          scale={scale}
          alwaysOnTop={alwaysOnTop}
          onClose={closeMenu}
          onOpenAccount={() => {
            setNavigation((state) => ({ ...state, stack: ["account"] }));
            setMenuOpen(false);
          }}
          onOpacityChange={setOpacity}
          onScaleChange={setScale}
          onAlwaysOnTopChange={setAlwaysOnTop}
        />
      ) : null}
    </main>
  );
}

