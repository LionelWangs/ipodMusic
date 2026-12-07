import type { Track } from "./music";

export interface NeteaseQrSession {
  key: string;
  qrimg: string;
}

export interface NeteaseQrStatus {
  code: number;
  nickname?: string;
  cookie?: string;
}

export interface NeteaseProfile {
  userId: string;
  nickname: string;
}

export interface NeteaseStatus {
  loggedIn: boolean;
  profile?: NeteaseProfile;
}

export interface NeteasePlaylist {
  id: string;
  name: string;
  coverUrl: string;
  trackCount: number;
}

export interface NeteaseApi {
  startQr(): Promise<NeteaseQrSession>;
  checkQr(key: string): Promise<NeteaseQrStatus>;
  getStatus(): Promise<NeteaseStatus>;
  getPlaylists(): Promise<NeteasePlaylist[]>;
  getPlaylistTracks(id: string): Promise<Track[]>;
  searchSongs(keywords: string): Promise<Track[]>;
  getRecommendations(): Promise<Track[]>;
  getSongUrl(id: string): Promise<string | null>;
  logout(): Promise<void>;
}

export const NETEASE_IPC_CHANNELS = {
  startQr: "lionel:netease:start-qr",
  checkQr: "lionel:netease:check-qr",
  getStatus: "lionel:netease:get-status",
  getPlaylists: "lionel:netease:get-playlists",
  getPlaylistTracks: "lionel:netease:get-playlist-tracks",
  searchSongs: "lionel:netease:search-songs",
  getRecommendations: "lionel:netease:get-recommendations",
  getSongUrl: "lionel:netease:get-song-url",
  logout: "lionel:netease:logout",
} as const;
