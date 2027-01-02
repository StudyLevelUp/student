/** The column of the front page, as wide as every other page (see PageFrame). */
export const column = 'mx-auto w-full max-w-page px-4 md:px-8';

/** The title of a front page section. */
export const heading =
  'text-[1.625rem] leading-tight font-semibold tracking-[-0.03em] md:text-[1.875rem]';

/** The smaller title above a row of boxes. */
export const smallHeading =
  'text-xl leading-snug font-semibold tracking-[-0.02em] md:text-[1.375rem]';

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
