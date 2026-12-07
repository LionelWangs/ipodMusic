import { create } from "zustand";
import type { Track } from "../../../shared/music";
import type {
  NeteasePlaylist,
  NeteaseProfile,
} from "../../../shared/netease";

export type NeteasePhase =
  | "idle"
  | "qr"
  | "waiting"
  | "scanned"
  | "logged-in"
  | "error";

export interface NeteaseState {
  phase: NeteasePhase;
  qrimg: string;
  qrKey: string | null;
  nickname?: string;
  profile?: NeteaseProfile;
  playlists: NeteasePlaylist[];
  selectedPlaylistIndex: number;
  activePlaylistId: string | null;
  tracks: Track[];
  selectedTrackIndex: number;
  error?: string;
  beginLogin(): Promise<void>;
  pollQr(): Promise<void>;
  refresh(): Promise<void>;
  scrollPlaylist(delta: number): void;
  scrollTrack(delta: number): void;
  loadTracks(playlistId: string): Promise<void>;
  loadLibraryTracks(): Promise<void>;
  searchSongs(keywords: string): Promise<void>;
  loadRecommendations(): Promise<void>;
  logout(): Promise<void>;
}

function neteaseApi() {
  return window.lionel?.netease;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "网易云服务暂时不可用";
}

function clampIndex(index: number, length: number): number {
  if (length === 0) {
    return 0;
  }
  return Math.min(length - 1, Math.max(0, index));
}

export const useNeteaseStore = create<NeteaseState>()((set, get) => ({
  phase: "idle",
  qrimg: "",
  qrKey: null,
  playlists: [],
  selectedPlaylistIndex: 0,
  activePlaylistId: null,
  tracks: [],
  selectedTrackIndex: 0,

  beginLogin: async () => {
    const api = neteaseApi();
    if (!api) {
      return;
    }

    set({ phase: "qr", error: undefined });
    try {
      const session = await api.startQr();
      set({
        qrimg: session.qrimg,
        qrKey: session.key,
        phase: "waiting",
      });
    } catch (error) {
      set({ phase: "error", error: errorMessage(error) });
    }
  },

  pollQr: async () => {
    const api = neteaseApi();
    const key = get().qrKey;
    if (!api || !key) {
      return;
    }

    try {
      const status = await api.checkQr(key);
      if (status.code === 800) {
        await get().beginLogin();
        return;
      }
      if (status.code === 801) {
        set({ phase: "waiting" });
        return;
      }
      if (status.code === 802) {
        set({ phase: "scanned", nickname: status.nickname });
        return;
      }
      if (status.code === 803) {
        set({ phase: "logged-in", nickname: status.nickname });
        await get().refresh();
      }
    } catch (error) {
      set({ phase: "error", error: errorMessage(error) });
    }
  },

  refresh: async () => {
    const api = neteaseApi();
    if (!api) {
      return;
    }

    try {
      const [status, playlists] = await Promise.all([
        api.getStatus(),
        api.getPlaylists(),
      ]);
      set({
        phase: status.loggedIn ? "logged-in" : "idle",
        profile: status.profile,
        nickname: status.profile?.nickname ?? get().nickname,
        playlists,
        error: undefined,
      });
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  scrollPlaylist: (delta) => {
    const { playlists, selectedPlaylistIndex } = get();
    set({
      selectedPlaylistIndex: clampIndex(
        selectedPlaylistIndex + delta,
        playlists.length,
      ),
    });
  },

  scrollTrack: (delta) => {
    const { tracks, selectedTrackIndex } = get();
    set({
      selectedTrackIndex: clampIndex(
        selectedTrackIndex + delta,
        tracks.length,
      ),
    });
  },

  loadTracks: async (playlistId) => {
    const api = neteaseApi();
    if (!api) {
      return;
    }

    try {
      const tracks = await api.getPlaylistTracks(playlistId);
      set({
        tracks,
        activePlaylistId: playlistId,
        selectedTrackIndex: 0,
        error: undefined,
      });
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  loadLibraryTracks: async () => {
    const api = neteaseApi();
    if (!api) {
      set({ error: "请在桌面版登录后查看歌曲" });
      return;
    }

    const { playlists } = get();
    const library = playlists.find((playlist) =>
      playlist.name.includes("喜欢"),
    ) ?? playlists[0];

    if (!library) {
      set({ error: "没有找到可播放的歌曲" });
      return;
    }

    try {
      const tracks = await api.getPlaylistTracks(library.id);
      set({
        tracks,
        activePlaylistId: library.id,
        selectedTrackIndex: 0,
        error: tracks.length === 0 ? "我喜欢的音乐暂无曲目" : undefined,
      });
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  searchSongs: async (keywords) => {
    const api = neteaseApi();
    const query = keywords.trim();
    if (!api || query.length === 0) {
      return;
    }

    set({ error: undefined });
    try {
      const tracks = await api.searchSongs(query);
      set({
        tracks,
        activePlaylistId: null,
        selectedTrackIndex: 0,
        error: tracks.length === 0 ? "没有找到相关歌曲" : undefined,
      });
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  loadRecommendations: async () => {
    const api = neteaseApi();
    if (!api) {
      set({ error: "请在桌面版登录后查看推荐" });
      return;
    }

    set({ error: undefined });
    try {
      const tracks = await api.getRecommendations();
      set({
        tracks,
        activePlaylistId: null,
        selectedTrackIndex: 0,
        error: tracks.length === 0 ? "暂无推荐内容" : undefined,
      });
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  logout: async () => {
    const api = neteaseApi();
    if (!api) {
      return;
    }

    await api.logout();
    set({
      phase: "idle",
      qrimg: "",
      qrKey: null,
      nickname: undefined,
      profile: undefined,
      playlists: [],
      selectedPlaylistIndex: 0,
      activePlaylistId: null,
      tracks: [],
      selectedTrackIndex: 0,
      error: undefined,
    });
  },
}));
