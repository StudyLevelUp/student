'use client';

import { Dialog, DialogContent, DialogTitle } from '@/ui/components/dialog';
import { cn } from '@/ui/lib/utils';
import { ZoomIn } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

/**
 * A question image that opens larger in a dialog, where phones can
 * pinch-zoom it. Images come as signed, short-lived URLs, so they use a
 * plain img and not the image optimiser.
 */
export function ZoomableImage({
  src,
  alt,
  title,
  zoomLabel,
  className,
}: {
  src: string;
  alt: string;
  /** Dialog heading, e.g. "2019 paper, question 3". */
  title: string;
  /** Accessible name of the thumbnail button. */
  zoomLabel: string;
  className?: string;
}) {
  const tc = useTranslations('common');
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
        }}
        aria-label={zoomLabel}
        className={cn(
          'group relative self-start overflow-hidden rounded-card border border-border bg-surface',
          className,
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- signed, short-lived URL */}
        <img src={src} alt="" className="max-h-96 w-auto" />
        <span className="absolute right-2 bottom-2 rounded-control border border-border-strong bg-surface p-2">
          <ZoomIn aria-hidden="true" className="size-4" />
        </span>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent closeLabel={tc('close')} className="sm:max-w-5xl">
          <DialogTitle className="pr-10">{title}</DialogTitle>
          {/* touch-action lets phones pinch-zoom the image. */}
          <div className="mt-4 [touch-action:pinch-zoom] overflow-auto">
            {/* eslint-disable-next-line @next/next/no-img-element -- signed, short-lived URL */}
            <img src={src} alt={alt} className="w-full" />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
