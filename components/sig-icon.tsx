const PATHS: Record<string, React.ReactNode> = {
  people: <><circle cx="12" cy="7.5" r="2.5" /><path d="M7.5 18a4.5 4.5 0 0 1 9 0" /><circle cx="5.5" cy="10" r="2" /><path d="M2.5 18a3.5 3.5 0 0 1 4-3.3" /><circle cx="18.5" cy="10" r="2" /><path d="M17.5 14.7a3.5 3.5 0 0 1 4 3.3" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.6 2.7 4 5.8 4 9s-1.4 6.3-4 9c-2.6-2.7-4-5.8-4-9s1.4-6.3 4-9Z" /></>,
  layers: <><path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" /><path d="m3 12 9 4.5 9-4.5" /><path d="m3 16.5 9 4.5 9-4.5" /></>,
  calendar: <><rect x="3.5" y="4.5" width="17" height="16" rx="2.5" /><path d="M8 2.5v4M16 2.5v4M3.5 9.5h17M8 13h2M12 13h2M16 13h.5M8 16.5h2M12 16.5h2" /></>,
  chart: <><path d="M3.5 20.5h17" /><path d="M6 17v-3M10 17v-6M14 17v-4.5M18 17V8" /><path d="m5 11 4.5-4 4 2.5L20 4" /><path d="M16.5 4H20v3.5" /></>,
  grid: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.2" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2" /></>,
  coins: <><ellipse cx="12" cy="6" rx="7" ry="2.6" /><path d="M5 6v4c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6" /><path d="M5 10v4c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-4" /><path d="M5 14v4c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-4" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5" /><circle cx="12" cy="12" r="7" /></>,
  factory: <><path d="M3 20.5V10l5 3V10l5 3V5.5h4.5V20.5Z" /><path d="M3 20.5h18v-15h-3.5" /><path d="M7 17h2M11.5 17h2M16 17h2" /></>,
  ship: <><path d="M3 15.5 5 20h14l2-4.5Z" /><path d="M5.5 15.5V11h13v4.5" /><path d="M8 11V7.5h4V11M14 11V5h3v6" /><path d="M2.5 21.5c1.6 0 1.6-.9 3.2-.9s1.6.9 3.2.9 1.6-.9 3.1-.9 1.6.9 3.2.9 1.6-.9 3.2-.9 1.6.9 3.1.9" /></>,
  code: <><path d="m8.5 7.5-5 4.5 5 4.5M15.5 7.5l5 4.5-5 4.5M13.5 4.5l-3 15" /></>,
  person: <><circle cx="12" cy="8" r="3.8" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></>,
  pin: <><path d="M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21Z" /><circle cx="12" cy="9.8" r="2.4" /></>,
  doc: <><path d="M6.5 3.5h7.5l4 4v13h-11.5Z" /><path d="M14 3.5v4h4M9 11.5h6M9 14.5h6M9 17.5h4" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.4-4.4" /></>,
  handshake: <><path d="m2.5 11.5 4-4 3 1.5 2.5-1.5 2.5 1.5 3-1.5 4 4" /><path d="m6.5 13.5 4.5 4.2a1.6 1.6 0 0 0 2.2 0l4.3-4.2" /><path d="m9.5 15.8 1.6-1.5M11.8 17.6l1.5-1.4M12 9 9 12a1.4 1.4 0 0 0 2 2l2.5-2.3" /></>,
  rocket: <><path d="M14.5 4.5c3-1.5 5-1 5-1s.5 2-1 5l-6.5 6.5-4-4Z" /><path d="m8 11-3 .5-2 2 4 1M13 16l-.5 3-2 2-1-4" /><circle cx="15" cy="9" r="1.3" /><path d="M5.5 18.5c.5-1.5 1.5-2.5 3-3" /></>,
  briefcase: <><rect x="3.5" y="7.5" width="17" height="12" rx="2" /><path d="M9 7.5V5.5h6v2M3.5 12.5h17" /></>,
  mail: <><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="m4 7.5 8 6 8-6" /></>,
  phone: <><path d="M5 3.5h3.5l1.5 4.5-2.2 1.4a11 11 0 0 0 4.8 4.8l1.4-2.2 4.5 1.5V17a2.5 2.5 0 0 1-2.5 2.5C10 19.5 4.5 14 4.5 7.9A2.5 2.5 0 0 1 5 3.5Z" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  chat: <><path d="M4 5.5h16v10.5H9.5L5 20v-4H4Z" /><path d="M8.5 10.8h.01M12 10.8h.01M15.5 10.8h.01" strokeWidth="2.4" /></>,
  target: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.6" /><path d="m12 12 7-7M16.5 3.5 19 5l1.5 2.5L18 9.5" /></>,
  diamond: <><path d="M7 4h10l4 5-9 11L3 9Z" /><path d="M3 9h18M9.5 4 8 9l4 11 4-11-1.5-5" /></>,
  bolt: <><path d="M13 2.5 5 13.5h6l-1 8 8-11h-6Z" /></>,
  sprout: <><path d="M12 21v-9" /><path d="M12 12c0-4 3-6.5 7.5-6.5 0 4.2-3 6.5-7.5 6.5ZM12 14.5C12 11 9.5 9 5 9c0 3.5 2.6 5.5 7 5.5Z" /></>,
  cloud: <><path d="M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.5 1.6 3.8 3.8 0 0 1-.4 7.4Z" /></>,
  shield: <><path d="M12 3 4.5 6v6c0 4.8 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.7 7.5-9.5V6Z" /><path d="m9 12 2 2 4-4" /></>,
  rig: <><path d="M12 2.5 7.5 15.5h9L12 2.5Z" /><path d="M9.6 9.5h4.8M8.6 12.5h6.8" /><path d="M4 15.5h16v2H4Z" /><path d="M6 17.5v3.5M18 17.5v3.5M12 17.5v3.5" /></>,
};

/** Outline icons (24px grid, currentColor) shared by the Signature Blue pages. */
export function SigIcon({ name, className = "" }: { name: string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {PATHS[name] ?? PATHS.layers}
    </svg>
  );
}
