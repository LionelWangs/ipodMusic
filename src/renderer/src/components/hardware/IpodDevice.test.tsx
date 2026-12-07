import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../../App";
import {
  createInitialPlayerState,
  usePlayerStore,
} from "../../features/player/player-store";
import { SKINS } from "../../skins/registry";
import { useSkinStore } from "../../state/skin-store";

beforeEach(() => {
  usePlayerStore.setState(createInitialPlayerState());
  useSkinStore.setState({ activeSkin: "classic" });
});

describe("IpodDevice composition", () => {
  it("renders the same empty root state in every skin", () => {
    for (const skin of SKINS) {
      useSkinStore.setState({ activeSkin: skin.id });
      const { unmount } = render(<App />);

      expect(
        within(screen.getByTestId("ipod-screen")).getByText("暂无播放曲目"),
      ).toBeInTheDocument();
      expect(document.querySelector("[role='application']")).toHaveAttribute(
        "data-skin",
        skin.id,
      );
      expect(screen.getByTestId("ipod-device")).toBeInTheDocument();

      unmount();
    }
  });

  it("does not reset the selected route when the skin changes", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "确认" }));
    expect(screen.getByTestId("ipod-screen")).toHaveAttribute(
      "data-route",
      "now-playing",
    );

    act(() => useSkinStore.getState().setSkin("midnight"));

    expect(screen.getByTestId("ipod-screen")).toHaveAttribute(
      "data-route",
      "now-playing",
    );
    expect(
      within(screen.getByTestId("ipod-screen")).getByText("暂无播放曲目"),
    ).toBeInTheDocument();
  });

  it("preserves the active route and selection during a skin transition", async () => {
    render(<App />);
    const wheel = screen.getByTestId("click-wheel-drag-surface");

    fireEvent.keyDown(wheel, { key: "ArrowDown" });
    fireEvent.click(screen.getByRole("button", { name: "确认" }));
    fireEvent.keyDown(wheel, { key: "ArrowDown" });

    act(() => useSkinStore.getState().setSkin("midnight"));

    const ipodScreen = screen.getByTestId("ipod-screen");
    const musicMenu = await within(ipodScreen).findByRole("list", {
      name: "音乐 菜单",
    });
    const currentItem = musicMenu.querySelector("[aria-current='true']");
    expect(screen.getByTestId("ipod-screen")).toHaveAttribute(
      "data-route",
      "music",
    );
    expect(currentItem).toHaveTextContent("专辑");
    expect(screen.getByTestId("skin-transition")).toHaveClass(
      "skin-switch-flash--midnight",
    );
  });

  it("navigates into Now Playing and back with the click wheel", async () => {
    render(<App />);

    await userEvent.click(screen.getByRole("button", { name: "确认" }));
    expect(screen.getByTestId("ipod-screen")).toHaveAttribute(
      "data-route",
      "now-playing",
    );

    await userEvent.click(screen.getByRole("button", { name: "返回" }));
    expect(screen.getByTestId("ipod-screen")).toHaveAttribute(
      "data-route",
      "root",
    );
  });

  it("stays on the empty root screen when MENU is pressed by default", async () => {
    render(<App />);

    await userEvent.click(screen.getByRole("button", { name: "返回" }));

    expect(screen.getByTestId("ipod-screen")).toHaveAttribute(
      "data-route",
      "root",
    );
    expect(screen.queryByText("Midnight City")).not.toBeInTheDocument();
  });

  it("renders only the player surface", () => {
    render(<App />);

    expect(document.querySelector(".expanded-panel")).not.toBeInTheDocument();
    expect(screen.getByTestId("ipod-device")).toBeInTheDocument();
    expect(screen.queryByRole("banner")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "切换皮肤" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "最小化" }),
    ).not.toBeInTheDocument();
  });

  it("tilts in 3D toward the pointer and settles on leave", () => {
    render(<App />);
    const device = screen.getByTestId("ipod-device");
    vi.spyOn(device, "getBoundingClientRect").mockReturnValue({
      x: 100,
      y: 100,
      width: 400,
      height: 680,
      top: 100,
      right: 500,
      bottom: 780,
      left: 100,
      toJSON: () => ({}),
    });

    fireEvent.pointerMove(device, { clientX: 500, clientY: 100 });
    expect(device.style.getPropertyValue("--tilt-x")).toBe("3.50deg");
    expect(device.style.getPropertyValue("--tilt-y")).toBe("4.50deg");

    fireEvent.pointerLeave(device);
    expect(device.style.getPropertyValue("--tilt-x")).toBe("0deg");
    expect(device.style.getPropertyValue("--tilt-y")).toBe("0deg");
  });

  it("keeps the active menu item inside the screen viewport", () => {
    const scrollIntoView = vi.fn();
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: scrollIntoView,
    });

    render(<App />);

    expect(scrollIntoView).toHaveBeenCalled();
    delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
  });

  it("keeps the device steady while hovering click-wheel buttons", () => {
    render(<App />);
    const device = screen.getByTestId("ipod-device");
    const beforeX = device.style.getPropertyValue("--tilt-x");
    const beforeY = device.style.getPropertyValue("--tilt-y");

    fireEvent.pointerMove(
      screen.getByTestId("click-wheel-drag-surface"),
      { clientX: 500, clientY: 100 },
    );

    expect(device.style.getPropertyValue("--tilt-x")).toBe(beforeX);
    expect(device.style.getPropertyValue("--tilt-y")).toBe(beforeY);
  });

  it("announces the currently selected iPod menu item", () => {
    render(<App />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "当前选择：正在播放，第 1 项，共 8 项",
    );
  });

  it("opens a desktop-pet control panel from the context menu", async () => {
    render(<App />);

    fireEvent.contextMenu(screen.getByTestId("ipod-device"), {
      clientX: 160,
      clientY: 120,
    });

    expect(
      screen.getByRole("dialog", { name: "播放器菜单" }),
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: /午夜玻璃/ }),
    );
    expect(document.querySelector("[role='application']")).toHaveAttribute(
      "data-skin",
      "midnight",
    );

    await userEvent.keyboard("{Escape}");
    expect(
      screen.queryByRole("dialog", { name: "播放器菜单" }),
    ).not.toBeInTheDocument();
  });
});
