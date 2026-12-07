import type { KeyboardEvent } from "react";
import {
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from "lucide-react";
import type { SkinDefinition } from "../../skins/types";
import { useWheelDrag } from "./useWheelDrag";

export interface ClickWheelProps {
  skin: SkinDefinition;
  isPlaying?: boolean;
  onStep(delta: number): void;
  onMenu(): void;
  onPrevious(): void;
  onNext(): void;
  onPlayPause(): void;
  onSelect(): void;
}

export function ClickWheel({
  skin,
  isPlaying = false,
  onStep,
  onMenu,
  onPrevious,
  onNext,
  onPlayPause,
  onSelect,
}: ClickWheelProps) {
  const { isDragging, rotation, dragHandlers } = useWheelDrag({
    onStep,
    damping: skin.motion.wheelDamping,
  });

  const handleWheelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      onStep(-1);
    }

    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      onStep(1);
    }
  };

  return (
    <div
      className={`click-wheel click-wheel--${skin.id}${isDragging ? " is-dragging" : ""}`}
      role="group"
      aria-label="点击轮"
      onKeyDown={handleWheelKeyDown}
      style={
        {
          "--wheel-damping": skin.motion.wheelDamping,
          "--wheel-rotation": `${rotation}deg`,
        } as React.CSSProperties
      }
    >
      <div
        className="click-wheel__surface"
        data-testid="click-wheel-drag-surface"
        role="group"
        aria-label="旋转点击轮"
        tabIndex={0}
        {...dragHandlers}
      />

      <button
        className="click-wheel__control click-wheel__control--menu"
        type="button"
        aria-label="返回"
        title="返回"
        onClick={onMenu}
      >
        MENU
      </button>
      <button
        className="click-wheel__control click-wheel__control--previous"
        type="button"
        aria-label="上一首"
        title="上一首"
        onClick={onPrevious}
      >
        <SkipBack aria-hidden="true" size={16} fill="currentColor" />
      </button>
      <button
        className="click-wheel__control click-wheel__control--next"
        type="button"
        aria-label="下一首"
        title="下一首"
        onClick={onNext}
      >
        <SkipForward aria-hidden="true" size={16} fill="currentColor" />
      </button>
      <button
        className="click-wheel__control click-wheel__control--play"
        type="button"
        aria-label="播放或暂停"
        title="播放或暂停"
        onClick={onPlayPause}
      >
        {isPlaying ? (
          <Pause aria-hidden="true" size={15} fill="currentColor" />
        ) : (
          <Play aria-hidden="true" size={15} fill="currentColor" />
        )}
      </button>
      <button
        className="click-wheel__center"
        type="button"
        aria-label="确认"
        title="确认"
        onClick={onSelect}
      >
        <span aria-hidden="true" />
      </button>
    </div>
  );
}

