import type { CSSProperties } from "react";

/**
 * Stage visuals for the record journey: abstract schematics, no product UI, no numbers.
 * Default markup = final state. While JS marks an ancestor `data-visual="pending"` (journey
 * stage not yet reached, or a layer band not yet in view) a visual shows its "before" state;
 * "played" runs the CSS transitions in globals.css. Reduced motion / no JS: no attribute.
 */

/** Hire: three candidates converge on one open role; one is selected and joins it. */
export function HireVisual({ className = "" }: { className?: string }) {
  const candidates = [
    { x: 26, y: 22, dx: 44, dy: 12 },
    { x: 26, y: 50, dx: 110, dy: 0, selected: true },
    { x: 26, y: 78, dx: 44, dy: -12 },
  ];
  return (
    <svg viewBox="0 0 220 100" aria-hidden="true" focusable="false" className={`hv ${className}`}>
      {/* role */}
      <rect className="hv-role" x="150" y="28" width="58" height="44" rx="12" />
      <path className="hv-role-mark" d="M170 50h18M179 41v18" />
      {/* paths from candidates to the role */}
      {candidates.map((c, i) => (
        <path key={`p${i}`} className="hv-path" pathLength={1} d={`M${c.x + 10} ${c.y}C 100 ${c.y}, 110 50, 148 50`} />
      ))}
      {/* candidates */}
      {candidates.map((c, i) => (
        <g
          key={i}
          className={c.selected ? "hv-cand hv-selected" : "hv-cand"}
          transform={`translate(${c.x} ${c.y})`}
          style={{ "--dx": `${c.dx}px`, "--dy": `${c.dy}px`, "--i": i } as CSSProperties}
        >
          <g className="hv-cand-inner">
            <circle cy={-4} r={3.6} />
            <path d="M-6.5 7a6.5 6.5 0 0 1 13 0Z" />
          </g>
        </g>
      ))}
    </svg>
  );
}

/* ------------------------------------------------------------------------------------
   Shared pieces: one drawing language (1.5 px accent strokes, person glyph, chrome fills).
   ------------------------------------------------------------------------------------ */
function Person({ x, y, className = "" }: { x: number; y: number; className?: string }) {
  return (
    <g transform={`translate(${x} ${y})`} className={className}>
      <circle cy={-4} r={3.6} />
      <path d="M-6.5 7a6.5 6.5 0 0 1 13 0Z" />
    </g>
  );
}
type VisualProps = { className?: string };
const svgProps = { viewBox: "0 0 220 100", "aria-hidden": true, focusable: "false" } as const;

/** Core HR: a new hire joins an open position in the org structure; the assignment is approved. */
export function CoreHrVisual({ className = "" }: VisualProps) {
  return (
    <svg {...svgProps} className={`hv ${className}`}>
      <path className="hv-path" pathLength={1} d="M110 26V40M50 40H170M50 40V52M110 40V52M170 40V52" />
      <Person x={110} y={18} className="hv-cand" />
      <Person x={50} y={64} className="hv-cand" />
      <Person x={110} y={64} className="hv-cand" />
      <circle className="hv-slot" cx={170} cy={63} r={11} />
      <g className="cv-joiner">
        <Person x={170} y={64} className="hv-selected" />
      </g>
      <path className="hv-check" pathLength={1} d="M186 80l4 4 8-9" />
    </svg>
  );
}

/** Time & Absence: a week of shifts fills in; two days are marked as leave. */
export function TimeVisual({ className = "" }: VisualProps) {
  const cells = Array.from({ length: 21 }, (_, i) => ({ col: i % 7, row: Math.floor(i / 7) }));
  const kind = (col: number, row: number) => (col > 4 ? "off" : row === 2 && (col === 2 || col === 3) ? "leave" : "shift");
  return (
    <svg {...svgProps} className={`hv ${className}`}>
      {cells.map(({ col, row }, i) => (
        <rect
          key={i}
          className={`tv-cell tv-${kind(col, row)}`}
          x={14 + col * 28}
          y={16 + row * 24}
          width={22}
          height={18}
          rx={5}
          style={{ "--i": col + row * 2 } as CSSProperties}
        />
      ))}
    </svg>
  );
}

/** Payroll: one run moves through calculate → validate → post (no amounts). */
export function PayrollVisual({ className = "" }: VisualProps) {
  const steps = [40, 110, 180];
  return (
    <svg {...svgProps} className={`hv ${className}`}>
      <path className="pv-track" d="M40 50H180" />
      <path className="hv-path pv-flow" pathLength={1} d="M40 50H180" />
      {steps.map((x, i) => (
        <g key={x} className="pv-step" style={{ "--i": i } as CSSProperties}>
          <circle cx={x} cy={50} r={13} />
          {i === 0 && <path d="M34 50h12M40 44v12" />}
          {i === 1 && <path d="M104 50l4 4 8-9" />}
          {i === 2 && <path d="M35 44h10M35 50h10M35 56h6" transform="translate(140 0)" />}
        </g>
      ))}
      <circle className="pv-pulse" cx={165} cy={50} r={3.5} />
    </svg>
  );
}

/** Talent Growth: on a 9-box grid, one person moves to high performance and high potential. */
export function GrowthVisual({ className = "" }: VisualProps) {
  const x0 = 62;
  const y0 = 8;
  const s = 28;
  return (
    <svg {...svgProps} className={`hv ${className}`}>
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} className={i === 2 ? "gv-cell gv-target" : "gv-cell"} x={x0 + (i % 3) * s} y={y0 + Math.floor(i / 3) * s} width={s - 4} height={s - 4} rx={5} />
      ))}
      <path className="hv-path" pathLength={1} d={`M${x0 + 12} ${y0 + s + 12}C${x0 + 40} ${y0 + s + 6} ${x0 + 56} ${y0 + 18} ${x0 + 2 * s + 12} ${y0 + 12}`} />
      <g className="gv-mover" style={{ "--dx": `${-2 * s}px`, "--dy": `${s}px` } as CSSProperties}>
        <Person x={x0 + 2 * s + 12} y={y0 + 13} className="hv-selected" />
      </g>
    </svg>
  );
}

/** Retirement: the person leaves the structure and the record is closed and kept. */
export function RetirementVisual({ className = "" }: VisualProps) {
  return (
    <svg {...svgProps} className={`hv ${className}`}>
      <path className="pv-track" d="M40 28V50" />
      <Person x={40} y={18} className="hv-cand" />
      <circle className="hv-slot" cx={40} cy={63} r={11} />
      <g className="rv-leaver" style={{ "--dx": "-70px", "--dy": "0px" } as CSSProperties}>
        <Person x={110} y={64} className="hv-cand" />
      </g>
      <rect className="rv-record" x={140} y={30} width={56} height={44} rx={10} />
      <path className="rv-lines" d="M150 44h22M150 52h30M150 60h16" />
      <path className="hv-check" pathLength={1} d="M176 62l4 4 9-10" />
    </svg>
  );
}

/** Experience layer (Redwood & VBS): interface blocks assemble into one consistent layout. */
export function ExperienceVisual({ className = "" }: VisualProps) {
  const blocks = [
    { x: 24, y: 14, w: 172, h: 12, dx: 0, dy: -10 },
    { x: 24, y: 32, w: 44, h: 54, dx: -14, dy: 0 },
    { x: 76, y: 32, w: 56, h: 24, dx: 10, dy: 8 },
    { x: 140, y: 32, w: 56, h: 24, dx: 16, dy: -6 },
    { x: 76, y: 62, w: 120, h: 24, dx: 0, dy: 12 },
  ];
  return (
    <svg {...svgProps} className={`hv ${className}`}>
      <rect className="ev-frame" x={16} y={6} width={188} height={88} rx={12} />
      {blocks.map((b, i) => (
        <rect
          key={i}
          className="ev-block"
          x={b.x}
          y={b.y}
          width={b.w}
          height={b.h}
          rx={5}
          style={{ "--dx": `${b.dx}px`, "--dy": `${b.dy}px`, "--i": i } as CSSProperties}
        />
      ))}
    </svg>
  );
}

/** Data layer (HDL & BI): records load in and resolve into an abstract chart (no numbers). */
export function DataVisual({ className = "" }: VisualProps) {
  const bars = [30, 46, 38, 60, 52];
  return (
    <svg {...svgProps} className={`hv ${className}`}>
      {[24, 42, 60, 78].map((y, i) => (
        <path key={y} className="dv-row" d={`M14 ${y}h52`} style={{ "--i": i } as CSSProperties} />
      ))}
      <path className="hv-path" pathLength={1} d="M76 50H112" />
      <path className="pv-track" d="M106 44l6 6-6 6" />
      {bars.map((h, i) => (
        <rect key={i} className="dv-bar" x={124 + i * 18} y={86 - h} width={12} height={h} rx={3} style={{ "--i": i } as CSSProperties} />
      ))}
      <path className="pv-track" d="M120 87H210" />
    </svg>
  );
}

/** Stage id → visual. */
export const stageVisuals = {
  hire: HireVisual,
  "core-hr": CoreHrVisual,
  time: TimeVisual,
  payroll: PayrollVisual,
  growth: GrowthVisual,
  retirement: RetirementVisual,
} as const;
