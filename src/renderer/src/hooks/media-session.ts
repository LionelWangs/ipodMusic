import type { Track } from "../../../shared/music";

interface MediaSessionHandlers {
  onPlay(): void;
  onPause(): void;
  onPrevious(): void;
  onNext(): void;
}

export function syncMediaSession(
  track: Track | undefined,
  isPlaying: boolean,
  handlers?: MediaSessionHandlers,
): void {
  const session =
    typeof navigator === "undefined" ? undefined : navigator.mediaSession;
  if (!session || typeof MediaMetadata === "undefined") {
    return;
  }

  if (!track) {
    session.metadata = null;
    session.playbackState = "none";
    return;
  }

  session.metadata = new MediaMetadata({
    title: track.title,
    artist: track.artists.map((artist) => artist.name).join(", "),
    album: track.album.name,
    artwork: track.album.artworkUrl
      ? [
          {
            src: track.album.artworkUrl,
            sizes: "512x512",
            type: "image/jpeg",
          },
        ]
      : [],
  });
  session.playbackState = isPlaying ? "playing" : "paused";

  if (!handlers) {
    return;
  }

  session.setActionHandler("play", handlers.onPlay);
  session.setActionHandler("pause", handlers.onPause);
  session.setActionHandler("previoustrack", handlers.onPrevious);
  session.setActionHandler("nexttrack", handlers.onNext);
}
