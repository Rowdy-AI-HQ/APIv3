// APIv3 — Rowdy gateway routing to APIv2.
// Owner: Jayden Imel <palmyflask@outlook.com>
import { createServer } from "node:http";
import { APIV2_BASE_URL, ROUTES, matchRoute } from "./routes.js";

const PORT = Number(process.env.PORT || 3000);

function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body, null, 2));
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || "/", "http://localhost");

  if (url.pathname === "/") {
    return sendJson(res, 200, {
      ok: true,
      service: "APIv3",
      description: "Rowdy gateway routing to APIv2",
      upstream: APIV2_BASE_URL,
      routes: ROUTES,
    });
  }

  const route = matchRoute(url.pathname);
  if (!route) {
    return sendJson(res, 404, { ok: false, error: "not_found", path: url.pathname });
  }

  try {
    const upstream = await fetch(APIV2_BASE_URL + route.upstreamPath, {
      method: req.method,
      headers: { accept: "application/json" },
    });
    const body = await upstream.text();
    res.writeHead(upstream.status, {
      "content-type": upstream.headers.get("content-type") || "application/json",
      "x-rowdy-gateway": "APIv3",
    });
    res.end(body);
  } catch (error) {
    sendJson(res, 502, { ok: false, error: "bad_gateway", message: error.message });
  }
});

server.listen(PORT, () => {
  console.log("APIv3 gateway listening on http://localhost:" + PORT);
  console.log("Routing to APIv2 at " + APIV2_BASE_URL);
});
