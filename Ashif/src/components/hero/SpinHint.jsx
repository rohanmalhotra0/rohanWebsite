// A small hand-lettered annotation, drawn once and dismissed on interaction.
export default function SpinHint({ hidden }) {
  return (
    <svg
      className="spin-hint"
      data-hidden={hidden}
      role="img"
      aria-label="Drag to spin"
      viewBox="0 0 150 83"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g transform="translate(14 5) rotate(-6 65 17) skewX(-9)">
        <path d="M13 12C11 7 3 13 4 18Q5 23 13 11L15 2Q10 20 14 20L17 18M20 11L19 19Q21 10 26 10M36 11C32 7 24 18 28 19Q31 20 36 11Q33 24 40 16M50 11C46 7 38 18 42 19Q45 20 50 11Q50 28 43 28Q36 26 54 17" />
        <path d="M68 5Q60 28 71 17M62 12L73 10M79 10C73 9 69 21 76 19C82 18 83 7 77 11Q80 14 85 11" />
        <path d="M102 11Q100 8 95 12C92 15 102 15 99 18Q96 21 92 19M106 11L104 27M106 16Q112 6 114 13Q115 19 106 19M120 11Q116 24 123 17M121 6L121 5M127 11L126 19Q135 4 134 15Q133 23 140 16" />
      </g>
      <path
        className="ink-trail"
        pathLength="1"
        d="M92 35C108 57 75 66 75 52C75 36 118 80 14 70M24 62L13 70L24 78"
      />
    </svg>
  );
}
