import { Link } from '@/i18n/navigation';
import { cn } from '@/ui/lib/utils';
import type { ReactNode } from 'react';

/** The column every browsing page sits in. */
export function PageFrame({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'mx-auto flex w-full max-w-[1152px] flex-col gap-8 px-4 pt-7 md:gap-10 md:px-8 md:pt-9',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Page title with an optional way back above it and one line below it. */
export function PageHeader({
  back,
  title,
  description,
  children,
}: {
  back?: { href: string; label: string };
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-1">
      {back ? <BackLink {...back} /> : null}
      <h1 className="text-[1.625rem] leading-tight font-semibold tracking-[-0.025em] md:text-[1.875rem]">
        {title}
      </h1>
      {description ? <p className="text-ui text-text-muted">{description}</p> : null}
      {children}
    </header>
  );
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="-my-2 inline-flex min-h-11 items-center self-start text-sm text-text-muted underline underline-offset-4 hover:text-text"
    >
      {label}
    </Link>
  );
}

/** A plain underlined link at the end of a section heading. */
export const sectionLink =
  'inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4 hover:no-underline md:min-h-8';

/** A white box of rows with thin lines between them. */
export const rowsBox =
  'divide-y divide-border overflow-hidden rounded-card border border-border bg-surface';
