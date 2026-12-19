'use client';

import type { SubjectDto } from '@/api/catalog';
import type { PlaybackDto } from '@/api/lessons';
import { Button } from '@/ui/components/button';
import { Dialog, DialogContent, DialogTitle } from '@/ui/components/dialog';
import { HlsVideo } from '@/ui/components/hls-video';
import { Spinner } from '@/ui/components/spinner';
import { useQuery } from '@tanstack/react-query';
import { Play, PlayCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { CourseThumbnail } from '@/shared/components/course-thumbnail';
import { useCatalogApi } from '@/api/catalog';
import { queryKeys } from '@/api/query-keys';

/** Signed playback URLs expire; refresh a little early. */
function isExpired(playback: PlaybackDto): boolean {
  return new Date(playback.expiresAt).getTime() - Date.now() < 30_000;
}

/**
 * Course hero media (S-CRS-02): the thumbnail with a play button; the video
 * (and hls.js) loads only after a tap, which keeps the page light on mobile.
 */
export function PreviewPlayer({
  courseSlug,
  initialPlayback,
  thumbnailUrl,
  subject,
}: {
  courseSlug: string;
  initialPlayback: PlaybackDto | null;
  thumbnailUrl: string | null;
  subject: SubjectDto;
}) {
  const t = useTranslations('course');
  const catalog = useCatalogApi();
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playback, setPlayback] = useState(initialPlayback);
  const [loading, setLoading] = useState(false);

  const poster = (
    <CourseThumbnail
      url={thumbnailUrl ?? playback?.thumbnailUrl ?? null}
      subject={subject}
      sizes="(min-width: 1024px) 380px, (min-width: 768px) 720px, 100vw"
      priority
    />
  );
  if (!playback) return poster;

  /** The page may have been open for a while: get a fresh signed URL first. */
  const start = async () => {
    setFailed(false);
    if (isExpired(playback)) {
      setLoading(true);
      try {
        const course = await catalog.course(courseSlug);
        setPlayback(course.previewVideo);
      } catch {
        setFailed(true);
        return;
      } finally {
        setLoading(false);
      }
    }
    setPlaying(true);
  };

  if (playing && !failed) {
    return (
      <HlsVideo
        src={playback.manifestUrl}
        poster={playback.thumbnailUrl ?? thumbnailUrl ?? undefined}
        autoPlay
        aria-label={t('preview')}
        onFatalError={() => {
          setPlaying(false);
          setFailed(true);
        }}
      />
    );
  }

  return (
    <div className="relative">
      {poster}
      <button
        type="button"
        onClick={() => void start()}
        disabled={loading}
        aria-label={t('playPreview')}
        className="group absolute inset-0 flex items-center justify-center bg-text/25 transition-colors hover:bg-text/35"
      >
        <span className="flex size-16 items-center justify-center rounded-full bg-surface/95 text-primary shadow-raised transition-transform group-hover:scale-105">
          {loading ? (
            <Spinner className="size-7" />
          ) : (
            <Play aria-hidden="true" className="ml-1 size-7" fill="currentColor" />
          )}
        </span>
      </button>
      {failed ? (
        <p
          role="alert"
          className="absolute inset-x-3 bottom-3 rounded-control bg-surface/95 px-3 py-2 text-sm text-danger"
        >
          {t('previewError')}
        </p>
      ) : null}
    </div>
  );
}

/** A free-preview lesson in the outline (T-STR-07): plays in a dialog, no enrolment needed. */
export function FreePreviewButton({ lessonId, title }: { lessonId: string; title: string }) {
  const t = useTranslations('course');
  const tc = useTranslations('common');
  const catalog = useCatalogApi();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  const playback = useQuery({
    queryKey: queryKeys.lessonPreview(lessonId),
    queryFn: () => catalog.lessonPreview(lessonId),
    enabled: open,
    // Signed URL: never reuse an old one.
    staleTime: 0,
    gcTime: 0,
  });

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          setFailed(false);
          setOpen(true);
        }}
        aria-label={t('watchFreePreview', { title })}
      >
        <PlayCircle aria-hidden="true" className="size-4" />
        {t('freePreview')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent closeLabel={tc('close')} className="sm:max-w-3xl">
          <DialogTitle className="pr-10">{title}</DialogTitle>
          <div className="mt-4">
            {playback.isPending ? (
              <div className="flex aspect-video items-center justify-center rounded-card bg-surface-muted">
                <Spinner className="size-8 text-primary" />
              </div>
            ) : playback.isError || failed ? (
              <p role="alert" className="rounded-control bg-danger-soft px-3 py-2 text-danger">
                {t('previewError')}
              </p>
            ) : (
              <HlsVideo
                src={playback.data.manifestUrl}
                poster={playback.data.thumbnailUrl ?? undefined}
                autoPlay
                className="rounded-card"
                onFatalError={() => {
                  setFailed(true);
                }}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
