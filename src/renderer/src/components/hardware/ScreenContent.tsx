import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  getMenuItems,
  getRouteTitle,
  type IpodRoute,
} from "../../features/ipod-menu/menu-data";
import { usePlayerStore } from "../../features/player/player-store";
import type { SkinDefinition } from "../../skins/types";
import {
  NeteaseAccount,
  NeteaseCollections,
  NeteaseDiscover,
  NeteasePlaylists,
  NeteaseRecent,
  NeteaseSearch,
  NeteaseSettings,
  NeteaseSongs,
  NeteaseTracks,
} from "./NeteaseScreens";

interface ScreenContentProps {
  route: IpodRoute;
  selectedIndex: number;
  skin: SkinDefinition;
  onOpenPlaylist(playlistId: string): void;
  onPlayTrack(index: number): void;
}

function formatDuration(milliseconds: number): string {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function ScreenContent({
  route,
  selectedIndex,
  skin,
  onOpenPlaylist,
  onPlayTrack,
}: ScreenContentProps) {
  const reduceMotion = useReducedMotion();
  const selectedMenuItemRef = useRef<HTMLLIElement>(null);
  const queue = usePlayerStore((state) => state.queue);
  const currentIndex = usePlayerStore((state) => state.currentIndex);
  const progressMs = usePlayerStore((state) => state.progressMs);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const track = queue[currentIndex];
  const menuItems = getMenuItems(route);
  const routeTitle = getRouteTitle(route);
  const isMenuRoute = menuItems.length > 0;
  const selectedLabel = isMenuRoute
    ? menuItems[Math.min(selectedIndex, menuItems.length - 1)]?.label
    : routeTitle;

  useEffect(() => {
    selectedMenuItemRef.current?.scrollIntoView?.({
      block: "nearest",
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [reduceMotion, route, selectedIndex]);

  return (
    <div
      className={`screen-content screen-content--${skin.id}`}
      data-testid="ipod-screen"
      data-route={route}
    >
      <div className="sr-only" role="status" aria-live="polite">
        {`当前选择：${selectedLabel}，第 ${
          isMenuRoute ? Math.min(selectedIndex + 1, menuItems.length) : 1
        } 项，共 ${isMenuRoute ? menuItems.length : 1} 项`}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={route}
          className="screen-content__page"
          initial={
            reduceMotion
              ? false
              : {
                  opacity: 0,
                  x: route === "now-playing" ? 18 : -12,
                }
          }
          animate={{ opacity: 1, x: 0 }}
          exit={reduceMotion ? { opacity: 1 } : { opacity: 0, x: -10 }}
          transition={{
            duration: reduceMotion ? 0 : skin.motion.menuDurationMs / 1000,
            ease: [0.2, 0.8, 0.2, 1],
          }}
        >
          <div className="screen-content__topline">
            <span>
              {route === "now-playing" ? "正在播放" : routeTitle}
            </span>
            <span>
              {isMenuRoute
                ? `${Math.min(selectedIndex + 1, menuItems.length)} / ${menuItems.length}`
                : !track
                  ? "空"
                  : isPlaying
                    ? "播放中"
                    : "已暂停"}
            </span>
          </div>

          {isMenuRoute ? (
            <>
              {track ? (
                <div className="screen-now-mini">
                  <img src={track.album.artworkUrl} alt="" />
                  <div>
                    <span>即将播放</span>
                    <strong data-testid="current-track-title">
                      {track.title}
                    </strong>
                    <small>{track.artists.map((artist) => artist.name).join(", ")}</small>
                  </div>
                </div>
              ) : (
                <div className="screen-empty-mini">
                  <span>暂无播放曲目</span>
                </div>
              )}
              <ul className="screen-menu-list" aria-label={`${routeTitle} 菜单`}>
                {menuItems.map((item, index) => (
                  <li
                    key={item.route}
                    ref={index === selectedIndex ? selectedMenuItemRef : null}
                    className={index === selectedIndex ? "is-selected" : ""}
                    aria-current={
                      index === selectedIndex ? "true" : undefined
                    }
                  >
                    <span>{item.label}</span>
                    <span aria-hidden="true">›</span>
                  </li>
                ))}
              </ul>
            </>
          ) : route === "now-playing" ? (
            track ? (
              <div className="screen-now-playing">
                <img src={track.album.artworkUrl} alt={`${track.album.name} 封面`} />
                <div className="screen-now-playing__copy">
                  <span>正在播放</span>
                  <strong data-testid="current-track-title">{track.title}</strong>
                  <small>
                    {track.artists.map((artist) => artist.name).join(", ")} ·{" "}
                    {track.album.name}
                  </small>
                </div>
                <div className="screen-now-playing__progress">
                  <span
                    style={{
                      width: `${Math.min((progressMs / track.durationMs) * 100, 100)}%`,
                    }}
                  />
                </div>
                <div className="screen-now-playing__time">
                  <span>{formatDuration(progressMs)}</span>
                  <span>{formatDuration(track.durationMs)}</span>
                </div>
              </div>
            ) : (
              <div className="screen-placeholder">
                <span>NOW PLAYING</span>
                <strong>暂无播放曲目</strong>
                <small>登录后从歌单选择歌曲</small>
              </div>
            )
          ) : route === "account" ? (
            <NeteaseAccount onOpenPlaylist={onOpenPlaylist} />
          ) : route === "playlists" ? (
            <NeteasePlaylists onOpenPlaylist={onOpenPlaylist} />
          ) : route === "playlist-tracks" ? (
            <NeteaseTracks onPlayTrack={onPlayTrack} />
          ) : route === "songs" ? (
            <NeteaseSongs onPlayTrack={onPlayTrack} />
          ) : route === "favorites" ? (
            <NeteaseSongs onPlayTrack={onPlayTrack} />
          ) : route === "discover" ? (
            <NeteaseDiscover onPlayTrack={onPlayTrack} />
          ) : route === "albums" || route === "artists" ? (
            <NeteaseCollections mode={route} onPlayTrack={onPlayTrack} />
          ) : route === "recently-played" ? (
            <NeteaseRecent />
          ) : route === "settings" ? (
            <NeteaseSettings />
          ) : route === "search" ? (
            <NeteaseSearch onPlayTrack={onPlayTrack} />
          ) : (
            <div className="screen-placeholder">
              <span>{routeTitle.toUpperCase()}</span>
              <strong>暂无内容</strong>
              <small>此页面尚未接入真实数据</small>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

