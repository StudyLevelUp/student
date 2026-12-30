import type { ReactNode } from 'react';
import { cn } from '../lib/utils';

const LINE = '#8F8F86';
const mark = { stroke: 'var(--color-highlight)', strokeWidth: 3.5 };

const DRAWINGS = {
  /** No courses. */
  book: (
    <>
      <path d="M160 56c-16-12-32-14-49-12v84c17-2 33 0 49 12 16-12 32-14 49-12V44c-17-2-33 0-49 12zM160 56v84" />
      <path d="M124 64c8-1 16 0 23 4M124 82c8-1 16 0 23 4" {...mark} />
    </>
  ),
  /** No orders. */
  order: (
    <>
      <path d="M120 35h80v110l-13-9-13 9-14-9-13 9-14-9-13 9z" />
      <path d="M138 62h44M138 80h44" stroke={LINE} />
      <path d="M138 100h26" {...mark} />
    </>
  ),
  /** Nothing found. */
  lost: (
    <>
      <path d="M152 45a36 36 0 1 0 .1 0M176 107l34 34" />
      <path d="M139 72a12 12 0 1 1 15 12v7M154 102v.1" {...mark} />
    </>
  ),
  /** No quiz results or topics. */
  topics: (
    <>
      <path d="M116 40h88v100h-88z" />
      <path d="M152 64h36M152 90h36M152 116h36" stroke={LINE} />
      <path d="M130 64l5 5 8-10" {...mark} />
      <path d="M131 85h10v10h-10zM131 111h10v10h-10z" />
    </>
  ),
  /** Something failed. */
  error: (
    <>
      <path d="M160 42l54 94H106z" />
      <path d="M160 78v26M160 118v.1" {...mark} />
    </>
  ),
} as const;

export type StateDrawing = keyof typeof DRAWINGS;

/** A card with a small blackboard drawing, a sentence or two, and what to do next. */
function StateCard({
  drawing,
  title,
  description,
  action,
  className,
  heading: Heading = 'h2',
}: {
  drawing: StateDrawing;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  heading?: 'h1' | 'h2';
}) {
  return (
    <div
      className={cn(
        'flex w-full max-w-xl overflow-hidden rounded-card border border-border bg-surface text-left',
        className,
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="95 20 130 140"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-24 shrink-0 bg-stage sm:w-[8.25rem]"
      >
        {DRAWINGS[drawing]}
      </svg>
      <div className="flex min-w-0 flex-1 flex-col items-start justify-center gap-1 p-5 sm:min-h-[10.75rem] sm:px-6">
        <Heading className="text-[1.0625rem] leading-snug font-semibold tracking-[-0.01em]">
          {title}
        </Heading>
        {description ? <div className="text-ui text-text-muted">{description}</div> : null}
        {action ? <div className="mt-2.5 flex flex-wrap gap-2">{action}</div> : null}
      </div>
    </div>
  );
}

/** Nothing here yet. Text is passed in already translated. */
export function EmptyState({
  drawing = 'book',
  ...props
}: {
  drawing?: StateDrawing;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return <StateCard drawing={drawing} {...props} />;
}

/** Something failed to load: message plus a retry action. */
export function ErrorState(props: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div role="alert" className="contents">
      <StateCard drawing="error" {...props} />
    </div>
  );
}

/** A whole page with one message (page not found, unexpected error). */
export function MessagePage({
  drawing = 'lost',
  title,
  description,
  action,
}: {
  drawing?: StateDrawing;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[60dvh] items-center justify-center px-4 py-14">
      <StateCard
        heading="h1"
        drawing={drawing}
        title={title}
        description={description}
        action={action}
      />
    </div>
  );
}
