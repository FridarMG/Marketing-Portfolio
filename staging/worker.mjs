import site from "../worker.mjs";

const robotsPolicy = "User-agent: *\nDisallow: /\n";

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const response = pathname === "/robots.txt"
      ? new Response(request.method === "HEAD" ? null : robotsPolicy, {
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        })
      : await site.fetch(request, env);

    const headers = new Headers(response.headers);
    headers.set("X-Robots-Tag", "noindex, nofollow");
    const versionedFont = response.ok && /^\/assets\/fonts\/montserrat-[a-f0-9]{12}\.woff2$/.test(pathname);
    const versionedCss = response.ok && /^\/assets\/css\/[\w-]+-[a-f0-9]{12}\.css$/.test(pathname)
      && headers.get("Content-Type")?.startsWith("text/css");
    headers.set("Cache-Control", versionedFont || versionedCss
      ? "private, max-age=31536000, immutable, no-transform"
      : "private, no-store, no-transform");
    // Allow negotiated compression for the immutable SVG.
    if (response.ok && /^\/assets\/icons-[a-f0-9]{12}\.svg$/.test(pathname)
        && headers.get("Content-Type")?.startsWith("image/svg+xml")) {
      headers.set("Cache-Control", "private, max-age=31536000, immutable");
    }
    const protectedResponse = new Response(response.body, { status: response.status, headers });
    if (!response.body || !headers.get("Content-Type")?.startsWith("text/html")) {
      return protectedResponse;
    }
    return new HTMLRewriter()
      .on('meta[name="robots"]', {
        element(tag) { tag.setAttribute("content", "noindex, nofollow"); },
      })
      .transform(protectedResponse);
  },
};
