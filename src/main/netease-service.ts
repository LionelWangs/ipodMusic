import { readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { app, safeStorage } from "electron";
import {
  login_qr_check,
  login_qr_create,
  login_qr_key,
  login_status,
  playlist_detail,
  recommend_songs,
  search,
  song_url,
  user_playlist,
} from "NeteaseCloudMusicApi";
import type { Track } from "../shared/music";
import type {
  NeteasePlaylist,
  NeteaseProfile,
  NeteaseQrSession,
  NeteaseQrStatus,
  NeteaseStatus,
} from "../shared/netease";

const SESSION_FILE = () => join(app.getPath("userData"), "netease-session.dat");

let cachedCookie: string | null | undefined;

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

function readString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function readId(value: unknown): string | undefined {
  if (typeof value === "string" && value.length > 0) {
    return value;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return undefined;
}

function nested(record: Record<string, unknown>, key: string) {
  return asRecord(record[key]);
}

async function readCookie(): Promise<string | null> {
  if (cachedCookie !== undefined) {
    return cachedCookie;
  }

  try {
    const raw = await readFile(SESSION_FILE());
    cachedCookie = safeStorage.isEncryptionAvailable()
      ? safeStorage.decryptString(raw)
      : raw.toString("utf8");
  } catch {
    cachedCookie = null;
  }

  return cachedCookie;
}

async function writeCookie(cookie: string): Promise<void> {
  const payload = safeStorage.isEncryptionAvailable()
    ? safeStorage.encryptString(cookie)
    : Buffer.from(cookie, "utf8");
  await writeFile(SESSION_FILE(), payload, { mode: 0o600 });
  cachedCookie = cookie;
}

async function clearCookie(): Promise<void> {
  await rm(SESSION_FILE(), { force: true });
  cachedCookie = null;
}

async function getProfile(): Promise<NeteaseProfile | null> {
  const cookie = await readCookie();
  if (!cookie) {
    return null;
  }

  const result = await login_status({ cookie, timestamp: Date.now() });
  const data = nested(asRecord(result.body) ?? {}, "data");
  const profile = nested(data ?? {}, "profile");
  const userId = readId(profile?.userId);

  if (data?.code !== 200 || !profile || !userId) {
    return null;
  }

  return {
    userId,
    nickname: readString(profile.nickname) ?? "网易云用户",
  };
}

export async function startNeteaseQr(): Promise<NeteaseQrSession> {
  const keyResult = await login_qr_key({ timestamp: Date.now() });
  const keyData =
    nested(asRecord(keyResult.body) ?? {}, "data") ??
    asRecord(keyResult.body);
  const key = readString(keyData?.unikey);

  if (!key) {
    throw new Error("无法获取网易云登录二维码 key");
  }

  const createResult = await login_qr_create({
    key,
    qrimg: true,
    timestamp: Date.now(),
  });
  const qrData = nested(asRecord(createResult.body) ?? {}, "data");
  const qrimg = readString(qrData?.qrimg);

  if (!qrimg) {
    throw new Error("无法生成网易云登录二维码");
  }

  return { key, qrimg };
}

export async function checkNeteaseQr(key: string): Promise<NeteaseQrStatus> {
  const result = await login_qr_check({ key, timestamp: Date.now() });
  const body = asRecord(result.body) ?? {};
  const cookie = readString(body.cookie);

  if (body.code === 803 && cookie) {
    await writeCookie(cookie);
  }

  return {
    code: typeof body.code === "number" ? body.code : 800,
    nickname: readString(body.nickname),
    cookie: body.code === 803 ? cookie : undefined,
  };
}

export async function getNeteaseStatus(): Promise<NeteaseStatus> {
  const profile = await getProfile();
  return profile ? { loggedIn: true, profile } : { loggedIn: false };
}

export async function getNeteasePlaylists(): Promise<NeteasePlaylist[]> {
  const profile = await getProfile();
  if (!profile) {
    return [];
  }

  const cookie = await readCookie();
  const result = await user_playlist({
    uid: profile.userId,
    cookie: cookie ?? undefined,
    limit: 30,
    offset: 0,
    timestamp: Date.now(),
  });
  const body = asRecord(result.body) ?? {};
  const playlists = Array.isArray(body.playlist) ? body.playlist : [];

  return playlists.flatMap((entry) => {
    const playlist = asRecord(entry);
    const id = readId(playlist?.id);
    const name = readString(playlist?.name);
    if (!id || !name) {
      return [];
    }

    return [
      {
        id,
        name,
        coverUrl: (readString(playlist?.coverImgUrl) ?? "").replace(
          /^http:/,
          "https:",
        ),
        trackCount:
          typeof playlist?.trackCount === "number" ? playlist.trackCount : 0,
      },
    ];
  });
}

export async function getNeteasePlaylistTracks(
  playlistId: string,
): Promise<Track[]> {
  const cookie = await readCookie();
  const result = await playlist_detail({
    id: playlistId,
    cookie: cookie ?? undefined,
    timestamp: Date.now(),
  });
  const playlist = nested(asRecord(result.body) ?? {}, "playlist");
  const tracks = Array.isArray(playlist?.tracks) ? playlist.tracks : [];

  return tracks.flatMap((entry) => {
    const track = asRecord(entry);
    const id = readId(track?.id);
    const title = readString(track?.name);
    if (!id || !title) {
      return [];
    }

    const album = nested(track ?? {}, "al") ?? {};
    const artists = Array.isArray(track?.ar) ? track.ar : [];

    return [
      {
        id,
        title,
        artists: artists.flatMap((artistEntry) => {
          const artist = asRecord(artistEntry);
          const artistId = readId(artist?.id);
          const name = readString(artist?.name);
          return artistId && name ? [{ id: artistId, name }] : [];
        }),
        album: {
          id: readId(album.id) ?? "",
          name: readString(album.name) ?? "",
          artworkUrl:
            readString(album.picUrl)?.replace(/^http:/, "https:") ?? "",
        },
        durationMs:
          typeof track?.dt === "number" ? track.dt : 0,
        source: "netease" as const,
      },
    ];
  });
}

export async function searchNeteaseSongs(keywords: string): Promise<Track[]> {
  const result = await search({
    keywords,
    type: 1,
    limit: 30,
    timestamp: Date.now(),
  });
  const body = asRecord(result.body) ?? {};
  const resultBody = nested(body, "result") ?? body;
  const songs = Array.isArray(resultBody.songs) ? resultBody.songs : [];

  return songs.flatMap((entry) => {
    const song = asRecord(entry);
    const id = readId(song?.id);
    const title = readString(song?.name);
    if (!id || !title) {
      return [];
    }

    const album = nested(song ?? {}, "al") ?? nested(song ?? {}, "album") ?? {};
    const artists = Array.isArray(song?.ar) ? song.ar : [];

    return [
      {
        id,
        title,
        artists: artists.flatMap((artistEntry) => {
          const artist = asRecord(artistEntry);
          const artistId = readId(artist?.id);
          const name = readString(artist?.name);
          return artistId && name ? [{ id: artistId, name }] : [];
        }),
        album: {
          id: readId(album.id) ?? "",
          name: readString(album.name) ?? "",
          artworkUrl:
            readString(album.picUrl)?.replace(/^http:/, "https:") ?? "",
        },
        durationMs: typeof song?.dt === "number" ? song.dt : 0,
        source: "netease" as const,
      },
    ];
  });
}

export async function getNeteaseRecommendations(): Promise<Track[]> {
  const result = await recommend_songs({ timestamp: Date.now() });
  const body = asRecord(result.body) ?? {};
  const data = nested(body, "data") ?? body;
  const songs = Array.isArray(data.dailySongs) ? data.dailySongs : [];

  return songs.flatMap((entry) => {
    const song = asRecord(entry);
    const id = readId(song?.id);
    const title = readString(song?.name);
    if (!id || !title) {
      return [];
    }

    const album = nested(song ?? {}, "al") ?? nested(song ?? {}, "album") ?? {};
    const artists = Array.isArray(song?.ar) ? song.ar : [];

    return [
      {
        id,
        title,
        artists: artists.flatMap((artistEntry) => {
          const artist = asRecord(artistEntry);
          const artistId = readId(artist?.id);
          const name = readString(artist?.name);
          return artistId && name ? [{ id: artistId, name }] : [];
        }),
        album: {
          id: readId(album.id) ?? "",
          name: readString(album.name) ?? "",
          artworkUrl:
            readString(album.picUrl)?.replace(/^http:/, "https:") ?? "",
        },
        durationMs: typeof song?.dt === "number" ? song.dt : 0,
        source: "netease" as const,
      },
    ];
  });
}

export async function getNeteaseSongUrl(id: string): Promise<string | null> {
  const cookie = await readCookie();
  const result = await song_url({
    id,
    br: 320000,
    cookie: cookie ?? undefined,
    timestamp: Date.now(),
  });
  const body = asRecord(result.body) ?? {};
  const items = Array.isArray(body.data) ? body.data : [];
  const first = asRecord(items[0]);
  const url = readString(first?.url);
  return url ? url.replace(/^http:/, "https:") : null;
}

export async function logoutNetease(): Promise<void> {
  await clearCookie();
}
