# APIv3

**APIv3** is the Rowdy gateway, owned by Jayden Imel. It runs as a
**Cloudflare Worker** in front of the Rowdy website and the APIv2 server,
so one address serves both:

- **Gateway:** https://apiv3.areturns13.workers.dev
- **Health:** https://apiv3.areturns13.workers.dev/health (gateway + live APIv2 upstream check)
- **Website through gateway:** https://apiv3.areturns13.workers.dev/site/
- **API through gateway:** https://apiv3.areturns13.workers.dev/api/health

## Routes

- `GET /` — gateway info and route list
- `GET /health` — gateway health plus APIv2 upstream health (502 if upstream is down)
- `GET /version`, `POST /chat`, `GET /cards`, `GET /cards/:id` — proxied to APIv2
- `/api/*` — proxy any APIv2 path (`/api/health`, `/api/chat`, `/api/cards?suit=hearts`)
- `/site/*` — proxy the Rowdy website (`/site/`, `/site/features.html`)
- `GET /website` — redirect to the live website

Proxied responses keep the upstream status/body, add CORS and an
`x-rowdy-gateway: APIv3` header, and return `502 upstream_unreachable`
JSON when an upstream cannot be reached. Upstreams are configurable with
`APIV2_BASE_URL` / `WEBSITE_BASE_URL` (Worker vars or Node env).

## Layout

- `cloudflare/worker.js` — the production Worker gateway
- `wrangler.toml` — Wrangler config (Worker name `apiv3`)
- `src/routes.js` — shared route table used by Worker and Node server
- `src/index.js` — the same gateway as a local Node server (`npm start`)
- `test/gateway.test.js` — route, proxy, health, site and 502 tests
- `docs/` — gateway documentation

## Test and deploy

```sh
npm test
npx wrangler deploy   # publishes apiv3.areturns13.workers.dev for the signed-in account
curl https://apiv3.areturns13.workers.dev/health
```

## Rowdy ecosystem

- Website: [Rowdy-Website](https://github.com/Rowdy-AI-HQ/Rowdy-Website) · [Live site](https://rowdy-ai-hq.github.io/Rowdy-Website/)
- App: [Card-a-Rowt](https://github.com/Rowdy-AI-HQ/Card-a-Rowt)
- Cloudflare service: [APIv2](https://github.com/Rowdy-AI-HQ/APIv2)
- Gateway: [APIv3](https://github.com/Rowdy-AI-HQ/APIv3)
- Runner: [APIv30](https://github.com/Rowdy-AI-HQ/APIv30)
- AI module: [Rowdy](https://github.com/Rowdy-AI-HQ/Rowdy)

## Owner

Jayden Imel · [github.com/palmyflask](https://github.com/palmyflask) · palmyflask@outlook.com

