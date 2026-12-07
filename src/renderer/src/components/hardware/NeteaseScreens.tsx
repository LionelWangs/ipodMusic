import { useEffect, useRef } from "react";
import { useNeteaseStore } from "../../state/netease-store";

function hasDesktopNetease(): boolean {
  return Boolean(window.lionel?.netease);
}

interface NeteaseAccountProps {
  onOpenPlaylist(playlistId: string): void;
}

export function NeteaseAccount({ onOpenPlaylist }: NeteaseAccountProps) {
  const phase = useNeteaseStore((state) => state.phase);
  const qrimg = useNeteaseStore((state) => state.qrimg);
  const nickname = useNeteaseStore((state) => state.nickname);
  const profile = useNeteaseStore((state) => state.profile);
  const playlists = useNeteaseStore((state) => state.playlists);
  const error = useNeteaseStore((state) => state.error);
  const beginLogin = useNeteaseStore((state) => state.beginLogin);
  const pollQr = useNeteaseStore((state) => state.pollQr);

  useEffect(() => {
    if (phase === "idle") {
      void beginLogin();
    }
  }, [phase, beginLogin]);

  useEffect(() => {
    if (phase !== "waiting" && phase !== "scanned") {
      return;
    }

    const timer = window.setInterval(() => {
      void pollQr();
    }, 2000);

    return () => window.clearInterval(timer);
  }, [phase, pollQr]);

  if (phase === "logged-in") {
    return (
      <div className="screen-netease screen-netease--account">
        <span className="screen-netease__label">ACCOUNT</span>
        <strong className="screen-netease__title">
          {nickname ?? profile?.nickname ?? "网易云用户"}
        </strong>
        <span className="screen-netease__hint">
          {playlists.length > 0
            ? `已登录 · 已同步 ${playlists.length} 个歌单`
            : "已登录 · 暂无歌单"}
        </span>
        {playlists.length > 0 ? (
          <ul className="screen-netease-account-list" aria-label="最近同步歌单">
            {playlists.slice(0, 3).map((playlist) => (
              <li key={playlist.id}>
                <button
                  type="button"
                  className="screen-netease-account-row"
                  onClick={() => onOpenPlaylist(playlist.id)}
                >
                  <span>{playlist.name}</span>
                  <span>{playlist.trackCount} 首</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    );
  }

  if (!hasDesktopNetease()) {
    return (
      <div className="screen-netease">
        <span className="screen-netease__label">NETEASE CLOUD</span>
        <span className="screen-netease__hint">网页预览不支持扫码登录</span>
        <span className="screen-netease__hint">请在桌面版 Account 中扫码</span>
      </div>
    );
  }

  return (
    <div className="screen-netease">
      <span className="screen-netease__label">NETEASE CLOUD</span>
      {qrimg ? (
        <img className="screen-netease__qr" src={qrimg} alt="扫码登录二维码" />
      ) : null}
      <span className="screen-netease__hint">
        {phase === "scanned"
          ? "已扫码 · 请在手机确认"
          : phase === "error"
            ? (error ?? "服务不可用")
            : "使用网易云音乐 App 扫码"}
      </span>
    </div>
  );
}

interface NeteasePlaylistsProps {
  onOpenPlaylist(playlistId: string): void;
}

export function NeteasePlaylists({ onOpenPlaylist }: NeteasePlaylistsProps) {
  const playlists = useNeteaseStore((state) => state.playlists);
  const selectedIndex = useNeteaseStore((state) => state.selectedPlaylistIndex);
  const refresh = useNeteaseStore((state) => state.refresh);
  const phase = useNeteaseStore((state) => state.phase);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    itemRefs.current[selectedIndex]?.scrollIntoView?.({ block: "nearest" });
  }, [selectedIndex, playlists]);

  if (phase !== "logged-in" || playlists.length === 0) {
    return (
      <div className="screen-netease">
        <span className="screen-netease__label">PLAYLISTS</span>
        <span className="screen-netease__hint">
          {phase === "logged-in"
            ? "暂无歌单"
            : hasDesktopNetease()
              ? "先在 Account 扫码登录"
              : "请在桌面版扫码后查看歌单"}
        </span>
      </div>
    );
  }

  return (
    <ul className="screen-netease-list" aria-label="网易云歌单">
      {playlists.map((playlist, index) => (
        <li
          key={playlist.id}
          ref={(element) => {
            itemRefs.current[index] = element;
          }}
          className={index === selectedIndex ? "is-selected" : ""}
        >
          <button
            type="button"
            className="screen-netease-row-button"
            onClick={() => onOpenPlaylist(playlist.id)}
          >
            {playlist.coverUrl ? (
              <img src={playlist.coverUrl} alt="" />
            ) : (
              <span className="screen-netease-list__cover" aria-hidden="true" />
            )}
            <span className="screen-netease-list__name">{playlist.name}</span>
            <span className="screen-netease-list__count">
              {playlist.trackCount}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function formatDuration(durationMs: number): string {
  const seconds = Math.max(0, Math.floor(durationMs / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

interface NeteaseTracksProps {
  onPlayTrack(index: number): void;
}

export function NeteaseTracks({ onPlayTrack }: NeteaseTracksProps) {
  const tracks = useNeteaseStore((state) => state.tracks);
  const selectedIndex = useNeteaseStore((state) => state.selectedTrackIndex);
  const error = useNeteaseStore((state) => state.error);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    itemRefs.current[selectedIndex]?.scrollIntoView?.({ block: "nearest" });
  }, [selectedIndex, tracks]);

  if (tracks.length === 0) {
    return (
      <div className="screen-netease">
        <span className="screen-netease__label">TRACKS</span>
        <span className="screen-netease__hint">{error ?? "暂无曲目"}</span>
      </div>
    );
  }

  return (
    <ul className="screen-netease-list" aria-label="网易云曲目">
      {tracks.map((track, index) => (
        <li
          key={track.id}
          ref={(element) => {
            itemRefs.current[index] = element;
          }}
          className={index === selectedIndex ? "is-selected" : ""}
        >
          <button
            type="button"
            className="screen-netease-row-button"
            onClick={() => onPlayTrack(index)}
          >
            <span className="screen-netease-list__index">{index + 1}</span>
            <span className="screen-netease-list__name">{track.title}</span>
            <span className="screen-netease-list__count">
              {formatDuration(track.durationMs)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
