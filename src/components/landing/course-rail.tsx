'use client';

import { Link } from '@/i18n/navigation';
import { cn } from '@/ui/lib/utils';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

const ALL = 'all';
/** Closer to an end than this counts as being at it. */
const NEAR = 8;

export interface RailItem {
  id: string;
  subjectId: string;
  /** Also in the "All" list, not only under its subject. */
  inAll: boolean;
  card: ReactNode;
}

/**
 * Courses in one row that slides: with a finger on phones, with the arrows on
 * computers. The subject buttons choose which courses are in it.
 */
export function CourseRail({
  subjects,
  items,
  allHref,
}: {
  subjects: readonly { id: string; label: string; href: string }[];
  items: readonly RailItem[];
  allHref: string;
}) {
  const t = useTranslations();
  const [subject, setSubject] = useState(ALL);
  const [edge, setEdge] = useState({ start: true, end: true });
  const list = useRef<HTMLUListElement>(null);

  const measure = useCallback(() => {
    const row = list.current;
    if (!row) return;
    const start = row.scrollLeft < NEAR;
    const end = row.scrollLeft + row.clientWidth > row.scrollWidth - NEAR;
    setEdge((now) => (now.start === start && now.end === end ? now : { start, end }));
  }, []);

  useEffect(() => {
    const row = list.current;
    if (!row) return;
    // Reports once on start too, so the arrows are right from the beginning.
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => {
      observer.disconnect();
    };
  }, [measure]);

  const choose = (id: string) => {
    setSubject(id);
    // After the new cards are in place.
    requestAnimationFrame(() => {
      if (list.current) list.current.scrollLeft = 0;
      measure();
    });
  };

  /** One screenful of whole cards. */
  const slide = (direction: 1 | -1) => {
    const row = list.current;
    const card = [...(row?.children ?? [])].find(
      (child): child is HTMLElement => child instanceof HTMLElement && child.offsetWidth > 0,
    );
    if (!row || !card) return;
    const gap = Number.parseFloat(getComputedStyle(row).columnGap) || 0;
    const step = card.offsetWidth + gap;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    row.scrollBy({
      left: direction * step * Math.max(1, Math.floor((row.clientWidth + gap) / step)),
      behavior: still ? 'auto' : 'smooth',
    });
  };

  const current = subjects.find((option) => option.id === subject);
  const options = [{ id: ALL, label: t('subjects.all') }, ...subjects];
  const arrow =
    'inline-flex size-11 items-center justify-center rounded-control border border-border-strong bg-surface transition-colors hover:bg-surface-muted aria-disabled:cursor-default aria-disabled:text-chart-muted aria-disabled:hover:bg-surface';

  return (
    <section aria-labelledby="courses-title" className="flex flex-col gap-4">
      <h2 id="courses-title" className="sr-only">
        {t('landing.courses.title')}
      </h2>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div
          role="group"
          aria-label={t('catalogue.filterLabel')}
          className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 py-1 md:mx-0 md:flex-wrap md:px-0"
        >
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={option.id === subject}
              onClick={() => {
                choose(option.id);
              }}
              className={cn(
                'inline-flex min-h-11 shrink-0 items-center rounded-control border border-primary px-4 text-sm font-medium whitespace-nowrap transition-colors',
                option.id === subject
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface text-text hover:bg-surface-muted',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        <div className="hidden items-center gap-5 md:flex">
          <SeeAll href={current?.href ?? allHref} label={t('landing.courses.seeAll')} />
          {edge.start && edge.end ? null : (
            <div className="flex gap-2">
              <button
                type="button"
                aria-label={t('landing.courses.earlier')}
                aria-disabled={edge.start}
                onClick={() => {
                  slide(-1);
                }}
                className={arrow}
              >
                <ArrowLeft aria-hidden="true" className="size-5" />
              </button>
              <button
                type="button"
                aria-label={t('landing.courses.more')}
                aria-disabled={edge.end}
                onClick={() => {
                  slide(1);
                }}
                className={arrow}
              >
                <ArrowRight aria-hidden="true" className="size-5" />
              </button>
            </div>
          )}
        </div>
      </div>
      <ul
        ref={list}
        onScroll={measure}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto px-4 md:mx-0 md:scroll-px-0 md:gap-5 md:px-0"
      >
        {items.map((item) => (
          <li
            key={item.id}
            className={cn(
              'w-[min(18.75rem,78vw)] shrink-0 snap-start',
              (subject === ALL ? !item.inAll : item.subjectId !== subject) && 'hidden',
            )}
          >
            {item.card}
          </li>
        ))}
      </ul>
      <div className="md:hidden">
        <SeeAll href={current?.href ?? allHref} label={t('landing.courses.seeAll')} />
      </div>
    </section>
  );
}

function SeeAll({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center text-sm font-medium whitespace-nowrap underline underline-offset-4 hover:no-underline"
    >
      {label}
    </Link>
  );
}
