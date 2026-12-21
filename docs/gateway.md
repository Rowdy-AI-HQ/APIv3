# APIv3 gateway

APIv3 is the public gateway layer for Rowdy. It forwards requests to APIv2, the Cloudflare Worker service.

Upstream: https://apiv2.areturns13.workers.dev

## Routes

| Gateway path | Forwards to APIv2 | Purpose |
| --- | --- | --- |
| `GET /` | — | Gateway information and route list |
| `GET /health` | `GET /health` | Health check |
| `GET /version` | `GET /version` | Service version |
| `GET /api` | `GET /` | APIv2 service information |

Gateway responses include an `x-rowdy-gateway: APIv3` header. If APIv2 cannot be reached, the gateway returns `502` with `error: "bad_gateway"`.

## Configuration

- `PORT` — port to listen on (default `3000`)
- `APIV2_BASE_URL` — upstream base URL (default `https://apiv2.areturns13.workers.dev`)
