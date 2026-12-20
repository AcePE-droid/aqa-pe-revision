// Decorative artwork for the header band of each premium feature card - the
// smaller cards' equivalent of the oversized compass on the anatomy explorer.
// Each one is drawn from something the feature is actually about rather than
// being a bigger copy of its icon.
//
// All decoration: aria-hidden, and drawn in currentColor so the card sets the
// colour and opacity through a single text-* class. `xMaxYMid meet` keeps the
// artwork pinned to the right of the band and scales it down on narrow cards
// rather than cropping it, which leaves the bottom-left clear for the icon
// tile that overlaps the band's lower edge.

type MotifProps = { className?: string };

const SVG_PROPS = {
  "aria-hidden": true,
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  preserveAspectRatio: "xMaxYMid meet",
} as const;

// The boundaries of the three Sport & Society subtopics: Pre-Industrial
// Britain (pre-1780), Industrial & Post-Industrial Britain (1780-1900) and
// Post World War II to Present (1950-present). Evenly spaced rather than to
// scale, because to scale would put 1900 and 1950 on top of each other.
const TIMELINE_STOPS = [
  { x: 110, label: "1780" },
  { x: 170, label: "1900" },
  { x: 230, label: "1950" },
  { x: 285, label: "Today" },
];

export function TimelineMotif({ className }: MotifProps) {
  return (
    <svg viewBox="0 0 320 112" className={className} {...SVG_PROPS}>
      {/* Dotted lead-in: history before the first date on the spec. */}
      <line x1="70" y1="74" x2="100" y2="74" strokeWidth="2" strokeDasharray="2 6" />
      <line x1="100" y1="74" x2="304" y2="74" strokeWidth="2" />
      {TIMELINE_STOPS.map((stop) => (
        <g key={stop.label}>
          <circle cx={stop.x} cy="74" r="5" fill="currentColor" stroke="none" />
          <text
            x={stop.x}
            y="56"
            textAnchor="middle"
            fontSize="13"
            fontWeight="600"
            fill="currentColor"
            stroke="none"
          >
            {stop.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

// Catastrophe theory: performance climbs with arousal, then collapses
// suddenly rather than tailing off - one of the models the card names.
export function CatastropheMotif({ className }: MotifProps) {
  return (
    <svg viewBox="0 0 320 112" className={className} {...SVG_PROPS}>
      <path d="M96 14 V92 H304" strokeWidth="2" />
      <path d="M96 86 C150 84 196 34 228 22 L236 80 C252 85 280 86 300 86" strokeWidth="3" />
      <circle cx="228" cy="22" r="4" fill="currentColor" stroke="none" />
      <text x="304" y="106" textAnchor="end" fontSize="11" fontWeight="600" fill="currentColor" stroke="none">
        Arousal
      </text>
      <text
        transform="translate(84 53) rotate(-90)"
        textAnchor="middle"
        fontSize="11"
        fontWeight="600"
        fill="currentColor"
        stroke="none"
      >
        Performance
      </text>
    </svg>
  );
}

// A marked script: lines of an answer, with an examiner's cross, a ringed
// phrase and a tick.
export function MarkedScriptMotif({ className }: MotifProps) {
  return (
    <svg viewBox="0 0 320 112" className={className} {...SVG_PROPS}>
      {/* The answer itself, fainter than the marking on top of it. */}
      <path d="M110 26 H250 M110 46 H214 M110 66 H236 M110 86 H172" strokeWidth="5" opacity="0.55" />
      {/* Ring round the end of the second line. */}
      <ellipse cx="186" cy="46" rx="32" ry="11" strokeWidth="2.5" />
      {/* Cross after the third. */}
      <path d="M250 57 L268 75 M268 57 L250 75" strokeWidth="4" />
      {/* Tick after the last. */}
      <path d="M182 86 L190 94 L206 76" strokeWidth="4" />
    </svg>
  );
}

// Mark allocations as they're printed on the paper. 2, 8 and 15 are the
// short-answer, 8-marker and extended-response tariffs the question bank
// actually uses, matching the card's description.
export function MarkBracketsMotif({ className }: MotifProps) {
  return (
    <svg viewBox="0 0 440 112" className={className} {...SVG_PROPS}>
      <g fill="currentColor" stroke="none" fontSize="38" fontWeight="600" textAnchor="middle" className="font-serif">
        <text x="190" y="72">[2]</text>
        <text x="280" y="72">[8]</text>
        <text x="380" y="72">[15]</text>
      </g>
      <text
        x="285"
        y="100"
        textAnchor="middle"
        fontSize="12"
        fontWeight="600"
        letterSpacing="3"
        fill="currentColor"
        stroke="none"
      >
        AO1 · AO2 · AO3
      </text>
    </svg>
  );
}
