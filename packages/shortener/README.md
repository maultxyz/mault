# @magic-vault/shortener

An optional link shortener. Without it, share links and shop catalogs are shared as their full tokenized URLs. With it, they are shared as `https://<short domain>/<code>`.

```bash
pnpm dev:shortener                                   # from the repo root, on :3003
pnpm --filter @magic-vault/shortener test
docker compose --profile shortener up --build -d     # on :8082
```

The published image is `ghcr.io/maultxyz/mault-shortener`.

## Setup

1. Route the short domain to the shortener on port 3003 and set its `SHORT_LINK_TARGET_ORIGIN` to the web origin. It keeps its table in the database's `shortener` schema, created on start.
2. On the API, set `SHORT_LINK_BASE_URL` (the short domain), `SHORTENER_URL` (how the API reaches the shortener) and `SHORTENER_API_SECRET` (also given to the shortener).

The API then registers each link's code and re-registers every live link when it starts. Unknown codes redirect to the web app's `/link-not-found`. Platform admins can create custom links (for example `/discord`) under Admin > Short links. Mobile builds need `MOBILE_SHORT_LINK_URL` set to the same domains to read those QR codes.

## Several domains

`SHORT_LINK_BASE_URL` takes a comma-separated list, for example `https://mlt.example,https://trade.example`. Route every domain to the same shortener: each code works on all of them. The first domain is used for storage labels, profiles and any link type without its own default. With the feature flag `shortLinkDomainChoice` on, platform admins set a default domain for shared collections, shop catalogs and trade links under Admin > App settings, and people can pick another domain while sharing.
