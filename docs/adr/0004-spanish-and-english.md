# 4. Spanish and English, with Spanish at the root

Date: 2026-12-01

## Status

Accepted

## Context

The site was English only. It needs to be readable in Spanish and English. Options for the URLs were English at the root with Spanish under `/es/`, Spanish at the root with English under `/en/`, both prefixed, and a script that swaps text on one URL.

## Decision

- Spanish is the default and lives at the root. English lives under `/en/`. Slugs are the same in both.
- The URL alone decides the language. The header has a switch. Nothing redirects by browser language.
- Spanish copy is neutral Latin American and uses "tú". A craft is a "creación" and the craftsman is the "artesano". "The Goblin Forge" stays in English, and so do the `/crafts` and `/craftsman` URLs.
- Interface text lives in `src/i18n/messages.ts`. The type check fails when a language lacks a message.
- A craft is a folder with `craft.yaml` for facts and one `es` and one `en` markdown file for text. The craftsman follows the same shape with `profile.yaml`. The build fails when a language is missing.
- Each page declares `hreflang` alternates. `x-default` points to Spanish.

## Consequences

- Links to the old English pages now show Spanish. Readers use the header switch.
- Adding a craft takes three files.
- Cloudflare Pages needs `en/404.html`. Astro does not emit that name, so `astro.config.mjs` renames the file after the build.
- Links inside markdown carry their own language prefix.
