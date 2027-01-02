import { cn } from '@/ui/lib/utils';
import type { CSSProperties } from 'react';
import styles from './hero-drawing.module.css';

const INK = 'var(--color-text)';
const YELLOW = 'var(--color-highlight)';
/** The yellow inside the door: a little darker than the page, so it looks deep. */
const INSIDE = '#f0bf08';

/** CSS variables for the style attribute. */
const vars = (values: Record<`--${string}`, string | number>) => values as CSSProperties;
const round = (value: number) => Math.round(value * 10) / 10;

interface Book {
  left: number;
  top: number;
  width: number;
  height: number;
}

const BOOK_COUNT = 12;
/** How thick the lowest book is. */
const LOWEST = 27;
/** The bottom of the lowest book. */
const FLOOR = 532;

/** The stairs, lowest book first: each one is smaller and further to the right. */
const BOOKS: readonly Book[] = Array.from({ length: BOOK_COUNT }).reduce<Book[]>((books, _, i) => {
  const far = i / (BOOK_COUNT - 1);
  const height = LOWEST - 1.45 * i;
  books.push({
    left: 86 + 117 * far + 112 * far * far,
    top: (books.at(-1)?.top ?? FLOOR) - height,
    width: 168 * (1 - 0.68 * far),
    height,
  });
  return books;
}, []);

/** The student starts on the lowest book and stops on this one, inside the door. */
const CLIMB_STEPS = 8;
const SECONDS_PER_STEP = 0.44;

/** Where the feet are on each step, and how big the student is there. */
const STANDS = BOOKS.slice(0, CLIMB_STEPS + 1).map((book, i) => ({
  x: book.left + 12 + 0.08 * book.width,
  y: book.top + 1,
  scale: 1.3 - 0.045 * i,
}));

const place = (x: number, y: number, scale: number) =>
  `translate(${round(x)}px, ${round(y)}px) scale(${scale.toFixed(3)})`;

/** From book to book: the foot is up on the next book a little before the body. */
const CLIMB_KEYFRAMES = `@keyframes hero-climb{${STANDS.map((from, i) => {
  const at = (step: number) => `${((100 * step) / CLIMB_STEPS).toFixed(2)}%`;
  const stand = `${at(i)}{transform:${place(from.x, from.y, from.scale)}}`;
  const to = STANDS[i + 1];
  if (!to) return stand;
  const up = place(from.x + (to.x - from.x) * 0.45, to.y - 3, (from.scale + to.scale) / 2);
  return `${stand}${at(i + 0.45)}{transform:${up}}`;
}).join('')}}`;

/** Where the student ends up. */
const RESTING = STANDS.map(({ x, y, scale }) => place(x, y, scale)).at(-1);

/** The lines of print on the edge of the pages: height, start and end, as shares. */
const PAGE_LINES = [
  [0.36, 0.02, 0.1],
  [0.52, 0, 0.03],
  [0.68, 0.05, 0.16],
] as const;

function BookDrawing({ book, step }: { book: Book; step: number }) {
  const { width: w, height: h } = book;
  const size = h / LOWEST;
  const r = h / 2;
  const top = 3.7 * size;
  const bottom = h - top;
  const spine = 0.47 * w;
  const pages = spine + r * 0.8;
  const d = (...parts: (string | number)[]) =>
    parts.map((part) => (typeof part === 'number' ? round(part) : part)).join(' ');
  /** A band round the spine. */
  const band = (x: number, bend: number) =>
    d('M', x, top, 'C', x - bend, h * 0.3, x - bend, h * 0.7, x, bottom);
  return (
    <g className={styles.book} style={vars({ '--step': step })}>
      <g transform={`translate(${round(book.left)} ${round(book.top)})`}>
        <path
          d={
            d('M', r, 0, 'H', w, 'V', top, 'H', w - top, 'V', bottom, 'H', w, 'V', h, 'H', r) +
            d('A', r, r, 0, 0, 1, r, 0, 'Z')
          }
          fill={INK}
          stroke={YELLOW}
          strokeWidth={round(1.6 * size + 0.5)}
        />
        <path
          d={d(
            'M',
            pages,
            top,
            'H',
            w - top,
            'V',
            bottom,
            'H',
            pages,
            'C',
            spine,
            bottom,
            spine,
            top,
            pages,
            top,
            'Z',
          )}
          fill={YELLOW}
        />
        <path
          d={d('M', w - 3 * size, 2 * size, 'V', h - 2 * size)}
          stroke={INK}
          strokeWidth={round(1.5 * size + 0.3)}
        />
        <g stroke={INK} strokeWidth={round(0.9 * size + 0.15)} strokeOpacity="0.55">
          {PAGE_LINES.map(([y, from, to]) => (
            <path key={y} d={d('M', spine + 6 * size + from * w, h * y, 'H', w - to * w - 3)} />
          ))}
        </g>
        <g stroke={YELLOW} strokeWidth={round(1.9 * size)}>
          <path d={band(r * 1.15, r * 0.7)} />
          <path d={band(r * 1.65, r * 0.7)} />
          <path d={band(spine * 0.9, r * 0.7)} />
        </g>
      </g>
    </g>
  );
}

/** The student from the side, feet at 0,0. `edge` widens every line for the yellow outline. */
function Student({ color, edge = 0 }: { color: string; edge?: number }) {
  return (
    <g stroke={color} strokeLinecap="round" strokeLinejoin="round">
      {[styles.front, styles.back].map((leg) => (
        <path
          key={leg}
          className={cn(styles.leg, leg)}
          d="M0-31L1-15L-1-2H5"
          strokeWidth={7 + edge}
        />
      ))}
      <path d="M-5-52C-5-58 6-58 7-51L6-31H-5Z" fill={color} strokeWidth={3 + edge} />
      <path
        d="M-16-50C-16-55-8-56-7-51V-35C-7-31-15-31-16-35Z"
        fill={color}
        strokeWidth={2 + edge}
      />
      <path d="M2-50L5-39L11-34M2-56V-60" strokeWidth={5 + edge} />
      <circle cx="3" cy="-67" r="7.4" fill={color} strokeWidth={1 + edge} />
      <path
        d="M-5-68C-6-77 7-79 11-71C7-71 4-70 2-67C1-64-3-63-5-68Z"
        fill={color}
        strokeWidth={2 + edge}
      />
    </g>
  );
}

const line = (delay: number, duration: number) => ({
  className: styles.line,
  pathLength: 1,
  style: vars({ '--delay': `${delay}s`, '--duration': `${duration}s` }),
});

/** A student walks up stairs of books to a door that wears a graduation cap. */
export function HeroDrawing({ className }: { className?: string }) {
  return (
    <svg
      viewBox="44 22 440 522"
      fill="none"
      aria-hidden="true"
      className={cn('block overflow-visible', className)}
    >
      <style>{CLIMB_KEYFRAMES}</style>
      <path className={styles.inside} d="M206 500V290A94 94 0 0 1 394 290V500Z" fill={INSIDE} />
      <g stroke={INK}>
        <path d="M50 500H476" strokeWidth="5" strokeLinecap="round" {...line(0.1, 0.7)} />
        <path d="M191 500V290A109 109 0 0 1 409 290V500" strokeWidth="9" {...line(0.4, 1.1)} />
        <path d="M209 500V290A91 91 0 0 1 391 290V500" strokeWidth="6" {...line(0.6, 1.1)} />
      </g>
      {/* The highest book first, so each lower one lies in front of it. */}
      {BOOKS.map((book, step) => <BookDrawing key={step} book={book} step={step} />).reverse()}
      <g
        className={styles.student}
        style={{
          transform: RESTING,
          ...vars({
            '--climb': `hero-climb ${CLIMB_STEPS * SECONDS_PER_STEP}s`,
            '--stride': `${2 * SECONDS_PER_STEP}s`,
            '--strides': CLIMB_STEPS / 2,
          }),
        }}
      >
        <Student color={YELLOW} edge={3} />
        <Student color={INK} />
        <path d="M-8-50V-36" stroke={YELLOW} strokeWidth="1.5" strokeLinecap="round" />
      </g>
      <g className={styles.cap} strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M204 100V221.5A118 118 0 0 1 396 221.5V100Z"
          fill={INK}
          stroke={YELLOW}
          strokeWidth="5"
        />
        <path d="M212 200A128 128 0 0 1 388 200" stroke={YELLOW} strokeWidth="3" />
        <path
          d="M300 30L474 90C479 92 479 98 474 100L300 160L126 100C121 98 121 92 126 90Z"
          fill={INK}
          stroke={YELLOW}
          strokeWidth="5"
        />
        <path d="M141 97L300 151L459 97" stroke={YELLOW} strokeWidth="2.5" />
        <path d="M300 90L446 106" stroke={YELLOW} strokeWidth="3" />
        <ellipse cx="300" cy="90" rx="9" ry="4.5" fill={YELLOW} />
        <g className={styles.tassel}>
          <path d="M446 106C453 138 444 164 447 190" stroke={INK} strokeWidth="4" />
          <path d="M441 190H453L461 240H434Z" fill={INK} stroke={INK} strokeWidth="2" />
          <path
            d="M440 197H454M444 204L441 236M450 204L453 236"
            stroke={YELLOW}
            strokeWidth="1.8"
          />
        </g>
      </g>
    </svg>
  );
}
