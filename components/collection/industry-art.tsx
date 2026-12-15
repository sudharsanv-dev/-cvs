/** Bespoke dark-navy vector artwork for industry slots awaiting standalone photography. */
export type IndustryArtId =
  | "real-estate"
  | "automotive"
  | "drilling"
  | "construction"
  | "science"
  | "manufacturing-detail";

export function IndustryArt({ id, className = "w-full h-full block" }: { id: IndustryArtId; className?: string }) {
  switch (id) {
    case "manufacturing-detail":
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="mfg-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#081321" />
              <stop offset="55%" stopColor="#0D1E34" />
              <stop offset="100%" stopColor="#1B1917" />
            </linearGradient>
            <radialGradient id="mfg-glow" cx=".56" cy=".42" r=".42">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity=".58" />
              <stop offset="55%" stopColor="#D97706" stopOpacity=".18" />
              <stop offset="100%" stopColor="#081321" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="mfg-steel" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#64748B" />
              <stop offset="50%" stopColor="#334155" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
            <linearGradient id="mfg-amber" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#mfg-bg)" />
          <g stroke="#1E3A5F" strokeOpacity=".32" strokeWidth="1">
            <path d="M90 0v290M190 0v290M290 0v290M510 0v290M0 95h640M0 190h640" />
          </g>
          <rect width="640" height="360" fill="url(#mfg-glow)" />
          {/* Conveyor rail perspective */}
          <path d="M110 335L350 220L640 220L640 335Z" fill="#0A1526" stroke="#334155" strokeWidth="1.5" />
          <path d="M120 320L355 210M185 335L420 220M265 335L495 220" stroke="#F59E0B" strokeOpacity=".42" strokeWidth="2" />
          {/* Machined cylindrical workpieces along line */}
          <ellipse cx="485" cy="212" rx="40" ry="12" fill="#1E293B" stroke="#64748B" />
          <ellipse cx="420" cy="242" rx="46" ry="14" fill="#1E293B" stroke="#94A3B8" strokeOpacity=".6" />
          <rect x="270" y="250" width="106" height="32" rx="4" fill="url(#mfg-steel)" stroke="#94A3B8" strokeOpacity=".5" />
          <ellipse cx="323" cy="250" rx="42" ry="12" fill="#475569" stroke="#FDE68A" strokeOpacity=".65" strokeWidth="1.5" />
          <ellipse cx="323" cy="250" rx="22" ry="6" fill="#0F172A" stroke="#F59E0B" strokeOpacity=".75" />
          {/* Vertical CNC spindle head with warm light ring */}
          <rect x="275" y="0" width="96" height="92" fill="url(#mfg-steel)" stroke="#475569" strokeWidth="1.5" />
          <rect x="292" y="92" width="62" height="34" rx="4" fill="#1E293B" stroke="#94A3B8" strokeOpacity=".45" />
          <rect x="292" y="126" width="62" height="10" rx="3" fill="url(#mfg-amber)" />
          <path d="M312 136h22l-5 56h-12Z" fill="#CBD5E1" />
          <line x1="323" y1="192" x2="323" y2="236" stroke="#FDE68A" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="323" cy="242" r="9" fill="#FDE68A" fillOpacity=".7" />
          {/* Warm bokeh ceiling lamps */}
          <ellipse cx="560" cy="84" rx="26" ry="9" fill="#F59E0B" fillOpacity=".35" />
          <ellipse cx="595" cy="112" rx="20" ry="7" fill="#F59E0B" fillOpacity=".26" />
        </svg>
      );

    case "automotive":
      return (
        <svg viewBox="0 0 480 220" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="auto-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#081321" />
              <stop offset="100%" stopColor="#0F2642" />
            </linearGradient>
            <linearGradient id="auto-arm" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <rect width="480" height="220" fill="url(#auto-bg)" />
          <path d="M0 175h480" stroke="#38BDF8" strokeOpacity=".28" strokeWidth="2" />
          {/* Background assembly gantry */}
          <path d="M180 12h250M210 12v145M315 12v145M410 12v145" stroke="#1E3A5F" strokeWidth="2" />
          {/* Robotic welding arms */}
          <path d="M235 170V108l35-32 28 18" fill="none" stroke="url(#auto-arm)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M405 170V100l-34-26-22 18" fill="none" stroke="url(#auto-arm)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          {/* Sleek brushed metallic unibody car frame on yellow cradle */}
          <path
            d="M172 152h226l14-24-22-18-52-30h-86l-46 30-26 10-10 20Z"
            fill="#1E344D"
            stroke="#93C5FD"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M225 110l32-22h68l38 22Z" fill="#0B192E" stroke="#60A5FA" strokeWidth="1.4" />
          <circle cx="222" cy="152" r="19" fill="#081321" stroke="#60A5FA" strokeOpacity=".6" strokeWidth="2" />
          <circle cx="354" cy="152" r="19" fill="#081321" stroke="#60A5FA" strokeOpacity=".6" strokeWidth="2" />
          <rect x="200" y="168" width="176" height="10" rx="3" fill="#D97706" fillOpacity=".75" />
          <circle cx="298" cy="92" r="5" fill="#FDE68A" />
        </svg>
      );

    case "drilling":
      return (
        <svg viewBox="0 0 480 220" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="drl-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#081321" />
              <stop offset="100%" stopColor="#12233B" />
            </linearGradient>
            <radialGradient id="drl-spark" cx=".63" cy=".7" r=".28">
              <stop offset="0%" stopColor="#FDE68A" stopOpacity=".85" />
              <stop offset="45%" stopColor="#F59E0B" stopOpacity=".35" />
              <stop offset="100%" stopColor="#081321" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="480" height="220" fill="url(#drl-bg)" />
          <rect width="480" height="220" fill="url(#drl-spark)" />
          {/* Industrial chuck head */}
          <rect x="255" y="0" width="94" height="54" fill="#334155" stroke="#64748B" />
          <rect x="272" y="54" width="60" height="28" rx="4" fill="#1E293B" stroke="#94A3B8" strokeOpacity=".6" />
          {/* Helical CNC drill bit */}
          <rect x="295" y="82" width="14" height="72" fill="#94A3B8" />
          <path d="M295 92l14 10M295 110l14 10M295 128l14 10" stroke="#0F172A" strokeWidth="3" />
          {/* Steel metal workpiece */}
          <path d="M180 156h250l18 46H165Z" fill="#1E293B" stroke="#60A5FA" strokeOpacity=".35" strokeWidth="1.5" />
          <ellipse cx="302" cy="156" rx="34" ry="7" fill="#081321" stroke="#F59E0B" strokeOpacity=".75" strokeWidth="1.5" />
          {/* Fine spark trajectories */}
          <g stroke="#FDE68A" strokeLinecap="round" opacity=".9">
            <path d="M302 154l-38-18M302 154l-52 2M302 154l44-20M302 154l58-4" strokeWidth="1.5" />
            <circle cx="242" cy="134" r="1.8" fill="#FDE68A" />
            <circle cx="358" cy="130" r="1.8" fill="#FDE68A" />
            <circle cx="232" cy="160" r="1.4" fill="#F59E0B" />
          </g>
        </svg>
      );

    case "construction":
      return (
        <svg viewBox="0 0 480 220" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="con-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#081321" />
              <stop offset="70%" stopColor="#162A47" />
              <stop offset="100%" stopColor="#3B2A1E" />
            </linearGradient>
          </defs>
          <rect width="480" height="220" fill="url(#con-sky)" />
          {/* Unfinished multi-story steel-and-concrete building frame */}
          <g fill="none" stroke="#93C5FD" strokeOpacity=".55" strokeWidth="2">
            <rect x="215" y="102" width="160" height="98" fill="#0A182D" fillOpacity=".82" />
            <path d="M215 126h160M215 150h160M215 174h160M255 102v98M295 102v98M335 102v98" />
          </g>
          {/* Steel columns jutting from top deck */}
          <g stroke="#FDE68A" strokeOpacity=".6" strokeWidth="2">
            <path d="M225 84v18M265 88v14M305 84v18M345 86v16" />
          </g>
          {/* Tall tower crane */}
          <g stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round">
            <path d="M398 200V34" strokeWidth="4" />
            <path d="M210 42l225-6" strokeWidth="3.5" />
            <path d="M398 16L220 42M398 16l34 20" strokeWidth="1.5" strokeOpacity=".75" />
            <line x1="275" y1="41" x2="275" y2="92" stroke="#FDE68A" strokeWidth="1.5" />
            <rect x="415" y="42" width="22" height="10" fill="#B45309" stroke="none" />
          </g>
        </svg>
      );

    case "science":
      return (
        <svg viewBox="0 0 480 220" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true" focusable="false">
          <defs>
            <radialGradient id="sci-dish" cx=".56" cy=".76" r=".26">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity=".85" />
              <stop offset="55%" stopColor="#0284C7" stopOpacity=".28" />
              <stop offset="100%" stopColor="#081321" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="480" height="220" fill="#081321" />
          <rect width="480" height="220" fill="url(#sci-dish)" />
          {/* Background laboratory flask */}
          <path d="M180 180l18-52V98h16v30l18 52Z" fill="#0E294B" fillOpacity=".6" stroke="#38BDF8" strokeOpacity=".35" strokeWidth="1.5" />
          {/* Precision Microscope silhouette */}
          <path d="M325 186H245l12-16h62l20-62c4-22-8-46-28-56" fill="none" stroke="#94A3B8" strokeWidth="10" strokeLinecap="round" />
          <rect x="292" y="20" width="24" height="58" rx="4" transform="rotate(24 304 49)" fill="#1E293B" stroke="#CBD5E1" strokeOpacity=".7" strokeWidth="1.8" />
          <rect x="275" y="74" width="16" height="32" rx="2" transform="rotate(24 283 90)" fill="#334155" stroke="#60A5FA" strokeOpacity=".6" />
          {/* Illuminated glowing petri dish stage */}
          <rect x="230" y="138" width="90" height="8" rx="2" fill="#1E293B" stroke="#60A5FA" strokeOpacity=".5" />
          <ellipse cx="275" cy="136" rx="34" ry="7" fill="#38BDF8" fillOpacity=".45" stroke="#7DD3FC" strokeWidth="1.5" />
        </svg>
      );

    case "real-estate":
      return (
        <svg viewBox="0 0 480 220" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="re-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#081321" />
              <stop offset="100%" stopColor="#0F2138" />
            </linearGradient>
          </defs>
          <rect width="480" height="220" fill="url(#re-bg)" />
          {/* Ground architectural plaza */}
          <path d="M140 190L325 160L470 185L305 215Z" fill="#0B192E" stroke="#38BDF8" strokeOpacity=".28" />
          {/* Modern residential/commercial towers */}
          <rect x="200" y="68" width="66" height="114" rx="2" fill="#132946" stroke="#60A5FA" strokeOpacity=".55" />
          <rect x="280" y="44" width="84" height="140" rx="2" fill="#173254" stroke="#93C5FD" strokeOpacity=".65" />
          <rect x="372" y="88" width="62" height="96" rx="2" fill="#102540" stroke="#60A5FA" strokeOpacity=".45" />
          {/* Warm lit apartment windows */}
          <g fill="#FDE68A" fillOpacity=".75">
            <rect x="212" y="84" width="18" height="7" rx="1" />
            <rect x="236" y="84" width="18" height="7" rx="1" />
            <rect x="212" y="102" width="18" height="7" rx="1" />
            <rect x="236" y="120" width="18" height="7" rx="1" />
            <rect x="294" y="62" width="24" height="8" rx="1" />
            <rect x="326" y="62" width="24" height="8" rx="1" />
            <rect x="294" y="82" width="24" height="8" rx="1" />
            <rect x="326" y="102" width="24" height="8" rx="1" />
            <rect x="294" y="122" width="24" height="8" rx="1" />
            <rect x="384" y="104" width="16" height="7" rx="1" />
            <rect x="406" y="122" width="16" height="7" rx="1" />
          </g>
          {/* Minimal trees along boulevard */}
          <g fill="#065F46" stroke="#34D399" strokeOpacity=".4">
            <circle cx="192" cy="182" r="9" />
            <circle cx="242" cy="188" r="10" />
            <circle cx="352" cy="184" r="9" />
          </g>
        </svg>
      );
  }
}
