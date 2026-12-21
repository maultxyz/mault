# @magic-vault/api-docs

The [Scalar](https://scalar.com) reference site for Mault's public REST API (`/v1`). The written guide is at [mault.xyz/features#api](https://mault.xyz/features#api).

```bash
pnpm --filter @magic-vault/api-docs dev       # regenerates openapi.json, then serves on :5174
pnpm --filter @magic-vault/api-docs openapi   # regenerates public/openapi.json only
pnpm --filter @magic-vault/api-docs build
```

`public/openapi.json` is generated from the endpoint registry and schemas in `packages/shared` (`schemas/public-api.schema.ts`). Regenerate it whenever an endpoint changes.

The published image is `ghcr.io/maultxyz/mault-api-docs` (port 8081 in Docker Compose). Set `VITE_API_DOCS_URL` on the web app to link to it.
