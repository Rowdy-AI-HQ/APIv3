// APIv3 route table — shared by the Cloudflare Worker gateway
// (cloudflare/worker.js) and the local Node gateway (src/index.js).
// Pure data/functions only, so it runs in both places.
export const APIV2_BASE_URL = "https://apiv2.areturns13.workers.dev";
export const WEBSITE_BASE_URL = "https://palmyflask.github.io/Rowdy-Website";
export const GATEWAY_VERSION = "0.2.0";

export const ROUTES = [
  { path: "/", method: "GET", type: "local", upstreamPath: null, description: "Gateway info and route list" },
  { path: "/health", method: "GET", type: "health", upstreamPath: "/health", description: "Gateway health plus live APIv2 upstream health" },
  { path: "/version", method: "GET", type: "api", upstreamPath: "/version", description: "Proxy APIv2 version" },
  { path: "/chat", method: "POST", type: "api", upstreamPath: "/chat", description: "Proxy Rowdy chat to APIv2" },
  { path: "/cards", method: "GET", type: "api", upstreamPath: "/cards", description: "Proxy card deck from APIv2" },
  { path: "/cards/:id", method: "GET", type: "api", upstreamPath: "/cards/:id", description: "Proxy one card from APIv2" },
  { path: "/api/*", method: "GET, POST", type: "api", upstreamPath: "/*", description: "Proxy any APIv2 path: /api/health, /api/chat, /api/cards" },
  { path: "/site/*", method: "GET", type: "site", upstreamPath: "/*", description: "Proxy the Rowdy website: /site/, /site/features.html" },
  { path: "/website", method: "GET", type: "redirect", upstreamPath: null, description: "Redirect to the live Rowdy website" },
];

export function matchRoute(pathname) {
  const path = String(pathname || "/").replace(/\/$/, "") || "/";
  if (path === "/") return { ...ROUTES[0] };
  if (path === "/health") return { ...ROUTES[1] };
  if (path === "/version") return { ...ROUTES[2] };
  if (path === "/chat") return { ...ROUTES[3] };
  if (path === "/cards") return { ...ROUTES[4] };
  if (path.startsWith("/cards/"))
    return { path: "/cards/:id", method: "GET", type: "api", upstreamPath: path, description: ROUTES[5].description };
  if (path === "/api") return { path: "/api/*", method: "GET, POST", type: "api", upstreamPath: "/", description: ROUTES[6].description };
  if (path.startsWith("/api/"))
    return { path: "/api/*", method: "GET, POST", type: "api", upstreamPath: path.slice("/api".length), description: ROUTES[6].description };
  if (path === "/site") return { path: "/site/*", method: "GET", type: "site", upstreamPath: "/", description: ROUTES[7].description };
  if (path.startsWith("/site/"))
    return { path: "/site/*", method: "GET", type: "site", upstreamPath: path.slice("/site".length), description: ROUTES[7].description };
  if (path === "/website") return { ...ROUTES[8] };
  return null;
}

export function resolveTarget(pathname, env) {
  const route = matchRoute(pathname);
  if (!route) return null;
  const e = env || {};
  const apiBase = (e.APIV2_BASE_URL || APIV2_BASE_URL).replace(/\/$/, "");
  const siteBase = (e.WEBSITE_BASE_URL || WEBSITE_BASE_URL).replace(/\/$/, "");
  if (route.type === "api") return { route, url: apiBase + route.upstreamPath };
  if (route.type === "site") return { route, url: siteBase + route.upstreamPath };
  return { route, url: null };
}
