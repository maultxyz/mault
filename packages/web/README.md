# @magic-vault/web

The Mault web app: React 19, Vite, React Router, Tailwind CSS 4, TanStack Query and onnxruntime-web. It holds the public marketing pages (home, features, build and self-host guides), the scanner and calibration, collections, storage, trading and selling, settings and admin. Below the `md` breakpoint it is the mobile web app, which mirrors the [Expo app](../mobile/README.md). The [desktop app](../desktop/README.md) loads it unchanged.

## Run it

```bash
pnpm dev                                 # from the repo root: web :5173, API :3001, API docs :5174
pnpm --filter @magic-vault/web dev       # web only, waits for the API
```

The Vite dev server proxies `/api` to the API and strips the prefix.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm --filter @magic-vault/web build` | Type check (`tsc -b`) and production build |
| `pnpm --filter @magic-vault/web lint` | ESLint, including strict `jsx-a11y` |
| `pnpm --filter @magic-vault/web test` | Vitest with jsdom and Testing Library |
| `pnpm --filter @magic-vault/web model` | Builds `public/models/card-sorter.glb` from the STEP model |
| `pnpm --filter @magic-vault/web instruction-images` | Resizes the build guide photos |

## Configuration

`VITE_*` settings are read at runtime through `runtimeEnv()`: in Docker, `docker/web-env.sh` writes them into `env.js` when the container starts, so one image serves every install. The main ones are `VITE_AUTH_PROVIDER`, `VITE_MAULT_HOSTING`, `VITE_NEON_AUTH_URL`, `VITE_API_DOCS_URL` and `VITE_MARKETING_PAGES` (`false` hides the marketing pages, so `/` opens the app). See `.env.neon.example` and `.env.docker.example` in the repo root.

## Layout

- `src/app`: router, providers and route components
- `src/features/<name>/{api,components,lib}`: one folder per feature
- `src/components`, `src/hooks`, `src/lib`: code shared across features
- `src/locales/{en,de,fr}`: translations, loaded per route
- `public/`: models, instruction photos and static assets
