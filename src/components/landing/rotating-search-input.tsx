'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';

/** How long each example stays in the box. */
const EVERY_MS = 3500;

/**
 * The landing page's search box. Its hint steps through real topics, one every
 * few seconds, so visitors see what they can search for. It holds still while
 * the box has focus or text, and for visitors who ask for reduced motion.
 */
export function RotatingSearchInput({
  placeholder,
  examples,
  ...props
}: Omit<ComponentProps<'input'>, 'placeholder'> & {
  /** The first hint, also the one shown before JavaScript loads. */
  placeholder: string;
  /** Further hints, already worded ("Try “Mechanics”"). */
  examples: readonly string[];
}) {
  const hints = [placeholder, ...examples];
  const [index, setIndex] = useState(0);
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

  return <input ref={input} placeholder={hints[index]} {...props} />;
}
