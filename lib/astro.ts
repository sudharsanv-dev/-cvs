/**
 * Sunrise, sunset, moonrise and moonset for the navbar astro clock. No dependencies: the
 * standard low-precision solar/lunar position formulas (accurate to a few minutes, enough
 * for a display clock), with rise/set found by scanning the local day in 10-minute steps.
 */

export type AstroZone = "india" | "qatar";

/** Fixed offsets: neither India (IST) nor Qatar (AST) uses daylight saving time. */
export const ZONES: Record<AstroZone, { timeZone: string; offsetMin: number; abbr: string; lat: number; lng: number }> = {
  india: { timeZone: "Asia/Kolkata", offsetMin: 330, abbr: "IST", lat: 13.0827, lng: 80.2707 }, // Chennai
  qatar: { timeZone: "Asia/Qatar", offsetMin: 180, abbr: "AST", lat: 25.2854, lng: 51.531 }, // Doha
};

const RAD = Math.PI / 180;
const DAY_MS = 86_400_000;
const OBLIQUITY = 23.4397 * RAD;

const daysSinceJ2000 = (ms: number) => ms / DAY_MS + 2440587.5 - 2451545;

function toEquatorial(lon: number, lat: number) {
  return {
    ra: Math.atan2(Math.sin(lon) * Math.cos(OBLIQUITY) - Math.tan(lat) * Math.sin(OBLIQUITY), Math.cos(lon)),
    dec: Math.asin(Math.sin(lat) * Math.cos(OBLIQUITY) + Math.cos(lat) * Math.sin(OBLIQUITY) * Math.sin(lon)),
  };
}

function sunCoords(d: number) {
  const m = (357.5291 + 0.98560028 * d) * RAD;
  const c = (1.9148 * Math.sin(m) + 0.02 * Math.sin(2 * m) + 0.0003 * Math.sin(3 * m)) * RAD;
  const lon = m + c + 102.9372 * RAD + Math.PI;
  return toEquatorial(lon, 0);
}

function moonCoords(d: number) {
  const l = (218.316 + 13.176396 * d) * RAD;
  const m = (134.963 + 13.064993 * d) * RAD;
  const f = (93.272 + 13.22935 * d) * RAD;
  return toEquatorial(l + 6.289 * RAD * Math.sin(m), 5.128 * RAD * Math.sin(f));
}

function altitude(ms: number, lat: number, lng: number, body: "sun" | "moon") {
  const d = daysSinceJ2000(ms);
  const { ra, dec } = body === "sun" ? sunCoords(d) : moonCoords(d);
  const sidereal = (280.16 + 360.9856235 * d) * RAD + lng * RAD;
  const h = sidereal - ra;
  const phi = lat * RAD;
  return Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(h)) / RAD;
}

/** First rise and set (ms, UTC) of a body during [start, start + 1 day), or null when it doesn't happen that day. */
function riseSet(start: number, lat: number, lng: number, body: "sun" | "moon") {
  // Apparent horizon: refraction + semi-diameter (sun), refraction + parallax − semi-diameter (moon).
  const h0 = body === "sun" ? -0.833 : 0.133;
  const f = (t: number) => altitude(t, lat, lng, body) - h0;
  const step = 10 * 60_000;
  let rise: number | null = null;
  let set: number | null = null;
  let t0 = start;
  let v0 = f(t0);
  for (let t1 = start + step; t1 <= start + DAY_MS; t1 += step) {
    const v1 = f(t1);
    if (Math.sign(v0) !== Math.sign(v1)) {
      // Refine the crossing by bisection (~10 s).
      let a = t0, b = t1, va = v0;
      for (let i = 0; i < 6; i++) {
        const mid = (a + b) / 2;
        const vm = f(mid);
        if (Math.sign(vm) === Math.sign(va)) { a = mid; va = vm; } else b = mid;
      }
      const at = (a + b) / 2;
      if (v0 < 0 && rise === null) rise = at;
      if (v0 > 0 && set === null) set = at;
    }
    t0 = t1;
    v0 = v1;
  }
  return { rise, set };
}

export type AstroDay = { sunrise: number | null; sunset: number | null; moonrise: number | null; moonset: number | null };

/** Events for the local calendar day (in that zone) containing `now`. */
export function astroDay(zone: AstroZone, now: number): AstroDay {
  const z = ZONES[zone];
  const local = now + z.offsetMin * 60_000;
  const start = Math.floor(local / DAY_MS) * DAY_MS - z.offsetMin * 60_000;
  const sun = riseSet(start, z.lat, z.lng, "sun");
  const moon = riseSet(start, z.lat, z.lng, "moon");
  return { sunrise: sun.rise, sunset: sun.set, moonrise: moon.rise, moonset: moon.set };
}

/** Fraction of the local day (0..1) at `ms` in the zone. */
export function dayFraction(zone: AstroZone, ms: number) {
  const local = ms + ZONES[zone].offsetMin * 60_000;
  return (((local % DAY_MS) + DAY_MS) % DAY_MS) / DAY_MS;
}
