'use client';

import { X } from 'lucide-react';
import { useEffect, useRef, useState, type ComponentProps } from 'react';

/** How long each example stays in the box. */
const EVERY_MS = 3500;

/**
 * The landing page's search box. Its hint steps through real topics, one every
 * few seconds, so visitors see what they can search for. It holds still while
 * the box has focus or text, and for visitors who ask for reduced motion.
 * Once there is text, a clear button appears in place of the browser's own.
 */
export function RotatingSearchInput({
  placeholder,
  examples,
  clearLabel,
  ...props
}: Omit<ComponentProps<'input'>, 'placeholder'> & {
  /** Accessible name of the clear button ("Clear search"). */
  clearLabel: string;
  /** The first hint, also the one shown before JavaScript loads. */
  placeholder: string;
  /** Further hints, already worded ("Try “Mechanics”"). */
  examples: readonly string[];
}) {
  const hints = [placeholder, ...examples];
  const [index, setIndex] = useState(0);
  const [hasText, setHasText] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (examples.length === 0) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      const box = input.current;
      if (box?.value !== '' || document.activeElement === box) return;
      setIndex((current) => (current + 1) % (examples.length + 1));
    }, EVERY_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [examples.length]);

  return (
    <>
      <input
        ref={input}
        placeholder={hints[index]}
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        onInput={(event) => {
          setHasText(event.currentTarget.value !== '');
        }}
        {...props}
      />
      {hasText ? (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => {
            const box = input.current;
            if (!box) return;
            box.value = '';
            setHasText(false);
            box.focus();
          }}
          className="mr-1 inline-flex size-8 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface-muted hover:text-text"
        >
          <X aria-hidden="true" className="size-4" strokeWidth={2.25} />
        </button>
      ) : null}
    </>
  );
}
