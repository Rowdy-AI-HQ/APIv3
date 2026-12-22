// APIv3 — Rowdy Cloudflare Worker gateway.
// Owner: Jayden Imel <palmyflask@outlook.com>
// Deployed as: https://apiv3.areturns13.workers.dev
// One address in front of the Rowdy website (/site/*) and the APIv2
// server (/api/*, /health, /version, /chat, /cards). Route table lives
// in ../src/routes.js and is shared with the local Node gateway.
import { APIV2_BASE_URL, WEBSITE_BASE_URL, GATEWAY_VERSION, ROUTES, matchRoute } from "../src/routes.js";

const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type, accept, authorization",
  "access-control-max-age": "86400",
};

function json(body, status) {
  return new Response(JSON.stringify(body, null, 2), {
    status: status || 200,
    headers: { "content-type": "application/json; charset=utf-8", "x-rowdy-gateway": "APIv3", ...CORS_HEADERS },
  });
}

async function proxy(request, targetUrl, fetchImpl, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs || 10000);
  try {
    const headers = new Headers();
    headers.set("accept", request.headers.get("accept") || "application/json");
    const contentType = request.headers.get("content-type");
    if (contentType) headers.set("content-type", contentType);
    const authorization = request.headers.get("authorization");
    if (authorization) headers.set("authorization", authorization);
    headers.set("x-rowdy-gateway", "APIv3");
    const hasBody = !["GET", "HEAD"].includes(request.method);
    for (const h of ["upgrade","connection","sec-websocket-key","sec-websocket-version","sec-wwebsocket-protocol","x-rowdyx-token"]) { const v = request.headers.get(h); if (v) headers.set(h, v); }
    const upstream = await fetchImpl(targetUrl, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      signal: controller.signal,
      redirect: "manual",
    });
    const responseHeaders = new Headers(upstream.headers);
    for (const [k, v] of Object.entries(CORS_HEADERS)) responseHeaders.set(k, v);
    responseHeaders.set("x-rowdy-gateway", "APIv3");
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch (err) {
    return json({ ok: false, error: "upstream_unreachable", service: "APIv3", target: targetUrl, detail: String((err && err.message) || err) }, 502);
  } finally { clearTimeout(timer); }
}

export async function handleRequest(request, env, fetchImpl) {
  env = env || {};
  fetchImpl = fetchImpl || fetch;
  const url = new URL(request.url);
  const apiBase = (env.APIV2_BASE_URL || APIV2_BASE_URL).replace(/\/$/, "");
  const siteBase = (env.WEBSITE_BASE_URL || WEBSITE_BASE_URL).replace(/\/$/, "");
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  const route = matchRoute(url.pathname);
  if (!route)
    return json({ ok: false, error: "not_found", path: url.pathname, service: "APIv3", routes: ROUTES.map((r) => r.path) }, 404);
  if (route.type === "local")
    return json({ ok: true, service: "APIv3", version: GATEWAY_VERSION, description: "Rowdy gateway routing to APIv2 and the Rowdy website", upstream: apiBase, website: siteBase, routes: ROUTES });
  if (route.type === "redirect")
    return Response.redirect(siteBase + "/", 302);
  if (route.type === "health") {
    try {
      const up = await fetchImpl(apiBase + "/health", { headers: { accept: "application/json" } });
      const body = await up.json().catch(() => ({}));
      return json({ ok: up.ok, status: up.ok ? "healthy" : "upstream_unhealthy", service: "APIv3", version: GATEWAY_VERSION, upstream: { url: apiBase + "/health", status: up.status, body }, website: siteBase, time: new Date().toISOString() }, up.ok ? 200 : 502);
    } catch (err) {
      return json({ ok: false, status: "upstream_unreachable", service: "APIv3", version: GATEWAY_VERSION, detail: String((err && err.message) || err) }, 502);
    }
  }
  const base = route.type === "site" ? siteBase : apiBase;
  return proxy(request, base + route.upstreamPath + url.search, fetchImpl, env.UPSTREAM_TIMEOUT_MS);
}

export default {
  fetch(request, env) { return handleRequest(request, env); },
};
