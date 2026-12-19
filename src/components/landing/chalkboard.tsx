/** A lesson frozen mid-explanation: the board the teacher is drawing on. */
export function Chalkboard() {
  return (
    <svg viewBox="0 0 480 270" aria-hidden="true" className="h-full w-full">
      <rect width="480" height="270" fill="#17301f" />
      <g stroke="#e9efe6" strokeWidth="2.5" fill="none" strokeLinecap="round">
        <path d="M40 200 H 330" />
        <rect x="120" y="140" width="80" height="60" />
        <path d="M200 170 H 290" />
        <path d="M278 160 L 292 170 L 278 180" />
      </g>
      <g fill="#e9efe6" fontFamily="inherit" fontWeight="600">
        <text x="148" y="178" fontSize="20">
          2 kg
        </text>
        <text x="300" y="160" fontSize="20">
          F
        </text>
        <text x="300" y="232" fontSize="18" opacity="0.85">
          a = 3 m s⁻²
        </text>
        <text x="40" y="72" fontSize="34" fill="#f0c862">
          F = ma
        </text>
      </g>
    </svg>
  );
}
