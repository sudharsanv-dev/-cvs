/**
 * Byte-range responses for the hero videos (public/videos/**).
 *
 * Cloudflare Workers static assets answer every request with the whole file (200, no
 * Accept-Ranges), even when the browser asks for a byte range (checked on the deployed site,
 * 2026-12-02). Safari will not play a video served that way and other browsers cannot seek
 * in it, so wrangler.jsonc routes /videos/* through the Worker first (assets.run_worker_first)
 * and this turns the asset into a proper 206 partial response. The clips are small (under
 * 2 MB each), so slicing the file in memory is cheap.
 */

type AssetFetcher = { fetch(request: Request): Promise<Response> };

const SINGLE_RANGE = /^bytes=(\d*)-(\d*)$/;
const CACHE_CONTROL = "public, max-age=86400, stale-while-revalidate=604800";

export async function serveVideo(request: Request, assets: AssetFetcher): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  const range = request.headers.get("range");
  const forward = new Headers(request.headers);
  forward.delete("range");
  forward.delete("if-range");
  if (range) {
    // A range request needs the full file to slice from, never a 304.
    forward.delete("if-none-match");
    forward.delete("if-modified-since");
  }
  const asset = await assets.fetch(new Request(request.url, { method: "GET", headers: forward }));

  const headers = new Headers(asset.headers);
  headers.set("Accept-Ranges", "bytes");
  if (asset.ok) headers.set("Cache-Control", CACHE_CONTROL);
  else headers.delete("Cache-Control"); // public/_headers matches /videos/* too; never cache a 404 for a day.

  const ifRange = request.headers.get("if-range");
  const wanted = range && asset.status === 200 && (!ifRange || ifRange === asset.headers.get("etag"))
    ? SINGLE_RANGE.exec(range.trim())
    : null;
  if (!wanted || (wanted[1] === "" && wanted[2] === "")) {
    // No range, or one we don't slice (multiple ranges): the whole file, which RFC 9110 allows.
    return new Response(request.method === "HEAD" ? null : asset.body, { status: asset.status, headers });
  }

  const body = await asset.arrayBuffer();
  const size = body.byteLength;
  let start: number;
  let end: number;
  if (wanted[1] === "") {
    start = Math.max(0, size - Number(wanted[2])); // "bytes=-N": the last N bytes
    end = size - 1;
  } else {
    start = Number(wanted[1]);
    end = wanted[2] === "" ? size - 1 : Math.min(Number(wanted[2]), size - 1);
  }
  headers.delete("content-encoding");
  if (start >= size || start > end) {
    headers.set("Content-Range", `bytes */${size}`);
    headers.set("Content-Length", "0");
    return new Response(null, { status: 416, headers });
  }
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(request.method === "HEAD" ? null : body.slice(start, end + 1), { status: 206, headers });
}
