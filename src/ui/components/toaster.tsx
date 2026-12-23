'use client';

import { CircleAlert, Check, Info, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Toaster as SonnerToaster, type ToasterProps } from 'sonner';
import { Spinner } from './spinner';

/** The round, softly tinted badge that says what kind of message it is. */
function ToastIcon({ tone, children }: { tone: string; children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex size-[30px] items-center justify-center rounded-full ${tone}`}
    >
      {children}
    </span>
  );
}

/**
 * App-wide toasts in the brand style. Use `toast()` from `sonner` to show one.
 * Top right just under the sticky header (full width under it on phones), so
 * they never cover the menu or the search; the close button sits inside, right.
 */
export function Toaster(props: ToasterProps) {
  return (
    <SonnerToaster
      position="top-right"
      offset={{ top: 80, right: 24 }}
      mobileOffset={{ top: 72, left: 12, right: 12 }}
      gap={10}
      closeButton
      icons={{
        success: (
          <ToastIcon tone="bg-success-soft text-success">
            <Check className="size-4" strokeWidth={3} />
          </ToastIcon>
        ),
        error: (
          <ToastIcon tone="bg-danger-soft text-danger">
            <CircleAlert className="size-4" strokeWidth={2.25} />
          </ToastIcon>
        ),
        warning: (
          <ToastIcon tone="bg-accent-soft text-accent-dark">
            <TriangleAlert className="size-4" strokeWidth={2.25} />
          </ToastIcon>
        ),
        info: (
          <ToastIcon tone="bg-primary-soft text-primary">
            <Info className="size-4" strokeWidth={2.25} />
          </ToastIcon>
        ),
        loading: (
          <ToastIcon tone="bg-primary-soft text-primary">
            <Spinner className="size-4" />
          </ToastIcon>
        ),
      }}
      toastOptions={{
        classNames: {
          toast:
            'items-start! gap-3! rounded-card! border! border-border! bg-surface! py-3.5! pr-12! pl-3.5! font-sans! text-text! shadow-[0_18px_40px_-18px_rgb(11_18_32/0.35),0_2px_6px_-2px_rgb(11_18_32/0.08)]!',
          icon: 'm-0! size-[30px]! shrink-0!',
          content: 'gap-0.5! pt-[5px]',
          title: 'text-[0.9375rem]! leading-snug! font-semibold! text-text!',
          description: 'text-[0.8125rem]! leading-normal! text-text-muted!',
          closeButton:
            'top-3! right-2.5! left-auto! size-7! transform-none! rounded-[7px]! border-0! bg-transparent! text-text-muted! hover:bg-surface-muted! hover:text-text! [&>svg]:size-4!',
          actionButton: 'rounded-control! bg-primary! text-on-primary! font-semibold!',
          cancelButton: 'rounded-control! bg-surface-muted! text-text!',
        },
      }}
      {...props}
    />
  );
}

export { toast } from 'sonner';
