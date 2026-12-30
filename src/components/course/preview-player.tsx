'use client';

import type { SubjectDto } from '@/api/catalog';
import type { PlaybackDto } from '@/api/lessons';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/ui/components/dialog';
import { HlsVideo } from '@/ui/components/hls-video';
import { Spinner } from '@/ui/components/spinner';
import { useQuery } from '@tanstack/react-query';
import { Play } from 'lucide-react';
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
 * Course hero media (S-CRS-02): the picture with a preview bar under it; the video
 * (and hls.js) loads only after a tap, which keeps the page light on mobile.
 */
export function PreviewPlayer({
  courseId,
  courseSlug,
  initialPlayback,
  thumbnailUrl,
  subject,
}: {
  courseId: string;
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
      seed={courseId}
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
    <div>
      {poster}
      <button
        type="button"
        onClick={() => void start()}
        disabled={loading}
        className="flex min-h-11 w-full items-center justify-center gap-2 border-t border-white/20 bg-stage px-4 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover focus-visible:-outline-offset-2 focus-visible:outline-highlight"
      >
        {loading ? (
          <Spinner className="size-4" />
        ) : (
          <Play aria-hidden="true" className="size-4 fill-current" />
        )}
        {t('watchPreview')}
      </button>
      {failed ? (
        <p role="alert" className="bg-danger-soft px-5 py-2.5 text-sm text-danger">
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
      <button
        type="button"
        onClick={() => {
          setFailed(false);
          setOpen(true);
        }}
        aria-label={t('watchFreePreview', { title })}
        className="inline-flex min-h-11 items-center text-sm font-medium whitespace-nowrap underline underline-offset-4 hover:no-underline"
      >
        {t('freePreview')}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent closeLabel={tc('close')} className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <div className="mt-4">
            {playback.isPending ? (
              <div className="flex aspect-video items-center justify-center rounded-card bg-surface-muted">
                <Spinner className="size-8" />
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
