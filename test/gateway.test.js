import test from "node:test";
import assert from "node:assert/strict";
import { matchRoute, resolveTarget, APIV2_BASE_URL, WEBSITE_BASE_URL } from "../src/routes.js";
import worker, { handleRequest } from "../cloudflare/worker.js";
import { createGatewayServer } from "../src/index.js";

const req = (path, init) => new Request("https://apiv3.areturns13.workers.dev" + path, init);
const jsonRes = (body, status) => new Response(JSON.stringify(body), { status: status || 200, headers: { "content-type": "application/json" } });

test("route table maps api, site, health and redirects", () => {
  assert.equal(matchRoute("/").type, "local");
  assert.equal(matchRoute("/health").type, "health");
  assert.equal(matchRoute("/chat").upstreamPath, "/chat");
  assert.equal(matchRoute("/cards/ace-of-spades").upstreamPath, "/cards/ace-of-spades");
  assert.equal(matchRoute("/api/cards").upstreamPath, "/cards");
  assert.equal(matchRoute("/site/features.html").type, "site");
  assert.equal(matchRoute("/site/features.html").upstreamPath, "/features.html");
  assert.equal(matchRoute("/nope"), null);
  assert.equal(resolveTarget("/api/health", {}).url, APIV2_BASE_URL + "/health");
  assert.equal(resolveTarget("/site/", {}).url, WEBSITE_BASE_URL + "/");
});

test("worker root and health report gateway plus upstream", async () => {
  const root = await (await handleRequest(req("/"), {}, async () => { throw new Error("should not fetch"); })).json();
  assert.equal(root.service, "APIv3");
  assert.ok(root.routes.length >= 8);
  const seen = [];
  const health = await handleRequest(req("/health"), {}, async (url) => { seen.push(url); return jsonRes({ ok: true, status: "healthy", service: "APIv2" }); });
  assert.equal(health.status, 200);
  const body = await health.json();
  assert.equal(body.ok, true);
  assert.equal(body.upstream.body.service, "APIv2");
  assert.deepEqual(seen, [APIV2_BASE_URL + "/health"]);
});

test("worker proxies chat POST and cards to APIv2", async () => {
  const calls = [];
  const stub = async (url, init) => { calls.push({ url, method: init.method, body: init.body ? new TextDecoder().decode(init.body) : "" }); return jsonRes({ ok: true, reply: "Howdy", source: "local" }); };
  const res = await handleRequest(req("/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: "hello" }) }), {}, stub);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("x-rowdy-gateway"), "APIv3");
  assert.equal(calls[0].url, APIV2_BASE_URL + "/chat");
  assert.match(calls[0].body, /hello/);
  await handleRequest(req("/api/cards?suit=hearts"), {}, stub);
  assert.equal(calls[1].url, APIV2_BASE_URL + "/cards?suit=hearts");
});

test("worker proxies the website under /site", async () => {
  const stub = async (url) => new Response("<h1>Rowdy</h1>", { status: 200, headers: { "content-type": "text/html" } });
  const res = await handleRequest(req("/site/features.html"), {}, stub);
  assert.equal(res.status, 200);
  assert.match(await res.text(), /Rowdy/);
  const redirect = await handleRequest(req("/website"), {}, stub);
  assert.equal(redirect.status, 302);
  assert.match(redirect.headers.get("location"), /palmyflask\.github\.io/);
});

test("worker returns 404, 502 and CORS preflight", async () => {
  assert.equal((await handleRequest(req("/nope"), {}, async () => jsonRes({}))).status, 404);
  const down = await handleRequest(req("/version"), {}, async () => { throw new Error("down"); });
  assert.equal(down.status, 502);
  assert.equal((await down.json()).error, "upstream_unreachable");
  const pre = await worker.fetch(req("/chat", { method: "OPTIONS" }), {});
  assert.equal(pre.status, 204);
});

test("node gateway server proxies with injected fetch", async () => {
  const server = createGatewayServer({ fetchImpl: async (url) => jsonRes({ ok: true, url }) });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const port = server.address().port;
    const root = await (await fetch("http://127.0.0.1:" + port + "/")).json();
    assert.equal(root.service, "APIv3");
    const cards = await (await fetch("http://127.0.0.1:" + port + "/api/cards")).json();
    assert.match(cards.url, /\/cards$/);
    const health = await (await fetch("http://127.0.0.1:" + port + "/health")).json();
    assert.equal(health.ok, true);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
