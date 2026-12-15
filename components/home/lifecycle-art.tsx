/** The six selectable stages surround the employee. Coordinates match the stage buttons. */
export function LifecycleArt({ active }: { active: number }) {
  const points = [[300, 55], [504, 153], [504, 347], [300, 445], [96, 347], [96, 153]];
  return (
    <svg className="journey-orbit" viewBox="0 0 600 500" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="employee-aura">
          <stop stopColor="#1378e5" stopOpacity=".52" />
          <stop offset="1" stopColor="#0078ef" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="employee-glass" cx=".31" cy=".2" r=".88">
          <stop stopColor="#e7fcff" />
          <stop offset=".2" stopColor="#72d8ff" />
          <stop offset=".53" stopColor="#2182e4" />
          <stop offset=".86" stopColor="#063981" />
          <stop offset="1" stopColor="#40c5ff" />
        </radialGradient>
        <linearGradient id="employee-rim" x2=".75" y2="1">
          <stop stopColor="#1376e3" /><stop offset=".32" stopColor="#c9faff" />
          <stop offset=".63" stopColor="#288ae8" /><stop offset="1" stopColor="#74f0ff" />
        </linearGradient>
        <linearGradient id="employee-base">
          <stop stopColor="#1473cd" /><stop offset=".14" stopColor="#66d9ff" />
          <stop offset=".33" stopColor="#083b8a" /><stop offset=".67" stopColor="#051e49" />
          <stop offset=".92" stopColor="#398ae9" /><stop offset="1" stopColor="#95eaff" />
        </linearGradient>
      </defs>
      <ellipse cx="300" cy="250" rx="271" ry="245" fill="url(#employee-aura)" />
      <g fill="none" stroke="#53baff">
        <ellipse cx="300" cy="250" rx="236" ry="195" strokeOpacity=".42" strokeWidth="1.6"/>
        <ellipse cx="300" cy="250" rx="252" ry="208" strokeOpacity=".36" strokeDasharray="2 8" />
        <circle cx="300" cy="250" r="110" strokeOpacity=".26" />
        <circle cx="300" cy="250" r="102" strokeOpacity=".55" strokeDasharray="1 6" strokeWidth="2" />
        {points.map(([x,y], i) => (
          <g key={i} className="journey-spoke" opacity={i === active ? 1 : .23}>
            <path d={`M300 250L${x} ${y}`} strokeWidth={i === active ? 3 : 1.4} />
            <circle cx={300 + (x - 300) * .63} cy={250 + (y - 250) * .63}
              r={i === active ? 5 : 3} fill="#cffaff" />
          </g>
        ))}
      </g>
      <circle cx="300" cy="250" r="92" fill="#08254b" stroke="url(#employee-rim)" strokeWidth="2" />
      <circle cx="300" cy="250" r="91" fill="url(#employee-aura)" />
      <path d="M222 297v8a78 21 0 0 0 156 0v-8" fill="url(#employee-base)" stroke="#40aaff"/>
      <ellipse cx="300" cy="297" rx="78" ry="21" fill="#063778" stroke="url(#employee-rim)" strokeWidth="2"/>
      <ellipse cx="300" cy="297" rx="65" ry="15" fill="url(#employee-aura)" stroke="#7ceaff"/>
      <g stroke="url(#employee-rim)" strokeWidth="2" fill="url(#employee-glass)">
        <path d="M246 291v-9q0-38 54-38t54 38v9c0 17-108 17-108 0Z"/>
        <circle cx="300" cy="208" r="29"/>
      </g>
      <path d="m276 249 24 36 24-36q-24-9-48 0" fill="#082855"/>
      <path d="m292 248 8 9 8-9-8-2Zm8 8-5 20 5 8 5-8Z" fill="#89eaff"/>
      <path d="M279 201a23 23 0 0 1 17-15m-42 94q1-15 14-22" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" opacity=".65"/>
    </svg>
  );
}

export function StageIcon({ id }: { id: string }) {
  const paths: Record<string, string> = {
    hire: "M14 20v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M18 8v8m-4-4h8",
    "core-hr": "M9 3h6v5H9z M12 8v4m-7 4v-4h14v4M2 16h6v5H2zM16 16h6v5h-6z",
    time: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
    payroll: "M3 7V5q0-2 2-2h13v4M3 7h16q2 0 2 2v10q0 2-2 2H5q-2 0-2-2ZM21 12h-5a2 2 0 0 0 0 4h5",
    growth: "M3 20h18M5 16v-3m6 3V9m6 7v-5M3 9l7-6 5 4 6-5m-5 0h5v5",
    retirement: "M6 22V3m0 1c5-5 8 4 15 0v10c-7 4-10-5-15 0M2 22h8",
  };
  return <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[id]} /></svg>;
}
