// APIv3 route table — shared by the Cloudflare Worker gateway
// (cloudflare/worker.js) and the local Node gateway (src/index.js).
export const APIV2_BASE_URL = "https://apiv2.areturns13.workers.dev";
export const WEBSITE_BASE_URL = "https://palmyflask.github.io/Rowdy-Website";
export const GATEWAY_VERSION = "0.3.0";
export const ROUTES = [
  { path: "/", method: "GET", type: "local", upstreamPath: null, description: "Gateway info and route list" },
  { path: "/health", method: "GET", type: "health", upstreamPath: "/health", description: "Gateway health plus live APIv2 upstream health" },
  { path: "/version", method: "GET", type: "api", upstreamPath: "/version", description: "Proxy APIv2 version" },
  { path: "/chat", method: "POST", type: "api", upstreamPath: "/chat", description: "Proxy Rowdy chat to APIv2" },
  { path: "/models", method: "GET", type: "api", upstreamPath: "/models", description: "Proxy Rowdy models from APIv2" },
  { path: "/image", method: "GET, POST", type: "api", upstreamPath: "/image", description: "Proxy AI image generation from APIv2" },
  { path: "/cards", method: "GET", type: "api", upstreamPath: "/cards", description: "Proxy card deck from APIv2" },
  { path: "/cards/:id", method: "GET", type: "api", upstreamPath: "/cards/:id", description: "Proxy one card from APIv2" },
  { path: "/shell", method: "GET", type: "shell", upstreamPath: "/shell", description: "WebSocket shell: APIv3 -> APIv2 -> RowdyX Linux node-pty (Workers cannot run Linux)" },
  { path: "/shell/health", method: "GET", type: "shell", upstreamPath: "/shell/health", description: "Shell gateway health and configured status" },
  { path: "/api/*", method: "GET, POST", type: "api", upstreamPath: "/*", description: "Proxy any APIv2 path: /api/chat, /api/cards" },
  { path: "/site/*", method: "GET", type: "site", upstreamPath: "/*", description: "Proxy the Rowdy website: /site/, /site/features.html" },
  { path: "/website", method: "GET", type: "redirect", upstreamPath: null, description: "Redirect to the Rowdy website" },
];
export function matchRoute(pathname) {
  const path = String(pathname || "/").replace(/\/$/, "") || "/";
  const exact = ROUTES.find((r) => r.path === path);
  if (exact) return { ...exact };
  if (path.startsWith("/cards/"))
    return { path: "/cards/:id", method: "GET", type: "api", upstreamPath: path, description: "Proxy one card from APIv2" };
  if (path === "/api" || path.startsWith("/api/"))
    return { path: "/api/*", method: "GET, POST", type: "api", upstreamPath: path.slice("/api".length) || "/", description: "Proxy any APIv2 path" };
  if (path === "/site" || path.startsWith("/site/"))
    return { path: "/site/*", method: "GET", type: "site", upstreamPath: path.slice("/site".length) || "/", description: "Proxy the Rowdy website" };
  return null;
}
export function resolveTarget(pathname, env) {
  const route = matchRoute(pathname);
  if (!route) return null;
  const e = env || {};
  const apiBase = (e.APIV2_BASE_URL || APIV2_BASE_URL).replace(/\/$/, "");
  const siteBase = (e.WEBSITE_BASE_URL || WEBSITE_BASE_URL).replace(/\/$/, "");
  if (route.type === "api" || route.type === "shell") return { route, url: apiBase + route.upstreamPath };
  if (route.type === "site") return { route, url: siteBase + route.upstreamPath };
  return { route, url: null };
}
