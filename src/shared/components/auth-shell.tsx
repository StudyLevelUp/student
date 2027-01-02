import type { ReactNode } from 'react';

/** Log in, register and password pages: a title and the form, in a card from tablets up. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="m-auto flex w-full flex-col gap-7 md:rounded-card md:border md:border-border md:bg-surface md:p-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-[1.75rem] leading-tight tracking-[-0.03em] md:text-[2.125rem]">
          {title}
        </h1>
        {subtitle ? <p className="text-text-muted">{subtitle}</p> : null}
      </div>
      {children}
      {footer ? <div>{footer}</div> : null}
    </div>
  );
}
