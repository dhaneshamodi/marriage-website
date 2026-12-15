export function Monogram() {
  return (
    <svg viewBox="0 0 160 118" width="150" aria-hidden="true" className="mx-auto">
      <g fill="none" stroke="currentColor">
        {[false, true].map((right) => (
          <g key={String(right)} transform={right ? "translate(160) scale(-1 1)" : undefined}>
            <path d="M80 5 Q75 15 55 19 C12 27 13 96 65 106 M80 12 C58 33 27 16 27 63"/>
            <path d="M30 88 Q7 81 9 66 Q22 70 30 88 M44 98 Q24 102 17 91 Q26 88 44 98 M54 103 Q45 96 48 84 Q57 91 54 103"/>
          </g>
        ))}
        <path d="M80 113 Q60 101 68 95 L76 100 L80 91 L84 100 L92 95 Q100 101 80 113Z"/>
      </g>
      <text x="80" y="73" textAnchor="middle" fontSize="31" fill="currentColor">M &amp; D</text>
    </svg>
  );
}
