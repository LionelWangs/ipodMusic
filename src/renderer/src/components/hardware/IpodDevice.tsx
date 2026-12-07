import { useEffect, useRef, useState } from "react";
import type {
  CSSProperties,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import { BatteryMedium } from "lucide-react";
import { useReducedMotion } from "motion/react";
import type {
  IpodNavigationState,
} from "../../features/ipod-menu/navigation";
import {
  currentRoute,
  currentSelection,
} from "../../features/ipod-menu/navigation";
import { usePlayerStore } from "../../features/player/player-store";
import type { SkinDefinition } from "../../skins/types";
import { ClickWheel } from "../click-wheel/ClickWheel";
import { ScreenContent } from "./ScreenContent";
import { SkinAtmosphere } from "./SkinAtmosphere";
import classicHardware from "../../assets/hardware/classic-front.png";
import midnightHardware from "../../assets/hardware/midnight-front.png";
import clearHardware from "../../assets/hardware/clear-front.png";

const HARDWARE_IMAGES = {
  classic: classicHardware,
  midnight: midnightHardware,
  clear: clearHardware,
} as const;

const HARDWARE_VIEWS = import.meta.glob(
  "../../assets/hardware/views/*.webp",
  {
    eager: true,
    query: "?url",
    import: "default",
  },
) as Record<string, string>;

const ANGLE_COUNT = 60;
const ANGLE_STEP = 360 / ANGLE_COUNT;

function normalizeDegrees(value: number): number {
  return ((value % 360) + 360) % 360;
}

function getHardwareView(skin: SkinDefinition["id"], yaw: number): string {
  const index = Math.round(yaw / ANGLE_STEP) % ANGLE_COUNT;
  const key = `../../assets/hardware/views/${skin}-a${String(index).padStart(3, "0")}.webp`;
  return HARDWARE_VIEWS[key] ?? HARDWARE_IMAGES[skin];
}

interface IpodDeviceProps {
  skin: SkinDefinition;
  navigation: IpodNavigationState;
  onStep(delta: number): void;
  onMenu(): void;
  onSelect(): void;
  onOpenPlaylist(playlistId: string): void;
  onPlayTrack(index: number): void;
}

export function IpodDevice({
  skin,
  navigation,
  onStep,
  onMenu,
  onSelect,
  onOpenPlaylist,
  onPlayTrack,
}: IpodDeviceProps) {
  const [tilt, setTilt] = useState({
    tiltX: "0deg",
    tiltY: "0deg",
    lightX: "50%",
    lightY: "24%",
  });
  const [yaw, setYaw] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const preloadedFrames = useRef<HTMLImageElement[]>([]);
  const animationFrame = useRef<number | null>(null);
  const targetYaw = useRef(0);
  const dragStart = useRef<{
    pointerId: number;
    x: number;
    yaw: number;
  } | null>(null);
  const reduceMotion = useReducedMotion();
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const togglePlaying = usePlayerStore((state) => state.togglePlaying);
  const next = usePlayerStore((state) => state.next);
  const previous = usePlayerStore((state) => state.previous);
  const now = new Date();
  const time = `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes(),
  ).padStart(2, "0")}`;

  useEffect(() => {
    const prefix = `/${skin.id}-a`;
    preloadedFrames.current = Object.values(HARDWARE_VIEWS)
      .filter((url) => url.includes(prefix))
      .map((url) => {
        const image = new Image();
        image.decoding = "async";
        image.src = url;
        const decoded = image.decode?.();
        if (decoded) {
          void decoded.catch(() => undefined);
        }
        return image;
      });

    return () => {
      if (animationFrame.current !== null) {
        window.cancelAnimationFrame(animationFrame.current);
      }
      preloadedFrames.current = [];
    };
  }, [skin.id]);

  const scheduleViewUpdate = (nextYaw: number) => {
    targetYaw.current = nextYaw;

    if (animationFrame.current !== null) {
      return;
    }

    animationFrame.current = window.requestAnimationFrame(() => {
      setYaw(targetYaw.current);
      animationFrame.current = null;
    });
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (
      reduceMotion ||
      event.button !== 0 ||
      (event.target instanceof HTMLElement &&
        event.target.closest(".click-wheel"))
    ) {
      return;
    }

    event.preventDefault();
    dragStart.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      yaw,
    };
    targetYaw.current = yaw;
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (reduceMotion) {
      return;
    }

    if (dragStart.current?.pointerId === event.pointerId) {
      const deltaX = event.clientX - dragStart.current.x;
      scheduleViewUpdate(
        normalizeDegrees(dragStart.current.yaw + deltaX * 1.15),
      );
      return;
    }

    const bounds = event.currentTarget.getBoundingClientRect();
    const normalizedX = Math.min(
      Math.max((event.clientX - bounds.left) / bounds.width, 0),
      1,
    );
    const normalizedY = Math.min(
      Math.max((event.clientY - bounds.top) / bounds.height, 0),
      1,
    );

    setTilt({
      tiltX: `${((0.5 - normalizedY) * 5.5).toFixed(2)}deg`,
      tiltY: `${((normalizedX - 0.5) * 7).toFixed(2)}deg`,
      lightX: `${(normalizedX * 100).toFixed(1)}%`,
      lightY: `${(normalizedY * 100).toFixed(1)}%`,
    });
  };

  const endDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if (dragStart.current?.pointerId !== event.pointerId) {
      return;
    }

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragStart.current = null;
    setYaw(targetYaw.current);
    setIsDragging(false);
  };

  const resetTilt = () => {
    if (isDragging) {
      return;
    }
    setTilt({
      tiltX: "0deg",
      tiltY: "0deg",
      lightX: "50%",
      lightY: "24%",
    });
  };

  const resetView = (event: ReactMouseEvent<HTMLElement>) => {
    if (
      event.target instanceof HTMLElement &&
      event.target.closest(".click-wheel")
    ) {
      return;
    }
    setYaw(0);
    targetYaw.current = 0;
    setTilt({
      tiltX: "0deg",
      tiltY: "0deg",
      lightX: "50%",
      lightY: "24%",
    });
  };

  const frontFacing = Math.cos((yaw * Math.PI) / 180) > 0.82;
  const signedYaw = yaw > 180 ? yaw - 360 : yaw;
  const hardwareSource = frontFacing
    ? HARDWARE_IMAGES[skin.id]
    : getHardwareView(skin.id, yaw);

  return (
    <section
      className={`ipod-device ipod-device--${skin.id} has-prerendered-hardware`}
      data-testid="ipod-device"
      aria-label={`${skin.name} iPod 播放器`}
      tabIndex={-1}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={resetTilt}
      onDoubleClick={resetView}
      style={
        {
          "--tilt-x": tilt.tiltX,
          "--tilt-y": tilt.tiltY,
          "--yaw-tilt": frontFacing ? `${signedYaw}deg` : "0deg",
          "--light-x": tilt.lightX,
          "--light-y": tilt.lightY,
        } as CSSProperties
      }
    >
      <img
        className="ipod-hardware-image"
        src={hardwareSource}
        alt=""
        draggable={false}
        aria-hidden="true"
      />
      <span className="ipod-depth" aria-hidden="true" />
      <span className="ipod-faceplate" aria-hidden="true" />
      <span className="ipod-seam" aria-hidden="true" />
      <span className="ipod-window-grip" aria-hidden="true" />
      <SkinAtmosphere skin={skin} />
      <span
        key={skin.id}
        className={`skin-switch-flash skin-switch-flash--${skin.id}`}
        data-testid="skin-transition"
        aria-hidden="true"
        style={{ animationDuration: `${skin.motion.switchDurationMs}ms` }}
      />

      {frontFacing ? (
        <>
          <div className="ipod-status">
            <span>{time}</span>
            <span>{isPlaying ? "NOW PLAYING" : "READY"}</span>
            <BatteryMedium size={12} aria-hidden="true" />
          </div>

          <div className="ipod-screen-bezel">
            <div className="ipod-screen-plane">
              <ScreenContent
                route={currentRoute(navigation)}
                selectedIndex={currentSelection(navigation)}
                skin={skin}
                onOpenPlaylist={onOpenPlaylist}
                onPlayTrack={onPlayTrack}
              />
            </div>
          </div>

          {!isDragging ? (
            <>
              <ClickWheel
                skin={skin}
                isPlaying={isPlaying}
                onStep={onStep}
                onMenu={onMenu}
                onPrevious={previous}
                onNext={next}
                onPlayPause={togglePlaying}
                onSelect={onSelect}
              />

              <div className="ipod-engraving" aria-hidden="true">
                <span>LIONEL</span>
                <span>{skin.shortName.toUpperCase()}</span>
              </div>
            </>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

