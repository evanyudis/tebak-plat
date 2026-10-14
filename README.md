# Tebak Plat

A small Indonesian plate guessing game: ten rounds, regional and country modes, daily challenges, lookup, shareable receipts, offline play, and five craft demos.

## Run

```sh
pnpm install
pnpm dev
```

Open http://localhost:3000. The root redirects to `/tebak-plat`; interaction demos are at `/craft`.

```sh
pnpm build
pnpm start
pnpm test:tebak-plat
```

Browser checks require a running production server and Chromium. Set `CHROMIUM_PATH` to its executable, then run `TEBAK_OFFLINE_TEST=1 pnpm test:tebak-plat:e2e`.

## Deploy

Import this repository into Vercel as a Next.js project. Root directory: repository root. Standard install and build commands; no environment variables or external database are required. Optional `VERCEL_URL` sets the result-image hostname automatically on deployments.

## Data and design

See [SOURCES.md](SOURCES.md) for verified mappings, sources, font licences and coverage limitations. Plates are illustrative SVGs with synthetic registrations; the app does not query vehicle owners or tax data. Bundled Inter and DotGothic16 fonts include their OFL licences.

The game components and reusable demos live in `src/components/tebak-plat/`; detailed implementation notes are in its README. The prior local mobile audit scored accessibility 100 and performance 86; the 95 performance goal remains open.
