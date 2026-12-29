import site from "../worker.mjs";

const robotsPolicy = "User-agent: *\nDisallow: /\n";

const removeMetadata = {
  element(tag) { tag.remove(); },
};

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    let response;
    if (pathname === "/sitemap.xml") {
      response = new Response(null, { status: 404 });
    } else if (pathname === "/robots.txt") {
      response = new Response(request.method === "HEAD" ? null : robotsPolicy, {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    } else {
      response = await site.fetch(request, env);
    }

    const headers = new Headers(response.headers);
    headers.set("X-Robots-Tag", "noindex, nofollow");
    headers.set("Cache-Control", "private, no-store, no-transform");
    const protectedResponse = new Response(response.body, { status: response.status, headers });
    if (!response.body || !headers.get("Content-Type")?.startsWith("text/html")) {
      return protectedResponse;
    }
    return new HTMLRewriter()
      .on('meta[name="robots"]', {
        element(tag) { tag.setAttribute("content", "noindex, nofollow"); },
      })
      .on('link[rel~="canonical"]', removeMetadata)
      .on('script[type="application/ld+json"]', removeMetadata)
      .on('meta[property="og:url"]', removeMetadata)
      .on('meta[property^="og:image"]', removeMetadata)
      .on('meta[name^="twitter:image"]', removeMetadata)
      .on('meta[name="twitter:card"]', removeMetadata)
      .transform(protectedResponse);
  },
};
