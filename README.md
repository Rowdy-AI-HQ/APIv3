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



## Connected ecosystem (all 7 repos)

Shared config: [`config/ecosystem.json`](config/ecosystem.json) — the same ecosystem map lives in every repo.

**API flow:** Website/Card -> APIv3 -> APIv2 -> Rowdy. Rowdy-Website and Card-a-Rowt call the APIv3 gateway (`POST /chat`, `GET /health`) and fall back to APIv2 directly; APIv2 mirrors the Rowdy local logic (provider optional); APIv30 is the runner and also imports the Rowdy module directly; Rowdy-Cloudflare holds the Cloudflare deploy code/config.

- [Rowdy](https://github.com/Rowdy-AI-HQ/Rowdy) — AI module · [README](https://github.com/Rowdy-AI-HQ/Rowdy#readme) · [config](https://github.com/Rowdy-AI-HQ/Rowdy/blob/main/config/ecosystem.json)
- [Rowdy-Website](https://github.com/Rowdy-AI-HQ/Rowdy-Website) — Website · [README](https://github.com/Rowdy-AI-HQ/Rowdy-Website#readme) · [config](https://github.com/Rowdy-AI-HQ/Rowdy-Website/blob/main/config/ecosystem.json)
- [APIv30](https://github.com/Rowdy-AI-HQ/APIv30) — Runner · [README](https://github.com/Rowdy-AI-HQ/APIv30#readme) · [config](https://github.com/Rowdy-AI-HQ/APIv30/blob/main/config/ecosystem.json)
- [APIv3](https://github.com/Rowdy-AI-HQ/APIv3) — Gateway · [README](https://github.com/Rowdy-AI-HQ/APIv3#readme) · [config](https://github.com/Rowdy-AI-HQ/APIv3/blob/main/config/ecosystem.json)
- [Rowdy-Cloudflare](https://github.com/Rowdy-AI-HQ/Rowdy-Cloudflare) — Cloudflare deploy · [README](https://github.com/Rowdy-AI-HQ/Rowdy-Cloudflare#readme) · [config](https://github.com/Rowdy-AI-HQ/Rowdy-Cloudflare/blob/main/config/ecosystem.json)
- [APIv2](https://github.com/Rowdy-AI-HQ/APIv2) — API service · [README](https://github.com/Rowdy-AI-HQ/APIv2#readme) · [config](https://github.com/Rowdy-AI-HQ/APIv2/blob/main/config/ecosystem.json)
- [Card-a-Rowt](https://github.com/Rowdy-AI-HQ/Card-a-Rowt) — App · [README](https://github.com/Rowdy-AI-HQ/Card-a-Rowt#readme) · [config](https://github.com/Rowdy-AI-HQ/Card-a-Rowt/blob/main/config/ecosystem.json)

**Live / health dashboard:** [Ecosystem health](https://rowdy-ai-hq.github.io/Rowdy-Website/ecosystem.html) · [Website](https://rowdy-ai-hq.github.io/Rowdy-Website/) · [Usage dashboard](https://rowdy-usage.areturns13.workers.dev/) · [APIv3 health](https://apiv3.areturns13.workers.dev/health) · [APIv2 health](https://apiv2.areturns13.workers.dev/health) · [Website through gateway](https://apiv3.areturns13.workers.dev/site/) · [Card-a-Rowt live](https://rowdy-ai-hq.github.io/Card-a-Rowt/)

**Runner (APIv30):** `npm install && node src/index.js all` (also `gateway`, `health`, `chat "hello"`, `serve --port 3001`). **Cloudflare deploy:** from [Rowdy-Cloudflare](https://github.com/Rowdy-AI-HQ/Rowdy-Cloudflare) (`docs/DEPLOY.md`) or `npx wrangler deploy` in APIv2/APIv3, then verify `/health`.
