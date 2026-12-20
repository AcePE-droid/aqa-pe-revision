// Decorative artwork for the header of each premium feature card - the
// smaller cards' equivalent of the oversized compass on the anatomy explorer.
// Each one is drawn from something the feature is actually about rather than
// being a bigger copy of its icon, and kept deliberately sparse: thin lines,
// no text labels, nothing that competes with the card's own copy.
//
// All decoration: aria-hidden, and drawn in currentColor so the card sets the
// colour and opacity through a single text-* class. `xMaxYMid meet` keeps the
// artwork pinned to the right of the header and scales it down on narrow
// cards rather than cropping it, which leaves the left clear for the icon
// tile.

type MotifProps = { className?: string };

const SVG_PROPS = {
  "aria-hidden": true,
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  preserveAspectRatio: "xMaxYMid meet",
} as const;

// A timeline: a dotted lead-in for everything before the spec starts, three
// stops, and a larger ringed stop for the present day. The three stops stand
// for the Sport & Society periods (pre-1780, 1780-1900, 1950-present), left
// unlabelled so the shape carries it.
export function TimelineMotif({ className }: MotifProps) {
  return (
    <svg viewBox="0 0 320 96" className={className} {...SVG_PROPS}>
      <line x1="96" y1="50" x2="124" y2="50" strokeWidth="1.5" strokeDasharray="1.5 5" />
      <line x1="124" y1="50" x2="286" y2="50" strokeWidth="1.5" />
      {[136, 188, 240].map((x) => (
        <circle key={x} cx={x} cy="50" r="3.5" fill="currentColor" stroke="none" />
      ))}
      <circle cx="294" cy="50" r="8" strokeWidth="1.5" />
      <circle cx="294" cy="50" r="3.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

// Catastrophe theory, reduced to its curve: performance climbs with arousal,
// then collapses suddenly rather than tailing off.
export function CatastropheMotif({ className }: MotifProps) {
  return (
    <svg viewBox="0 0 320 96" className={className} {...SVG_PROPS}>
      <path d="M110 78 C170 76 214 30 246 22 L254 72 C268 76 290 77 306 77" strokeWidth="2" />
      <circle cx="246" cy="22" r="3.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

// A tick and a cross: what the mark scheme wanted, and what got marked down.
export function MarkedScriptMotif({ className }: MotifProps) {
  return (
    <svg viewBox="0 0 320 96" className={className} {...SVG_PROPS}>
      <path d="M206 52 L218 64 L240 38" strokeWidth="2.25" />
      <path d="M262 40 L284 62 M284 40 L262 62" strokeWidth="2.25" />
    </svg>
  );
}

// Mark allocations as they're printed on the paper. 2, 8 and 15 are the
// short-answer, 8-marker and extended-response tariffs the question bank
// actually uses, matching the card's description.
export function MarkBracketsMotif({ className }: MotifProps) {
  return (
    <svg viewBox="0 0 440 96" className={className} {...SVG_PROPS}>
      <g fill="currentColor" stroke="none" fontSize="34" textAnchor="middle" className="font-serif">
        <text x="176" y="66">[2]</text>
        <text x="262" y="66">[8]</text>
        <text x="352" y="66">[15]</text>
      </g>
    </svg>
  );
}
