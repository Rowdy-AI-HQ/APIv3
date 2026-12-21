// APIv3 route table — every gateway route forwards to APIv2.
// Owner: Jayden Imel <palmyflask@outlook.com>

export const APIV2_BASE_URL =
  process.env.APIV2_BASE_URL || "https://apiv2.areturns13.workers.dev";

export const ROUTES = [
  { gatewayPath: "/health", upstreamPath: "/health", description: "APIv2 health check" },
  { gatewayPath: "/version", upstreamPath: "/version", description: "APIv2 version" },
  { gatewayPath: "/api", upstreamPath: "/", description: "APIv2 service information" },
];

export function matchRoute(pathname) {
  return ROUTES.find((route) => route.gatewayPath === pathname) || null;
}
