/**
 * "Ask Cloud Vantage" assistant icon: a friendly, professional AI robot head with a metallic
 * blue shell, dark navy visor and cyan eyes. Animated in CSS (globals.css): gentle float,
 * breathing glow, natural blinks, a hover tilt and a quick "wake" when the chat opens. All
 * motion stops under reduced motion or the site's motion pause. Decorative (aria-hidden).
 */
export function RobotIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={`robot-icon ${className}`} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="cvs-robot-shell" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" className="robot-shell-a" />
          <stop offset="1" className="robot-shell-b" />
        </linearGradient>
      </defs>
      {/* antenna */}
      <line x1="16" y1="3.5" x2="16" y2="7" className="robot-antenna" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="16" cy="3" r="1.6" className="robot-tip" />
      {/* side pods */}
      <rect x="2.6" y="13" width="3" height="7" rx="1.5" className="robot-ear" />
      <rect x="26.4" y="13" width="3" height="7" rx="1.5" className="robot-ear" />
      {/* neck */}
      <rect x="12.5" y="25" width="7" height="3.5" rx="1.2" className="robot-neck" />
      {/* head shell */}
      <rect x="5" y="7" width="22" height="19" rx="8" fill="url(#cvs-robot-shell)" />
      {/* visor */}
      <rect x="8" y="11.5" width="16" height="10" rx="5" className="robot-visor" />
      {/* eyes (blink together) */}
      <g className="robot-eyes">
        <circle cx="12.6" cy="16.5" r="2.1" className="robot-eye" />
        <circle cx="19.4" cy="16.5" r="2.1" className="robot-eye" />
      </g>
    </svg>
  );
}

export default RobotIcon;
