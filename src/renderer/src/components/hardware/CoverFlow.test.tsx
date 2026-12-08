import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Track } from "../../../../shared/music";
import { CoverFlow } from "./CoverFlow";

const tracks: Track[] = [
  {
    id: "track-1",
    title: "第一首",
    artists: [{ id: "artist-1", name: "歌手一" }],
    album: { id: "album-1", name: "专辑一", artworkUrl: "cover-1.jpg" },
    durationMs: 180000,
    source: "netease",
  },
  {
    id: "track-2",
    title: "第二首",
    artists: [{ id: "artist-2", name: "歌手二" }],
    album: { id: "album-2", name: "专辑二", artworkUrl: "cover-2.jpg" },
    durationMs: 200000,
    source: "netease",
  },
];

describe("CoverFlow", () => {
  it("marks the centered cover as selected", () => {
    render(
      <CoverFlow tracks={tracks} selectedIndex={1} onSelect={vi.fn()} />,
    );

    expect(screen.getByTestId("cover-flow-item-1")).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("selects a clicked cover", async () => {
    const onSelect = vi.fn();
    render(
      <CoverFlow tracks={tracks} selectedIndex={0} onSelect={onSelect} />,
    );

    await userEvent.click(screen.getByRole("button", { name: /第二首/ }));

    expect(onSelect).toHaveBeenCalledWith(1);
  });
});
