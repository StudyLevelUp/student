import { cn } from '@/ui/lib/utils';

/** The column of the front page; the top bar and footer use the same width there. */
export const column = 'mx-auto w-full max-w-[1408px] px-4 md:px-8';

/** The title of a front page section. */
export const heading =
  'text-[1.625rem] leading-tight font-semibold tracking-[-0.03em] md:text-[1.875rem]';

/** The smaller title above a row of boxes. */
export const smallHeading =
  'text-xl leading-snug font-semibold tracking-[-0.02em] md:text-[1.375rem]';

/** A book, a dotted path, and a graduation cap at the end of it. */
export function PathDrawing({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 360 300" aria-hidden="true" className={cn('block text-text', className)}>
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M14 268H336" />
        <path d="M52 246C150 240 218 190 246 128" strokeDasharray="4 10" />
        <path
          d="M46 224c-7-5-16-6-24-5v38c8-1 17 0 24 5 7-5 16-6 24-5v-38c-8-1-17 0-24 5zM46 224v38"
          fill="#fff"
        />
        <path d="M214 92v32c18 14 50 14 68 0V92" fill="#fff" />
        <path d="M248 44l84 34-84 34-84-34z" fill="currentColor" />
        <path d="M320 84v40" />
        <circle cx="128" cy="232" r="9" fill="#fff" />
        <circle cx="192" cy="196" r="9" fill="#fff" />
      </g>
      <circle cx="320" cy="130" r="7" fill="currentColor" />
    </svg>
  );
}

/** A lesson frame: a 2 kg block pushed to the right. */
export function LessonFrame({ label }: { label?: string }) {
  return (
    <svg
      viewBox="0 0 640 360"
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
      className="block h-full w-full bg-stage"
    >
      <g fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M70 285H570" stroke="#8F8F86" />
        <path d="M210 165h140v120H210z" />
        <path d="M240 130h80M320 130l-11-7M320 130l-11 7" stroke="#C9C9C0" />
        <path
          d="M350 225H480M480 225l-18-11M480 225l-18 11"
          stroke="var(--color-highlight)"
          strokeWidth="5"
        />
      </g>
      <g fill="#fff" fontFamily="inherit" fontSize="22">
        <text x="258" y="233">
          2 kg
        </text>
        <text x="236" y="112" fontSize="19">
          3 m s⁻²
        </text>
        <text x="494" y="232">
          F
        </text>
        <text x="84" y="92" fontSize="28">
          F = ma
        </text>
      </g>
    </svg>
  );
}
