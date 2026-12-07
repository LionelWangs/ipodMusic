import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { getSkin } from "../../skins/registry";
import { ClickWheel, type ClickWheelProps } from "./ClickWheel";

function createClickWheelProps(): ClickWheelProps {
  return {
    skin: getSkin("classic"),
    onStep: vi.fn(),
    onMenu: vi.fn(),
    onPrevious: vi.fn(),
    onNext: vi.fn(),
    onPlayPause: vi.fn(),
    onSelect: vi.fn(),
  };
}

describe("ClickWheel", () => {
  it("maps all click-wheel buttons to their callbacks", async () => {
    const props = createClickWheelProps();
    render(<ClickWheel {...props} />);

    await userEvent.click(screen.getByRole("button", { name: "返回" }));
    await userEvent.click(screen.getByRole("button", { name: "上一首" }));
    await userEvent.click(screen.getByRole("button", { name: "下一首" }));
    await userEvent.click(
      screen.getByRole("button", { name: "播放或暂停" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "确认" }));

    expect(props.onMenu).toHaveBeenCalledOnce();
    expect(props.onPrevious).toHaveBeenCalledOnce();
    expect(props.onNext).toHaveBeenCalledOnce();
    expect(props.onPlayPause).toHaveBeenCalledOnce();
    expect(props.onSelect).toHaveBeenCalledOnce();
  });

  it("emits signed steps while dragging around the wheel", () => {
    const props = createClickWheelProps();
    render(<ClickWheel {...props} />);

    const surface = screen.getByTestId("click-wheel-drag-surface");
    vi.spyOn(surface, "getBoundingClientRect").mockReturnValue({
      x: 50,
      y: 50,
      width: 100,
      height: 100,
      top: 50,
      right: 150,
      bottom: 150,
      left: 50,
      toJSON: () => ({}),
    });

    fireEvent.pointerDown(surface, {
      pointerId: 1,
      clientX: 100,
      clientY: 50,
    });
    fireEvent.pointerMove(surface, {
      pointerId: 1,
      clientX: 100 + 50 * Math.sin((18 * Math.PI) / 180),
      clientY: 100 - 50 * Math.cos((18 * Math.PI) / 180),
    });

    expect(props.onStep).toHaveBeenCalledWith(1);
  });

  it("handles arrow keys from any focused wheel control", () => {
    const props = createClickWheelProps();
    render(<ClickWheel {...props} />);

    const confirm = screen.getByRole("button", { name: "确认" });
    confirm.focus();
    fireEvent.keyDown(confirm, { key: "ArrowDown" });

    expect(props.onStep).toHaveBeenCalledWith(1);
  });
});
