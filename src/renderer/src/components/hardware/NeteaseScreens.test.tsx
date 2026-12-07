import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { NeteaseAccount } from "./NeteaseScreens";
import { useNeteaseStore } from "../../state/netease-store";

beforeEach(() => {
  Reflect.deleteProperty(window, "lionel");
  useNeteaseStore.setState({
    phase: "idle",
    qrimg: "",
    qrKey: null,
    nickname: undefined,
    profile: undefined,
    playlists: [],
    error: undefined,
  });
});

describe("NeteaseAccount", () => {
  it("tells web preview users that QR login needs the desktop app", () => {
    render(<NeteaseAccount />);

    expect(screen.getByText("网页预览不支持扫码登录")).toBeInTheDocument();
    expect(screen.queryByText("使用网易云音乐 App 扫码")).not.toBeInTheDocument();
  });
});
