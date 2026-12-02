# 6. Self-diagnosis v1: form, Turnstile, D1, email

Date: 2026-12-01

## Status

Accepted. Builds on [ADR 5](0005-diagnostico-worker.md).

## Context

The prototype of ADR 5 had no abuse protection, storage or email. The PRD asks for a public form where the person leaves an email and consent, passes Turnstile, sees the result and gets a copy by email, while the lead is kept in D1.

## Decision

- The form is a step-by-step wizard of four short screens (business, how they work, one to three tasks, contact), so no step needs scrolling on a 390 by 800 phone. The DOM holds the answers, validation runs per step, and Turnstile renders at load so its token is ready at the last step. The urgency question reads "¿Hay algo que te apure a resolver esto?" with examples, because "una fecha que lo vuelva urgente" did not explain itself. It is a Spanish-only page at `/diagnostico` (`src/pages/diagnostico.astro`, logic in `src/scripts/diagnostico.ts`). English has no counterpart in v1, so the page sets `translated={false}`, and the English home links to it with a note. The script imports the `Resultado` type from the Worker so both sides share one shape.
- The Worker answers `POST /api/diagnostico` in this order: per-IP rate limit, Turnstile `siteverify`, request validation, per-email rate limit, UF, model, D1, email. A rejected request never reaches the model, D1 or email. `test/index.test.ts` covers a missing, fake and reused token.
- `siteverify` is checked for `success`, the action `diagnostico` and a hostname from `TURNSTILE_HOSTNAMES`. Network errors fail closed. Cloudflare's dummy keys answer without an action, so that case passes only when the response carries `metadata.result_with_testing_key`.
- The browser and the Worker share one origin: the Worker takes the route `thegoblinforge.dev/api/diagnostico*` and Pages serves the rest. No CORS. In dev, Astro proxies `/api` to `wrangler dev` on 8787.
- D1 table `leads` holds the answers, the result, the model, token counts and the email status. Email is the key to erase a person on request: `DELETE FROM leads WHERE email = ?`. The consent text on the form names that address.
- The UF comes from findic and is cached in KV for 6 hours.
- The three free steps (`pasos_gratis`) are stored in the `resultado` column of `leads` for the booked call, but the response and the email leave them out (`publico()` in `resultado.ts`). They are what the Diagnóstico Express sells.
- Email goes out through the `send_email` binding from `MAIL_FROM` after the response, with `waitUntil`. A failed send does not fail the request; the lead keeps `correo_estado = 'fallido'`.
- The result carries the savings as a range. The solution text is the model's. When the model wrote it about a different task than the one the code ranked first, the page says which task it is about (`solucion_para`).
- The booking button points to `CTA_URL`, a plain Worker variable, because the booking tool is not chosen (PRD 14).
- AI Gateway is optional: set `GATEWAY_ID` and the model call goes through it.

## Consequences

- Rate limits use Workers rate limiting bindings, which are approximate and per location. They slow abuse down; Turnstile is the real gate.
- Deploy needs steps outside the repo, in this order:
  1. In `workers/diagnostico`: `wrangler secret put TURNSTILE_SECRET`, then `wrangler deploy`. D1 and KV bindings are provisioned on the first deploy; then `wrangler d1 migrations apply diagnostico --remote`.
  2. Create a Turnstile widget for `thegoblinforge.dev`, managed mode, and set its site key as `PUBLIC_TURNSTILE_SITEKEY` in the Pages project (production and preview).
  3. Add the route `thegoblinforge.dev/api/diagnostico*` to the Worker.
  4. Enable Email Sending for `mail.thegoblinforge.dev` (SPF, DKIM, DMARC) and set `CTA_URL`.
- Until step 3 is done the page posts to Pages and gets a 404. Merge the site after the Worker is live.
- Not done: a weekly review sample (PRD 10), the review of Chilean data protection law (PRD 11), and a scheduled purge. Erasure is a manual SQL statement.
- The model and the code still disagree on the priority task in about half the runs (ADR 5). `solucion_para` makes that visible instead of fixing it.
