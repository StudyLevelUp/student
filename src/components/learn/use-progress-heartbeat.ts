'use client';

import type { LessonProgressDto } from '@/api/lessons';
import { useEffect, useRef, type RefObject } from 'react';
import { useLessonsApi } from '@/api/lessons';

const INTERVAL_MS = 10_000;
/** The API caps watchedSeconds per heartbeat. */
const MAX_WATCHED = 600;
/** A jump bigger than this between two timeupdate events is a seek, not watching. */
const MAX_NATURAL_STEP = 3;

/**
 * Sends `PUT /student/lessons/:id/progress` (S-PLY-07, S-PLY-10): every 10 s
 * while playing, on pause and end, when the tab is hidden or closed, and when
 * the student moves to another lesson. `watchedSeconds` counts real watching
 * only (no seeking), for study time (S-DASH-05).
 */
export function useProgressHeartbeat({
  lessonId,
  videoRef,
  enabled,
  onProgress,
}: {
  lessonId: string;
  videoRef: RefObject<HTMLVideoElement | null>;
  enabled: boolean;
  onProgress: (progress: LessonProgressDto) => void;
}): void {
  const lessons = useLessonsApi();
  const onProgressRef = useRef(onProgress);
  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);

  useEffect(() => {
    if (!enabled) return;
    let watched = 0;
    let lastTime: number | null = null;
    let lastSentPosition = -1;
    let timer: number | null = null;

    const send = (keepalive = false) => {
      const video = videoRef.current;
      if (!video || Number.isNaN(video.currentTime)) return;
      const positionSeconds = Math.floor(video.currentTime);
      const watchedSeconds = Math.min(MAX_WATCHED, Math.round(watched));
      if (watchedSeconds === 0 && positionSeconds === lastSentPosition) return;
      watched -= watchedSeconds;
      lastSentPosition = positionSeconds;
      lessons
        .heartbeat(lessonId, { positionSeconds, watchedSeconds }, { keepalive })
        .then((progress) => {
          onProgressRef.current(progress);
        })
        .catch(() => {
          // Offline or a server hiccup: count the time again in the next heartbeat.
          watched += watchedSeconds;
          lastSentPosition = -1;
        });
    };

    const startTimer = () => {
      timer ??= window.setInterval(() => {
        send();
      }, INTERVAL_MS);
    };
    const stopTimer = () => {
      if (timer !== null) window.clearInterval(timer);
      timer = null;
    };

    const onTimeUpdate = () => {
      const video = videoRef.current;
      if (!video) return;
      const now = video.currentTime;
      if (lastTime !== null && !video.paused && !video.seeking) {
        const step = now - lastTime;
        if (step > 0 && step < MAX_NATURAL_STEP) watched += step / video.playbackRate;
      }
      lastTime = now;
    };
    const onSeeked = () => {
      lastTime = videoRef.current?.currentTime ?? null;
    };
    const onPlay = () => {
      startTimer();
    };
    const onPauseOrEnd = () => {
      stopTimer();
      send();
    };
    const onHide = () => {
      if (document.visibilityState === 'hidden') send(true);
    };
    const onPageHide = () => {
      send(true);
    };

    // The <video> element is replaced when the playback URL is renewed, so
    // listeners are attached to whichever element is current.
    let attached: HTMLVideoElement | null = null;
    const attach = () => {
      const video = videoRef.current;
      if (video === attached) return;
      detach();
      if (!video) return;
      attached = video;
      video.addEventListener('timeupdate', onTimeUpdate);
      video.addEventListener('seeked', onSeeked);
      video.addEventListener('play', onPlay);
      video.addEventListener('pause', onPauseOrEnd);
      video.addEventListener('ended', onPauseOrEnd);
      if (!video.paused) startTimer();
    };
    const detach = () => {
      if (!attached) return;
      attached.removeEventListener('timeupdate', onTimeUpdate);
      attached.removeEventListener('seeked', onSeeked);
      attached.removeEventListener('play', onPlay);
      attached.removeEventListener('pause', onPauseOrEnd);
      attached.removeEventListener('ended', onPauseOrEnd);
      attached = null;
    };
    attach();
    const watcher = window.setInterval(attach, 1000);

    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      // Leaving the lesson (next lesson, back): save where the student stopped.
      send(true);
      stopTimer();
      window.clearInterval(watcher);
      detach();
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [lessons, enabled, lessonId, videoRef]);
}
