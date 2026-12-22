# @magic-vault/shared

Code every Mault app uses: types, constants, zod schemas, the bin rule engine, scan workflow and routing decisions, vision preprocessing, the sorter serial protocol, and the public API definition (`schemas/public-api.schema.ts`, from which `openapi.json` is generated).

It has no build step: packages import its TypeScript source directly through `@magic-vault/shared`. Code that must stay small (the Chrome extension, `vite.config.ts`, the CLI) imports modules by relative path instead of the barrel.

Scan decisions live here, never only in one app, so the web app, the Expo app and the Raspberry Pi host behave the same. Its tests run with the packages that use it.
