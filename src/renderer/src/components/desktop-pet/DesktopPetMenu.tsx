import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import {
  Check,
  ListMusic,
  Monitor,
  Palette,
  Pause,
  Pin,
  Play,
  Power,
  RotateCcw,
  SkipBack,
  SkipForward,
  Settings2,
  UserRound,
  X,
} from "lucide-react";
import { SKINS } from "../../skins/registry";
import { usePlayerStore } from "../../features/player/player-store";
import { useSkinStore } from "../../state/skin-store";
import { clampMenuPosition, type MenuPoint } from "./menu-position";

const FALLBACK_MENU_WIDTH = 320;
const FALLBACK_MENU_HEIGHT = 520;

interface DesktopPetMenuProps {
  anchor: MenuPoint;
  opacity: number;
  scale: number;
  alwaysOnTop: boolean;
  onClose(): void;
  onOpenAccount(): void;
  onOpenPlaylists(): void;
  isBackFacing: boolean;
  isLandscape?: boolean;
  onToggleView(): void;
  onToggleOrientation?(): void;
  onOpacityChange(value: number): void;
  onScaleChange(value: number): void;
  onAlwaysOnTopChange(value: boolean): void;
  onSkinChange?(value: string): void;
  onTogglePlayback?(): void;
  onPrevious?(): void;
  onNext?(): void;
}

type MenuTab = "appearance" | "system";

export function DesktopPetMenu({
  anchor,
  opacity,
  scale,
  alwaysOnTop,
  onClose,
  onOpenAccount,
  onOpenPlaylists,
  isBackFacing,
  isLandscape = false,
  onToggleView,
  onToggleOrientation,
  onOpacityChange,
  onScaleChange,
  onAlwaysOnTopChange,
  onSkinChange,
  onTogglePlayback,
  onPrevious,
  onNext,
}: DesktopPetMenuProps) {
  const [activeTab, setActiveTab] = useState<MenuTab>("appearance");
  const [menuPosition, setMenuPosition] = useState<MenuPoint | null>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeSkin = useSkinStore((state) => state.activeSkin);
  const setSkin = useSkinStore((state) => state.setSkin);
  const isPlaying = usePlayerStore((state) => state.isPlaying);

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    const element = dialogRef.current;
    if (!element) {
      return;
    }

    const updatePosition = () => {
      const nextPosition = clampMenuPosition(
          { x: anchor.x + 8, y: anchor.y + 8 },
          {
          width: element.offsetWidth || FALLBACK_MENU_WIDTH,
          height: element.offsetHeight || FALLBACK_MENU_HEIGHT,
          },
          { width: window.innerWidth, height: window.innerHeight },
      );
      setMenuPosition(nextPosition);
    };

    updatePosition();
    const frame = requestAnimationFrame(updatePosition);
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(updatePosition);
    observer?.observe(element);
    window.addEventListener("resize", updatePosition);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", updatePosition);
    };
  }, [anchor.x, anchor.y, activeTab]);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  const toggleAlwaysOnTop = () => {
    const nextValue = !alwaysOnTop;
    onAlwaysOnTopChange(nextValue);
    void window.lionel?.pet.setAlwaysOnTop(nextValue);
  };

  const quitApp = () => {
    void window.lionel?.pet.quit();
  };

  const handleTabKeyDown = (
    event: ReactKeyboardEvent<HTMLDivElement>,
  ) => {
    if (
      event.key !== "ArrowLeft" &&
      event.key !== "ArrowRight" &&
      event.key !== "Home" &&
      event.key !== "End"
    ) {
      return;
    }

    event.preventDefault();
    const currentIndex = activeTab === "appearance" ? 0 : 1;
    const nextIndex =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? 1
          : event.key === "ArrowRight"
            ? (currentIndex + 1) % 2
            : (currentIndex - 1 + 2) % 2;
    const nextTab = nextIndex === 0 ? "appearance" : "system";
    setActiveTab(nextTab);
    tabRefs.current[nextIndex]?.focus();
  };

  const handleDialogKeyDown = (
    event: ReactKeyboardEvent<HTMLElement>,
  ) => {
    if (event.key !== "Tab" || !dialogRef.current) {
      return;
    }

    const focusable = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => element.offsetParent !== null);

    if (focusable.length === 0) {
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      className="pet-menu-backdrop"
      onPointerDown={onClose}
      role="presentation"
    >
      <section
        ref={dialogRef}
        className="pet-menu"
        role="dialog"
        aria-modal="true"
        aria-label="播放器菜单"
        style={{
          left: menuPosition?.x ?? anchor.x + 8,
          top: menuPosition?.y ?? anchor.y + 8,
        }}
        onPointerDown={(event) => event.stopPropagation()}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={handleDialogKeyDown}
      >
        <header className="pet-menu__header">
          <span className="pet-menu__title">播放器菜单</span>
          <button
            ref={closeButtonRef}
            className="pet-menu__icon-button"
            type="button"
            aria-label="关闭菜单"
            title="关闭菜单"
            onClick={onClose}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </header>

        <div
          className="pet-menu__tabs"
          role="tablist"
          aria-label="播放器设置"
          onKeyDown={handleTabKeyDown}
        >
          <button
            ref={(element) => {
              tabRefs.current[0] = element;
            }}
            type="button"
            role="tab"
            aria-selected={activeTab === "appearance"}
            tabIndex={activeTab === "appearance" ? 0 : -1}
            className={activeTab === "appearance" ? "is-active" : ""}
            onClick={() => setActiveTab("appearance")}
          >
            <Palette size={14} aria-hidden="true" />
            外观
          </button>
          <button
            ref={(element) => {
              tabRefs.current[1] = element;
            }}
            type="button"
            role="tab"
            aria-selected={activeTab === "system"}
            tabIndex={activeTab === "system" ? 0 : -1}
            className={activeTab === "system" ? "is-active" : ""}
            onClick={() => setActiveTab("system")}
          >
            <Settings2 size={14} aria-hidden="true" />
            系统
          </button>
        </div>

        <div className="pet-menu__body">
          {activeTab === "appearance" ? (
            <>
              <div className="pet-menu__playback" role="group" aria-label="播放控制">
                <button
                  type="button"
                  className="pet-menu__playback-button"
                  aria-label="上一首"
                  title="上一首"
                  onClick={() => {
                    usePlayerStore.getState().previous();
                    onPrevious?.();
                  }}
                >
                  <SkipBack size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="pet-menu__playback-button pet-menu__playback-button--primary"
                  aria-label={isPlaying ? "暂停" : "播放"}
                  title={isPlaying ? "暂停" : "播放"}
                  onClick={() => {
                    usePlayerStore.getState().togglePlaying();
                    onTogglePlayback?.();
                  }}
                >
                  {isPlaying ? (
                    <Pause size={17} fill="currentColor" aria-hidden="true" />
                  ) : (
                    <Play size={17} fill="currentColor" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  className="pet-menu__playback-button"
                  aria-label="下一首"
                  title="下一首"
                  onClick={() => {
                    usePlayerStore.getState().next();
                    onNext?.();
                  }}
                >
                  <SkipForward size={16} aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                className="pet-menu__account"
                onClick={onOpenAccount}
              >
                <span className="pet-menu__account-icon">
                  <UserRound size={16} aria-hidden="true" />
                </span>
                <span className="pet-menu__account-copy">
                  <strong>账号登录</strong>
                  <small>扫码登录网易云音乐</small>
                </span>
              </button>

              <button
                type="button"
                className="pet-menu__account"
                onClick={onOpenPlaylists}
              >
                <span className="pet-menu__account-icon">
                  <ListMusic size={16} aria-hidden="true" />
                </span>
                <span className="pet-menu__account-copy">
                  <strong>我的歌单</strong>
                  <small>查看已同步的网易云歌单</small>
                </span>
              </button>

              <button
                type="button"
                className="pet-menu__account"
                onClick={onToggleView}
              >
                <span className="pet-menu__account-icon">
                  <RotateCcw size={16} aria-hidden="true" />
                </span>
                <span className="pet-menu__account-copy">
                  <strong>{isBackFacing ? "返回正面" : "查看背面"}</strong>
                  <small>{isBackFacing ? "回到播放操作面" : "查看设备背面细节"}</small>
                </span>
              </button>

              <div className="pet-menu__section">
                <span className="pet-menu__section-title">播放器外观</span>
                <div className="pet-menu__skins">
                  {SKINS.map((skin) => {
                    const selected = activeSkin === skin.id;

                    return (
                      <button
                        key={skin.id}
                        type="button"
                        className={`pet-menu__skin${selected ? " is-selected" : ""}`}
                        aria-pressed={selected}
                        onClick={() => {
                          setSkin(skin.id);
                          onSkinChange?.(skin.id);
                        }}
                      >
                        <span
                          className="pet-menu__skin-preview"
                          style={{
                            background: `linear-gradient(145deg, ${skin.swatches[0]}, ${skin.swatches[1]} 58%, ${skin.swatches[2]})`,
                          }}
                          aria-hidden="true"
                        />
                        <span>{skin.name}</span>
                        {selected ? (
                          <Check size={13} aria-hidden="true" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pet-menu__section pet-menu__range-section">
                <div className="pet-menu__range-head">
                  <label htmlFor="pet-scale">尺寸缩放</label>
                  <output>{Math.round(scale * 100)}%</output>
                </div>
                <input
                  id="pet-scale"
                  type="range"
                  min="30"
                  max="125"
                  step="5"
                  value={Math.round(scale * 100)}
                  onChange={(event) => {
                    const value = Number(event.target.value) / 100;
                    onScaleChange(value);
                    void window.lionel?.pet.setScale(value);
                  }}
                />
                <div className="pet-menu__range-marks">
                  <span>30%</span>
                  <span>100%</span>
                  <span>125%</span>
                </div>
              </div>

              <div className="pet-menu__section pet-menu__range-section">
                <div className="pet-menu__range-head">
                  <label htmlFor="pet-opacity">不透明度</label>
                  <output>{Math.round(opacity * 100)}%</output>
                </div>
                <input
                  id="pet-opacity"
                  type="range"
                  min="35"
                  max="100"
                  step="5"
                  value={Math.round(opacity * 100)}
                  onChange={(event) => {
                    const value = Number(event.target.value) / 100;
                    onOpacityChange(value);
                  }}
                />
                <div className="pet-menu__range-marks">
                  <span>35%</span>
                  <span>70%</span>
                  <span>100%</span>
                </div>
              </div>
            </>
          ) : (
            <div className="pet-menu__section pet-menu__system">
              {onToggleOrientation ? (
                <button
                  type="button"
                  role="switch"
                  aria-checked={isLandscape}
                  className="pet-menu__system-row"
                  onClick={onToggleOrientation}
                >
                  <span>
                    <Monitor size={15} aria-hidden="true" />
                    <span>
                      <strong>横屏模式</strong>
                      <small>切换到 Cover Flow 选歌界面</small>
                    </span>
                  </span>
                  <span
                    className={`pet-menu__switch${isLandscape ? " is-on" : ""}`}
                    aria-hidden="true"
                  >
                    <span />
                  </span>
                </button>
              ) : null}
              <button
                type="button"
                role="switch"
                aria-checked={alwaysOnTop}
                className="pet-menu__system-row"
                onClick={toggleAlwaysOnTop}
              >
                <span>
                  <Pin size={15} aria-hidden="true" />
                  <span>
                    <strong>窗口置顶</strong>
                    <small>让播放器一直停留在其他窗口上方</small>
                  </span>
                </span>
                <span
                  className={`pet-menu__switch${alwaysOnTop ? " is-on" : ""}`}
                  aria-hidden="true"
                >
                  <span />
                </span>
              </button>

              <button
                type="button"
                className="pet-menu__quit"
                onClick={quitApp}
              >
                <Power size={15} aria-hidden="true" />
                退出播放器
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

