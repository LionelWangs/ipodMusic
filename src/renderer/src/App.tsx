import { useCallback, useEffect, useState } from "react";
import type { MouseEvent } from "react";
import type { MenuWindowAction } from "../../shared/menu-window";
import { DesktopPetMenu } from "./components/desktop-pet/DesktopPetMenu";
import type { MenuPoint } from "./components/desktop-pet/menu-position";
import { CoverFlow } from "./components/hardware/CoverFlow";
import { IpodDevice } from "./components/hardware/IpodDevice";
import {
  createNavigationState,
  currentRoute,
  currentSelection,
  goBack,
  moveSelection,
  selectCurrentItem,
  type IpodRoute,
} from "./features/ipod-menu/navigation";
import { usePlayerStore } from "./features/player/player-store";
import { useAudioPlayer } from "./hooks/use-audio-player";
import { useRatchetSound } from "./hooks/use-ratchet-sound";
import { isSkinId } from "./skins/registry";
import { getSkin } from "./skins/registry";
import { useNeteaseStore } from "./state/netease-store";
import { useSkinStore } from "./state/skin-store";
import { useSkinShortcuts } from "./state/use-skin-shortcuts";

export default function App() {
  const activeSkin = useSkinStore((state) => state.activeSkin);
  const skin = getSkin(activeSkin);
  const [navigation, setNavigation] = useState(createNavigationState);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<MenuPoint>({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(1);
  const [scale, setScale] = useState(1);
  const [alwaysOnTop, setAlwaysOnTop] = useState(false);
  const [showBack, setShowBack] = useState(false);
  const [landscape, setLandscape] = useState(false);
  const [coverIndex, setCoverIndex] = useState(0);
  const queue = usePlayerStore((state) => state.queue);
  useSkinShortcuts();
  useAudioPlayer();
  const playRatchet = useRatchetSound();

  const openContextMenu = (event: MouseEvent<HTMLElement>) => {
    event.preventDefault();
    const menuApi = window.lionel?.menu;
    if (menuApi) {
      void menuApi.open({
        anchor: { x: event.screenX, y: event.screenY },
        opacity,
        scale,
        alwaysOnTop,
        activeSkin,
        isPlaying: usePlayerStore.getState().isPlaying,
        isBackFacing: showBack,
        isLandscape: landscape,
      });
      return;
    }

    setMenuAnchor({ x: event.clientX, y: event.clientY });
    setMenuOpen(true);
  };

  const closeMenu = useCallback(() => {
    const menuApi = window.lionel?.menu;
    if (menuApi) {
      void menuApi.close();
      return;
    }

    setMenuOpen(false);
    requestAnimationFrame(() => {
      document.querySelector<HTMLElement>('[data-testid="ipod-device"]')?.focus();
    });
  }, []);

  const handleStep = (delta: number) => {
    if (landscape && queue.length > 0) {
      const next = Math.min(queue.length - 1, Math.max(0, coverIndex + delta));
      if (next !== coverIndex) {
        setCoverIndex(next);
        playRatchet();
      }
      return;
    }

    const route = currentRoute(navigation);
    const netease = useNeteaseStore.getState();

    if (route === "playlists") {
      const before = netease.selectedPlaylistIndex;
      netease.scrollPlaylist(delta);
      if (netease.selectedPlaylistIndex !== before) {
        playRatchet();
      }
      return;
    }
    if (
      route === "playlist-tracks" ||
      route === "songs" ||
      route === "favorites" ||
      route === "discover" ||
      route === "albums" ||
      route === "artists"
    ) {
      const before = netease.selectedTrackIndex;
      netease.scrollTrack(delta);
      if (netease.selectedTrackIndex !== before) {
        playRatchet();
      }
      return;
    }

    const next = moveSelection(navigation, delta);
    if (currentSelection(next) !== currentSelection(navigation)) {
      setNavigation(next);
      playRatchet();
    }
  };

  const handleSelect = () => {
    if (landscape && queue[coverIndex]) {
      playTrack(coverIndex);
      return;
    }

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
    if (
      route === "songs" ||
      route === "favorites" ||
      route === "discover" ||
      route === "albums" ||
      route === "artists"
    ) {
      playTrack(useNeteaseStore.getState().selectedTrackIndex);
      return;
    }

    setNavigation((state) => selectCurrentItem(state));
  };

  const pushRoute = useCallback((route: IpodRoute) => {
    setNavigation((state) => ({
      ...state,
      stack: [...state.stack.filter((item) => item !== route), route],
    }));
  }, []);

  useEffect(() => {
    const menuApi = window.lionel?.menu;
    const handleAction = (action: MenuWindowAction) => {
      switch (action.type) {
        case "setOpacity":
          setOpacity(action.value);
          break;
        case "setScale":
          setScale(action.value);
          break;
        case "setAlwaysOnTop":
          setAlwaysOnTop(action.value);
          break;
        case "setSkin":
          if (isSkinId(action.value)) {
            useSkinStore.getState().setSkin(action.value);
          }
          break;
        case "togglePlayback":
          usePlayerStore.getState().togglePlaying();
          break;
        case "previous":
          usePlayerStore.getState().previous();
          break;
        case "next":
          usePlayerStore.getState().next();
          break;
        case "openAccount":
          pushRoute("account");
          void menuApi?.close();
          break;
        case "openPlaylists":
          pushRoute("playlists");
          void menuApi?.close();
          break;
        case "toggleView":
          setShowBack((value) => !value);
          break;
        case "toggleOrientation": {
          const next = !landscape;
          setLandscape(next);
          void window.lionel?.pet.setLandscape(next);
          break;
        }
      }
    };

    return menuApi?.onAction(handleAction);
  }, [landscape, pushRoute]);

  useEffect(() => {
    if (!window.lionel?.netease) {
      return;
    }

    let cancelled = false;
    void useNeteaseStore.getState().refresh().then(() => {
      if (cancelled || useNeteaseStore.getState().phase === "logged-in") {
        return;
      }

      setNavigation((state) =>
        currentRoute(state) === "root"
          ? { ...state, stack: ["root", "account"] }
          : state,
      );
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const openPlaylist = (playlistId: string) => {
    void useNeteaseStore
      .getState()
      .loadTracks(playlistId)
      .then(() => pushRoute("playlist-tracks"));
  };

  const playTrack = (index: number) => {
    const netease = useNeteaseStore.getState();
    if (!netease.tracks[index]) {
      return;
    }

    setCoverIndex(index);
    useNeteaseStore.setState({ selectedTrackIndex: index });
    usePlayerStore.getState().replaceQueue(netease.tracks, index);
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
        {landscape ? (
          <CoverFlow
            tracks={queue}
            selectedIndex={coverIndex}
            onSelect={playTrack}
          />
        ) : (
          <IpodDevice
            skin={skin}
            navigation={navigation}
            onStep={handleStep}
            onMenu={() => setNavigation((state) => goBack(state))}
            onSelect={handleSelect}
            onOpenPlaylist={openPlaylist}
            onPlayTrack={playTrack}
            flipped={showBack}
          />
        )}
      </div>

      {menuOpen ? (
        <DesktopPetMenu
          anchor={menuAnchor}
          opacity={opacity}
          scale={scale}
          alwaysOnTop={alwaysOnTop}
          onClose={closeMenu}
          onOpenAccount={() => {
            pushRoute("account");
            setMenuOpen(false);
          }}
          onOpenPlaylists={() => {
            pushRoute("playlists");
            setMenuOpen(false);
          }}
          isBackFacing={showBack}
          onToggleView={() => setShowBack((value) => !value)}
          onOpacityChange={setOpacity}
          onScaleChange={setScale}
          onAlwaysOnTopChange={setAlwaysOnTop}
        />
      ) : null}
    </main>
  );
}

