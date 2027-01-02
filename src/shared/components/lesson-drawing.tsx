import { cn } from '@/ui/lib/utils';

/** A lesson frame: the path of a projectile, its velocity split into two parts. */
export function LessonDrawing({ className }: { className?: string }) {
  return (
    <svg
      viewBox="40 40 570 285"
      aria-hidden="true"
      className={cn('w-full max-w-[36rem]', className)}
    >
      <g fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round">
        <path d="M70 285H580M70 285V60" stroke="#8F8F86" />
        <path d="M70 285Q300 -40 530 285" strokeDasharray="7 9" />
        <path d="M70 285H150V172" stroke="#C9C9C0" strokeDasharray="3 7" />
        <path
          d="M70 285L150 172M150 172l-4 17M150 172l-16 7"
          stroke="var(--color-highlight)"
          strokeWidth="4"
        />
        <path d="M104 285a34 34 0 0 0-14-28" />
      </g>
      <circle cx="300" cy="122" r="9" fill="var(--color-highlight)" />
      <g fill="#FFFFFF" fontSize="17">
        <text x="134" y="158">
          u
        </text>
        <text x="112" y="270">
          θ
        </text>
        <text x="84" y="311">
          u cos θ
        </text>
        <text x="160" y="236">
          u sin θ
        </text>
        <text x="300" y="315" textAnchor="middle">
          Range R
        </text>
        <text x="372" y="70" fontSize="24">
          R = u² sin 2θ / g
        </text>
      </g>
    </svg>
  );
}
