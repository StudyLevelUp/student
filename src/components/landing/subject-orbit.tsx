'use client';

import type { SubjectDto } from '@/api/catalog';
import { subjectName } from '@/shared/lib/format';
import { subjectVisual } from '@/shared/lib/subject-visual';
import { Link } from '@/i18n/navigation';
import { cn } from '@/ui/lib/utils';
import { useLocale } from 'next-intl';
import { useState, type CSSProperties } from 'react';

/** The drawing is laid out on a fixed 440 px square; the nucleus sits in the middle. */
const SIZE = 440;
const C = SIZE / 2;
const RX = 190;
const RY = 76;

/**
 * Each subject gets one tilted orbit, light tints of its cover colour (the
 * covers are too dark to read on the indigo field), its own formulas, and the
 * end of the orbit where its label sits, and which way the label grows from
 * there (inward, so no label leaves the drawing).
 */
const ORBITS = [
  {
    code: 'COMBINED_MATHS',
    tilt: 90,
    tint: '#b9c4ff',
    labelEnd: -1,
    anchor: 'center',
    formulas: ['dy/dx', '∫ f(x) dx', 'sin²θ + cos²θ = 1'],
    duration: 38,
  },
  {
    code: 'PHYSICS',
    tilt: 150,
    tint: '#8fe3f2',
    labelEnd: 1,
    anchor: 'start',
    formulas: ['F = ma', 'v = u + at', 'P = IV'],
    duration: 32,
  },
  {
    code: 'CHEMISTRY',
    tilt: 30,
    tint: '#f6b3e2',
    labelEnd: 1,
    anchor: 'end',
    formulas: ['PV = nRT', 'pH = −log[H⁺]', 'H₂O'],
    duration: 44,
  },
] as const;

type Orbit = (typeof ORBITS)[number];

/** A closed ellipse path tilted by `tilt` degrees: one SVG stroke, one motion path. */
function orbitPath(tilt: number): string {
  const r = (tilt * Math.PI) / 180;
  const x1 = C + RX * Math.cos(r);
  const y1 = C + RX * Math.sin(r);
  const x2 = C - RX * Math.cos(r);
  const y2 = C - RX * Math.sin(r);
  const arc = (x: number, y: number) =>
    `A ${String(RX)} ${String(RY)} ${String(tilt)} 1 1 ${x.toFixed(1)} ${y.toFixed(1)}`;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} ${arc(x2, y2)} ${arc(x1, y1)} Z`;
}

/** How far a label moves from its point: centred on it, or growing inward. */
const SHIFT = { center: '-50%', start: '-24px', end: 'calc(-100% + 24px)' } as const;

/** Where an orbit's label sits: one end of its long axis. */
function labelPoint(orbit: Orbit): { left: number; top: number } {
  const r = (orbit.tilt * Math.PI) / 180;
  return {
    left: C + orbit.labelEnd * RX * Math.cos(r),
    top: C + orbit.labelEnd * RX * Math.sin(r),
  };
}

/**
 * The hero's signature: the A/L subjects as one atom. Formulas travel along
 * each subject's orbit; a subject's label opens its courses, and pointing at
 * it lights up its orbit. Motion pauses on hover and stops for people who
 * prefer reduced motion (the formulas then rest spread around each orbit).
 */
export function SubjectOrbit({ subjects }: { subjects: readonly SubjectDto[] }) {
  const locale = useLocale();
  const [focus, setFocus] = useState<string | null>(null);
  const byCode = new Map(subjects.map((subject) => [subject.code, subject]));
  const orbits = ORBITS.filter((orbit) => byCode.has(orbit.code));
  if (orbits.length === 0) return null;

  return (
    <div className="group/orbit relative mx-auto hidden size-[440px] shrink-0 lg:block">
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${String(SIZE)} ${String(SIZE)}`}
        className="absolute inset-0 size-full overflow-visible"
      >
        {orbits.map((orbit) => (
          <path
            key={orbit.code}
            d={orbitPath(orbit.tilt)}
            fill="none"
            stroke={orbit.tint}
            strokeWidth={focus === orbit.code ? 2.5 : 1.5}
            strokeOpacity={focus === null ? 0.55 : focus === orbit.code ? 1 : 0.15}
            className="transition-[stroke-opacity,stroke-width] duration-300"
          />
        ))}
      </svg>

      {/* Nucleus */}
      <div
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 z-[5] flex size-28 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-surface shadow-[0_0_0_10px_rgb(255_255_255/0.08),0_0_0_22px_rgb(255_255_255/0.04),0_20px_50px_-10px_rgb(6_12_40/0.6)]"
      >
        <span className="text-3xl font-extrabold tracking-tight text-primary-hover">A/L</span>
        <span className="absolute -top-1 -right-1 size-5 rounded-full border-4 border-primary-hover bg-accent" />
      </div>

      {/* Formulas travelling along the orbits */}
      {orbits.map((orbit) =>
        orbit.formulas.map((formula, index) => {
          const from = (index * 100) / orbit.formulas.length;
          const dimmed = focus !== null && focus !== orbit.code;
          return (
            <span
              key={`${orbit.code}-${formula}`}
              aria-hidden="true"
              className={cn(
                'absolute top-0 left-0 rounded-full border px-2.5 py-1 text-sm font-semibold whitespace-nowrap backdrop-blur-[3px] transition-opacity duration-300 group-hover/orbit:[animation-play-state:paused]',
                dimmed ? 'opacity-25' : 'opacity-100',
              )}
              style={
                {
                  '--from': `${String(from)}%`,
                  offsetPath: `path('${orbitPath(orbit.tilt)}')`,
                  offsetDistance: 'var(--from)',
                  offsetRotate: '0deg',
                  offsetAnchor: 'center',
                  // Longhands, so the class's paused play-state on hover is not overridden.
                  animationName: 'orbit',
                  animationDuration: `${String(orbit.duration)}s`,
                  animationTimingFunction: 'linear',
                  animationIterationCount: 'infinite',
                  color: orbit.tint,
                  borderColor: `${orbit.tint}55`,
                  backgroundColor: 'rgb(18 28 92 / 0.72)',
                } as CSSProperties
              }
            >
              {formula}
            </span>
          );
        }),
      )}

      {/* Subject labels: real links to each subject's courses */}
      <ul>
        {orbits.map((orbit) => {
          const subject = byCode.get(orbit.code);
          if (!subject) return null;
          const { icon: Icon } = subjectVisual(subject.code);
          const point = labelPoint(orbit);
          return (
            <li
              key={orbit.code}
              className="absolute z-10"
              style={{
                left: point.left,
                top: point.top,
                transform: `translate(${SHIFT[orbit.anchor]}, -50%)`,
              }}
            >
              <Link
                href={`/courses?subject=${String(subject.id)}`}
                onMouseEnter={() => {
                  setFocus(orbit.code);
                }}
                onMouseLeave={() => {
                  setFocus(null);
                }}
                onFocus={() => {
                  setFocus(orbit.code);
                }}
                onBlur={() => {
                  setFocus(null);
                }}
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-surface py-1.5 pr-4 pl-1.5 text-sm font-semibold whitespace-nowrap text-text shadow-[0_10px_30px_-8px_rgb(6_12_40/0.6)] transition-transform duration-200 hover:scale-105 focus-visible:scale-105"
              >
                <span
                  className="inline-flex size-7 items-center justify-center rounded-full text-text"
                  style={{ backgroundColor: orbit.tint }}
                >
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                {subjectName(subject, locale)}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
