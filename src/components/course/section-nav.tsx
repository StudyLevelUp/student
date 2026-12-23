'use client';

import { cn } from '@/ui/lib/utils';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

export const COURSE_SECTIONS = [
  { id: 'course-overview', key: 'overview' },
  { id: 'course-content', key: 'content' },
  { id: 'course-tutor', key: 'tutor' },
  { id: 'course-reviews', key: 'reviews' },
] as const;

/**
 * Jump links to the parts of the course page, kept under the site header
 * while scrolling. The link for the section in view is underlined.
 */
export function SectionNav() {
  const t = useTranslations('course.sections');
  const [active, setActive] = useState<string>(COURSE_SECTIONS[0].id);

  useEffect(() => {
    const targets = COURSE_SECTIONS.map((section) => document.getElementById(section.id)).filter(
      (element): element is HTMLElement => element !== null,
    );
    if (targets.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const first = visible[0];
        if (first) setActive(first.target.id);
      },
      // A section counts as "in view" once it reaches the band under the sticky bars.
      { rootMargin: '-120px 0px -55% 0px' },
    );
    targets.forEach((target) => {
      observer.observe(target);
    });
    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <nav
      aria-label={t('label')}
      className="sticky top-16 z-20 -mx-4 overflow-x-auto border-b border-border bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/85 md:mx-0 md:px-0"
    >
      <ul className="flex gap-1">
        {COURSE_SECTIONS.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              aria-current={active === section.id ? 'true' : undefined}
              className={cn(
                'inline-flex min-h-12 items-center px-3 text-[0.9375rem] font-medium whitespace-nowrap transition-colors',
                active === section.id
                  ? 'text-text shadow-[inset_0_-2px_0_var(--color-primary)]'
                  : 'text-text-muted hover:text-text',
              )}
            >
              {t(section.key)}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
