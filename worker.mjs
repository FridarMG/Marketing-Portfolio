const services = new Set([
  "Content development", "Strategic marketing consulting",
  "Strategy and implementation", "Standalone project", "Help me decide",
]);

function reply(status, data = {}) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

function validate(data) {
  const { name, email, website, service, challenge, token } = data;
  if (![name, email, website, service, challenge, token].every(v => typeof v === "string")) return false;
  if (!name.trim() || name.length > 100 || email.length > 254 || website.length > 500 ||
      /[\r\n\0]/.test(name + email + website) || !services.has(service) ||
      challenge.length > 3000 || !token || token.length > 2048 ||
      !/^[a-z0-9_+.'%-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)) return false;
  try {
    const url = new URL(/^https?:\/\//i.test(website) ? website : 'https://' + website);
    return !/\s/.test(website) && url.hostname.includes(".") && !url.username && !url.password;
  } catch {
    return false;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/enquiry") return env.ASSETS.fetch(request);
    if (!env.TURNSTILE_SITE_KEY || !env.TURNSTILE_SECRET || !env.ENQUIRY_TO || !env.EMAIL) return reply(503);
    if (request.method === "GET") return reply(200, { sitekey: env.TURNSTILE_SITE_KEY });
    if (request.method !== "POST") return reply(405);
    if (request.headers.get("Origin") !== url.origin) return reply(403);
    if (request.headers.get("Content-Type")?.split(";")[0] !== "application/json") return reply(415);
    const length = Number(request.headers.get("Content-Length"));
    if (!length || length > 32768) return reply(413);
    const data = await request.json().catch(() => null);
    if (!data || !validate(data)) return reply(400);

    try {
      const check = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: data.token }),
        signal: AbortSignal.timeout(10000),
      });
      if (!check.ok) return reply(503);
      const result = await check.json();
      if (!result.success || result.hostname !== url.hostname || result.action !== "enquiry") return reply(403);

      const { name, email, website, service, challenge } = data;
      const prefix = url.hostname === "fridargichuki.com" ? "" : "[Staging] ";
      await env.EMAIL.send({
        from: "enquiries@fridargichuki.com",
        to: env.ENQUIRY_TO,
        replyTo: email,
        subject: prefix + "New website enquiry · " + service,
        text: [
          "Name: " + name, "Work email: " + email, "Website: " + website,
          "Service: " + service, "", "Marketing challenge:", challenge.trim() || "Not provided",
        ].join("\n"),
      });
      return reply(200, { sent: true });
    } catch {
      return reply(503);
    }
  },
};
