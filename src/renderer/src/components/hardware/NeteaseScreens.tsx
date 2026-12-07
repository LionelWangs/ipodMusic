import { useEffect, useRef, useState } from "react";
import { SKINS } from "../../skins/registry";
import { useSkinStore } from "../../state/skin-store";
import { usePlayerStore } from "../../features/player/player-store";
import type { Track } from "../../../../shared/music";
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
        <span className="screen-netease__label">账号</span>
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
        <span className="screen-netease__label">网易云</span>
        <span className="screen-netease__hint">网页预览不支持扫码登录</span>
        <span className="screen-netease__hint">请在桌面版“账号”页扫码</span>
      </div>
    );
  }

  return (
    <div className="screen-netease">
      <span className="screen-netease__label">网易云</span>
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
        <span className="screen-netease__label">歌单</span>
        <span className="screen-netease__hint">
          {phase === "logged-in"
            ? "暂无歌单"
            : hasDesktopNetease()
              ? "先在“账号”页扫码登录"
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
  tracks?: Track[];
}

export function NeteaseTracks({ onPlayTrack, tracks: providedTracks }: NeteaseTracksProps) {
  const storedTracks = useNeteaseStore((state) => state.tracks);
  const tracks = providedTracks ?? storedTracks;
  const selectedIndex = useNeteaseStore((state) => state.selectedTrackIndex);
  const error = useNeteaseStore((state) => state.error);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    itemRefs.current[selectedIndex]?.scrollIntoView?.({ block: "nearest" });
  }, [selectedIndex, tracks]);

  if (tracks.length === 0) {
    return (
      <div className="screen-netease">
        <span className="screen-netease__label">曲目</span>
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

interface NeteaseSearchProps {
  onPlayTrack(index: number): void;
}

export function NeteaseSongs({ onPlayTrack }: NeteaseSearchProps) {
  const tracks = useNeteaseStore((state) => state.tracks);
  const error = useNeteaseStore((state) => state.error);
  const loadLibraryTracks = useNeteaseStore((state) => state.loadLibraryTracks);

  useEffect(() => {
    void loadLibraryTracks();
  }, [loadLibraryTracks]);

  if (tracks.length === 0) {
    return (
      <div className="screen-netease">
        <span className="screen-netease__label">歌曲</span>
        <span className="screen-netease__hint">{error ?? "正在加载歌曲"}</span>
      </div>
    );
  }

  return <NeteaseTracks onPlayTrack={onPlayTrack} />;
}

export function NeteaseSearch({ onPlayTrack }: NeteaseSearchProps) {
  const [query, setQuery] = useState("");
  const tracks = useNeteaseStore((state) => state.tracks);
  const error = useNeteaseStore((state) => state.error);
  const searchSongs = useNeteaseStore((state) => state.searchSongs);

  return (
    <div className="screen-netease screen-netease--search">
      <form
        className="screen-search-form"
        onSubmit={(event) => {
          event.preventDefault();
          void searchSongs(query);
        }}
      >
        <input
          aria-label="搜索歌曲"
          value={query}
          placeholder="输入歌名或歌手"
          onChange={(event) => setQuery(event.target.value)}
        />
        <button type="submit">搜索</button>
      </form>

      {error ? (
        <span className="screen-netease__hint">{error}</span>
      ) : tracks.length > 0 ? (
        <NeteaseTracks onPlayTrack={onPlayTrack} />
      ) : (
        <span className="screen-netease__hint">输入关键词后搜索</span>
      )}
    </div>
  );
}

export function NeteaseDiscover({ onPlayTrack }: NeteaseSearchProps) {
  const tracks = useNeteaseStore((state) => state.tracks);
  const error = useNeteaseStore((state) => state.error);
  const loadRecommendations = useNeteaseStore((state) => state.loadRecommendations);

  useEffect(() => {
    void loadRecommendations();
  }, [loadRecommendations]);

  if (tracks.length === 0) {
    return (
      <div className="screen-netease">
        <span className="screen-netease__label">发现</span>
        <span className="screen-netease__hint">{error ?? "正在加载推荐"}</span>
      </div>
    );
  }

  return <NeteaseTracks onPlayTrack={onPlayTrack} />;
}

interface NeteaseCollectionsProps {
  mode: "albums" | "artists";
  onPlayTrack(index: number): void;
}

function groupTracks(tracks: Track[], mode: "albums" | "artists") {
  const groups = new Map<string, number>();

  for (const track of tracks) {
    const name =
      mode === "albums" ? track.album.name : (track.artists[0]?.name ?? "");
    if (!name) {
      continue;
    }
    groups.set(name, (groups.get(name) ?? 0) + 1);
  }

  return [...groups.entries()].map(([name, count]) => ({ name, count }));
}

export function NeteaseCollections({
  mode,
  onPlayTrack,
}: NeteaseCollectionsProps) {
  const storeTracks = useNeteaseStore((state) => state.tracks);
  const searchSongs = useNeteaseStore((state) => state.searchSongs);
  const [library] = useState(() => storeTracks);
  const [selected, setSelected] = useState<string | null>(null);
  const groups = groupTracks(library, mode);

  if (selected) {
    return (
      <div className="screen-netease screen-netease--search">
        <button
          type="button"
          className="screen-netease-row-button"
          onClick={() => setSelected(null)}
        >
          <span className="screen-netease-list__index">‹</span>
          <span className="screen-netease-list__name">{selected}</span>
        </button>
        <NeteaseTracks onPlayTrack={onPlayTrack} />
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="screen-netease">
        <span className="screen-netease__label">
          {mode === "albums" ? "专辑" : "歌手"}
        </span>
        <span className="screen-netease__hint">请先进入“歌曲”加载音乐库</span>
      </div>
    );
  }

  return (
    <ul
      className="screen-netease-list"
      aria-label={mode === "albums" ? "专辑列表" : "歌手列表"}
    >
      {groups.map((group) => (
        <li key={group.name}>
          <button
            type="button"
            className="screen-netease-row-button"
            onClick={() => {
              setSelected(group.name);
              void searchSongs(group.name);
            }}
          >
            <span className="screen-netease-list__index">›</span>
            <span className="screen-netease-list__name">{group.name}</span>
            <span className="screen-netease-list__count">{group.count}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function NeteaseRecent() {
  const history = usePlayerStore((state) => state.history);

  if (history.length === 0) {
    return (
      <div className="screen-netease">
        <span className="screen-netease__label">最近播放</span>
        <span className="screen-netease__hint">还没有播放记录</span>
      </div>
    );
  }

  return (
    <NeteaseTracks
      tracks={history}
      onPlayTrack={(index) =>
        usePlayerStore.getState().replaceQueue(history, index)
      }
    />
  );
}

export function NeteaseSettings() {
  const activeSkin = useSkinStore((state) => state.activeSkin);
  const setSkin = useSkinStore((state) => state.setSkin);

  return (
    <div className="screen-netease screen-netease--account">
      <span className="screen-netease__label">设置</span>
      <strong className="screen-netease__title">外观</strong>
      <ul className="screen-netease-account-list" aria-label="皮肤设置">
        {SKINS.map((skin) => (
          <li key={skin.id}>
            <button
              type="button"
              className="screen-netease-account-row"
              aria-pressed={activeSkin === skin.id}
              onClick={() => setSkin(skin.id)}
            >
              <span>{skin.name}</span>
              <span>{activeSkin === skin.id ? "已启用" : skin.shortcut}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
