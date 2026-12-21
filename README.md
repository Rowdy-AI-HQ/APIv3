# APIv3

**APIv3** is the Rowdy gateway. It routes requests to [APIv2](https://github.com/palmyflask/APIv2), the Cloudflare Worker service at https://apiv2.areturns13.workers.dev, and is owned by Jayden Imel.

## Layout

- `src/index.js` — gateway server
- `src/routes.js` — route table mapping gateway paths to APIv2
- `docs/gateway.md` — gateway documentation
- `package.json` — project manifest and scripts

## Run it

```sh
npm start
```

The gateway listens on `PORT` (default `3000`). Try `curl http://localhost:3000/health` — it forwards to APIv2's `/health`.

## Rowdy ecosystem

- Website: [Rowdy-Website](https://github.com/palmyflask/Rowdy-Website) · [Live site](https://palmyflask.github.io/Rowdy-Website/)
- App: [Card-a-Rowt](https://github.com/palmyflask/Card-a-Rowt)
- Cloudflare service: [APIv2](https://github.com/palmyflask/APIv2)
- Gateway: [APIv3](https://github.com/palmyflask/APIv3)
- Runner: [APIv30](https://github.com/palmyflask/APIv30)
- AI module: [Rowdy](https://github.com/palmyflask/Rowdy)

## Owner

Jayden Imel · [github.com/palmyflask](https://github.com/palmyflask) · palmyflask@outlook.com
