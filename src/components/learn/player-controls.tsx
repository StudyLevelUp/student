'use client';

import type { HlsQuality } from '@/ui/components/hls-video';
import { cn } from '@/ui/lib/utils';
import { Spinner } from '@/ui/components/spinner';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { activeChapterIndex } from '@/lib/player';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';

/** Controls fade out this long after the pointer stops moving (while playing). */
const HIDE_AFTER_MS = 2500;
const SKIP_SECONDS = 10;

export interface PlayerMarker {
  id: string;
  seconds: number;
  label: string;
  /** Answered: a white dot instead of a yellow one. */
  done: boolean;
  active: boolean;
  onSelect: () => void;
}

type MenuView = 'main' | 'speed' | 'quality';

/** 75 → "1:15", 3725 → "1:02:05". */
function formatTime(seconds: number): string {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${String(h)}:${String(m).padStart(2, '0')}:${s}` : `${String(m)}:${s}`;
}

interface MediaState {
  paused: boolean;
  waiting: boolean;
  time: number;
  duration: number;
  buffered: number;
  volume: number;
  muted: boolean;
}

const INITIAL: MediaState = {
  paused: true,
  waiting: false,
  time: 0,
  duration: 0,
  buffered: 0,
  volume: 1,
  muted: false,
};

/** Follows the <video> element's own state (it stays the source of truth). */
function useMediaState(videoRef: RefObject<HTMLVideoElement | null>, mediaKey: string) {
  const [state, setState] = useState<MediaState>(INITIAL);
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const read = (waiting?: boolean) => {
      const ranges = video.buffered;
      setState((previous) => ({
        paused: video.paused,
        waiting: waiting ?? (previous.waiting && video.readyState < 3),
        time: video.currentTime,
        duration: Number.isFinite(video.duration) ? video.duration : 0,
        buffered: ranges.length > 0 ? ranges.end(ranges.length - 1) : 0,
        volume: video.volume,
        muted: video.muted,
      }));
    };
    const update = () => {
      read();
    };
    const onWaiting = () => {
      read(true);
    };
    const onReady = () => {
      read(false);
    };
    const events = [
      'play',
      'pause',
      'timeupdate',
      'durationchange',
      'loadedmetadata',
      'progress',
      'volumechange',
      'seeked',
      'ended',
    ];
    for (const name of events) video.addEventListener(name, update);
    video.addEventListener('waiting', onWaiting);
    video.addEventListener('playing', onReady);
    video.addEventListener('canplay', onReady);
    read(false);
    return () => {
      for (const name of events) video.removeEventListener(name, update);
      video.removeEventListener('waiting', onWaiting);
      video.removeEventListener('playing', onReady);
      video.removeEventListener('canplay', onReady);
    };
  }, [videoRef, mediaKey]);
  return state;
}

const iconButton =
  'inline-flex size-10 shrink-0 items-center justify-center rounded-control text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

/**
 * The lesson player's own controls, drawn over the video like YouTube's:
 * play, skip ±10 s, seek bar with buffered range, volume, time, a settings
 * menu (speed, quality) and fullscreen. Everything renders inside the
 * player, so it keeps working in fullscreen. They fade out while playing
 * and come back on pointer movement or a key press.
 *
 * Keys while the player has focus: Space/K play-pause, ←/→ 5 s, J/L 10 s,
 * ↑/↓ volume, M mute, F fullscreen. Other keys bubble up to the page
 * (N adds a note there).
 *
 * With `chapters`, the seek bar is split into one part per chapter, hovering
 * it names the chapter, and the chapter playing now shows next to the time.
 */
export function PlayerControls({
  videoRef,
  mediaKey,
  children,
  speeds,
  speed,
  onSpeedChange,
  qualities,
  quality,
  playingHeight,
  onQualityChange,
  chapters = [],
  markers = [],
  fallbackDuration = null,
  overlay,
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  /** Changes when the video source changes (e.g. a renewed playback URL). */
  mediaKey: string;
  /** The <video> element (HlsVideo with `controls={false}`). */
  children: ReactNode;
  speeds: number[];
  speed: number;
  onSpeedChange: (speed: number) => void;
  /** Highest first; empty when the browser plays HLS itself (no choice). */
  qualities: HlsQuality[];
  /** Chosen quality index, -1 for automatic. */
  quality: number;
  /** Height now playing, shown next to "Auto". */
  playingHeight: number | null;
  onQualityChange: (index: number) => void;
  chapters?: readonly { startSeconds: number; title: string }[];
  /** Places on the time bar to click, e.g. questions inside the video. */
  markers?: readonly PlayerMarker[];
  /** The lesson's length from the API, for streams whose length the browser can't read. */
  fallbackDuration?: number | null;
  /** Drawn over the video, inside the player (so it shows in full screen too). */
  overlay?: ReactNode;
}) {
  const t = useTranslations('player');
  const media = useMediaState(videoRef, mediaKey);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const settingsButtonRef = useRef<HTMLButtonElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [active, setActive] = useState(true);
  const [menu, setMenu] = useState<MenuView | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [hover, setHover] = useState<{ fraction: number; time: number } | null>(null);

  const visible = media.paused || menu !== null || active;

  const wake = useCallback(() => {
    setActive(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      setActive(false);
    }, HIDE_AFTER_MS);
  }, []);

  useEffect(
    () => () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    },
    [],
  );

  useEffect(() => {
    const onChange = () => {
      setFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
    };
  }, []);

  // Close the menu on a click outside it.
  useEffect(() => {
    if (!menu) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || settingsButtonRef.current?.contains(target)) return;
      setMenu(null);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menu]);

  // Move focus into the menu when it opens or changes view.
  useEffect(() => {
    if (menu) menuRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
  }, [menu]);

  const video = () => videoRef.current;

  const togglePlay = () => {
    const element = video();
    if (!element) return;
    if (element.paused || element.ended) void element.play().catch(() => undefined);
    else element.pause();
  };

  const seekTo = (seconds: number) => {
    const element = video();
    if (!element) return;
    const end = Number.isFinite(element.duration) ? element.duration : seconds;
    element.currentTime = Math.min(Math.max(0, seconds), end);
  };

  const setVolume = (value: number) => {
    const element = video();
    if (!element) return;
    element.volume = Math.min(1, Math.max(0, value));
    element.muted = element.volume === 0;
  };

  const toggleMute = () => {
    const element = video();
    if (!element) return;
    if (element.muted || element.volume === 0) {
      element.muted = false;
      if (element.volume === 0) element.volume = 0.5;
    } else {
      element.muted = true;
    }
  };

  const toggleFullscreen = () => {
    const container = containerRef.current;
    const element = video();
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    } else if (container?.requestFullscreen) {
      void container.requestFullscreen().catch(() => undefined);
    } else {
      // iPhone: only the video element itself can go fullscreen (native controls).
      const ios = element as { webkitEnterFullscreen?: () => void } | null;
      ios?.webkitEnterFullscreen?.();
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape' && menu) {
      event.preventDefault();
      setMenu(null);
      settingsButtonRef.current?.focus();
      return;
    }
    // Sliders and menu buttons handle their own keys.
    if (target instanceof HTMLInputElement || menuRef.current?.contains(target)) return;
    const element = video();
    if (!element) return;
    const isButton = target instanceof HTMLButtonElement;
    let handled = true;
    switch (event.key) {
      case ' ':
        if (isButton) return;
        togglePlay();
        break;
      case 'k':
      case 'K':
        togglePlay();
        break;
      case 'ArrowLeft':
        seekTo(element.currentTime - 5);
        break;
      case 'ArrowRight':
        seekTo(element.currentTime + 5);
        break;
      case 'j':
      case 'J':
        seekTo(element.currentTime - SKIP_SECONDS);
        break;
      case 'l':
      case 'L':
        seekTo(element.currentTime + SKIP_SECONDS);
        break;
      case 'ArrowUp':
        setVolume(element.volume + 0.1);
        break;
      case 'ArrowDown':
        setVolume(element.volume - 0.1);
        break;
      case 'm':
      case 'M':
        toggleMute();
        break;
      case 'f':
      case 'F':
        toggleFullscreen();
        break;
      default:
        handled = false;
    }
    if (handled) {
      event.preventDefault();
      wake();
    }
  };

  const duration = media.duration > 0 ? media.duration : (fallbackDuration ?? 0);
  const percent = (value: number) =>
    duration > 0 ? `${String(Math.min(100, (value / duration) * 100))}%` : '0%';
  // One part of the seek bar per chapter; a single part without chapters.
  const starts = chapters
    .map((chapter) => chapter.startSeconds)
    .filter((start) => start > 0 && start < duration);
  const bounds = [0, ...starts, duration];
  const segments = bounds.slice(0, -1).map((start, i) => ({ start, end: bounds[i + 1] ?? start }));
  const fill = (value: number, start: number, end: number) =>
    end > start
      ? `${String(Math.min(1, Math.max(0, (value - start) / (end - start))) * 100)}%`
      : '0%';
  const chapterAt = (seconds: number) => chapters[activeChapterIndex(chapters, seconds)] ?? null;
  const currentChapter = chapterAt(media.time);
  const hoverChapter = hover ? chapterAt(hover.time) : null;

  const speedLabel = (value: number) => (value === 1 ? t('speedNormal') : `${String(value)}×`);
  const chosenQuality = qualities.find((level) => level.index === quality);
  const qualityLabel = chosenQuality
    ? t('qualityHeight', { height: chosenQuality.height })
    : playingHeight
      ? t('qualityAutoPlaying', { height: playingHeight })
      : t('qualityAuto');
  const silent = media.muted || media.volume === 0;

  const menuItem =
    'flex min-h-10 w-full items-center gap-3 rounded-control px-3 text-left text-white hover:bg-white/10 focus-visible:bg-white/15 focus-visible:outline-none';

  return (
    <div
      ref={containerRef}
      role="region"
      data-fullscreen={fullscreen || undefined}
      aria-label={t('playerLabel')}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerMove={wake}
      onPointerDown={wake}
      onFocus={wake}
      className={cn(
        'group/player relative aspect-video w-full overflow-hidden bg-stage text-white select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-highlight',
        fullscreen && 'aspect-auto h-full bg-black',
        !visible && 'cursor-none',
      )}
    >
      {children}

      {/* Click or tap the picture to play or pause; double-click for fullscreen. */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
      />

      {media.waiting && !media.paused ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <Spinner className="size-12 text-white" />
        </div>
      ) : null}

      {media.paused && !media.waiting && !overlay ? (
        <button
          type="button"
          onClick={togglePlay}
          aria-label={t('play')}
          className="absolute top-1/2 left-1/2 flex size-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-stage/80 text-white transition-colors duration-150 hover:bg-highlight hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:size-18"
        >
          <Play aria-hidden="true" className="ml-1 size-6 md:size-8" fill="currentColor" />
        </button>
      ) : null}

      {/* Under the controls; an overlay with a z-index covers them too. */}
      {overlay}

      {menu ? (
        <div
          ref={menuRef}
          role="menu"
          aria-label={t(menu === 'main' ? 'settings' : menu)}
          className="absolute right-3 bottom-16 z-10 w-64 rounded-card border border-white/20 bg-stage p-1.5 text-sm"
        >
          {menu === 'main' ? (
            <>
              <button
                type="button"
                role="menuitem"
                className={menuItem}
                onClick={() => {
                  setMenu('speed');
                }}
              >
                <span className="flex-1">{t('speed')}</span>
                <span className="text-white/70 tabular-nums">{speedLabel(speed)}</span>
                <ChevronRight aria-hidden="true" className="size-4 text-white/70" />
              </button>
              {qualities.length > 1 ? (
                <button
                  type="button"
                  role="menuitem"
                  className={menuItem}
                  onClick={() => {
                    setMenu('quality');
                  }}
                >
                  <span className="flex-1">{t('quality')}</span>
                  <span className="text-white/70 tabular-nums">{qualityLabel}</span>
                  <ChevronRight aria-hidden="true" className="size-4 text-white/70" />
                </button>
              ) : null}
            </>
          ) : (
            <>
              <button
                type="button"
                role="menuitem"
                className={cn(menuItem, 'mb-1 border-b border-white/10 font-semibold')}
                onClick={() => {
                  setMenu('main');
                }}
              >
                <ChevronLeft aria-hidden="true" className="size-4" />
                {t(menu)}
              </button>
              <div className="max-h-60 overflow-y-auto">
                {menu === 'speed'
                  ? speeds.map((value) => (
                      <button
                        key={value}
                        type="button"
                        role="menuitemradio"
                        aria-checked={value === speed}
                        className={menuItem}
                        onClick={() => {
                          onSpeedChange(value);
                          setMenu(null);
                        }}
                      >
                        <Check
                          aria-hidden="true"
                          className={cn('size-4', value !== speed && 'invisible')}
                        />
                        <span className="tabular-nums">{speedLabel(value)}</span>
                      </button>
                    ))
                  : [{ index: -1, height: 0 }, ...qualities].map((level) => (
                      <button
                        key={level.index}
                        type="button"
                        role="menuitemradio"
                        aria-checked={level.index === quality}
                        className={menuItem}
                        onClick={() => {
                          onQualityChange(level.index);
                          setMenu(null);
                        }}
                      >
                        <Check
                          aria-hidden="true"
                          className={cn('size-4', level.index !== quality && 'invisible')}
                        />
                        <span className="tabular-nums">
                          {level.index === -1
                            ? t('qualityAuto')
                            : t('qualityHeight', { height: level.height })}
                        </span>
                        {level.height >= 720 ? (
                          <span className="ml-auto text-xs text-white/70">HD</span>
                        ) : null}
                      </button>
                    ))}
              </div>
            </>
          )}
        </div>
      ) : null}

      <div
        className={cn(
          'absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-2 pt-6 pb-1 transition-opacity duration-300 ease-out md:px-3 md:pt-10',
          visible ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      >
        {/* Seek bar: a native range input (keyboard, screen readers) over a drawn track. */}
        <div
          className="group/seek relative mx-1 flex h-4 items-center"
          onPointerMove={(event) => {
            if (event.pointerType !== 'mouse' || duration <= 0) return;
            const rect = event.currentTarget.getBoundingClientRect();
            const fraction = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
            setHover({ fraction, time: fraction * duration });
          }}
          onPointerLeave={() => {
            setHover(null);
          }}
        >
          <div className="relative flex h-[5px] w-full gap-[3px] transition-[height] duration-150 group-hover/seek:h-[7px]">
            {segments.map((segment) => (
              <div
                key={segment.start}
                className="relative h-full overflow-hidden rounded-full bg-white/25"
                style={{ flexGrow: Math.max(1, segment.end - segment.start), flexBasis: 0 }}
              >
                <div
                  className="absolute inset-y-0 left-0 bg-white/35"
                  style={{ width: fill(media.buffered, segment.start, segment.end) }}
                />
                <div
                  className="absolute inset-y-0 left-0 bg-highlight"
                  style={{ width: fill(media.time, segment.start, segment.end) }}
                />
              </div>
            ))}
            <div
              className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 scale-0 rounded-full bg-highlight transition-transform duration-150 group-hover/seek:scale-100 group-has-[:focus-visible]/seek:scale-100"
              style={{ left: percent(media.time) }}
            />
          </div>
          {hover ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-full mb-2 max-w-64 -translate-x-1/2 truncate rounded-control bg-stage px-2.5 py-1 text-xs font-medium whitespace-nowrap text-white"
              style={{ left: `${String(Math.min(0.92, Math.max(0.08, hover.fraction)) * 100)}%` }}
            >
              <span className="font-mono">{formatTime(hover.time)}</span>
              {hoverChapter ? ` ${hoverChapter.title}` : ''}
            </span>
          ) : null}
          <input
            type="range"
            min={0}
            max={duration}
            step={1}
            value={Math.min(media.time, duration)}
            onChange={(event) => {
              seekTo(Number(event.target.value));
            }}
            aria-label={t('seek')}
            aria-valuetext={t('timeOf', {
              time: formatTime(media.time),
              duration: formatTime(duration),
            })}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
          {markers.map((marker) =>
            duration > 0 && marker.seconds < duration ? (
              <button
                key={marker.id}
                type="button"
                onClick={marker.onSelect}
                aria-label={marker.label}
                title={marker.label}
                className="absolute top-1/2 flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-white"
                style={{ left: percent(marker.seconds) }}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-3 rounded-full ring-2 ring-stage',
                    marker.done ? 'bg-white' : 'bg-highlight',
                    marker.active && 'ring-4 ring-highlight/40',
                  )}
                />
              </button>
            ) : null,
          )}
        </div>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={media.paused ? t('play') : t('pause')}
            className={iconButton}
          >
            {media.paused ? (
              <Play aria-hidden="true" className="size-5" fill="currentColor" />
            ) : (
              <Pause aria-hidden="true" className="size-5" fill="currentColor" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              seekTo(media.time - SKIP_SECONDS);
            }}
            aria-label={t('rewind', { seconds: SKIP_SECONDS })}
            className={cn(iconButton, 'hidden sm:inline-flex')}
          >
            <RotateCcw aria-hidden="true" className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => {
              seekTo(media.time + SKIP_SECONDS);
            }}
            aria-label={t('forward', { seconds: SKIP_SECONDS })}
            className={cn(iconButton, 'hidden sm:inline-flex')}
          >
            <RotateCw aria-hidden="true" className="size-5" />
          </button>

          <div className="group/volume flex items-center">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={silent ? t('unmute') : t('mute')}
              className={iconButton}
            >
              {silent ? (
                <VolumeX aria-hidden="true" className="size-5" />
              ) : (
                <Volume2 aria-hidden="true" className="size-5" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={silent ? 0 : media.volume}
              onChange={(event) => {
                setVolume(Number(event.target.value));
              }}
              aria-label={t('volume')}
              className="hidden h-1 w-0 cursor-pointer accent-white opacity-0 transition-[width,opacity] duration-200 ease-out group-focus-within/volume:w-20 group-focus-within/volume:opacity-100 group-hover/volume:w-20 group-hover/volume:opacity-100 sm:block"
            />
          </div>

          <span className="ml-2 font-mono text-[0.8125rem] whitespace-nowrap text-white">
            {formatTime(media.time)} / {formatTime(duration)}
          </span>

          {currentChapter ? (
            <span className="ml-4 hidden min-w-0 flex-1 truncate text-[0.8125rem] text-white/80 sm:block">
              {currentChapter.title}
            </span>
          ) : (
            <span className="flex-1" />
          )}

          <button
            ref={settingsButtonRef}
            type="button"
            onClick={() => {
              setMenu((open) => (open ? null : 'main'));
            }}
            aria-label={t('settings')}
            aria-haspopup="menu"
            aria-expanded={menu !== null}
            className={cn(iconButton, 'ml-auto')}
          >
            <SlidersHorizontal aria-hidden="true" className="size-5" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={fullscreen ? t('exitFullscreen') : t('fullscreen')}
            className={iconButton}
          >
            {fullscreen ? (
              <Minimize aria-hidden="true" className="size-5" />
            ) : (
              <Maximize aria-hidden="true" className="size-5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
