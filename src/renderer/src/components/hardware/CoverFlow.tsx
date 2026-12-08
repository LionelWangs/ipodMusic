import type { CSSProperties } from "react";
import type { Track } from "../../../../shared/music";

export interface CoverFlowProps {
  tracks: Track[];
  selectedIndex: number;
  onSelect(index: number): void;
}

export function CoverFlow({
  tracks,
  selectedIndex,
  onSelect,
}: CoverFlowProps) {
  const selected = tracks[selectedIndex];

  return (
    <section
      className="cover-flow"
      data-testid="cover-flow"
      aria-label="Cover Flow 选歌"
    >
      <div className="cover-flow__strip">
        {tracks.length === 0 ? (
          <p className="cover-flow__empty">暂无曲目，先播放一张歌单</p>
        ) : (
          tracks.map((track, index) => {
            const distance = Math.abs(index - selectedIndex);
            const offset = index - selectedIndex;

            return (
              <button
                key={track.id}
                type="button"
                data-testid={`cover-flow-item-${index}`}
                className={`cover-flow__item${distance === 0 ? " is-selected" : ""}`}
                aria-label={`${track.title} - ${track.artists
                  .map((artist) => artist.name)
                  .join(", ")}`}
                aria-current={distance === 0 ? "true" : undefined}
                style={
                  {
                    "--cover-offset": offset,
                    "--cover-scale": Math.max(0.58, 1 - distance * 0.14),
                    "--cover-opacity": Math.max(0.28, 1 - distance * 0.22),
                    zIndex: tracks.length - distance,
                  } as CSSProperties
                }
                onClick={() => onSelect(index)}
              >
                {track.album.artworkUrl ? (
                  <img src={track.album.artworkUrl} alt="" />
                ) : (
                  <span className="cover-flow__placeholder" aria-hidden="true" />
                )}
                <span className="cover-flow__title">{track.title}</span>
              </button>
            );
          })
        )}
      </div>

      <div className="cover-flow__now">
        <span>Cover Flow</span>
        <strong>{selected?.title ?? "未选择曲目"}</strong>
        <small>
          {selected?.artists.map((artist) => artist.name).join(", ") ??
            "点击轮选择，确认键播放"}
        </small>
      </div>
    </section>
  );
}
