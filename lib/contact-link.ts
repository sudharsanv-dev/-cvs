/**
 * Contact-form deep links. A service page sends visitors to /contact?service=<slug>&from=<path>;
 * the contact page pre-selects that service ("Interested in") and records the originating page.
 * Slugs are validated against the real service list; `from` must be a same-site path.
 */

// "/" followed by anything except a second "/" or "\" (which would make it protocol-relative, i.e. off-site).
const SAME_SITE_PATH = /^\/(?![/\\])\S{0,499}$/;

export function contactHref({ service, from }: { service?: string; from?: string } = {}): string {
  const params = new URLSearchParams();
  if (service) params.set("service", service);
  if (from) params.set("from", from);
  const query = params.toString();
  return query ? `/contact?${query}` : "/contact";
}

type SearchParams = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Reads ?service= and ?from= safely: unknown services and off-site paths are ignored. */
export function readContactParams(search: SearchParams, serviceSlugs: readonly string[]) {
  const service = first(search.service);
  const from = first(search.from);
  return {
    service: service && serviceSlugs.includes(service) ? service : undefined,
    from: from && SAME_SITE_PATH.test(from) ? from : undefined,
  };
}
