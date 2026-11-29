# 3. Deploy to Cloudflare Pages at thegoblinforge.dev

Date: 2026-11-29

## Status

Accepted. Supersedes [ADR 0002](0002-deploy-as-org-page.md).

## Context

ADR 0002 chose a GitHub organization page because no custom domain was available. The `thegoblinforge.dev` zone now lives in the smith's Cloudflare account.

Cloudflare Workers static assets was considered. Pages was chosen to match the smith's other site.

## Decision

The site deploys to Cloudflare Pages through its Git integration and is served at `https://thegoblinforge.dev`.

| Setting                | Value                |
| ---------------------- | -------------------- |
| Pages project          | `thegoblinforge`     |
| Production branch      | `main`               |
| Build command          | `bun run build`      |
| Build output directory | `dist`               |
| Node version           | `.node-version`      |
| Bun version            | `BUN_VERSION=1.3.14` |

The GitHub Pages workflow is removed.

## Consequences

- Pushes to `main` deploy to production. Other branches get preview URLs.
- No deploy token is stored in GitHub.
- Build settings live in the Cloudflare project, not in this repo. The table above is the record of them.
- `src/pages/404.astro` must stay. Without a `404.html`, Pages serves the home page for unknown URLs.
- `thegoblinforge.github.io` keeps serving its last build until GitHub Pages is turned off in the repository settings.
