// APIv3 — Rowdy gateway routing to APIv2 and the Rowdy website.
// Owner: Jayden Imel <palmyflask@outlook.com>
// Production runs as a Cloudflare Worker (cloudflare/worker.js, deployed
// as apiv3.areturns13.workers.dev); this Node server is the same gateway
// for local use: npm start, then http://localhost:3000/health
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import { APIV2_BASE_URL, WEBSITE_BASE_URL, GATEWAY_VERSION, ROUTES, matchRoute } from "./routes.js";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type, accept, authorization",
};

export function createGatewayServer(options) {
  const opts = options || {};
  const apiBase = (opts.apiBaseUrl || process.env.APIV2_BASE_URL || APIV2_BASE_URL).replace(/\/$/, "");
  const siteBase = (opts.websiteBaseUrl || process.env.WEBSITE_BASE_URL || WEBSITE_BASE_URL).replace(/\/$/, "");
  const fetchImpl = opts.fetchImpl || fetch;
  const timeoutMs = opts.timeoutMs || 10000;

  function sendJson(res, status, body) {
    res.writeHead(status, { "content-type": "application/json; charset=utf-8", ...CORS });
    res.end(JSON.stringify(body, null, 2));
  }

  async function proxy(req, res, targetUrl) {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = Buffer.concat(chunks);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const upstream = await fetchImpl(targetUrl, {
        method: req.method,
        signal: controller.signal,
        headers: {
          accept: req.headers.accept || "application/json",
          ...(req.headers["content-type"] ? { "content-type": req.headers["content-type"] } : {}),
          ...(req.headers.authorization ? { authorization: req.headers.authorization } : {}),
          "x-rowdy-gateway": "APIv3",
        },
        body: ["GET", "HEAD"].includes(req.method) || body.length === 0 ? undefined : body,
      });
      const data = Buffer.from(await upstream.arrayBuffer());
      res.writeHead(upstream.status, {
        "content-type": upstream.headers.get("content-type") || "application/json; charset=utf-8",
        "x-rowdy-gateway": "APIv3",
        ...CORS,
      });
      res.end(data);
    } catch (err) {
      sendJson(res, 502, { ok: false, error: "upstream_unreachable", service: "APIv3", target: targetUrl, detail: String((err && err.message) || err) });
    } finally { clearTimeout(timer); }
  }

  return createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    if (req.method === "OPTIONS") { res.writeHead(204, CORS); return res.end(); }
    const route = matchRoute(url.pathname);
    if (!route) return sendJson(res, 404, { ok: false, error: "not_found", path: url.pathname, service: "APIv3", routes: ROUTES.map((r) => r.path) });
    if (route.type === "local")
      return sendJson(res, 200, { ok: true, service: "APIv3", version: GATEWAY_VERSION, description: "Rowdy gateway routing to APIv2 and the Rowdy website", upstream: apiBase, website: siteBase, routes: ROUTES });
    if (route.type === "redirect") { res.writeHead(302, { location: siteBase + "/" }); return res.end(); }
    if (route.type === "health") {
      try {
        const up = await fetchImpl(apiBase + "/health", { headers: { accept: "application/json" } });
        const body = await up.json().catch(() => ({}));
        return sendJson(res, up.ok ? 200 : 502, { ok: up.ok, status: up.ok ? "healthy" : "upstream_unhealthy", service: "APIv3", version: GATEWAY_VERSION, upstream: { url: apiBase + "/health", status: up.status, body }, website: siteBase, time: new Date().toISOString() });
      } catch (err) {
        return sendJson(res, 502, { ok: false, status: "upstream_unreachable", service: "APIv3", version: GATEWAY_VERSION, detail: String((err && err.message) || err) });
      }
    }
    const base = route.type === "site" ? siteBase : apiBase;
    return proxy(req, res, base + route.upstreamPath + url.search);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 3000);
  createGatewayServer().listen(port, () => {
    console.log("APIv3 gateway listening on http://localhost:" + port);
    console.log("Upstream APIv2: " + (process.env.APIV2_BASE_URL || APIV2_BASE_URL));
    console.log("Website: " + (process.env.WEBSITE_BASE_URL || WEBSITE_BASE_URL));
  });
}
