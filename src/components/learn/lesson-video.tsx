'use client';

import { isApiError } from '@/api/core';
import { Button } from '@/ui/components/button';
import { HlsVideo, type HlsControls } from '@/ui/components/hls-video';
import { Spinner } from '@/ui/components/spinner';
import { useQuery } from '@tanstack/react-query';
import { VideoOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState, type RefObject } from 'react';
import { queryKeys } from '@/api/query-keys';
import { useLessonsApi } from '@/api/lessons';

const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2];
const SPEED_KEY = 'sisu.playbackRate';
/** Renewals in a row before giving up (a real outage, not an expired URL). */
const MAX_RENEWALS = 3;

function savedSpeed(): number {
  try {
    const value = Number(localStorage.getItem(SPEED_KEY));
    return SPEEDS.includes(value) ? value : 1;
  } catch {
    return 1;
  }
}

/**
 * The lesson's video (S-PLY-05, 06, 07, 13): resumes at `startAt`, offers
 * speed and quality, and renews the signed playback URL when it expires
 * during a long lesson, continuing from the same position.
 */
export function LessonVideo({
  lessonId,
  startAt,
  posterUrl,
  videoRef,
}: {
  lessonId: string;
  startAt: number;
  posterUrl: string | null;
  videoRef: RefObject<HTMLVideoElement | null>;
}) {
  const t = useTranslations('player');
  const lessons = useLessonsApi();
  const [startPosition, setStartPosition] = useState(startAt);
  const [renewals, setRenewals] = useState(0);
  const [failed, setFailed] = useState(false);
  const [controls, setControls] = useState<HlsControls | null>(null);
  const [quality, setQuality] = useState(-1);
  // Client-only component (behind RequireAuth), so storage can be read on first render.
  const [speed, setSpeed] = useState(savedSpeed);

  const playback = useQuery({
    queryKey: queryKeys.playback(lessonId),
    queryFn: () => lessons.playback(lessonId),
    // Signed URLs: never reuse an old answer.
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
    retry: (count, error) => !isApiError(error, 'VIDEO_NOT_READY') && count < 2,
  });

  // Apply the chosen speed to the element (also after a renewal replaces the source).
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const apply = () => {
      video.playbackRate = speed;
    };
    apply();
    video.addEventListener('loadedmetadata', apply);
    return () => {
      video.removeEventListener('loadedmetadata', apply);
    };
  }, [speed, videoRef, playback.data?.manifestUrl]);

  const renew = async () => {
    setStartPosition(Math.floor(videoRef.current?.currentTime ?? startPosition));
    setRenewals((count) => count + 1);
    setFailed(false);
    await playback.refetch();
  };

  if (playback.isPending || (playback.isFetching && renewals > 0 && !failed)) {
    return (
      <div className="flex aspect-video max-h-[70dvh] w-full flex-col items-center justify-center gap-3 bg-stage text-on-primary">
        <Spinner className="size-8" />
        {renewals > 0 ? <span role="status">{t('reconnecting')}</span> : null}
      </div>
    );
  }

  if (playback.isError && isApiError(playback.error, 'VIDEO_NOT_READY')) {
    return (
      <div className="flex aspect-video max-h-[70dvh] w-full flex-col items-center justify-center gap-3 bg-surface-muted px-6 text-center text-text-muted">
        <VideoOff aria-hidden="true" className="size-10" />
        {t('noVideo')}
      </div>
    );
  }

  if (playback.isError || failed) {
    return (
      <div
        role="alert"
        className="flex aspect-video max-h-[70dvh] w-full flex-col items-center justify-center gap-3 bg-stage px-6 text-center text-on-primary"
      >
        <VideoOff aria-hidden="true" className="size-10" />
        {t('videoError')}
        <Button
          variant="secondary"
          onClick={() => {
            setRenewals(0);
            void renew();
          }}
        >
          {t('retry')}
        </Button>
      </div>
    );
  }

  const data = playback.data;
  const selectClass =
    'min-h-9 rounded-control border border-white/20 bg-white/10 px-2 text-sm text-white [&>option]:text-text';

  return (
    <div>
      <HlsVideo
        key={data.manifestUrl}
        src={data.manifestUrl}
        // Leave room for the title and buttons on wide screens.
        className="max-h-[70dvh]"
        poster={data.thumbnailUrl ?? posterUrl ?? undefined}
        startPosition={startPosition}
        autoPlay={renewals > 0}
        videoRef={videoRef}
        onControls={setControls}
        onFatalError={({ network }) => {
          if (network && renewals < MAX_RENEWALS) void renew();
          else setFailed(true);
        }}
        onPlaying={() => {
          // Playing again after a renewal: the next expiry may renew again.
          if (renewals > 0) setRenewals(0);
        }}
      />
      <div className="flex flex-wrap items-center justify-end gap-3 bg-stage px-3 py-2 text-sm text-white/75">
        <label className="inline-flex items-center gap-2">
          <span>{t('speed')}</span>
          <select
            value={speed}
            onChange={(event) => {
              const value = Number(event.target.value);
              setSpeed(value);
              try {
                localStorage.setItem(SPEED_KEY, String(value));
              } catch {
                // Not saved; the choice still applies now.
              }
            }}
            className={selectClass}
          >
            {SPEEDS.map((value) => (
              <option key={value} value={value}>
                {value}×
              </option>
            ))}
          </select>
        </label>
        {controls && controls.qualities.length > 1 ? (
          <label className="inline-flex items-center gap-2">
            <span>{t('quality')}</span>
            <select
              value={quality}
              onChange={(event) => {
                const index = Number(event.target.value);
                setQuality(index);
                controls.setQuality(index);
              }}
              className={selectClass}
            >
              <option value={-1}>{t('qualityAuto')}</option>
              {controls.qualities.map((level) => (
                <option key={level.index} value={level.index}>
                  {t('qualityHeight', { height: level.height })}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
    </div>
  );
}
