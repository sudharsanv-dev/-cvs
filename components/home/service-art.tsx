import type { home } from "@/content/site";

type Miniature = (typeof home.serviceCards.cards)[number]["miniature"];

/** Shared lighting and perspective keep all four illustrations on the same visual plane. */
export function ServiceArt({ kind }: { kind: Miniature }) {
  const id = (name: string) => `hcm-${kind}-${name}`;
  const paint = (name: string) => `url(#${id(name)})`;
  const avatar = (x: number, y: number, scale: number) => (
    <g transform={`translate(${x} ${y}) scale(${scale})`} fill={paint("ice")} stroke="#bcf0ff" strokeWidth=".7">
      <circle cy="-10" r="11" />
      <path d="M-21 21v-3C-21 0 21 0 21 18v3q0 3-3 3h-36q-3 0-3-3Z" />
    </g>
  );
  return (
    <svg viewBox="0 0 320 180" className="hcm-art" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id("glass")} x2=".72" y2="1">
          <stop stopColor="#4dc8ff" stopOpacity=".72" />
          <stop offset=".37" stopColor="#1565bf" stopOpacity=".9" />
          <stop offset="1" stopColor="#051f53" stopOpacity=".92" />
        </linearGradient>
        <linearGradient id={id("edge")} x2="1" y2=".65">
          <stop stopColor="#1583ff" /><stop offset=".3" stopColor="#ddfcff" />
          <stop offset=".62" stopColor="#54bfff" /><stop offset="1" stopColor="#1364cd" />
        </linearGradient>
        <linearGradient id={id("ice")} x2=".25" y2="1">
          <stop stopColor="#fff" /><stop offset=".43" stopColor="#99ecff" /><stop offset="1" stopColor="#28a1ff" />
        </linearGradient>
        <linearGradient id={id("metal")}>
          <stop stopColor="#176ac1" /><stop offset=".12" stopColor="#9feaff" />
          <stop offset=".24" stopColor="#368fe3" /><stop offset=".54" stopColor="#084293" />
          <stop offset=".83" stopColor="#061e53" /><stop offset="1" stopColor="#3bbaff" />
        </linearGradient>
        <radialGradient id={id("light")}>
          <stop stopColor="#3fbaff" stopOpacity=".65" /><stop offset="1" stopColor="#0076ed" stopOpacity="0" />
        </radialGradient>
        <pattern id={id("grid")} width="60" height="24" patternUnits="userSpaceOnUse">
          <path d="M0 12 30 0 60 12 30 24Z" fill="none" stroke="#57bdff" strokeOpacity=".14" strokeWidth=".65"/>
        </pattern>
        <linearGradient id={id("fade")} x2="0" y2="1">
          <stop stopColor="white" stopOpacity="0"/><stop offset=".64" stopColor="white"/><stop offset="1" stopColor="white" stopOpacity="0"/>
        </linearGradient>
        <mask id={id("floor")}><rect width="320" height="180" fill={paint("fade")} /></mask>
      </defs>
      <rect width="320" height="180" mask={paint("floor")} fill={paint("grid")} />
      <ellipse cx="160" cy="133" rx="144" ry="37" fill={paint("light")} />
      <g stroke="#58bfff" strokeWidth=".75" fill="none" opacity=".68">
        <path d="M0 82h47l32 31h29M320 58h-39l-42 42h-31M14 144h42l19-19h35M320 133h-52l-15-15h-41" />
        <circle cx="47" cy="82" r="2.5" fill="#86e6ff"/><circle cx="268" cy="133" r="2.5" fill="#86e6ff"/>
      </g>
      <g className="hcm-subject" strokeLinejoin="round">
        {kind === "panels" && <>
          {[-1, 1].map(side => (
            <g key={side} transform={`translate(${160 + side * 61} 84) skewY(${side * -12})`}>
              <rect x="-30" y="-36" width="60" height="76" rx="9" fill={paint("glass")} stroke={paint("edge")} />
              {avatar(0,-5,.67)}
              <path d="M-14 23h28" stroke="#6fcaff" strokeWidth="2" strokeLinecap="round"/>
            </g>
          ))}
          <rect x="117" y="32" width="86" height="106" rx="14" fill={paint("metal")} stroke="#159fff"/>
          <rect x="117" y="29" width="86" height="105" rx="14" fill={paint("glass")} stroke={paint("edge")} strokeWidth="1.6"/>
          <path d="M120 81V44q0-12 12-12h60Z" fill="white" opacity=".1"/>
          {avatar(160,74,1.1)}
          <path d="M143 114h34m-27 7h20" stroke="#8cdeff" strokeWidth="2.5" strokeLinecap="round" />
        </>}
        {kind === "cubes" && <>
          <g transform="translate(76 38) skewY(-5)">
            <rect width="118" height="105" rx="13" fill={paint("glass")} stroke={paint("edge")} strokeWidth="1.4" />
            {[22,52,82].map(y => <g key={y}>
              <circle cx="23" cy={y} r="12" fill="#063973" stroke="#529cdd"/>
              {avatar(23,y,.34)}
              <path d={`M45 ${y-3}h45m-45 7h29`} stroke="#a8e0ff" strokeWidth="3" strokeLinecap="round"/>
            </g>)}
          </g>
          <path d="M210 103l34 33" stroke="#8bdaff" strokeWidth="14" strokeLinecap="round"/>
          <path d="M210 105l32 32" stroke={paint("glass")} strokeWidth="10" strokeLinecap="round"/>
          <circle cx="181" cy="75" r="44" fill="#052352" stroke={paint("metal")} strokeWidth="8"/>
          <circle cx="181" cy="73" r="44" fill={paint("glass")} stroke={paint("edge")} strokeWidth="3"/>
          {avatar(181,71,1.12)}
          <path d="M145 67a37 37 0 0 1 34-31" fill="none" stroke="white" strokeOpacity=".7" strokeWidth="2" strokeLinecap="round"/>
          <circle cx="213" cy="105" r="14" fill="#0074e6" stroke="#adf5ff"/>
          <path d="m206 105 5 5 9-10" stroke="white" strokeWidth="3" fill="none" strokeLinecap="round"/>
        </>}
        {kind === "coins" && <>
          {[[105,118,5],[206,119,9],[151,139,7]].map(([x,y,count]) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              {Array.from({ length: count }, (_,i) => (
                <g key={i} transform={`translate(0 ${-i*9})`}>
                  <path d="M-37-9v9a37 11 0 0 0 74 0v-9" stroke="#52baff" strokeWidth=".8" fill={paint("metal")} />
                  <ellipse cy="-9" rx="37" ry="11" fill={paint("ice")} stroke="#dbfaff" strokeWidth="1" />
                </g>
              ))}
              <ellipse cy={-count*9} rx="30" ry="8" fill={paint("glass")} stroke="#8cdaff"/>
              <path d={`M-8 ${-count*9}l8-4 8 4-8 4Z`} fill="#cef6ff"/>
            </g>
          ))}
        </>}
        {kind === "bars" && <>
          {[28,47,65,96].map((height,i) => (
            <g key={i} transform={`translate(${75+i*43} ${138-i*3})`}>
              <path d={`M0 0v-${height}l22 6v${height}Z`} fill={paint("glass")} stroke={paint("edge")}/>
              <path d={`M22 6v-${height}l14-6v${height}Z`} fill="#08468d" stroke="#479ded"/>
              <path d={`M0 -${height}l14-6 22 6-14 6Z`} fill={paint("ice")} stroke="#cdf9ff"/>
            </g>
          ))}
          <path d="m67 91 40-32 33 4 47-42m-17 1 17-1-1 17" stroke={paint("ice")} strokeWidth="3" strokeLinecap="round" fill="none"/>
          <circle cx="107" cy="59" r="4" fill="white"/><circle cx="140" cy="63" r="4" fill="white"/>
        </>}
      </g>
    </svg>
  );
}
